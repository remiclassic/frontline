import {afterEach,expect,it} from 'vitest';
import {Group,PerspectiveCamera} from 'three/webgpu';
import type {Game} from '../src/Game';
import {FROSTFALL,frostHaven,frostUndercroft} from '../src/world/Frostfall';
import {frostBattle,type FrostOrder} from '../src/sim/Frostfall';
import {frostEvents,frostNeighbours,frostPolitics,validPolitics,type FrostEventKind} from '../src/sim/FrostCity';
import {frostWeather} from '../src/sim/FrostRoute';
import {FrostAtmosphere} from '../src/render/FrostAtmosphere';
import {Match} from '../src/sim/Match';
import {seed,world,run} from './harness';

const random=Math.random;
let m:Match;
function deploy(kind:FrostEventKind='distress',order:Partial<FrostOrder>={}){
  m?.disposeBattleObjects();
  const w=world('frostfall',FROSTFALL);
  seed(207);
  const index=frostEvents.findIndex(e=>e.kind===kind);
  const frostfall={entry:frostHaven,run:1+index*2%9,...order};
  m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'medic',training:false,
    battle:frostBattle(),frostfall},w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  m.update(.05);
  if(!order.resume){m.time=32;m.update(.05);}
  return m.frostfall!.city;
}
afterEach(()=>{m?.disposeBattleObjects();Math.random=random;});

it.each(frostEvents.map(e=>e.kind))('offers %s at an accessible site on the correct floor, once',kind=>{
  const city=deploy(kind),e=city.active!,p=m.player;
  expect(e.kind).toBe(kind);
  expect(m.groundAt(e.x,e.z,e.y)).toBeCloseTo(e.y);
  expect(m.col.resolveCircle({x:e.x,z:e.z},.4,e.y,1.75)).toBeFalsy();
  p.pos.set(e.x,e.y+4,e.z);
  expect(city.interact(true)).toBeUndefined();
  p.pos.y=e.y;
  expect(city.interact(false)?.prompt).toContain(e.action);
  const before=city.revision;
  expect(city.interact(true)?.resolved?.id).toBe(e.id);
  expect(city.revision).toBeGreaterThan(before);
  expect(city.politics.standings[e.faction]).toBeGreaterThan(0);
  expect(city.politics.standings[e.opponent]).toBeLessThan(0);
  expect(city.interact(true)).toBeUndefined();
  expect(city.snapshot().active).toBeUndefined();
});

it('resumes a distress call without rewinding the clock or overwriting newer standings',()=>{
  const city=deploy(),e=city.active!,p=m.player;
  expect(city.courier?.state).toBe('alive');
  run(m,.5);
  expect(city.courier?.crouch).toBe(true);
  const checkpoint=JSON.parse(JSON.stringify(m.frostfall!.snapshot()));
  const politics=frostPolitics();
  politics.standings.rail=23;
  const left=e.until-m.time;
  const next=deploy('distress',{resume:checkpoint,city:politics});
  expect(next.active?.id).toBe(e.id);
  expect(next.active!.until-m.time).toBeCloseTo(left-.05);
  expect(next.politics.standings.rail).toBe(23);
  expect(next.courier?.state).toBe('alive');
  m.player.pos.set(e.x,e.y,e.z);
  next.interact(true);
  const saved=m.frostfall!.snapshot();
  expect(deploy('distress',{resume:saved,entry:p.pos}).active).toBeUndefined();
});

it('a lost courier ends the call without granting a rescue',()=>{
  const city=deploy();
  m.kill(city.courier!);
  m.update(.05);
  expect(city.active).toBeUndefined();
  expect(city.politics.standings.free).toBe(0);
});

it('adds the Frost Brokers after the older roster and keeps the lookout on the Crown Exchange roof',()=>{
  deploy();
  const old=m.frostfall!.snapshot();
  old.actors.length=50;
  const city=deploy('distress',{resume:old}),roof=m.frostfall!.rooftop;
  const crew=m.teams[1].filter(q=>q.squad===roof.squad);
  expect(crew).toHaveLength(3);
  expect(city.courier?.state).toBe('alive');
  expect(roof.pos.y).toBe(44);
  expect(roof.cls).toBe('marksman');
  const mate=crew[0],start=mate.pos.clone();
  expect(m.frostfall!.foes(mate)).not.toContain(roof);
  expect(m.frostfall!.foes(mate)).toContain(m.teams[1][0]);
  run(m,5);
  expect(roof.pos.y).toBe(44);
  expect(mate.pos.distanceTo(start)).toBeGreaterThan(3);
});

