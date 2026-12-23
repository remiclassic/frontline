import { EditorDoc } from '../src/editor/EditorData';
import { normalizeMap } from '../src/world/MapStore';
import { MAPS } from '../src/world/maps';
import { companions } from '../src/core/Companions';
import { NavGrid } from '../src/world/NavGrid';
import {test, expect} from 'vitest';
import {world, match, seed, run} from './harness';
import {BRIDGE, riverX} from '../src/world/Layout';

test('diving holds depth between strokes and stops at the bed and surface', () => {
  const m = match(world('valley')), p = m.player;
  m.spawn(p,'hq');
  for (let z=-180; z<180; z+=5) {
    p.pos.set(riverX(z),-1.14,z);
    const bed=m.groundAt(p.pos.x,z,p.pos.y);
    if (bed > -3) continue;
    m.infantryFloor(p);
    expect(p.swimming).toBe(true);
    p.pos.y=m.infantryFloor(p,-1);
    expect(p.pos.y).toBeCloseTo(-2.14);
    expect(m.infantryFloor(p)).toBeCloseTo(p.pos.y);
    p.pos.y=m.infantryFloor(p,-10);
    expect(p.pos.y).toBeCloseTo(bed);
    expect(m.infantryFloor(p,10)).toBeCloseTo(-1.14);
    return;
  }
  throw Error('No diveable river channel');
});

test('river crossing floats infantry while a bridge supports dry feet', () => {
  const m = match(world('valley')), p = m.player;
  m.spawn(p,'hq');
  let found = false;
  for (let z=-200; z<200; z+=5) {
    p.pos.set(riverX(z),-1.14,z);
    const floor = m.infantryFloor(p);
    if (p.swimming) { expect(floor).toBeCloseTo(-1.14); found = true; break; }
  }
  expect(found).toBe(true);
  p.pos.set(BRIDGE.x,3,BRIDGE.z);
  expect(m.infantryFloor(p)).toBeGreaterThan(-1);
  expect(p.swimming).toBe(false);
});

test('pack sharing, dropping and pickup conserve supplies', () => {
  const m = match(world('valley')), p = m.player, t = m.teams[p.team].find(q=>q!==p)!;
  m.spawn(p,'hq'); m.spawn(t,'hq'); t.pos.copy(p.pos); t.bandages--;
  m.transfer(p,'bandage','share');
  expect(t.bandages).toBe(t.maxBandages);
  expect(p.bandages).toBe(p.maxBandages-1);
  m.transfer(p,'bandage','drop');
  m.update(0.05);
  expect(p.bandages).toBe(p.maxBandages-2);
  m.transfer(p,'bandage','take'); m.transfer(p,'bandage','take');
  expect(p.bandages).toBe(p.maxBandages-1);
});
test('carry to medical transport keeps driver free and releases the patient on exit', () => {
  const m = match(world('valley'),{}, {training:true}), p = m.player;
  const v = m.vehicles.find(q=>q.spec.heal && q.team===p.team)!;
  const t = m.teams[p.team].find(q=>q!==p)!;
  m.spawn(p,'hq'); m.spawn(t,'hq'); p.pos.copy(v.pos); t.pos.copy(v.pos);
  t.state = 'down'; t.downT = 20;
  expect(m.startDrag(p,t)).toBe(true);
  p.carrying = true; m.update(0.05);
  expect(t.pos.y).toBeGreaterThan(p.pos.y + 1);
  expect(m.loadCasualty(p,v)).toBe(true);
  expect(t.seat).toBeGreaterThan(0); expect(v.driver).toBeNull();
  expect(p.dragging).toBeNull(); expect(t.draggedBy).toBeNull();
  for (let i=0;i<120;i++) m.update(0.05);
  expect(t.state).toBe('alive');
  if (t.vehicle) m.exitVehicle(t);
  expect(v.seats).not.toContain(t);
});
test('localized vehicle clearance agrees with a fresh bake through a live edit', () => {
  const w=world('valley'), m=match(w), nav=m.nav;
  const y=(x:number,z:number)=>m.terrain.heightAt(x,z);
  const x=22,z=30;
  const c=m.col.addBox(x,z,4,1,0.2,y(x,z),y(x,z)+4);
  const cells=nav.addDynamic(x,z,4,1,0.2);
  expect(nav.flush(m.col,y,2)).toBe(2);
  expect(nav.pending).toBeGreaterThan(0);
  m.update(0.05);
  expect(nav.vehicleBlocked(x,z)).toBe(true);
  m.col.remove(c); nav.removeDynamic(cells); m.update(0.05);
  expect(nav.pending).toBe(0);
  const sample=()=>Array.from({length:121},(_,i)=>nav.vehicleBlocked(x+(i%11-5)*4,z+(Math.floor(i/11)-5)*4));
  const edited=sample(); nav.bakeVehicleGrid(m.col.all,y);
  expect(edited).toEqual(sample());
});
test('section damage updates collision, persists for the round and resets',()=>{
  const w=world('valley'), m=match(w);
  const b=m.dyn.sections.find(q=>q.kind==='house')!, initial=b.col!;
  m.battle.destruction=false; m.damageSection(b);
  expect(b.col).toBe(initial);
  m.battle.destruction=true;
  for(let i=1;i<=3;i++) {
    m.damageSection(b); expect(b.stage).toBe(i);
    expect(m.col.all.includes(initial)).toBe(false);
  }
  expect(b.col).toBeNull();
  m.update(0.05);
  const next=match(w);
  expect(next.dyn.sections[b.id].stage).toBe(0);
  expect(b.col).toBeTruthy();
});

