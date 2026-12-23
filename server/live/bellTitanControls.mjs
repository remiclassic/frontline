import {reader} from './bellCombat.mjs';

// The Colossus opens each sector only after it reaches it. Escort the
// crossing even while the next ring is locked instead of falling back to A.
export function titanReader(m,s,i,id){
  const fight=reader(m,s,i);
  const saddle=[{x:-258,z:88,r:6},{x:-155,z:88,r:6}];
  let path=[],goal,last=s.pos.clone(),stuck=0,check=s.pos.clone(),detour=0;
  return tick=>{
    const p=s.pos;
    if(s.state!=='alive'){
      path=[];stuck=detour=0;
      const spawns=m.spawnPoints(s.team);
      const index=spawns.reduce((best,v,j)=>v.ok&&v.x>spawns[best].x?j:best,0);
      return [0,0,(index+1)<<8,s.yaw,0,0,0,0];
    }
    const ring=(m.objectives.find(o=>o.owner!==s.team)??m.objectives.at(-1)).def;
    // The road's nav link updates while the Colossus is fitting the bridge.
    // Use the permanent granite saddle to avoid its moving deck edges.
    const crossing=ring.x>=-145&&p.x< -159;
    const target=crossing?saddle[p.x< -248&&p.z<82?0:1]:ring;
    const walk=Math.hypot(p.x-target.x,p.z-target.z)>target.r*(i?.45:.65);
    if(tick%180===0){
      if(walk&&check.distanceTo(p)<6)detour=tick+65;
      check.copy(p);
    }
    if(tick<detour)return [17,tick%20===0?32:0,0,Math.atan2(p.x-target.x,p.z-target.z)+
      ((Math.floor(tick/180)+i)%2?1:-1)*1.13,0,0,0,0];
    const fire=fight(tick);
    if(fire[2]||fire[1]>>20)return fire;
    if(crossing&&p.x>=-248&&Math.abs(p.z-88)<10)
      return [17,0,0,Math.atan2(-6,p.z-88),0,0,0,0];
    if(goal!==target||!path.length||tick%60===0){
      goal=target;path=m.nav.findPath(p.x,p.z,target.x,target.z);
    }
    while(path.length>2&&Math.hypot(path[0]-p.x,path[1]-p.z)<1.65)path.splice(0,2);
    if(tick%20===0){
      stuck=last.distanceTo(p)<.7?stuck+1:0;last.copy(p);
    }
    const yaw=Math.atan2(p.x-(path[0]??target.x),p.z-(path[1]??target.z));
    return [walk?17:0,walk&&stuck&&tick%20===0?32:0,0,yaw,0,walk&&stuck?Math.sin((i+1)*tick*.09):0,0,0];
  };
}
