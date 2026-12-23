import {afterEach,expect,onTestFinished,test,vi} from 'vitest';
import {InstancedMesh,PerspectiveCamera,Scene,Vector3} from 'three/webgpu';
import {DEFAULT_BATTLE} from '../src/config';
import {BattleFilm} from '../src/core/BattleFilm';
import {fieldBattle} from '../src/core/Battlefields';
import {DEFAULT_MECH, MECH_COST, MECH_FRAMES, MECH_KEY, loadMech, saveMech, validMech, type MechFrame} from '../src/core/Mechs';
import {importSaves} from '../src/core/SaveData';
import {Settings} from '../src/core/Settings';
import {Input} from '../src/core/Input';
import {PlayerController} from '../src/player/PlayerController';
import {EntityViews} from '../src/render/Views';
import {Match} from '../src/sim/Match';
import {dropAltitude,MECH_BRAKE,MECH_DESCENT,MECH_SETTLE} from '../src/sim/MechBay';
import {cleanup,seed,world,run} from './harness';

afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});

function setup(frame:MechFrame='assault',arena=false,vehicles=true){
  seed(4401);
  const w=world(arena?'brassworks':'valley');
  const battle=arena?fieldBattle('brassworks','mechclash'):{...DEFAULT_BATTLE,vehicles,events:false,teamSize:8,layer:'standard'};
  const m=new Match(w.terrain,w.col,w.nav,{battle,training:false,playerTeam:0,playerClass:'rifleman',
    mech:{...DEFAULT_MECH,frame,charm:'dice'}},w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  return m;
}

test('an earned call descends ahead, lands once, then boards the caller after the suspension settles',()=>{
  const m=setup(), bay=m.mechs!, p=m.player;
  expect(m.deployPlayer('hq')).toBe(true);
  const film=new BattleFilm(m);
  let ready=0;
  m.ev.on('mechReady',()=>ready++);
  const events:string[]=[];
  for(const name of ['mechInbound','mechBrake','mechDrop','mechOnline'])m.ev.on(name,()=>events.push(name));
  expect(bay.personal.alive).toBe(false);
  for(const foe of m.teams[1].slice(0,2)){
    expect(bay.call()).toBe(false);
    m.spawn(foe,'hq');
    m.damage(foe,200,p,true,true);
  }
  expect(m.playerSummary().score).toBe(MECH_COST);
  run(m,.2);
  expect(ready).toBe(1);
  const blocked=vi.spyOn(m.nav,'isBlocked').mockReturnValue(true);
  expect(bay.call()).toBe(false);
  blocked.mockRestore();
  expect(bay.ready).toBe(true);
  expect(bay.call()).toBe(true);
  const v=bay.personal,d=bay.arriving!;
  expect(d.impact-m.time).toBeCloseTo(MECH_DESCENT);
  expect(d.y).toBeCloseTo(m.terrain.heightAt(d.x,d.z));
  expect((p.pos.x-d.x)*Math.sin(p.yaw)+(p.pos.z-d.z)*Math.cos(p.yaw)).toBeGreaterThan(2);
  expect(bay.ready).toBe(false);
  expect(bay.call()).toBe(false);
  expect(events).toEqual(['mechInbound']);
  const start=m.time;
  m.shopping=true;
  m.update(MECH_DESCENT+MECH_SETTLE);
  m.shopping=false;
  expect(m.time).toBe(start);
  expect(d.phase).toBe('inbound');
  run(m,MECH_DESCENT-MECH_BRAKE+.1);
  expect(events).toEqual(['mechInbound','mechBrake']);
  expect(v.alive).toBe(false);
  expect(p.vehicle).toBeNull();
  expect(m.enterVehicle(p,v)).toBe(false);
  film.record();
  const braking=m.time;
  run(m,d.impact-m.time+.1);
  expect(events).toEqual(['mechInbound','mechBrake','mechDrop']);
  expect(v.alive).toBe(true);
  expect(v.pos.distanceTo(new Vector3(d.x,d.y,d.z))).toBeLessThan(.01);
  expect(v.driver).toBeNull();
  expect(m.enterVehicle(p,v)).toBe(false);
  film.record();
  const landed=m.time;
  run(m,MECH_SETTLE);
  expect(bay.arriving).toBeUndefined();
  expect(p.vehicle).toBe(v);
  expect(v.mech?.charm).toBe('dice');
  expect(v.driver).toBe(p);
  expect(v.nextSeat(0)).toBe(0);
  expect(bay.call()).toBe(false);
  run(m,.2);
  expect(events).toEqual(['mechInbound','mechBrake','mechDrop','mechOnline']);
  film.record();
  expect(film.sample(0).fleet.at(-1)!.alive).toBe(false);
  expect(film.sample(braking).fleet.at(-1)!.alive).toBe(false);
  expect(film.sample(landed).fleet.at(-1)!.alive).toBe(true);
  expect(film.sample(landed).fleet.at(-1)!.driver).toBeNull();
  expect(film.sample(m.time).fleet.at(-1)!.driver?.isPlayer).toBe(true);
  m.exitVehicle(p);
  expect(m.enterVehicle(m.teams[0][1],v)).toBe(false);
  expect(m.canBoard(p,v)).toBe(true);
  expect(m.enterVehicle(p,v)).toBe(true);
  m.damageVehicle(v,5000,null);
  m.mechs!.walk(v,100);
  expect(v.alive).toBe(false);
  expect(m.dyn.wrecks.has(v.id)).toBe(false);
  expect(bay.call()).toBe(false);
  expect(bay.ready).toBe(false);
  expect(ready).toBe(1);
});

test('a pilot who moves away can return and board the parked mech',()=>{
  const m=setup(),bay=m.mechs!,p=m.player,v=bay.personal;
  m.deployPlayer('hq');
  p.score=MECH_COST;
  expect(bay.call()).toBe(true);
  const d=bay.arriving!;
  p.pos.x=d.x+24;
  run(m,MECH_DESCENT+MECH_SETTLE+.2);
  expect(p.vehicle).toBeNull();
  expect(v.alive).toBe(true);
  expect(v.driver).toBeNull();
  expect(bay.call()).toBe(false);
  p.pos.copy(v.pos).add(new Vector3(0,0,2.6));
  expect(m.canBoard(p,v)).toBe(true);
  expect(m.enterVehicle(p,v)).toBe(true);
});

test('a roof above the pad blocks launch and a newly obstructed landing refunds the call',()=>{
  const m=setup(),bay=m.mechs!,p=m.player;
  m.deployPlayer('hq');
  p.score=MECH_COST;
  const roof=()=>m.col.addBox(p.pos.x,p.pos.z,13,13,0,p.pos.y+12,p.pos.y+13);
  const blocked=roof();
  try{expect(bay.call()).toBe(false);}finally{m.col.remove(blocked);}
  expect(bay.call()).toBe(true);
  const obstruction=roof();
  const landed=vi.fn();
  m.ev.on('mechDrop',landed);
  try{run(m,MECH_DESCENT+.1);}finally{m.col.remove(obstruction);}
  expect(landed).not.toHaveBeenCalled();
  expect(bay.personal.alive).toBe(false);
  expect(bay.ready).toBe(true);
  expect(bay.call()).toBe(true);
});

test('a mech lost during touchdown never boards its pilot or returns the call',()=>{
  const m=setup(),bay=m.mechs!,p=m.player;
  m.deployPlayer('hq');
  p.score=MECH_COST;
  const online=vi.fn();
  m.ev.on('mechOnline',online);
  expect(bay.call()).toBe(true);
  run(m,MECH_DESCENT+.1);
  m.damageVehicle(bay.personal,5000,null);
  run(m,MECH_SETTLE);
  expect(online).not.toHaveBeenCalled();
  expect(bay.personal.alive).toBe(false);
  expect(p.vehicle).toBeNull();
  expect(bay.arriving).toBeUndefined();
  expect(bay.ready).toBe(false);
  expect(bay.call()).toBe(false);
});

test('the descent joins the braking arc smoothly and stops at the ground',()=>{
  const t=-MECH_BRAKE,h=.0001;
  const before=(dropAltitude(t-h)-dropAltitude(t))/h;
  const after=(dropAltitude(t)-dropAltitude(t+h))/h;
  expect(before).toBeCloseTo(after,1);
  expect(before).toBeGreaterThan(dropAltitude(-h)/h);
  for(let i=0;i<60;i++){
    const time=-MECH_DESCENT*(1-i/60);
    expect(dropAltitude(time)).toBeGreaterThan(dropAltitude(time+MECH_DESCENT/60));
  }
  expect(dropAltitude(0)).toBeCloseTo(0);
  expect(dropAltitude(MECH_SETTLE)).toBeCloseTo(0);
});

test('seeking across the airdrop restores its pose and bounded impact effects at the original site',()=>{
  const m=setup(),scene=new Scene(),cam=new PerspectiveCamera(78,16/9);
  const views=new EntityViews(scene,m,[]),film=new BattleFilm(m);
  onTestFinished(()=>views.dispose());
  m.deployPlayer('hq');
  run(m,.25);
  m.player.score=MECH_COST;
  expect(m.mechs!.call()).toBe(true);
  const d=m.mechs!.drop!;
  cam.position.copy(m.player.pos);
  cam.position.y+=1.6;
  // Deliberately leave the film without a frame at touchdown.
  run(m,5);film.record();
  expect(m.player.vehicle?.mech).toBeDefined();
  const seek=(t:number)=>views.update(0,cam,film.sample(d.impact+t),true);
  seek(-.5);
  const root=scene.getObjectByName('Mech · assault')!,fx=scene.getObjectByName('Mech airdrop')!;
  expect(root.position.y).toBeCloseTo(d.y+dropAltitude(-.5));
  expect(root.visible && fx.visible).toBe(true);
  const sparks=scene.getObjectByName('Mech drop · Embers') as InstancedMesh;
  const dust=scene.getObjectByName('Mech drop · Dust') as InstancedMesh;
  expect(sparks.count).toBeGreaterThan(0);
  expect(dust.count).toBe(0);
  seek(.13);
  expect(root.position.y).toBeCloseTo(d.y);
  expect(sparks.count).toBeGreaterThan(80);
  expect(dust.count).toBeGreaterThan(50);
  for(const mesh of fx.children as InstancedMesh[]){
    expect(mesh.count).toBeLessThanOrEqual(mesh.instanceMatrix.count);
    expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  }
  const full=sparks.count;
  views.reducedMotion=true;
  seek(.13);
  expect(sparks.count).toBeLessThan(full);
  seek(2.3);
  expect(fx.visible).toBe(false);
  seek(-MECH_DESCENT-.2);
  expect(root.visible || fx.visible).toBe(false);
  expect(m.mechs!.personal.driver).toBe(m.player);
});

test.each(['idle','looking','moving','reduced'])('drop camera honours %s control',mode=>{
  const m=setup(),settings=new Settings(),camera=new PerspectiveCamera(78,16/9);
  settings.data.reducedMotion=mode==='reduced';
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:(key:string)=>mode==='moving' && key==='KeyD',hit:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,camera);
  m.deployPlayer('hq');
  m.player.score=MECH_COST;
  expect(m.mechs!.call()).toBe(true);
  for(let i=0;i<34;i++){
    input.mouseDY=mode==='looking' && i===1?8:0;
    m.update(.05);pc.update(.05);
  }
  if(mode==='idle')expect(pc.pitch).toBeGreaterThan(.6);
  else if(mode==='looking')expect(pc.pitch).toBeLessThan(0);
  else expect(pc.pitch).toBe(0);
  for(let i=0;i<20;i++){m.update(.05);pc.update(.05);}
  expect(pc.shake).toBeGreaterThan(0);
  if(mode==='reduced')expect(camera.rotation.x).toBeCloseTo(0);
});