test('drivers can board and leave, fuel and controls reset on recovery', () => {
  const m=match(world('valley'),{fuel:true}), p=m.player;
  m.spawn(p,'hq');
  const v=m.vehicles.find(v=>v.type==='truck' && v.team===p.team)!;
  expect(m.enterVehicle(p,v)).toBe(true);
  expect(v.doorT).toBeGreaterThan(0);
  v.fuel=50; v.lights=true;
  m.update(0.05);
  expect(v.fuel).toBeGreaterThan(50);
  m.exitVehicle(p); v.reset();
  expect([v.lights,v.doorT,v.fuel]).toEqual([null,0,100]);
});

for (const transport of ['sidecar','airship','train','plane','recovery','amphibian'] as const) test(transport+' transport carries an AI passenger and drives', () => {
  const m=match(world('valley'),{transport}), p=m.player;
  const buddy=m.teams[p.team].find(s=>s!==p)!;
  m.spawn(p,'hq'); m.spawn(buddy,'hq');
  const v=m.vehicles.find(v=>v.variant===transport && v.team===p.team)!;
  expect(m.enterVehicle(p,v)).toBe(true);
  expect(m.enterVehicle(buddy,v)).toBe(true);
  const origin=v.pos.clone();
  for(let i=0;i<12;i++){ v.throttle=1; v.lift=1; m.update(0.05); }
  expect(v.pos.distanceTo(origin)).toBeGreaterThan(0.15);
  expect(v.seats.slice(1)).toContain(buddy);
  expect(v.passengers).toBeGreaterThanOrEqual(1);
  m.exitVehicle(buddy); m.exitVehicle(p);
  v.hp=1; m.repairVehicle(v,20,true);
  expect(v.hp).toBeGreaterThan(1);
  v.reset();
  expect(v.hp).toBe(v.spec.hp);
});

test('Otter floats in the channel, stays on the bridge, then drives on land', () => {
  const m=match(world('valley'),{transport:'amphibian'});
  const v=m.vehicles.find(v=>v.variant==='amphibian')!, start=v.pos.clone();
  const z=BRIDGE.z+45;
  v.pos.set(riverX(z),-0.54,z); m.update(0.05);
  expect(v.afloat).toBe(true);
  v.pos.set(BRIDGE.x,3,BRIDGE.z); m.update(0.05);
  expect(v.afloat).toBe(false);
  v.pos.copy(start); m.update(0.05);
  expect(v.afloat).toBe(false);
});

test('Bison tow repairs while parked, follows and disconnects on loss',()=>{
  const m=match(world('valley'),{transport:'recovery'}),p=m.player;
  m.spawn(p,'hq');
  const v=m.vehicles.find(v=>v.variant==='recovery' && v.team===p.team)!;
  const q=m.vehicles.find(t=>t.team===p.team && t.type==='truck')!;
  m.enterVehicle(p,v);
  q.pos.copy(v.pos); q.pos.x+=9; q.hp=100;
  m.toggleTow(v); expect(v.tow).toBe(q);
  for (let i=0;i<6;i++) m.update(0.05);
  expect(q.hp).toBeGreaterThan(104); expect(v.pos.distanceTo(q.pos)).toBeLessThan(9);
  q.alive=false; q.respawnT=10; m.update(0.05);
  expect(v.tow).toBeNull();
});

