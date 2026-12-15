import {expect,it} from 'vitest';
import {LOD,Mesh,OrthographicCamera,PerspectiveCamera} from 'three/webgpu';
import {run,seed,world} from './harness';
import {Match} from '../src/sim/Match';
import {frostBattle} from '../src/sim/Frostfall';
import {moveFrostParty,rideRail} from '../src/sim/FrostRail';
import {viaRamp} from '../src/sim/FrostRoute';
import {FROSTFALL,frostBridges,frostBuildings,frostEntries,frostExits,frostSites,frostWalks,frostGarage,frostGarageLift,frostGarageRamp,
  frostMetro,frostHollowMetro,frostRailStops,frostUndercroft,frostResearch,frostPower,frostVaultLift} from '../src/world/Frostfall';
import {MAPS} from '../src/world/maps';

const start=performance.now();
const w=world(FROSTFALL.id,FROSTFALL);
const built=performance.now()-start;
const {builder,col,nav,terrain}=w;

type Point={x:number;y:number;z:number};
function walk(p:Point,x:number,z:number){
  const n=Math.max(1,Math.ceil(Math.hypot(p.x-x,p.z-z)/.17));
  for(let i=0;i<n*2;i++){
    const d=Math.hypot(x-p.x,z-p.z);
    if(d<1e-5)break;
    const k=Math.min(1,.17/d);
    p.x+=k*(x-p.x);p.z+=k*(z-p.z);
    col.resolveCharacter(p,.4,p.y,1.85);
    const h=Math.max(terrain.heightAt(p.x,p.z),col.groundTop(p.x,p.z,p.y));
    if(Math.abs(h-p.y)>.45)throw new Error(JSON.stringify({p,h,to:[x,z]}));
    p.y=h;
  }
  if(Math.hypot(x-p.x,z-p.z)>.01)throw new Error('Blocked '+JSON.stringify({p,to:[x,z]}));
}

it('routes through both entrances, climbs every stair and returns, including the roofs',()=>{
  expect(MAPS[FROSTFALL.id]).toBeUndefined();
  expect(frostBuildings.filter(b=>b.z< -100)).toHaveLength(18);
  expect(frostSites).toHaveLength(52);
  expect(frostSites.slice(24,26).map(s=>s.id)).toEqual(['tram','substation']);
  expect(frostSites.slice(26,46).every(s=>s.id.startsWith('hs-'))).toBe(true);
  expect(frostSites.slice(46).every(s=>s.id.startsWith('fm-'))).toBe(true);
  expect(new Set(frostSites.map(s=>s.id)).size).toBe(frostSites.length);
  const indoors=builder.dyn.indoor;
  for(const b of frostBuildings){
    const cache=frostSites.find(s=>s.id===b.id)!;
    const p={x:b.x,z:b.z+b.d/2+5,y:8};
    const roof={x:b.x,z:b.z,y:8+4*b.levels};
    const route=indoors.route(p,roof,roof.y,0)!;
    expect(route?.stops.length,b.name).toBe(2+4*b.levels);
    for(const step of route.stops){
      walk(p,step.x,step.z);
      expect(p.y,b.name).toBeCloseTo(8+4*step.level);
      if(step.level===b.floor && step.x===cache.x){
        walk(p,cache.x,cache.z);
        walk(p,step.x,step.z);
      }
    }
    walk(p,roof.x,roof.z);
    expect(p.y).toBeCloseTo(roof.y);
    const north={x:b.x,z:b.z-b.d/2-6};
    const reverse=indoors.route(p,north,8,10)!;
    for(const step of reverse.stops)walk(p,step.x,step.z);
    walk(p,north.x,north.z);
    expect(p.y).toBe(8);
  }
});

it('routes directly over every rooftop link in either direction',()=>{
  expect(frostBridges.filter(({a,b})=>a.z< -100 && b.z> -100)).toHaveLength(4);
  for(const {a,b,x,z} of frostBridges){
    const rooms=builder.dyn.indoor;
    for(const [from,to] of [[a,b],[b,a]]){
      const p={x:from.x,y:8+4*from.levels,z:from.z};
      const route=rooms.route(p,to,p.y,0)!;
      expect(route?.stops.map(q=>q.level),from.name).toEqual([from.levels,to.levels]);
      for(const step of route.stops)walk(p,step.x,step.z);
      walk(p,to.x,to.z);
      expect(p.y).toBeCloseTo(8+4*to.levels);
      const half=rooms.route(p,{x,z},p.y,0)!;
      for(const step of half.stops)walk(p,step.x,step.z);
      walk(p,x,z);
      expect(rooms.at(x,z,p.y)?.link?.level).toBe(to.levels);
    }
  }
});

