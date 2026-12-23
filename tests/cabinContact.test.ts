import { expect,it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { FIGURE } from '../src/render/creatures/Figure';
import { characterLabel } from '../src/render/creatures/Species';
import { Soldier } from '../src/sim/Soldier';
import { Vehicle } from '../src/sim/Vehicle';

class Crew extends CharacterRig{
  wrist(i:number){
    return this.armL[i].localToWorld(new Vector3(0,-FIGURE[this.character].fore,0));
  }
  get back(){return this.spine.rotation.x;}
  get bank(){return this.spine.rotation.z;}
}
function setup(id:keyof typeof FIGURE='fox',seat=0,hz=60){
  const person=new Soldier(1,id,0,characterLabel(id).cls);
  const ride=new Vehicle(1,{x:3,z:4,team:0,type:'truck',yaw:0});
  person.state='alive';person.spawnCount=1;person.seat=seat;person.vehicle=ride;
  const rig=new Crew(person,null,'nwc',false,id);
  let t=0;
  const frame=(seated=1)=>{
    t+=1/hz;
    rig.update(person,{t,dt:1/hz,move:0,lie:0,crouch:0,prone:0,kick:0,
      reviving:false,ground:()=>0,seated});
    rig.root.updateMatrixWorld(true);
    return [rig.wrist(0),rig.wrist(1)];
  };
  return {person,ride,rig,frame};
}

it('keeps the rendered wrists on the wheel through acceleration, braking and full steering lock',()=>{
  let drift=0;
  for(const species of Object.keys(FIGURE) as (keyof typeof FIGURE)[]){
    const {ride,frame}=setup(species);
    for(let i=0;i<100;i++){
      ride.speed=Math.max(0,18-Math.abs(i-50)*.5);
      ride.steer=Math.sin(i*.093);
      const hands=frame();
      for(const [j,p] of hands.entries()){
        const x=j?.18:-.18,a=ride.steer*.33;
        drift=Math.max(drift,p.distanceTo(new Vector3(x*Math.cos(a),.83+x*Math.sin(a),-.42)));
      }
    }
  }
  expect(drift).toBeLessThan(.003);
});

it('staggers the transfer between seats and admits an interruption without dropping both paws',()=>{
  const {person,frame}=setup();
  let previous=frame(),peak=0;
  for(let i=0;i<50;i++){
    if(i===0||i===17)person.seat=1;
    if(i===9)person.seat=0;
    const pair=frame();
    for(let j=0;j<2;j++)peak=Math.max(peak,pair[j].distanceTo(previous[j]));
    if(i===6)expect(pair[0].z-pair[1].z).toBeGreaterThan(.03);
    previous=pair;
  }
  expect(peak).toBeLessThan(.044);
  expect(previous[0].y).toBeCloseTo(.595,4);
  expect(previous[1].y).toBeCloseTo(.595,4);
});

it('uses the outgoing station for the first frame of dismount',()=>{
  const {person,ride,frame}=setup('rabbit');
  ride.steer=.86;
  let pair=frame();
  for(let n=0;n<30;n++)pair=frame();
  person.vehicle=null;person.seat=-1;
  const start=frame();
  for(let j=0;j<2;j++)expect(start[j].distanceTo(pair[j])).toBeLessThan(.004);
});

it('separates boarding speed from acceleration and rotates the passenger response into the bench frame',()=>{
  const sample=(seat:number,hz:number,moving:boolean)=>{
    const {rig,frame,ride}=setup('fox',seat,hz);
    ride.speed=moving?11:0;
    frame();
    const initial=rig.back;
    for(let i=0;i<hz/2;i++){ride.speed+=12/hz;frame();}
    return [initial,rig.back,rig.bank];
  };
  const driver=sample(0,60,true),bench=sample(3,60,true);
  expect(driver[0]).toBeCloseTo(sample(0,60,false)[0],6);
  expect(driver[1]-driver[0]).toBeGreaterThan(.05);
  expect(bench[2]-driver[2]).toBeGreaterThan(.05);
  for(const hz of [20,30,120]){
    const next=sample(3,hz,true);
    expect(next[1]).toBeCloseTo(bench[1],2);
    expect(next[2]).toBeCloseTo(bench[2],2);
  }
});