test('Swift assisted takeoff, glide and landing',()=>{
  const m=match(world('valley'),{transport:'plane'}), p=m.player;
  m.spawn(p,'hq');
  const v=m.vehicles.find(v=>v.variant==='plane' && v.team===p.team)!;
  m.enterVehicle(p,v); v.lift=1;
  for(let i=0;i<15;i++) m.update(0.05);
  expect(v.alt).toBeGreaterThan(4); expect(v.speed).toBeGreaterThan(4);
  v.lift=-1;
  for(let i=0;i<28;i++) m.update(0.05);
  expect(v.alt).toBeLessThan(1);
});

test('Express on compatible tracks only, awards a single shipment',()=>{
  expect(match(world('dust'),{transport:'train'}).vehicles.some(v=>v.railLength)).toBe(false);
  const m=match(world('valley'),{transport:'train'}),p=m.player;
  m.spawn(p,'hq');
  const v=m.vehicles.find(v=>v.team===p.team && v.railLength)!;
  m.enterVehicle(p,v); v.throttle=1; v.railDistance=v.railLength-0.001;
  const n=m.tickets[p.team];
  for(let i=0;i<5;i++) m.update(0.05);
  expect(v.delivered).toBe(true);
  expect(m.tickets[p.team]).toBe(n+5);
  expect(v.railDistance).toBe(v.railLength);
});

