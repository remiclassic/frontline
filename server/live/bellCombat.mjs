// Headless campaign exercise. Each seat sends only ordinary Room.input packets.
// No position, health, objective, ticket or victory writes to the simulation.
import {battlefield} from './generated/field.mjs';
import {freshBell,bellMission,afterField} from './generated/bell.mjs';
import {Room} from './rules.mjs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

const dist=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z);
function courier(m,s,i){
  const f=m.frontier,hq=f.exits.find(q=>q.team===s.team&&q.kind==='hq').pos;
  const sites=f.sites.filter(q=>q.count).sort((a,b)=>dist(a.pos,hq)-dist(b.pos,hq));
  let pick=sites[i],last=s.pos.clone(),detour=0;
  return tick=>{
    if(!pick?.count)pick=sites.find(q=>q.count);
    if(!pick)return [0,0,0,s.yaw,0,0,0,0];
    const p=s.pos,home=f.load(s)||f.bankedBy.has(s),target=home?hq:pick.pos;
    // Once both couriers have banked, defend the pad during boarding.
    if(f.evac&&s.state==='alive'&&f.boarding>0&&f.bankedBy.has(s)){
      const beast=f.wild.beasts.filter(b=>b.hp>0)
        .sort((a,b)=>p.distanceToSquared(a.pos)-p.distanceToSquared(b.pos))[0];
      if(beast&&p.distanceTo(beast.pos)<45){
        const x=beast.pos.x-p.x,z=beast.pos.z-p.z,y=beast.pos.y+.85-p.y-s.eye;
        return [0,0,tick%3===1?7:tick%3===2?3:2,Math.atan2(-x,-z),Math.atan2(y,Math.hypot(x,z)),0,0,0];
      }
    }
    const walk=dist(p,target)>2;
    if(f.order.mode==='lost'&&tick%45===0){
      if(walk&&tick&&dist(last,p)<.5)detour=tick+27;
      last.copy(p);
    }
    const yaw=Math.atan2(p.x-target.x,p.z-target.z)+(tick<detour?1.4:0);
    const ready=!walk&&(!home||(f.order.mode!=='lost'||tick>1500)&&[...f.bankedBy.keys()].filter(q=>q.isPlayer).length===2);
    const use=ready&&tick%10===0;
    return [walk?17:use?2048:0,use?2048:0,0,yaw,0,0,0,0];
  };
}
export function reader(m,s,i){
  if(m.frontier)return courier(m,s,i);
  let path=[],goal,last=s.pos.clone(),stuck=0;
  const chain=m.battle.mode==='raas'||m.battle.mode==='invasion';
  const ferry=m.vehicles.find(v=>v.freighter);
  const supplyStart=s.vehicle?.type==='truck'&&m.opts.scenario?.goals.some(g=>g.kind==='outpost')
    ?s.vehicle.pos.clone():null;
  return tick=>{
    const p=s.pos;
    if(m.drop?.active)return [1,32,0,s.yaw,0,0,0,0];
    if(s.state!=='alive'){path=[];return [0,0,0,s.yaw,0,0,0,0];}
    if(ferry&&!m.scenario.goals[0].done){
      if(!s.vehicle)return [1,tick%15===0?2048:0,0,Math.atan2(p.x-ferry.pos.x,p.z-ferry.pos.z),0,0,0,0];
      return [ferry.pos.x< -59?1:32,0,0,-Math.PI/2,0,0,0,0];
    }
    if(s.vehicle){
      if(s.vehicle.variant==='amphibian'&&!m.scenario.goals[0].done){
        const v=s.vehicle;
        const heading=Math.atan2(v.pos.x+200,v.pos.z-280);
        return [1,0,0,heading,0,Math.sin(v.yaw-heading),0,0];
      }
      // Take supplies beyond the first friendly line before dismounting.
      const arrived=supplyStart&&s.vehicle.type==='truck'
        ?dist(supplyStart,s.vehicle.pos)>=120||tick>450:tick>115;
      const leave=s.vehicle.delivered||!s.vehicle.railLength&&arrived;
      return [leave?0:1,leave?2048:0,0,s.yaw,0,0,0,0];
    }
    const truck=s.cls==='crewman'&&m.scenario?.recoveries.get(s.team);
    if(truck&&dist(p,truck.pos)<truck.spec.hz+2.5){
      const slot=s.slots.findIndex(a=>a.def.kind==='repair');
      assert.ok(slot>=0);
      return [0,s.cur===slot?0:1<<(20+slot),s.cur===slot?1:0,s.yaw,0,0,0,0];
    }
    if(s.slot.def.kind==='repair')return [0,1<<20,0,s.yaw,0,0,0,0];
    const empty=s.slot.ammo===0&&s.slot.reserve===0;
    if(empty&&s.cur===0&&s.slots[1]?.ammo)return [0,1<<21,0,s.yaw,0,0,0,0];
    const enemy=m.teams[1-s.team].filter(e=>e.state==='alive'&&!e.vehicle)
      .sort((a,b)=>p.distanceToSquared(a.pos)-p.distanceToSquared(b.pos));
    for(const e of enemy){
      const x=e.pos.x+e.leanX-p.x,z=e.pos.z+e.leanZ-p.z;
      const d=Math.hypot(x,z),y=e.pos.y+e.eye*.92-p.y-s.eye;
      if(d>95||empty)break;
      const l=Math.hypot(d,y);
      if(l<.5||m.col.raycast(p.x,p.y+s.eye,p.z,x/l,y/l,z/l,l-.35,{}))continue;
      // Terrain and parked vehicles also block a shot. Don't stop the
      // entire advance to fire at an opponent behind a ridge.
      if(chain&&m.trace(s.team,p.x,p.y+s.eye,p.z,x/l,y/l,z/l,l+.5,null,s).soldier!==e)continue;
      const shot=tick%3;
      return [0,0,shot===1?7:shot===2?3:2,Math.atan2(-x,-z),Math.atan2(y,d),0,0,0];
    }
    const needed=m.opts.scenario?.goals.find((g,j)=>g.obj&&!g.optional&&!m.scenario.goals[j].done);
    const active=m.battle.mode==='invasion'&&m.objectives.find(o=>o.owner!==s.team&&m.mode.canCapture(m,o,s.team));
    // Once the majority is secured, cover the last friendly banner
    // while the other seat pushes up the revealed route.
    const held=m.battle.mode==='raas'&&i===1&&m.objectives.filter(o=>o.owner===s.team);
    const defend=held&&held.length>m.objectives.length/2&&held.find(o=>m.mode.canCapture(m,o,1-s.team));
    const obj=defend||active||(needed?m.objectives.find(o=>o.def.id===needed.obj):
      m.objectives.find(o=>o.owner!==s.team&&m.mode.canCapture(m,o,s.team))??m.objectives[0]);
    const gate=obj&&m.curtains.blocking(p.x,obj.def.x);
    const wall=m.curtains.near(p.x,p.y,p.z);
    if(wall&&gate)return [2048,0,0,Math.atan2(p.x-wall.x,p.z-wall.z),0,0,0,0];
    const target=truck?.pos??gate??obj?.def??enemy[0]?.pos??p;
    if(gate&&dist(p,gate)<16)return [1,0,0,Math.atan2(p.x-gate.x,p.z-gate.z),0,0,0,0];
    if(goal!==target||!path.length||tick%60===0){
      goal=target;path=m.nav.findPath(p.x,p.z,target.x,target.z);
    }
    while(path.length>2&&Math.hypot(path[0]-p.x,path[1]-p.z)<1.65)path.splice(0,2);
    const checkin=m.opts.scenario?.goals.some(g=>g.kind==='checkin');
    const yaw=(checkin||chain)&&stuck>=2?Math.atan2(p.x-target.x,p.z-target.z)+Math.sin(tick*.03+i)*1.1:
      Math.atan2(p.x-(path[0]??target.x),p.z-(path[1]??target.z));
    if(tick%20===0){
      stuck=dist(last,p)<.7?stuck+1:0;last.copy(p);
    }
    const walk=dist(p,target)>(truck||gate?1:obj?obj.def.r*(needed?.kind==='checkin' ? .3 : .68):2);
    const edge=stuck&&tick%20===0?32:0;
    return [walk?17:0,edge,0,yaw,0,walk&&stuck?Math.sin((i+1)*tick*.09):0,0,0];
  };
}

