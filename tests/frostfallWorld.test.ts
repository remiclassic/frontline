import {expect,it} from 'vitest';
import {LOD,Mesh,OrthographicCamera,PerspectiveCamera} from 'three/webgpu';
import {world} from './harness';
import {FROSTFALL,frostBridges,frostBuildings,frostEntries,frostExits,frostSites,frostWalks,
  frostMetro,frostHollowMetro} from '../src/world/Frostfall';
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
  expect(frostSites).toHaveLength(46);
  expect(frostSites.slice(24,26).map(s=>s.id)).toEqual(['tram','substation']);
  expect(frostSites.slice(26).every(s=>s.id.startsWith('hs-'))).toBe(true);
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

it('retains a continuous walkable surface across each rooftop link',()=>{
  expect(frostBridges.filter(({a,b})=>a.z< -100 && b.z> -100)).toHaveLength(4);
  for(const {a,b,z,across} of frostBridges){
    const p={x:a.x,y:8+4*a.levels,z:a.z};
    if(across){
      walk(p,a.x,z);
      walk(p,b.x,z);
    }
    walk(p,b.x,b.z);
    expect(p.y).toBeCloseTo(8+4*b.levels);
  }
});

it('routes both ways through elevated apartment doors and reacquires a target on the span',()=>{
  const rooms=builder.dyn.indoor;
  expect(frostWalks).toHaveLength(6);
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

it('connects every start to ramps, entrances and exits on the outdoor grid',()=>{
  const goals=[...frostExits.filter(e=>e.y===8),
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
