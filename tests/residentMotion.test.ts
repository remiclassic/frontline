import {expect,it,onTestFinished} from 'vitest';
import {Group,Mesh,Vector3,Scene} from 'three/webgpu';
import type {Game} from '../src/Game';
import {CLASS_IDS} from '../src/config';
import {angleDiff} from '../src/core/math';
import {CampLife} from '../src/render/CampLife';
import {FIGURE} from '../src/render/creatures/Figure';
import {MOTION_STYLES,type MotionStyle} from '../src/render/creatures/MotionStyle';
import {Soldier} from '../src/sim/Soldier';
import {CampRig,type Emote} from '../src/warcamp/CampActor';
import {Residents,walkRoute} from '../src/warcamp/Residents';
import type {Walker} from '../src/warcamp/Walker';
import {HQ,sideSign} from '../src/world/Layout';
import type {Terrain} from '../src/world/Terrain';

class Review extends CampRig {
  wrist(i:number) {
    return new Vector3(0,-FIGURE[this.character].fore,0).applyMatrix4(this.armL[i].matrixWorld);
  }
  get roll(){return this.spine.rotation.z;}
}

it('residents turn before leaving, accelerate on the authored segment and brake before arrival',()=>{
  const durations:number[]=[];
  for(const hz of [20,30,60,120]){
    const q={x:0,z:0,pace:1.55,yaw:Math.PI,speed:0};
    let t=0,max=0,braked=false;
    for(;t<8&&q.z>-6;t+=1/hz){
      const prev=q.yaw, speed=q.speed;
      walkRoute(q,0,-6,1/hz,{x:8,z:0},true);
      max=Math.max(max,q.speed);
      expect(Math.abs(angleDiff(prev,q.yaw))).toBeLessThanOrEqual(3.2/hz+1e-8);
      if(t<.3)expect(q.speed).toBe(0);
      if(speed>q.speed&&q.speed>.04)braked=true;
    }
    expect(q.z).toBeCloseTo(-6,6);
    expect(q.speed).toBe(0);
    expect(max).toBe(q.pace);
    expect(braked).toBe(true);
    durations.push(t);
  }
  expect(Math.max(...durations)-Math.min(...durations)).toBeLessThan(.15);
});