test('Cloudberry can hover and disembark on landing',()=>{
  const m=match(world('valley'),{transport:'airship'}),p=m.player;
  const v=m.vehicles.find(v=>v.team===p.team && v.variant==='airship')!;
  m.spawn(p,'hq'); m.enterVehicle(p,v);
  v.lift=1; for(let i=0;i<20;i++) m.update(0.05);
  const y=v.pos.y; v.lift=0; m.update(0.05);
  expect(v.alt).toBeGreaterThan(4); expect(v.pos.y).toBeCloseTo(y);
  v.lift=-1; for(let i=0;i<22;i++) m.update(0.05);
  expect(v.alt).toBeLessThan(1);
  m.exitVehicle(p); expect(p.vehicle).toBeNull();
});
test('trapped route stops on reachable side and recovers after removal',()=>{
  const nav=new NavGrid();
  const cut=nav.addDynamic(0,0,5,nav.half,0);
  const path=nav.findPath(-40,0,40,0);
  expect(path.at(-2)).toBeLessThan(0);
  nav.removeDynamic(cut);
  expect(nav.findPath(-40,0,40,0).at(-2)).toBe(40);
});
test('campaign roster survives damaged data, mission completion and loss',()=>{
  const data=new Map<string,string>();
  const store={getItem:(k:string)=>data.get(k)??'{bad',setItem:(k:string,v:string)=>{data.set(k,v)}};
  const m=match(world('valley'),{morale:true});
  companions(m,'demo',1,false,store);
  const q=m.squad.find(s=>s.companion)!;
  q.revives=2;
  const p=m.player;
  m.spawn(q,'hq'); m.spawn(p,'hq');
  q.morale=10; q.state='down'; m.revive(q,p);
  expect(q.morale).toBeGreaterThanOrEqual(60);
  companions(m,'demo',1,true,store);
  const next=match(world('valley'));
  companions(next,'demo',2,false,store);
  const ret=next.squad.find(s=>s.name===q.name)!;
  expect(ret.companion?.history).toEqual([1]);
  expect(ret.companion?.bond).toBe(5);
  expect(ret.companion?.rescues).toBe(2);
  expect(ret.companion?.missions).toBe(1);
  data.set('frontline.bonds.1.demo.0',JSON.stringify({bond:21,history:[1,2],rescues:-2}));
  companions(next,'demo',3,false,store);
  expect(ret.companion).toMatchObject({missions:2,rescues:0,banners:0,bond:21});
  expect(ret.ai?.trait).toBe(q.ai?.trait);
});
test('castle breach changes physical clearance and navigation, then resets',()=>{
  const def=structuredClone(MAPS.valley);
  def.id='forttest'; def.props.push({k:'gatehouse',x:-115,z:-50},{k:'bastion',x:-106,z:-50});
  const w=world(def.id,def), m=match(w);
  const b=m.dyn.sections.find(p=>p.kind==='gate')!;
  expect(b.col).toBeTruthy(); expect(m.nav.isBlocked(b.x,b.z)).toBe(true);
  m.damageSection(b,3);
  expect(b.col).toBeNull(); expect(m.nav.isBlocked(b.x,b.z)).toBe(false);
  match(w);
  expect(b.col).toBeTruthy(); expect(m.nav.isBlocked(b.x,b.z)).toBe(true);
});
test('siege locks later banners and opens the gate even with destruction off',()=>{
  const def=structuredClone(MAPS.valley);
  def.id='gate-test'; def.props.push({k:'gatehouse',x:-115,z:-50});
  const m=match(world(def.id,def),{mode:'siege',destruction:false});
  const gate=m.dyn.sections.find(p=>p.kind==='gate')!;
  m.damageSection(gate,3); expect(gate.stage).toBe(0);
  expect(m.mode.canCapture(m,m.objectives[m.chain[1]],0)).toBe(false);
  for(const idx of m.chain){
    const o=m.objectives[idx];
    expect(m.mode.canCapture(m,o,0)).toBe(true);
    o.owner=0; m.ev.emit('capture',{team:0,obj:o,prev:1});
    expect(gate.raised).toBe(true); expect(gate.col).toBeNull();
  }
  expect(m.mode.verdict(m)?.winner).toBe(0);
});
test('bots finish a timed Oakheart siege without player input',()=>{
  const w=world('oakheart'); seed(93);
  const m=match(w,{teamSize:6,mode:'siege',minutes:3,events:false});
  expect(m.dyn.sections.filter(b=>b.kind==='gate')).toHaveLength(3);
  run(m,181);
  expect(m.over).toBe(true); expect([0,1]).toContain(m.winner);
  expect(m.objectives.some(o=>o.owner===0)).toBe(true);
  expect(m.dyn.sections.some(b=>b.kind==='gate' && b.stage===3)).toBe(true);
});
test('editor keeps castle assets, clamps initial state and restores it between matches',()=>{
  const doc=new EditorDoc(structuredClone(MAPS.oakheart));
  expect(doc.place('rampart',100,105)).toBe(true);
  doc.def.props.at(-1)!.damage=100;
  const def=normalizeMap(doc.def)!;
  expect(def.props.at(-1)?.damage).toBe(3);
  expect(def.modes).toContain('siege');
  const w=world('edited-fort',def),m=match(w);
  const b=m.dyn.sections.find(q=>q.x===100 && q.z===105)!;
  expect(b.col).toBeNull(); expect(b.nav).toBeUndefined();
  const post=def.props.find(p=>p.k==='aidpost')!;
  m.spawn(m.player,'hq'); m.player.hp=50;
  m.player.pos.set(post.x,w.terrain.heightAt(post.x,post.z),post.z);
  m.update(0.05); expect(m.player.hp).toBeGreaterThan(50);
  match(w); expect(b.stage).toBe(3);
  expect(doc.undo()).toBe(true);
});
test('temporary fires have a bounded lifetime and release route cells',()=>{
  const m=match(world('valley'),{hazards:true,weather:'rain'});
  const base=m.nav.dynamicCount();
  for(const b of m.dyn.sections.slice(0,20)) m.damageSection(b,3);
  expect(m.smokes.length).toBeGreaterThan(0);
  expect(m.smokes.length).toBeLessThanOrEqual(8);
  expect(m.nav.dynamicCount()).toBeGreaterThan(base);
  run(m,5.2);
  expect(m.smokes.some(c=>c.closure)).toBe(false);
  expect(m.nav.dynamicCount()).toBe(base);
});
test('loss of the central span closes its route, drops the deck and resets next battle',()=>{
  const w=world('valley'),m=match(w);
  const b=m.dyn.sections.find(q=>q.kind==='span')!;
  const path=()=>m.nav.findPath(b.x-12,b.z,b.x+12,b.z);
  const before=path();
  expect(m.groundAt(b.x,b.z,3)).toBeCloseTo(BRIDGE.y);
  m.damageSection(b,3); m.update(0.05);
  expect(m.groundAt(b.x,b.z,3)).toBeLessThan(0);
  expect(m.nav.isBlocked(b.x,b.z)).toBe(true);
  const after=path();
  expect(after).not.toEqual(before);
  expect(after.some((p,i)=>i%2 && Math.abs(p-b.z)>3.6)).toBe(true);
  const fresh=match(w);
  expect(fresh.groundAt(b.x,b.z,3)).toBeCloseTo(BRIDGE.y);
  expect(path()).toEqual(before);
});