it('routes both ways through elevated apartment doors and reacquires a target on the span',()=>{
  const rooms=builder.dyn.indoor;
  expect(frostWalks).toHaveLength(8);
  for(const {a,b,x,y,z,floor} of frostWalks){
    for(const [first,last] of [[a,b],[b,a]]){
      const p={x,z:first.z,y};
      const route=rooms.route(p,last,y,0)!;
      expect(route.stops.map(q=>q.level)).toEqual([floor,floor]);
      for(const stop of route.stops)walk(p,stop.x,stop.z);
      walk(p,x,last.z);
      expect(p.y).toBeCloseTo(y);
      const span=rooms.route(p,{x,z},y,0)!;
      for(const stop of span.stops)walk(p,stop.x,stop.z);
      walk(p,x,z);
      expect(p.y).toBeCloseTo(y);
      expect(rooms.at(x,z,8)).toBeUndefined();
      const descend=rooms.route(p,first,8,0)!;
      for(const stop of descend.stops)walk(p,stop.x,stop.z);
      walk(p,x,first.z);
      expect(p.y).toBeCloseTo(8);
    }
  }
});

it('walks through both metro lines in either direction under crossable streets',()=>{
  for(const s of [-1,1]){
    const p={x:0,z:s>0?87:-237,y:8};
    for(const q of [...frostSites.filter(site=>site.kind==='metro'),frostExits[2]].sort((a,b)=>s*(b.z-a.z))){
      walk(p,q.x,q.z);
      expect(p.y).toBe(q.y);
      expect(col.ceiling(p.x,p.z,.4,p.y+1,18)).toBeCloseTo(7.48);
      const street={x:s*10,z:q.z,y:8};
      walk(street,-s*10,q.z);
      expect(street.y).toBe(8);
    }
    walk(p,0,s>0?-237:87);
    expect(p.y).toBe(8);
  }
});

it('walks between every station, entrance hall, breaker, hidden basement and shelter without surfacing',()=>{
  const below=[...frostSites.filter(s=>s.kind==='metro'),...frostRailStops,frostExits[2],
    frostUndercroft,frostResearch,frostPower,frostVaultLift[1]];
  for(const start of below)for(const end of below){
    if(start===end)continue;
    const p={...start};
    const path=builder.dyn.indoor.route(p,end,end.y,0)?.stops??[];
    for(const next of [...path,end]){
      walk(p,next.x,next.z);
      expect(p.y,start.name+' to '+end.name).toBeCloseTo(3);
      expect(col.ceiling(p.x,p.z,.4,4,5.2)).toBe(5.2);
    }
  }
  for(const x of [-9,9]){
    const p={x,y:3,z:-203};
    walk(p,x,53);
    expect(p.y).toBeCloseTo(3);
    expect(builder.dyn.indoor.at(x,-95,8)).toBeUndefined();
    expect(builder.dyn.indoor.at(x,-95,3)?.passage).toBeDefined();
    expect(col.groundTop(x,-95,8)).toBeCloseTo(8);
  }
});

it('opens all five viaduct gates into the Frozen Mile and reaches the garage by its freight ramp',()=>{
  for(const z of [-100,-50,0,50,100]){
    const p={x:-167,y:8,z};
    walk(p,-272,z);
    expect(p.y).toBeCloseTo(8);
  }
  for(const x of [-200,-244]){
    const p={x,y:8,z:102};
    walk(p,x,-102);
    expect(p.y).toBeCloseTo(8);
  }
  const p={...frostGarageRamp,z:96};
  const route=builder.dyn.indoor.route(p,frostGarageLift[1],3,0)!;
  for(const q of [...route.stops,frostGarageLift[1]])walk(p,q.x,q.z);
  expect(p.y).toBeCloseTo(3);
  const back=builder.dyn.indoor.route(p,frostGarage,3,0)!;
  for(const q of [...back.stops,frostGarage])walk(p,q.x,q.z);
  expect(p.y).toBeCloseTo(3);
  walk(p,p.x,93);
  expect(p.y).toBeCloseTo(8);
});

it('keeps the compass pointing through each passage while a traveller turns',()=>{
  const old=frostSites.find(s=>s.id==='substation')!;
  const next=frostSites.find(s=>s.id==='hs-platform')!;
  for(const [from,to] of [[old,next],[next,old],[old,frostResearch],[frostResearch,frostUndercroft],
    [frostUndercroft,old],[frostRailStops[0],frostPower]]){
    const p={...from};
    for(let j=0;j<1400&&Math.hypot(p.x-to.x,p.z-to.z)>1;j++){
      const guide=viaRamp(p,to)??to,dx=guide.x-p.x,dz=guide.z-p.z;
      const s=.25/Math.hypot(dx,dz);
      walk(p,p.x+s*dx,p.z+s*dz);
    }
    expect(Math.hypot(p.x-to.x,p.z-to.z),from.name+' to '+to.name).toBeLessThanOrEqual(1);
  }
});

