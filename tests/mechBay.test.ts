import {afterEach,expect,onTestFinished,test,vi} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three/webgpu';
import {DEFAULT_BATTLE} from '../src/config';
import {BattleFilm} from '../src/core/BattleFilm';
import {fieldBattle} from '../src/core/Battlefields';
import {DEFAULT_MECH, MECH_COST, MECH_FRAMES, MECH_KEY, loadMech, saveMech, validMech, type MechFrame} from '../src/core/Mechs';
import {importSaves} from '../src/core/SaveData';
import {Settings} from '../src/core/Settings';
import {Input} from '../src/core/Input';
import {PlayerController} from '../src/player/PlayerController';
import {Match} from '../src/sim/Match';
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

test('match actions earn the call, a blocked landing preserves it and a wreck consumes it',()=>{
  const m=setup(), bay=m.mechs!, p=m.player;
  expect(m.deployPlayer('hq')).toBe(true);
  const film=new BattleFilm(m);
  let ready=0;
  m.ev.on('mechReady',()=>ready++);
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
  const v=bay.personal;
  expect(p.vehicle).toBe(v);
  expect(v.mech?.charm).toBe('dice');
  expect(v.driver).toBe(p);
  expect(v.nextSeat(0)).toBe(0);
  expect(bay.call()).toBe(false);
  run(m,.2);
  film.record();
  expect(film.sample(0).fleet.at(-1)!.alive).toBe(false);
  expect(film.sample(m.time).fleet.at(-1)!.driver?.isPlayer).toBe(true);
  m.exitVehicle(p);
  expect(m.enterVehicle(m.teams[0][1],v)).toBe(false);
  expect(m.canBoard(p,v)).toBe(true);
  expect(m.enterVehicle(p,v)).toBe(true);
  m.damageVehicle(v,5000,null);
  m.mechs!.walk(v,100);
  expect(v.alive).toBe(false);
  expect(m.dyn.wrecks.has(v.id)).toBe(false);
  expect(bay.ready).toBe(false);
  expect(ready).toBe(1);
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
