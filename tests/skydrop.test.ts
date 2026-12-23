import { expect, test } from 'vitest';
import { Mesh, Raycaster, Vector3 } from 'three/webgpu';
import { worldMat } from '../src/render/Look';
import { fieldBattle } from '../src/core/Battlefields';
import { AIBrain } from '../src/sim/AI';
import { MAP_HALF } from '../src/world/Layout';
import { ATLAS_MAP_IDS, BATTLE_MAP_IDS, MAPS, SKYFALL_MAP_IDS } from '../src/world/maps';
import type { RayHit } from '../src/world/Colliders';
import { cleanup, match, run, sane, seed, world } from './harness';

test.each([
  ['rimeworks',54.32,33.71,11],     // snow roof
  ['rimeworks',8.24,-13.72,3.6],    // deck plate
  ['rimeworks',25.15,-13.74,.3],    // first tread
  ['bellgarden',22.41,.38,3.48],    // bronze wall cap
  ['sunspire',26.03,16.29,8.81],    // tiled eave
] as const)('%s keeps the top finish clear of its backing at (%s, %s)',(id,x,z,h)=>{
  const {builder,terrain}=world(id);
  const meshes=builder.scenery.children.filter(m=>m instanceof Mesh && m.material===worldMat);
  const ray=new Raycaster(new Vector3(x,100,z),new Vector3(0,-1,0));
  const hits=ray.intersectObjects(meshes,false);
  expect(hits.length).toBeGreaterThan(1);
  expect(hits[0].point.y-terrain.heightAt(0,0)).toBeCloseTo(h,1);
  // A one-centimetre gap can resolve to one depth value from the airship.
  expect(hits[1].distance-hits[0].distance).toBeGreaterThan(.06);
});

test.each(SKYFALL_MAP_IDS)('%s splits a four-player drop across covered approaches',id=>{
  const w=world(id);
  seed(41);
  const m=match(w,fieldBattle(id));
  try {
    const riders=m.drop!.riders;
    expect(riders).toHaveLength(8);
    for(const team of [0,1]) {
      const points=riders.filter(r=>r.team===team).map(r=>r.target);
      expect(points.filter(p=>Math.abs(p.z)<8)).toHaveLength(2);
      expect(points.some(p=>p.z<=-14)).toBe(true);
      expect(points.some(p=>p.z>=14)).toBe(true);
      for(const p of points){
        expect(w.nav.isBlocked(p.x,p.z)).toBe(false);
        expect(w.nav.walkingRoute(p.x,p.z,0,0).length).toBeGreaterThan(0);
      }
    }
    // At standing eye level no default touchdown spot sees a rival's.
    const hit:RayHit={t:0,nx:0,ny:0,nz:0,mat:0};
    for(const west of riders.filter(r=>!r.team))for(const east of riders.filter(r=>r.team)){
      const p=west.target, v=east.target.clone().sub(p), d=v.length();
      v.normalize();
      expect(w.col.raycast(p.x,p.y+1.56,p.z,v.x,v.y,v.z,d,hit),west.slot+' to '+east.slot).toBe(true);
    }
    expect(w.builder.flags).toHaveLength(1);
    expect(m.vehicles).toHaveLength(0);
  } finally {cleanup(w,m);}
});

test('Sunspire toll doors open a walkable passage and close across it',()=>{
  const {builder,col,terrain}=world('sunspire');
  expect(builder.dyn.doors).toHaveLength(2);
  for(const door of builder.dyn.doors){
    const {open,x,z}=door, y=terrain.heightAt(x,z);
    try {
      builder.dyn.setDoor(col,door,false);
      expect(col.resolveCircle({x,z},.4,y,1.8,.4)).toBeTruthy();
      builder.dyn.setDoor(col,door,true);
      for(let dx=-6;dx<=6;dx+=.2)expect(col.resolveCircle({x:x+dx,z},.4,y,1.8,.4)).toBeFalsy();
    } finally {builder.dyn.setDoor(col,door,open);}
  }
});

test('Rimeworks catwalk can be crossed above and below the deck',()=>{
  const {col,terrain}=world('rimeworks');
  const y=terrain.heightAt(0,0);
  for(const side of [-1,1]){
    let feet=y;
    for(let i=0;i<=270;i++){
      const x=side*(27-i/10), z=-14;
      expect(col.resolveCircle({x,z},.4,feet,1.8,.45)).toBeFalsy();
      feet=Math.max(y,col.groundTop(x,z,feet));
    }
    expect(feet).toBeCloseTo(y+3.6);
    for(let z=-17;z<=-11;z+=.1)expect(col.resolveCircle({x:side*10,z},.4,y,1.8,.45)).toBeFalsy();
  }
});

// Keep all legacy drop checks. The atlas includes submerged, cavern and ship
// expeditions with no drop mode. Exercise their advertised launch rules instead.
const dropFields=BATTLE_MAP_IDS.filter(id=>!ATLAS_MAP_IDS.includes(id)||MAPS[id].modes.includes('skyfall'));
test.each(ATLAS_MAP_IDS.filter(id=>!dropFields.includes(id)))('Atlas deploys the featured activity on %s',id=>{
  const w=world(id);
  seed(321);
  const b=fieldBattle(id);
  const m=match(w,b);
  try{
    expect(b.mode).toBe(w.def.modes[0]);
    expect(m.drop).toBeFalsy();
    m.spawn(m.player,'hq');
    run(m,1);
    expect(m.player.state).toBe('alive');
    expect(sane(m)).toBe('');
    expect(m.over).toBe(false);
  }finally{cleanup(w,m);}
},60000);