test('paw tag respects cover, cooldown and respawn without health loss',()=>{
  const w=world('valley',undefined,true), m=match(w), p=m.player, o=m.teams[1-p.team][0];
  m.spawn(p,'hq'); m.spawn(o,'hq');
  p.pos.set(0,80,0); p.yaw=0; o.pos.set(0,80,-1.4);
  const hp=o.hp, speed=o.classSpeed, wall=w.col.addBox(0,-0.7,1,0.05,0,80,82,0);
  expect(m.tag(p,o)).toBe(false);
  w.col.remove(wall);
  expect(m.tag(p,o)).toBe(true);
  expect(o.hp).toBe(hp); expect(o.classSpeed).toBeLessThan(speed);
  run(m,0.8);
  expect(o.classSpeed).toBe(speed);
  o.pos.copy(p.pos); o.pos.z-=1; p.yaw=0;
  expect(m.canTag(p,o)).toBe(true); expect(m.tag(p,o)).toBe(false);
  m.spawn(p,'hq'); expect(p.tagReady).toBe(0);
});

test('courtyard pines drop collision, flush navigation and reset on rematch',()=>{
  const w=world('oakheart',undefined,true), m=match(w,{mode:'siege'});
  const b=m.dyn.sections.find(p=>p.kind==='pine')!, trunk=b.col!;
  expect(trunk).toBeTruthy();
  m.damageSection(b,2); expect(b.col).toBeTruthy();
  const cracked=b.col!;
  m.damageSection(b);
  expect(b.col).toBeNull();
  expect(w.col.all.includes(cracked)).toBe(false);
  expect(w.nav.pending).toBeGreaterThan(0);
  run(m,1);
  expect(w.nav.pending).toBe(0);
  match(w,{mode:'siege'});
  expect(b.stage).toBe(0); expect(b.col).toBeTruthy();
});

test('tower map, lantern and finite supplies work from inside and reset',()=>{
  const w=world('oakheart',undefined,true), m=match(w,{mode:'siege'}), p=m.player;
  m.spawn(p,'hq');
  let opened=false;
  m.ev.on('chart',()=>{opened=true;});
  for (const f of m.dyn.fixtures.slice(0,3)) {
    const a=f.yaw+(f.kind==='lamp'?-Math.PI/2:Math.PI);
    p.pos.set(f.x+Math.sin(a)*1.45,f.y-(f.kind==='lamp'?1.5:f.kind==='map'?0.85:1.13),f.z+Math.cos(a)*1.45);
    p.yaw=a; p.bandages=0;
    expect(m.fixtureNear(p)).toBe(f);
    m.useFixture(p);
    if (f.kind==='lamp') expect(f.lit).toBe(false);
    if (f.kind==='cabinet') {expect(f.stock).toBe(2); expect(p.bandages).toBe(1);}
  }
  expect(opened).toBe(true);
  match(w);
  expect(m.dyn.fixtures.every(f=>f.stock===3 && f.lit)).toBe(true);
});

test.each(['oakheart','frostwatch','sunstone'])('%s linked bridges follow gate capture, damage and restart',id=>{
  const w=world(id,undefined,true), m=match(w,{mode:'siege'});
  expect(m.dyn.bridges).toHaveLength(3);
  const n=w.col.count;
  for (const [i,b] of m.dyn.bridges.entries()) {
    expect(b.gate).toBeTruthy(); expect(b.down).toBe(false);
    const vertical=b.col!;
    if (i===0) m.raiseGate(b.gate!); else m.damageSection(b.gate!,3);
    expect(b.down).toBe(true); expect(w.col.all.includes(vertical)).toBe(false);
    expect(b.col!.y1-b.y).toBeCloseTo(0.19);
  }
  match(w,{mode:'siege'});
  expect(m.dyn.bridges.every(b=>!b.down && b.col!.y1>b.y+7)).toBe(true);
  expect(w.col.count).toBe(n);
});