it('rotates the next distress signal to the Frozen Mile and restores its location',()=>{
  const city=deploy('distress',{run:10}),a=city.active!;
  expect(a.kind).toBe('distress');
  expect(a.x).toBe(-244);
  const next=deploy('distress',{run:10,resume:m.frostfall!.snapshot()});
  expect(next.active).toMatchObject({id:a.id,x:a.x,z:a.z});
  expect(next.courier?.pos).toMatchObject({x:a.x,y:a.y,z:a.z});
  m.player.pos.set(a.x,a.y,a.z);
  expect(next.interact(true)?.resolved?.faction).toBe('archive');
});

it('grid repairs prevent blackouts, storms close only the affected routes and weather preferences persist',()=>{
  let city=deploy('blackout');
  expect(city.closed(1)).toBeTruthy();
  expect(city.closed(2)).toBeUndefined();
  expect(city.sight).toBeLessThan(1);
  city.setPower(true);
  expect(city.closed(1)).toBeUndefined();
  city=deploy('rain');
  expect(city.closed(3)).toBeTruthy();
  expect(city.climate(frostWeather(60,1)).cold).toBeGreaterThan(.5);
  expect(city.climate(frostWeather(140,1)).name).toBe('Whiteout');
  city=deploy('blizzard',{dynamicWeather:false});
  expect(city.active?.kind).toBe('distress');
  expect(city.climate(frostWeather(60,1)).name).toBe('Overcast');
  city=deploy('fire');
  expect(city.closed(0)).toBeTruthy();
  const e=city.active!;
  m.player.pos.set(e.x+4,e.y,e.z);m.update(.05);
  expect(m.player.hp).toBeLessThan(100);
  m.time=e.until;m.update(.05);
  expect(city.closed(0)).toBeUndefined();
});

it('territory changes affect patrols, a truce is broken by violence, and malformed politics are rejected',()=>{
  const city=deploy('turf'),e=city.active!,crew=m.teams[1][0];
  m.player.pos.set(e.x,e.y,e.z);
  expect(city.territory(e)).toBe('ashborn');
  city.interact(true);
  expect(city.territory(e)).toBe('white');
  expect(city.assignment(m.teams[0].find(s=>s.squad===2)!)).toMatchObject({x:e.x,z:e.z});
  city.adjust('ashborn',25);
  expect(city.sparedBy(crew)).toBe(true);
  m.damage(crew,3,m.player);
  expect(city.sparedBy(crew)).toBe(false);
  expect(validPolitics(city.politics)).toBe(true);
  expect(validPolitics({...city.politics,owners:[]})).toBe(false);
  expect(validPolitics({...city.politics,standings:{...city.politics.standings,ashborn:201}})).toBe(false);
});

it('places railway workers below grade, residents in the Yard and temporary shelters only on their own floor',()=>{
  const city=deploy(),f=m.frostfall!;
  city.residents=12;
  m.update(.05);
  for(const q of frostNeighbours){
    const actor=m.teams[0].find(s=>s.name===q.name)!;
    expect(actor.state).toBe('alive');
    expect(actor.pos).toMatchObject({x:q.x,y:q.y,z:q.z});
  }
  expect(f.shelter(frostUndercroft)).toBe(frostUndercroft);
  expect(f.safe({...frostUndercroft,y:8})).toBe(false);
  expect(m.teams[0].filter(s=>f.shelter(s.pos)===frostUndercroft)).toHaveLength(2);
  city.camp={name:'Camp',x:-25,y:12,z:75,r:7};
  city.home={name:'Home',x:25,y:16,z:-75,r:8};
  for(const q of [city.home,city.camp]){
    expect(f.safe(q)).toBe(true);
    expect(f.safe({...q,y:q.y-4})).toBe(false);
  }
});

it('reuses one set of event meshes for every weather state and releases its materials',()=>{
  const city=deploy(),root=new Group(),noop=()=>{};
  const notes:number[]=[];
  const g={gr:{camera:new PerspectiveCamera()},settings:{data:{music:0}},
    audio:{play:noop,radio:noop,stepAt:noop,murmurs:noop,frontierCall:noop,piano:(note:number)=>notes.push(note)}};
  const atmosphere=new FrostAtmosphere(g as unknown as Game,m,root);
  const count=root.children.length;
  m.player.pos.set(-4.5,8,126);
  atmosphere.draw(true);
  expect(notes).toHaveLength(0);
  g.settings.data.music=.5;
  atmosphere.draw(true);
  atmosphere.draw(true);
  expect(notes).toHaveLength(1);
  const visited=new Set();
  for(let i=0;i<9;i++){
    const a=city.active!;
    visited.add(a.kind);
    m.player.pos.set(a.x,a.y,a.z);
    atmosphere.draw(true);atmosphere.draw(false);
    expect(root.children.length).toBe(count);
    m.time=a.until;city.tick();m.time+=45;city.tick();
  }
  atmosphere.dispose();
  expect(visited.size).toBe(9);
});