test('holding LT to call with Y does not cancel the camera, a new aim press does',()=>{
  const m=setup(),settings=new Settings(),camera=new PerspectiveCamera(78,16/9);
  vi.stubGlobal('window',new EventTarget());
  vi.stubGlobal('document',new EventTarget());
  const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
  vi.stubGlobal('navigator',{getGamepads:()=>[{buttons,axes:[],connected:true,mapping:'standard'}]});
  const input=new Input({} as HTMLElement);
  input.fakeLock=true;
  const pc=new PlayerController(m,input,settings,camera);
  m.deployPlayer('hq');
  m.player.score=MECH_COST;
  const frame=()=>{
    input.pollPad(.05,false,m.mechs!.ready);
    m.update(.05);pc.update(.05);input.endFrame();
  };
  buttons[6].value=1;
  for(let i=0;i<10;i++)frame();
  expect(pc.ads).toBeGreaterThan(.5);
  buttons[3].pressed=true;
  frame();
  buttons[3].pressed=false;
  for(let i=0;i<9;i++)frame();
  expect(pc.watchingDrop).toBe(true);
  expect(pc.ads).toBe(0);
  buttons[6].value=0;frame();
  buttons[6].value=1;frame();
  expect(pc.watchingDrop).toBe(false);
  expect(pc.ads).toBeGreaterThan(0);
});

