import {expect,it} from 'vitest';
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { BattleFilm } from '../src/core/BattleFilm';
import { MotionStudy, TRAVEL, ACTIONS, type Action } from '../src/dev/MotionStudy';
import { ContactMeter } from '../src/dev/MotionMonitor';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { FIGURE } from '../src/render/creatures/Figure';
import { EntityViews } from '../src/render/Views';
import { CasualtyMotion } from '../src/render/CasualtyMotion';
import { Soldier } from '../src/sim/Soldier';
import { cleanup, match, seed, world } from './harness';

function trace(action:Action,hz=60,travel:'idle'|'walk'|'strafe right'='idle'){
  const study=new MotionStudy('rabbit',travel,action,'rifle');
  const {soldier:s,frame}=study;
  const rig=new CharacterRig(s,null),meter=new ContactMeter();
  function tick(n=1){
    for(let i=0;i<n;i++){
      study.step(1/hz);rig.root.position.copy(s.pos);rig.root.rotation.y=s.yaw;
      rig.update(s,frame);
      meter.sample(rig,s,frame.dt,frame);
    }
  }
  return {study,s,frame,rig,meter,tick};
}

it('releases only the working paw for different reload clips and keeps both strides in phase',()=>{
  const a=trace('reload',60,'walk'),b=trace('empty reload',60,'walk'),base=trace('none',60,'walk');
  let separation=0,error=0;
  const wrist=new Vector3();
  for(let i=0;i<180;i++){
    a.tick();b.tick();base.tick();
    for(const q of [a,b]){
      const j=q.rig.joints;
      expect(q.s.walkPhase).toBeCloseTo(base.s.walkPhase,8);
      expect(q.s.pos).toEqual(base.s.pos);
      wrist.set(0,-FIGURE.rabbit.fore,0).applyMatrix4(j.armL[1].matrixWorld);
      error=Math.max(error,wrist.distanceTo(j.hands[1].clone().applyMatrix4(j.spine.matrixWorld)));
    }
    separation=Math.max(separation,a.rig.joints.hands[0].distanceTo(b.rig.joints.hands[0]));
  }
  expect(separation).toBeGreaterThan(.1);
  expect(error).toBeLessThan(.003);
  expect(a.meter.peak).toBeLessThan(.01);
  expect(a.meter.pairs).toBeGreaterThan(90);
  for(const q of [a,b,base])q.rig.disposeCape();
});

it('cancels inspection on aim, and never restarts an interrupted inspection on release',()=>{
  const {rig,s,tick,frame}=trace('inspect');
  tick(64);
  const a=rig.interaction.layers;
  expect(a.look).toBeGreaterThan(.85);
  for(let i=0;i<45;i++){
    frame.t+=frame.dt;
    frame.aim=i<20?1:0;
    rig.update(s,frame);
    if(i===19)expect(a.aim).toBeGreaterThan(.98);
  }
  expect(a.look).toBeLessThan(.001);
  rig.disposeCape();
});

it('lowers the outgoing prop before showing the new one, including a rapid second selection',()=>{
  const {rig,s,tick}=trace('none',60,'walk');
  const layers=rig.interaction.layers;
  tick(15);
  s.cur=1;layers.switchItem();tick(3);
  expect(layers.heldSlot).toBe(0);
  expect(layers.swap).toBeGreaterThan(0);
  s.cur=0;layers.switchItem();tick(3);
  expect(layers.heldSlot).toBe(0);
  s.cur=1;layers.switchItem();tick(13);
  expect(layers.heldSlot).toBe(1);
  tick(23);
  expect(layers.swap).toBe(0);
  expect(s.cur).toBe(1);
  rig.disposeCape();
});

it.each([20,30,60,120])('absorbs opposing impacts at %i Hz while preserving both world anchors',hz=>{
  const a=trace('hit left',hz),b=trace('hit right',hz);
  a.tick(Math.round(.55*hz));b.tick(Math.round(.55*hz));
  expect(a.rig.joints.hips.position.x-b.rig.joints.hips.position.x).toBeGreaterThan(.045);
  expect(a.rig.joints.spine.rotation.z-b.rig.joints.spine.rotation.z).toBeLessThan(-.13);
  for(const q of [a,b]){
    expect(q.s.pos.length()).toBe(0);
    q.tick(hz);
    expect(q.rig.interaction.reaction.weight).toBe(0);
    expect(q.meter.peak).toBeLessThan(.01);
    expect(q.meter.pairs).toBeGreaterThan(hz*2);
    q.rig.disposeCape();
  }
});

it('uses platform-relative sole motion and detects drift of the actual boot mesh',()=>{
  const {tick,rig,meter,s,frame}=trace('moving deck');
  tick(100);
  expect(meter.pairs).toBeGreaterThan(170);
  expect(meter.peak).toBeLessThan(.01);
  rig.boot[0].position.x+=.012;
  meter.sample(rig,s,frame.dt,frame);
  expect(meter.peak).toBeCloseTo(12,3);
  rig.disposeCape();
});

