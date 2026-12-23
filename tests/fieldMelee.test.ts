import {afterEach,expect,it} from 'vitest';
import {PerspectiveCamera} from 'three/webgpu';
import {WEAPONS} from '../src/config';
import {Settings} from '../src/core/Settings';
import type {Input} from '../src/core/Input';
import {PlayerController} from '../src/player/PlayerController';
import {FieldMelee} from '../src/sim/FieldMelee';
import type {Match} from '../src/sim/Match';
import {MAT_STONE} from '../src/world/Colliders';
import {match,world,seed} from './harness';

let active:Match;
afterEach(()=>active?.disposeBattleObjects());

function field(){
  const w=world('valley');
  seed(931);
  const m=active=match(w,{teamSize:6,mode:'tdm',friendlyFire:false});
  m.deployPlayer('hq');
  const p=m.player,t=m.teams[1][0];
  for(const s of [p,t]){
    s.state='alive';s.vehicle=null;s.spawnCount=1;s.hp=100;
    s.pos.set(0,130,s===p?0:-1.35);
    s.yaw=s===p?0:Math.PI;
    s.cur=0;
    s.slots[0]={def:WEAPONS.rifle,ammo:21,reserve:62,mode:0};
  }
  function draw(id='sabre'){
    p.slots.push({def:WEAPONS[id],ammo:1,reserve:0,mode:0});
    p.cur=p.slots.length-1;
    return m.blades=new FieldMelee(p,id);
  }
  return {m,p,t,draw};
}