test('vehicle-free standard battles have no reserve mech',()=>{
  const m=setup('assault',false,false);
  expect(m.mechs).toBeUndefined();
  expect(m.vehicles).toHaveLength(0);
});

test('player can strafe, fire, auto-reload and change cameras while remaining a pilot',()=>{
  const m=setup('siege',true), p=m.player;
  const hits=new Set<string>(),keys=new Set(['KeyD']);
  const input={active:true,buttons:[true],btnPressed:[true],mouseDX:360,mouseDY:540,moveX:0,moveY:0,
    pressed:hits,released:new Set<string>(),endFrame:Input.prototype.endFrame,
    down:(k:string)=>keys.has(k),hit:(k:string)=>hits.has(k)};
  const camera=new PerspectiveCamera(75,16/9,.07,2600);
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),camera);
  m.deployPlayer('hq');
  const v=p.vehicle!, start=v.pos.clone();
  const frame=()=>{m.update(.025);pc.update(.025);hits.clear();};
  frame();
  expect(v.ammo).toBe(v.spec.ammo);
  expect(Math.abs(pc.pitch)).toBeLessThan(.1);
  hits.add('KeyE');input.buttons[0]=true;frame();
  expect(pc.cockpit).toBe(true);
  expect(v.ammo).toBe(v.spec.ammo-1);
  expect(p.vehicle).toBe(v);
  expect(camera.position.y-v.pos.y).toBeGreaterThan(4);
  input.buttons[0]=false;
  for(let i=0;i<18;i++)frame();
  expect(Math.abs(v.pos.z-start.z)).toBeGreaterThan(1);
  expect(Math.abs(v.pos.x-start.x)).toBeLessThan(.15);
  keys.clear();hits.add('KeyC');hits.add('KeyF');frame();
  expect(pc.cockpit).toBe(false);
  expect(camera.position.distanceTo(p.pos)).toBeGreaterThan(6);
  camera.updateMatrixWorld();
  expect(Number.isFinite(pc.projectFocus(new Vector3()).y)).toBe(true);
  expect(v.abilityUntil).toBeGreaterThan(m.time);
  m.damageVehicle(v,100,null);
  expect(v.hp).toBe(v.spec.hp-50);
  expect(m.mechs!.activate(v)).toBe(false);
  v.ammo=1;v.cooldown=0;
  expect(m.fireCannon(v,p)).toBe(true);
  expect(v.ammo).toBe(0);
  expect(m.fireCannon(v,p)).toBe(false);
  run(m,2.6);
  expect(v.ammo).toBe(MECH_FRAMES.siege.clip);
});