export function combat(id,field=0,seed=543,controller=reader){
  const random=Math.random;
  let state=seed;
  Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  try{return play(id,field,seed,controller);}finally{Math.random=random;}
}
function play(id,field,seed,controller){
  const run={...freshBell(),id,field,stage:'battle'};
  const op={...bellMission(run),seed};
  const seats=[0,1].map(i=>({id:'p'+i,ws:true,last:0,dx:0,dz:0,action:false,aid:0,setup:{cls:'rifleman',squad:i}}));
  const room=new Room();room.op=op;room.phase='play';room.mode='front';
  if(id==='13')seats[0].setup.cls='crewman';
  const sim=battlefield(seats,true,op),m=sim.match;
  try{
    const actors=m.teams[op.side].slice(0,2);
    assert.equal(actors.length,2);
    assert.ok(actors.every(s=>s.isPlayer));
    if(process.env.DEBUG_BELL)console.log(m.opts.scenario?.goals,m.objectives.map(o=>[o.def.id,o.def.x,o.def.z]),actors.map(s=>s.vehicle?.variant));
    const controls=actors.map((s,i)=>controller(m,s,i,id));
    let sailedTogether=false;
    let tick=0;
    for(;tick<30*Number(process.env.BELL_LIMIT??900)&&!sim.over;tick++){
      room.tick=tick;
      for(const [i,p] of seats.entries()){
        room.input(p,{controls:controls[i](tick)});
        assert.ok(p.controls&&p.last===tick,'Seat '+i+' rejected input on tick '+tick);
      }
      sim.step(tick+1);
      if(actors[0].vehicle?.freighter&&actors[0].vehicle===actors[1].vehicle&&actors[0].vehicle.speed>1)sailedTogether=true;
      if(process.env.DEBUG_BELL&&tick%900===0)console.log(id,tick,m.objectives.map(o=>o.owner).join(''),actors.map(s=>[s.state,Math.round(s.pos.x),Math.round(s.pos.z),s.kills,s.vehicle?.type]),m.scenario?.goals.map(g=>Math.round(g.progress*100)));
    }
    // Match squad.mjs and solo StoryRun. Team score alone cannot extract cargo.
    const won=sim.over&&(m.frontier?m.frontier.extracted&&m.frontier.personal>0:sim.winner===op.side);
    const result={id,field,seed,tick,won,sailedTogether,reason:m.endReason,kills:actors.map(s=>s.kills),tickets:m.tickets.map(Math.round),
      progress:m.scenario?.goals.map(g=>Math.round(g.progress*100)),
      huntDamage:m.hunt&&actors.map(s=>Math.round(m.hunt.damageByHunter.get(s)??0)),
      huntSites:m.hunt?.mountain?.completed,harvested:m.hunt?.harvested,
      banked:m.frontier&&actors.map(s=>m.frontier.bankedBy.get(s)??0),extracted:m.frontier?.extracted};
    if(won)assert.equal(afterField(run,true,true).field,field+1);
    return result;
  }finally{sim.dispose();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)for(const spec of process.argv.slice(2)){
  const [id,field='0',seed='543']=spec.split(':');
  console.log(JSON.stringify(combat(id,+field,+seed)));
}