it('both glove sockets stay on the parcel, dispatch and rotating gear through interrupted actions',()=>{
  for(const cls of CLASS_IDS) {
    const s=new Soldier(1,'',0,cls);s.state='alive';
    const rig=new Review(s,null,false),item=new Mesh();
    rig.hold(item);
    const pose={dt:1/60,t:0,move:0,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
    const previous=[new Vector3(),new Vector3()];
    let peak=0,slip=0;
    for(const action of ['idle','wave','study','talk','tinker','carry','idle'] as Emote[]){
      const grip=action==='carry'?.311:action==='study'?.19:action==='tinker'?.13:0;
      for(let i=0;i<45;i++){
        pose.t+=pose.dt;
        s.walkPhase+=.08;
        rig.update(s,pose);
        rig.relax(s,pose.t,pose.dt,.36,action,false,false,pose.ground);
        rig.root.updateMatrixWorld(true);
        for(const j of [0,1]){
          const wrist=rig.wrist(j);
          if(pose.t>pose.dt)peak=Math.max(peak,wrist.distanceTo(previous[j]));
          previous[j].copy(wrist);
          if(grip&&i>23){
            const socket=new Vector3(j?grip:-grip,0,0).applyMatrix4(item.matrixWorld);
            slip=Math.max(slip,socket.distanceTo(wrist));
          }
        }
      }
    }
    expect(slip,cls).toBeLessThan(.0001);
    expect(peak,cls).toBeLessThan(.122);
    expect(item.visible).toBe(false);
    rig.dispose();
  }
});

it('partners alternate between talking and listening and turn to acknowledge a visitor',()=>{
  const camera={position:new Vector3(-8,2,7)},visitor={x:-8.1,z:6.8} as Walker;
  const residents=new Residents({
    gr:{scene:new Scene(),camera,hour:12},terrain:{heightAt:()=>0},
    col:{groundTop:()=>0},settings:{data:{quality:'medium',reducedMotion:true}},
  } as unknown as Game);
  onTestFinished(()=>residents.dispose());
  const iris=residents.locate('Iris')!,berry=residents.locate('Berry')!;
  const talk=()=>[iris.actor.emoteName,berry.actor.emoteName];
  residents.tick(.05,visitor);
  expect(talk()).toEqual(['talk','listen']);
  for(let i=0;i<52;i++)residents.tick(.05,visitor);
  expect(talk()).toEqual(['listen','talk']);
  expect(iris.actor.focus).toBe(berry);
  residents.engage(iris.person);
  residents.tick(.05,visitor);
  expect(iris.actor.emoteName).toBe('wave');
  expect(iris.actor.focus).toBe(visitor);
});

it('solves flat soles on both ground and bench seats for each build',()=>{
  for(const cls of CLASS_IDS)for(const bench of [true,false]){
    const s=new Soldier(1,'',0,cls);
    s.state='alive';s.pos.y=bench?.46:0;
    const rig=new Review(s,null,false),pose={dt:1/30,t:0,move:0,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
    rig.root.position.copy(s.pos);
    for(let i=0;i<45;i++){
      pose.t+=pose.dt;
      rig.update(s,pose);
      rig.relax(s,pose.t,pose.dt,0,'sit',false,bench,pose.ground);
      if(i===0)expect(rig.contacts.some(c=>c.planted)).toBe(false);
    }
    rig.root.updateMatrixWorld(true);
    for(const boot of rig.boot)for(const z of [-.12,.08]){
      const foot=new Vector3(0,0,z).applyMatrix4(boot.matrixWorld);
      expect(Math.abs(foot.y),cls).toBeLessThan(.001);
    }
    rig.contacts.forEach((c,i)=>{
      expect(c.planted).toBe(true);
      expect(c.world.distanceTo(new Vector3().setFromMatrixPosition(rig.boot[i].matrixWorld))).toBeLessThan(.001);
    });
    rig.dispose();
  }
});

it('swaps weight transfer without changing the shared skeleton or simulation clock',()=>{
  const roll=(style:MotionStyle)=>{
    const s=new Soldier(2,'',0,'leader');s.state='alive';
    const rig=new Review(s,null,false);
    rig.motionStyle=style;
    const pose={dt:1/30,t:0,move:1,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
    const values:number[]=[];
    for(let i=0;i<60;i++){
      s.gait.begin(s);s.pos.z-=.04;s.gait.finish(s,pose.dt);
      pose.t+=pose.dt;rig.update(s,pose);
      if(i>20)values.push(rig.roll);
    }
    rig.dispose();
    return {style,values,phase:s.walkPhase};
  };
  const samples=(Object.keys(MOTION_STYLES) as MotionStyle[]).map(roll);
  expect(new Set(samples.map(v=>v.phase)).size).toBe(1);
  expect(samples.every(v=>v.values.every(Number.isFinite))).toBe(true);
  const bear=samples.find(q=>q.style==='bear')!,wolf=samples.find(q=>q.style==='wolf')!;
  const difference=bear.values.map((v,i)=>Math.abs(v-wolf.values[i]));
  expect(Math.max(...difference)).toBeGreaterThan(.056);
});

it('plants the nearby HQ courier on the boardwalk and returns to the cheap silhouette at distance',()=>{
  const root=new Group(),camp=new CampLife(root,{heightAt:()=>3} as Terrain);
  const eye=new Vector3(HQ[0].x-sideSign(0)*8,5,HQ[0].z+11);
  const worker=camp['workers'].find(w=>w.task==='portage')!;
  const prev=[new Vector3(),new Vector3()],locked=[false,false];
  let count=0,peak=0;
  for(let i=0;i<90;i++){
    camp.update(i/30,eye,true);
    root.updateMatrixWorld(true);
    const rig=worker.courier!;
    expect(rig.root.visible).toBe(true);
    for(let j=0;j<2;j++){
      const point=new Vector3(0,0,-.05).applyMatrix4(rig.boot[j].matrixWorld);
      const planted=rig.support[j].planted;
      if(locked[j]&&planted){count++;peak=Math.max(peak,point.distanceTo(prev[j]));}
      prev[j].copy(point);locked[j]=planted;
    }
  }
  expect(count).toBeGreaterThan(55);
  expect(peak).toBeLessThan(.003);
  camp.update(3.1,eye.set(HQ[0].x,4,HQ[0].z+45),true);
  expect(worker.courier!.root.visible).toBe(false);
  expect(worker.body.visible).toBe(true);
  camp.dispose();
});