test('support repairs nearby allies, scout marks enemies, and assault cycles faster during overdrive',()=>{
  const m=setup('support',true);
  m.deployPlayer('hq');run(m,2);
  const bay=m.mechs!, v=bay.personal;
  const scout=m.vehicles.find(o=>o.mech?.frame==='scout' && o.team===0)!;
  const assault=m.vehicles.find(o=>o.mech?.frame==='assault' && o.team===0)!;
  const rival=m.vehicles.find(o=>o.team===1)!;
  scout.pos.copy(v.pos).add(new Vector3(0,0,6));
  rival.pos.copy(v.pos).add(new Vector3(0,0,-10));
  for(const o of [scout,rival,v])o.hp-=200;
  expect(bay.activate(v)).toBe(true);bay.walk(v,.5);
  expect(scout.hp).toBe(scout.spec.hp-170);
  expect(v.hp).toBe(v.spec.hp-170);
  expect(rival.hp).toBe(rival.spec.hp-200);
  expect(bay.activate(scout)).toBe(true);
  expect(m.marks.some(q=>q.vehicle===rival && q.team===0)).toBe(true);
  expect(bay.activate(assault)).toBe(true);
  assault.ammo=10;assault.cooldown=0;
  expect(m.fireCannon(assault,assault.driver!)).toBe(true);
  expect(assault.cooldown).toBeLessThan(MECH_FRAMES.assault.cycle);
});

test('a saved frame and charm survive a reload and corrupt backup data is rejected',()=>{
  const entries=new Map<string,string>();
  const store={getItem:(k:string)=>entries.get(k)??null,setItem:(k:string,v:string)=>entries.set(k,v),removeItem:(k:string)=>entries.delete(k),key:()=>null,length:0};
  vi.stubGlobal('localStorage',store);
  expect(loadMech()).toEqual(DEFAULT_MECH);
  const mech={...DEFAULT_MECH,charm:'owl',paint:'pine',crest:'tower'} as const;
  expect(saveMech(mech)).toBe(true);
  expect(loadMech()).toEqual(mech);
  const corrupt={...mech,frame:'__proto__'};
  expect(validMech(corrupt)).toBe(false);
  expect(importSaves(JSON.stringify({app:'frontline',data:{[MECH_KEY]:JSON.stringify(corrupt)}}),store).ok).toBe(false);
  expect(loadMech()).toEqual(mech);
  store.setItem(MECH_KEY,'{');
  expect(loadMech()).toEqual(DEFAULT_MECH);
});