it('boards only from a platform and moves the squad together to clear train and lift landings',()=>{
  const saved=Math.random;
  seed(709);
  const m=new Match(terrain,col,nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:frostBattle(),frostfall:{entry:frostEntries[2],squad:true}},builder.vehicleSpawns,builder.dyn);
  try{
    expect(m.deployPlayer('hq')).toBe(true);
    const [south,north]=frostRailStops;
    m.player.pos.set(south.x,8,south.z);
    expect(rideRail(m,0)).toBe(false);
    for(const [i,s] of m.squad.entries())s.pos.set(south.x,3,south.z+i);
    const barrier=col.addBox(north.x,north.z,3,4,0,3,5);
    expect(rideRail(m,0)).toBe(false);
    expect(m.player.pos.z).toBe(south.z);
    col.remove(barrier);
    expect(rideRail(m,0)).toBe(true);
    expect(m.squad.every(s=>s.pos.y===3 && Math.abs(s.pos.z-north.z)<3)).toBe(true);
    expect(rideRail(m,1)).toBe(true);
    for(const q of [...frostVaultLift,...frostGarageLift]){
      expect(moveFrostParty(m,q)).toBe(true);
      for(const s of m.squad){
        expect(s.pos.y).toBe(q.y);
        expect(col.resolveCircle({...s.pos},.4,s.pos.y,1.85)).toBe(false);
      }
    }
  }finally{
    m.disposeBattleObjects();
    Math.random=saved;
  }
});

it('connects every start to ramps, entrances and exits on the outdoor grid',()=>{
  const goals=[...frostExits.filter(e=>e.y===8),{x:frostGarageRamp.x,z:frostGarageRamp.z+3.5},
    ...[...frostMetro,...frostHollowMetro].map(({x,z},i)=>({x,z:z+(i%2?-2:2)})),
    ...frostBuildings.flatMap(b=>[-1,1].map(s=>({x:b.x,z:b.z+s*(b.d/2+3.5)})))];
  for(const entry of frostEntries)for(const q of goals) {
    const path=nav.walkingRoute(entry.x,entry.z,q.x,q.z);
    expect(path.length).toBeGreaterThan(0);
    expect(nav.isBlocked(q.x,q.z),JSON.stringify(q)).toBe(false);
  }
  for(const q of [...frostEntries,...frostExits,...frostSites]){
    expect(col.resolveCircle({...q},.54,q.y,1.85)).toBe(false);
    expect(Math.max(terrain.heightAt(q.x,q.z),col.groundTop(q.x,q.z,q.y))).toBeCloseTo(q.y);
  }
});

it('keeps all deployment approaches and both convoy routes free of obstructions',()=>{
  for(const q of frostEntries){
    const p={...q};
    walk(p,p.x,q.z>0?85.5:-104.5);
    expect(p.y).toBeCloseTo(8);
  }
  for(const z of [100,-250])for(let x=100;x<=165;x+=.25)
    expect(col.resolveCircle({x,z},1.8,8,3)).toBe(false);
});

it('streams nearby details without changing collision or rerolling rooms',()=>{
  const rooms=builder.scenery.children.filter(o=>o instanceof LOD && o.name.startsWith('Interior'));
  expect(rooms).toHaveLength(frostBuildings.length);
  const room=rooms[0],cam=new PerspectiveCamera();
  const before=col.count;
  cam.position.copy(room.position);
  room.update(cam);
  expect(room.children).toHaveLength(1);
  const first=(room.children[0] as Mesh).geometry.attributes.position;
  room.update(new OrthographicCamera());
  expect(room.children).toHaveLength(1);
  cam.position.x+=88;
  room.update(cam);
  expect(room.children).toHaveLength(0);
  cam.position.copy(room.position);
  room.update(cam);
  expect((room.children[0] as Mesh).geometry.attributes.position.array).toEqual(first.array);
  expect(col.count).toBe(before);
  const chunks=builder.scenery.children.filter(o=>o instanceof Mesh && !!o.geometry.userData.ranges);
  const vertices=chunks.reduce((sum,o)=>sum+(o as Mesh).geometry.attributes.position.count,0);
  console.info({buildMs:Math.round(built),colliders:col.count,lodBatches:chunks.length,vertices});
});

it('keeps an escort on the upper deck as the leader moves across and beyond a bridge',()=>{
  const saved=Math.random;
  seed(704);
  const m=new Match(terrain,col,nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:frostBattle(),frostfall:{entry:frostEntries[2],squad:true}},builder.vehicleSpawns,builder.dyn);
  try{
    expect(m.deployPlayer('hq')).toBe(true);
    m.update(.05);
    const mate=m.squad[1],leader=m.player;
    for(const actor of m.soldiers)if(actor!==mate&&actor!==leader){m.kill(actor);actor.respawnT=Infinity;}
    for(const beast of m.frostfall!.wild.beasts)beast.hp=0;
    const walk=frostWalks.find(q=>q.a.id==='hs-exchange')!;
    const roof=frostBridges.find(q=>q.a.id==='hs-salt')!;
    for(const {a,b,x,y,z} of [walk,{...roof,y:8+4*roof.a.levels}]){
      mate.pos.set(a.x,y,a.z);
      leader.pos.set(x,y,z);
      run(m,4);
      leader.pos.set(b.x,y,b.z);
      for(let t=0;t<36;t++){
        run(m,.5);
        expect(mate.pos.y).toBeCloseTo(y);
      }
      expect(mate.dist2(leader)).toBeLessThan(4**2);
    }
  }finally{
    m.disposeBattleObjects();
    Math.random=saved;
  }
});