it('draws and returns to the exact same firearm without changing the kit or consuming ammo',()=>{
  const {m,p}=field(),kit=p.kit,gun=p.slot;
  let key='';
  const input={active:true,buttons:[false,false,false],btnPressed:[false,false,false],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,keys:new Set(),hit:(code:string)=>code===key,down:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
  const press=(code:string)=>{key=code;pc.update(1/60);key='';};
  press('KeyL');
  expect(p.slot.def.id).toBe('sabre');
  for(let i=0;i<25;i++)pc.update(1/60);
  input.btnPressed[0]=true;
  pc.update(1/60);
  expect(m.blades?.fighter.phase).toBe('windup');
  input.btnPressed[0]=false;
  input.buttons[0]=true;
  let max=0;
  for(let i=0;i<110;i++){
    pc.update(1/60);
    max=Math.max(max,m.blades!.fighter.combo);
  }
  expect(max).toBe(3);
  expect([pc.ads,p.reloadT,pc.bloom,pc.recoilP]).toEqual([0,0,0,0]);
  input.buttons[0]=false;
  press('KeyL');
  expect(p.slot).toBe(gun);
  expect([p.kit,gun.ammo,gun.reserve]).toEqual([kit,21,62]);
  expect(m.blades?.active).toBe(false);
  press('KeyL');press('Digit1');
  expect(p.slot).toBe(gun);
  expect(p.slots.filter(s=>s.def.id==='sabre')).toHaveLength(1);
});

it('blocks a frontal rifle round, leaves the back exposed and breaks under pressure',()=>{
  const {m,p,t,draw}=field(),b=draw();
  b.step(m,.22,{guard:true},false);
  const fire=()=>m.fireGun(t,0,131,-1.35,0,0,1);
  fire();
  expect(p.hp).toBe(100);
  expect(b.fighter.stamina).toBeLessThan(95);
  p.yaw=Math.PI;fire();
  expect(p.hp).toBeLessThan(100);
  p.yaw=0;b.fighter.stamina=1;fire();
  expect(b.fighter.phase).toBe('stagger');
});

it('checks cover and distance, then resolves one paired lethal strike with regular kill credit',()=>{
  const {m,p,t,draw}=field(),b=draw();
  const wall=m.col.addBox(0,-.65,1,.08,0,130,132,MAT_STONE);
  try{b.step(m,1,{attack:'slash'},false);}finally{m.col.remove(wall);}
  expect(t.hp).toBe(100);
  t.pos.z=-4;
  b.step(m,1,{attack:'slash'},false);
  expect(t.hp).toBe(100);
  t.pos.z=-1.35;
  b.step(m,.12,{attack:'slash'},false);
  expect(t.hp).toBe(100);
  b.step(m,.36,{},false);
  expect(t.hp).toBe(48);
  const start=p.pos.clone(),end=t.pos.clone();
  b.step(m,.7,{attack:'overhead'},false);
  expect(b.finishing).toBe(true);
  expect(b.fighter.execution?.attack).toBe('Sword_Execution3');
  expect(b.reaction?.execution?.reaction).toBe('Sword_Executed3');
  expect([p.kills,t.deaths,t.state]).toEqual([1,1,'dead']);
  for(let i=0;i<200;i++)b.step(m,1/60,{},false);
  expect(b.finishing).toBe(false);
  expect(p.pos).toEqual(start);
  expect(t.pos).toEqual(end);
  expect([p.kills,t.deaths]).toEqual([1,1]);
});

function closeFight(vsBot=false){
  const {p,m,t}=field();
  m.infantryFloor=()=>130;
  const foe=vsBot?m.teams[0].find(s=>s!==p)!:p;
  if(vsBot){
    foe.pos.copy(p.pos);foe.yaw=0;foe.hp=100;foe.spawnCount=1;foe.state='alive';foe.vehicle=null;
    p.pos.x=30;
  }
  for(const s of m.soldiers){
    if(s!==t&&s!==foe){if(s.ai)s.respawnT=60;continue;}
    if(!s.ai)continue;
    s.cur=0;s.slots[0]={def:WEAPONS.rifle,ammo:21,reserve:62,mode:0};
    Object.assign(s.ai,{seen:true,target:s===t?foe:t,thinkT:10,reactT:s===t?.15:.53});
  }
  function tick(n=1){while(n--){m.time+=1/60;m.ai.update(1/60);}}
  return {m,t,foe,tick};
}

it('chains against the player, executes once and restores the rifle',()=>{
  const {m,t,foe,tick}=closeFight(),gun=t.slot;
  tick();
  expect(t.slot.def.id).toBe('sabre');
  let combo=0;
  for(let n=0;n<360&&!m.executionAgainst(foe);n++){
    tick();combo=Math.max(combo,m.bladeOf(t)?.fighter.combo??0);
  }
  expect(combo).toBeGreaterThanOrEqual(2);
  expect(m.executionAgainst(foe)?.owner).toBe(t);
  expect(m.executionAgainst(foe)?.reaction?.protector).toBe('player');
  for(let i=0;i<210&&m.executionAgainst(foe);i++)tick();
  expect(t.slot).toBe(gun);
  expect(gun.ammo).toBe(21);
  expect(t.kills).toBe(1);
});

it('supports two opposing bot blades and a single paired finish',()=>{
  const {m,t,foe,tick}=closeFight(true);
  tick();
  expect(m.botBlades.size).toBe(2);
  for(let n=0;n<500&&!m.executionAgainst(foe)&&!m.executionAgainst(t);n++)tick();
  expect(m.executionAgainst(foe)??m.executionAgainst(t)).toBeDefined();
  expect(t.kills+foe.kills).toBe(1);
});

it('guards frontal rounds and switches back after separation without losing ammo',()=>{
  const {m,t,foe,tick}=closeFight(),gun=t.slot;
  tick(6);
  const blade=m.bladeOf(t)!;
  expect(blade.fighter.phase).toBe('guard');
  const energy=blade.fighter.stamina;
  m.hitSoldier(foe,t,25,false);
  expect(t.hp).toBe(100);
  expect(blade.fighter.stamina).toBeLessThan(energy);
  foe.pos.x=15;
  tick(22);
  expect(m.botBlades.has(t)).toBe(false);
  expect(t.slot).toBe(gun);
  expect(gun.ammo).toBe(21);
});

it('never draws through cover',()=>{
  const {m,t,tick}=closeFight();
  const wall=m.col.addBox(0,-.65,1,.08,0,130,132,MAT_STONE);
  try{tick();expect(m.bladeOf(t)).toBeUndefined();}finally{m.col.remove(wall);}
});
