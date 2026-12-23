// Two live riflemen. Read the actual encounter; send only ordinary infantry inputs.
const distance=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z);
export function huntReader(m,s,i,id){
  const h=m.hunt;
  let route=[],goal,last=s.pos.clone(),stuck=0;
  if(!h)throw Error('No hunt '+id);
  return tick=>{
    const p=s.pos,b=h.pos;
    const mt=h.mountain,v=h.valley;

    if(s.state!=='alive'){route=[];return [0,0,0,s.yaw,0,0,0,0];}
    const walk=(q,reach=2)=>{
      const dist=distance(p,q);
      if(dist<=reach)return [0,0,0,s.yaw,0,0,0,0];
      if(tick%30===0){stuck=distance(last,p)<.6?stuck+1:0;last.copy(p);}
      if(q!==goal||!route.length||tick%45===0){
        route=m.nav.findPath(p.x,p.z,q.x,q.z);goal=q;
      }
      while(route.length>2&&Math.hypot(route[0]-p.x,route[1]-p.z)<1.7)route.splice(0,2);
      // The navigation mesh avoids mud. Approach the nearby bog directly
      // to bait Thornback across it rather than circling its edges.
      const yaw=dist<(v&&h.deflecting?36:8)||stuck>2?Math.atan2(p.x-q.x,p.z-q.z)+Math.sin(tick*.04+i)*(stuck>2?1.2:0):
        Math.atan2(p.x-(route[0]??q.x),p.z-(route[1]??q.z));
      return [17,stuck&&tick%15===0?32:0,0,yaw,0,0,0,0];
    };
    if(!h.hp)return p.distanceTo(b)<=5.8?[0,tick%3===0?2048:0,0,Math.atan2(p.x-b.x,p.z-b.z),0,0,0,0]:walk(b);
    const sight=(q,height)=>{
      const x=q.x-p.x,y=q.y+height-p.y-s.eye,z=q.z-p.z,len=Math.hypot(x,y,z);
      if(!len||len>85||m.col.raycast(p.x,p.y+s.eye,p.z,x/len,y/len,z/len,len-1,{}))return;
      return [0,0,tick%3===1?7:tick%3===2?3:2,Math.atan2(-x,-z),Math.atan2(y,Math.hypot(x,z)),0,0,0];
    };
    const empty=!s.slot.ammo&&!s.slot.reserve;
    if(empty&&s.cur===0&&s.slots[1]?.ammo)return [0,1<<21,0,s.yaw,0,0,0,0];
    if(s.cur===1&&s.slots[0].reserve)return [0,1<<20,0,s.yaw,0,0,0,0];
    if(empty)return walk(h.supply);
    const sites=mt?.sites.filter(x=>!x.active).sort((a,b)=>distance(p,a.pos)-distance(p,b.pos))??[];
    for(const site of sites){
      // Close in before firing so long shots cannot repeatedly clip a ridge.
      if(distance(site.pos,p)>35)continue;
      const aim=sight(site.pos,2);if(aim)return aim;
    }
    if(sites.length&&!h.engaged)return walk(sites[0].pos);
    if(!h.deflecting||mt){
      const aim=sight(b,h.id==='stonemaw'?4.6:3);
      if(aim)return aim;
    }
    if(v&&h.deflecting){
      const trap=v.bogs.reduce((a,q)=>distance(q,b)<distance(a,b)?q:a);
      return walk(trap);
    }
    return walk(b);
  };
}


