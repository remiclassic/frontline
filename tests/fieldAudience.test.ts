import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, it, onTestFinished } from 'vitest';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { signature } from '../src/core/Celebrations';
import { CLASS_CHARACTER } from '../src/sim/CreatureMovement';
import { activeCelebration, startCelebration, stopCelebration } from '../src/sim/FieldCelebration';
import { AIState } from '../src/sim/AI';
import { PlayerController } from '../src/player/PlayerController';
import { cleanup, match, seed, world } from './harness';

function setup(){
  const w=world('valley'),random=Math.random;
  seed(71);
  const m=match(w,{teamSize:8,mode:'conquest',events:false,vehicles:false},{cls:'leader'});
  const floor=m.col.addBox(0,0,30,30,0,79.9,80);
  onTestFinished(()=>{m.col.remove(floor);cleanup(w,m);Math.random=random;});
  const [p,a,b,c]=m.squad;
  for(const s of [p,a,b,c])expect(m.spawn(s,'hq')).toBe(true);
  p.pos.set(0,80,0);p.yaw=0;
  a.pos.set(4,80,0);
  b.pos.set(-3,80,-6);
  c.pos.set(3,80,-6);
  m.time=10;
  const crowd=m.celebrations.audience;
  const perform=()=>{
    expect(startCelebration(p,m.time,'fox-trot')).toBe(true);
    crowd.watch(p);
  };
  const advance=(dt:number)=>{
    m.time+=dt;
    for(const s of m.soldiers)if(s.celebration&&!activeCelebration(s,m.time))stopCelebration(s);
    m.celebrations.update();
  };
  const responders=()=>m.soldiers.filter(s=>s!==p&&s.celebration);
  return {m,p,a,b,c,perform,advance,responders,crowd};
}

it('staggers a single response and saves the next duet for an eligible teammate',()=>{
  const {a,b,c,perform,advance,responders}=setup();
  perform();advance(.5);
  expect(responders()).toEqual([]);
  advance(.5);
  expect(responders().map(s=>s.id)).toEqual([a.id]);
  expect(a.celebration).toBe('clap');
  advance(4);perform();advance(1);
  expect(responders()).toEqual([]);
  advance(8);perform();advance(1);
  expect(responders()).toHaveLength(1);
  const second=responders()[0];
  expect(second.celebration).toBe('cheer');
  expect(second).not.toBe(a);
  advance(13);perform();advance(1);
  const guest=second===b?c:b;
  expect(responders().map(s=>s.id)).toEqual([guest.id]);
  expect(signature(guest.celebration)?.character).toBe(CLASS_CHARACTER[guest.cls]);
  expect(guest.celebration).not.toBe('fox-trot');
  advance(2);
  expect(responders()).toHaveLength(1);
  advance(3);
  expect(responders()).toHaveLength(0);
  // A second sequence inside 90s cannot produce a second duet.
  for(let i=0;i<5;i++){
    advance(13);perform();advance(1);
    expect(responders()).toHaveLength(1);
    expect(['clap','cheer']).toContain(responders()[0].celebration);
  }
});

it('lets a teammate acknowledge an AI medic, face that medic and never invite a third actor',()=>{
  const {m,a,b,c,crowd,advance,responders}=setup();
  a.cls='medic';
  b.pos.set(2,80,-3);
  c.pos.set(5,80,0);
  m.ev.emit('revive',{by:a,target:b});
  advance(.5);
  expect(a.celebration).toBe('rabbit-heart');
  expect(crowd.watching(b)).toBe(a);
  advance(1);
  expect(b.celebration).toBe('clap');
  expect(c.celebration).toBe('');
  expect(responders()).toHaveLength(2);
  advance(3);
  expect(responders()).toHaveLength(0);
  advance(4);
  expect(responders()).toHaveLength(0);
});

it('ignores busy, distant, hostile and obstructed witnesses without spending the next opportunity',()=>{
  const {m,p,a,b,c,perform,advance,responders}=setup();
  b.pos.z=-18;
  c.ai!.state=AIState.Revive;
  const wall=m.col.addBox(2,0,.1,2,0,80,84);
  try{perform();advance(1);expect(responders()).toHaveLength(0);}
  finally{m.col.remove(wall);}
  advance(4);
  const foe=m.teams[1][0];
  foe.state='alive';foe.pos.copy(a.pos);
  perform();advance(1);
  expect(responders()).toHaveLength(0);
  advance(4);foe.pos.x+=80;
  perform();stopCelebration(p);advance(1);
  expect(responders()).toHaveLength(0);
  perform();advance(1);
  expect(a.celebration).toBe('clap');
  a.suppress=.25;advance(.05);
  expect(a.celebration).toBe('');
  a.suppress=0;advance(1);
  expect(responders()).toHaveLength(0);
});

it('drops an interrupted response on a swap and never changes the new player pose',()=>{
  const {m,a,crowd,perform,advance}=setup();
  perform();advance(1);
  expect(a.celebration).toBe('clap');
  expect(m.control.take(a)).toBe('');
  expect(startCelebration(a,m.time,'wave')).toBe(true);
  advance(.05);
  expect(crowd.watching(a)).toBeUndefined();
  expect(a.celebration).toBe('wave');
});

it('keeps a nearby listener and the player in frame and never follows a departing listener',()=>{
  const {m,p,a,perform,advance}=setup();
  const settings=new Settings(),cam=new PerspectiveCamera(78,16/9,.03,800);
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:()=>false,hit:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  pc.yaw=p.yaw=0;
  perform();advance(1);
  pc.update(1/60);
  cam.updateMatrixWorld();
  for(const s of [p,a])for(const height of [.1,2.05]){
    const ndc=new Vector3(s.pos.x,s.pos.y+height,s.pos.z).project(cam);
    expect(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))).toBeLessThan(.95);
    expect(ndc.z).toBeLessThan(1);
  }
  const position=cam.position.clone(),rotation=cam.quaternion.clone();
  a.pos.x+=12;a.speed=3;advance(.1);pc.update(1/60);
  expect(a.celebration).toBe('');
  expect(position.distanceTo(cam.position)).toBeLessThan(.01);
  expect(rotation.angleTo(cam.quaternion)).toBeLessThan(.01);
  expect(p.yaw).toBe(0);
});