test.each(dropFields)('Skyfall clears roofs, water and terrain with twelve per side on %s', id=>{
  const w=world(id);
  seed(321);
  const m=match(w,{mode:'skyfall',teamSize:12,vehicles:false,events:false});
  const d=m.drop!;
  try {
    m.spawn(m.player,'hq');
    d.launch();
    let closest=Infinity, n=0;
    const goal=m.objectives[0].def;
    while(d.active && n++<265) {
      d.steer(1,0,d.yaw(0));
      m.update(.05);
      for (const s of m.soldiers) {
        const {x,y,z}=s.pos;
        if (w.col.resolveCircle({x,z},.42,y,1.8,0)) throw new Error('collision '+s.id+' at '+x+' '+y+' '+z);
        if (y<w.terrain.heightAt(x,z)-.01) throw new Error('below ground '+s.id);
      }
    }
    expect(d.phase).toBe('landed');
    expect(m.time).toBe(0);
    expect(d.riders).toHaveLength(24);
    expect(d.riders.every(r=>r.landed && !r.s.airborne && r.canopy===0)).toBe(true);
    let far=0;
    for (const s of m.soldiers) {
      const {x,y,z}=s.pos;
      far=Math.max(far,Math.hypot(x-goal.x,z-goal.z));
      expect(y).toBeGreaterThan(.15);
      expect(y).toBeCloseTo(w.terrain.heightAt(x,z));
      expect(w.nav.isBlocked(x,z)).toBe(false);
      expect(w.nav.walkingRoute(x,z,goal.x,goal.z).length).toBeGreaterThan(0);
      expect(Math.max(Math.abs(x),Math.abs(z))).toBeLessThan(MAP_HALF-1);
      for(const q of m.soldiers) if(q!==s) closest=Math.min(closest,Math.sqrt(s.dist2(q)));
    }
    expect(closest).toBeGreaterThan(3);
    expect(far).toBeLessThan(75);
  } finally {cleanup(w,m);}
});

test.each([0,1])('Skyfall team %i can board, jump early, bank and return on foot', team=>{
  const w=world('valley');
  seed(17);
  const m=match(w,fieldBattle('valley','skyfall'),{team}), d=m.drop!;
  try {
    const tickets=m.tickets.slice();
    run(m,8);
    expect(d.phase).toBe('waiting');
    expect(m.time).toBe(0);
    expect(m.deployPlayer('hq')).toBe(true);
    run(m,.5);
    expect(d.phase).toBe('aboard');
    expect(d.ships).toHaveLength(2);
    expect(d.riders).toHaveLength(8);
    expect(m.vehicles).toHaveLength(0);
    for (const r of d.riders) {
      expect(r.s.state).toBe('alive');
      expect(r.s.spawnCount).toBe(1);
      expect(r.s.pos.y).toBe(d.ships[r.team].pos.y);
      expect(r.s.pos.distanceTo(d.ships[r.team].pos)).toBeLessThan(5);
    }
    const start=d.player.target.clone();
    expect(d.jump()).toBe(true);
    expect(d.jump()).toBe(false);
    d.steer(-1,0,d.yaw(team));
    run(m,2);
    expect(d.player.canopy).toBe(1);
    expect(d.player.bank).toBeGreaterThan(.1);
    expect(d.player.target.distanceTo(start)).toBeGreaterThan(5);
    d.steer(0,0,d.yaw(team));
    run(m,6.5);
    expect(d.active).toBe(false);
    expect(d.player.landed).toBe(true);
    expect(m.player.pos.distanceTo(d.player.target)).toBeLessThan(.01);
    expect(m.tickets).toEqual(tickets);
    const base=d.base(team);
    const candidate=d.spawn(m.player);
    expect(d.spawn(m.player)).toEqual(candidate);
    const obstacle=w.col.addBox(candidate.x,candidate.z,2,2,0,candidate.y,candidate.y+5);
    m.player.state='dead';
    try {
      expect(m.deployPlayer('hq')).toBe(true);
      expect(m.player.pos.distanceTo(candidate)).toBeGreaterThan(2);
      expect(m.player.pos.distanceTo(base)).toBeLessThan(32);
      expect(m.player.spawnCount).toBe(2);
      expect(d.phase).toBe('landed');
      expect(m.tickets[team]).toBeLessThan(tickets[team]);
    } finally {w.col.remove(obstacle);}
  } finally {cleanup(w,m);}
});

test.each(['valley','ravenspike','blackhammer',...SKYFALL_MAP_IDS])('Skyfall bot squads deploy and contest the objective on %s', id=>{
  const w=world(id);
  seed(88);
  const m=match(w,fieldBattle(id,'skyfall'));
  try {
    m.player.isPlayer=false;
    m.player.ai=new AIBrain();
    let caps=0;
    m.ev.on('capture',()=>{caps++;});
    run(m,135);
    expect(sane(m)).toBe('');
    expect(m.drop?.active).toBe(false);
    expect(m.time).toBeGreaterThan(15);
    expect(m.objectives).toHaveLength(1);
    for(const team of m.teams) expect(team.some(s=>s.kills>0)).toBe(true);
    expect(caps).toBeGreaterThan(0);
    expect(m.soldiers.some(s=>s.spawnCount>1)).toBe(true);
  } finally { cleanup(w,m); }
});