it.each([20,60,120])('blends a pickup and interrupted release without a one-frame lift at %i Hz',hz=>{
  const t=new Soldier(2,'patient',0,'engineer'),s=new Soldier(1,'medic',0,'medic');
  t.state='down';s.state='alive';t.draggedBy=s;s.dragging=t;
  const root=new Group(),transfer=new CasualtyMotion();
  let peak=0,peakAngle=0;
  for(let i=0;i<hz*3;i++){
    const time=i/hz,prior=root.position.clone(),rotation=root.quaternion.clone();
    s.carrying=time>.18&&time<.39||time>.49&&time<1.75;
    s.pos.x=time;
    t.pos.set(time,s.carrying?1.32:0,s.carrying?0:1.15);
    root.position.copy(t.pos);root.rotation.set(0,0,0,'YXZ');
    transfer.update(t,root,1/hz);
    if(i>0){peak=Math.max(peak,root.position.distanceTo(prior));peakAngle=Math.max(peakAngle,root.quaternion.angleTo(rotation));}
    if(time>1.25&&time<1.7)expect(root.position.y).toBeCloseTo(1.32,3);
  }
  expect(peak*hz).toBeLessThan(7.4);
  expect(peakAngle*hz).toBeLessThan(10);
  expect(root.position.distanceTo(t.pos)).toBeLessThan(.001);
});

it('steps every travel and action preview with finite, normalized transforms',()=>{
  for(const q of [...TRAVEL.map(p=>new MotionStudy('owl',p,'none','rifle')),
    ...ACTIONS.map(a=>new MotionStudy('owl','idle',a,a==='melee'?'briar':'rifle'))]){
    const s=q.soldier,rig=new CharacterRig(s,null);
    for(let i=0;i<112;i++){
      q.step(1/30);rig.root.position.copy(s.pos);rig.root.rotation.y=s.yaw;
      q.seat.update(s,rig.root,q.frame.dt);q.frame.seated=q.seat.seated;
      rig.update(s,q.frame);
      if(i%5===0){
        const j=rig.joints;
        for(const part of [j.hips,j.spine,j.head,...j.legU,...j.armU,...rig.boot]){
          if(!Number.isFinite(part.position.lengthSq())||Math.abs(part.quaternion.length()-1)>.0001)
            throw Error(q.travel+' / '+q.action+' at '+i);
        }
      }
    }
    rig.disposeCape();
  }
},20000);

it('replays the recorded equipment, impacts, dodge, slide and secondary jump without reading live timers',()=>{
  const w=world('valley'),m=match(w,{teamSize:4}),p=m.player;
  try{
    m.deployPlayer('hq');p.cur=1;p.gait.mode='dodge';p.gait.dodge=.92;
    p.gait.relaunchTime=.11;p.gait.relaunchLift=.41;p.gait.brake=.61;
    p.impact(0,p.pos.x-1,p.pos.z,70,true);p.throwAt=0;p.aimWeight=.77;
    const item=p.slot.def.id,film=new BattleFilm(m);
    p.cur=0;p.gait.mode='slide';p.gait.slide=.89;
    m.time=.2;film.record();p.gait.mode='idle';p.gait.slide=0;p.throwAt=-99;
    const q=film.sample(0).people[m.soldiers.indexOf(p)];
    expect(q.slot.def.id).toBe(item);expect(q.gait.mode).toBe('dodge');
    expect(q.gait.dodge).toBeCloseTo(.92);expect(q.gait.brake).toBeCloseTo(.61);
    expect(q.gait.relaunchTime).toBeCloseTo(.11);
    expect(q.impactX).toBeCloseTo(70/75);expect(q.throwAt).toBe(0);
    expect(q.aimWeight).toBeCloseTo(.77);expect(q.blast).toBe(true);
    film.sample(.2);
    expect(q.gait.mode).toBe('slide');expect(q.gait.slide).toBeCloseTo(.89);
    expect(p.gait.slide).toBe(0);expect(p.throwAt).toBe(-99);
  }finally{cleanup(w,m);}
});

it('culls off-screen solves but retains close and paired actors and resumes after a camera cut',()=>{
  seed(47);
  const w=world('valley'),m=match(w,{teamSize:4}),views=new EntityViews(new Scene(),m,[]);
  try{
    m.deployPlayer('hq');m.player.showBody=true;
    const camera=new PerspectiveCamera(60,1.6,.1,500);
    camera.position.copy(m.player.pos);camera.position.y+=1;
    const bot=m.soldiers.find(s=>s!==m.player)!;
    if(!bot.spawnCount)m.spawn(bot,'hq');
    if(bot.vehicle)m.exitVehicle(bot);
    bot.pos.copy(m.player.pos);bot.pos.z+=23;bot.airborne=false;
    views.update(1/60,camera);
    expect(views.animationCounts.skipped).toBeGreaterThan(0);
    expect(views.actor(bot)?.rig).toBeNull();
    expect(views.actor(m.player)?.rig).toBeTruthy();
    camera.rotation.y=Math.PI;
    views.update(1/60,camera);
    const rig=views.actor(bot)!.rig!;
    expect(rig).toBeTruthy();
    bot.pos.z-=17;camera.rotation.y=0;
    views.update(1/60,camera);
    expect(rig.support.some(q=>q.planted&&Math.abs(q.world.z-bot.pos.z)<.6)).toBe(true);
  }finally{views.dispose();cleanup(w,m);}
});
