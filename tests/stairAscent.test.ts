import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { type ClassId } from '../src/config';
import { Soldier } from '../src/sim/Soldier';
import { CharacterRig } from '../src/render/creatures/CharacterRig';

const flights=[
  {name:'Citadel',rise:.1875,run:.375,count:20,yaw:0},
  {name:'gallery',rise:.36,run:.46,count:8,yaw:.71},
  {name:'temple',rise:.4,run:.55,count:16,yaw:Math.PI},
  {name:'animation lab',rise:.174,run:.56,count:10,yaw:0},
];

// Keep the collision query's one-step height limit, but check the solved
// mesh against all treads. A second riser is invisible from the lower one.
function climb({rise,run,count,yaw}:typeof flights[number],cls:ClassId,speed:number,hz:number) {
  const s=new Soldier(3,'Stairs',0,cls);
  s.yaw=yaw;
  s.state='alive';
  const rig=new CharacterRig(s,null);
  const {legL,legU,hips}=rig.joints;
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw),start=1.5;
  const floor=(x:number,z:number)=>rise*Math.max(0,Math.min(count,1+Math.floor((x*dx+z*dz)/run)));
  function ground(x:number,z:number,reference=0) {
    const y=floor(x,z);
    return y<=reference+.45?y:0;
  }
  const dt=1/hz,frame={dt,t:1,move:Math.min(1,speed/3.4),lie:0,prone:0,crouch:0,kick:0,reviving:false,ground};
  const joints=[hips,...legL,...rig.boot],last=joints.map(()=>new Vector3());
  const v=new Vector3(),ankle=new Vector3(),shin=new Vector3();
  const contacts:number[]=[],changes=[0,0,0];
  let previous=-1,penetration=0,slip=0,ankleGap=1,fold=-1;
  s.pos.set(-start*dx,0,-start*dz);
  for(let n=0;n*speed*dt<start+count*run+1;n++){
    s.gait.begin(s);
    s.pos.x+=speed*dt*dx;s.pos.z+=speed*dt*dz;
    s.pos.y=ground(s.pos.x,s.pos.z,s.pos.y);
    s.gait.finish(s,dt);
    s.speed=speed;frame.t+=dt;
    rig.root.position.copy(s.pos);rig.root.rotation.y=yaw;
    rig.update(s,frame);
    rig.root.updateMatrixWorld(true);
    const distance=n*speed*dt-start;
    for(let i=0;i<2;i++){
      const foot=rig.support[i],shoe=rig.boot[i];
      if(foot.planted) {
        const tread=Math.round(foot.world.y/rise);
        if(tread>contacts.length && tread<=count)contacts.push(i);
        if(previous===i)slip=Math.max(slip,shoe.getWorldPosition(v).distanceTo(last[i+3]));
      }
      if(distance<-.65 || distance>(count-1)*run+.35)continue;
      ankle.set(0,.072,0).applyMatrix4(shoe.matrixWorld);
      ankleGap=Math.min(ankleGap,legU[i].getWorldPosition(v).distanceTo(ankle));
      legL[i].getWorldPosition(shin).sub(ankle).normalize();
      fold=Math.max(fold,shin.dot(v.set(0,0,-1).transformDirection(shoe.matrixWorld)));
      for(const mesh of [shoe,rig.toes[i]]){
        const shape=mesh.geometry.getAttribute('position');
        for(let k=0;k<shape.count;k++){
          v.fromBufferAttribute(shape,k).applyMatrix4(mesh.matrixWorld);
          penetration=Math.max(penetration,floor(v.x,v.z)-v.y);
        }
      }
    }
    previous=rig.support.findIndex(f=>f.planted);
    joints.forEach((joint,j)=>{
      joint.getWorldPosition(v);
      const index=Math.ceil(j/2);
      if(n>0)changes[index]=Math.max(changes[index],last[j].distanceTo(v));
      last[j].copy(v);
    });
  }
  rig.disposeCape();
  return {contacts,changes,penetration,slip,ankleGap,fold};
}

it.each(flights)('alternates supports and clears every $name riser without folding the ankle',flight=>{
  for(const cls of ['scout','marksman','crewman','leader'] as const) {
    const m=climb(flight,cls,1.4,60);
    expect(m.contacts,cls).toHaveLength(flight.count);
    expect(m.contacts.every((side,i)=>!i||side!==m.contacts[i-1]),cls).toBe(true);
    expect(m.slip,cls).toBeLessThan(.003);
    expect(m.penetration,cls).toBeLessThan(.004);
    expect(m.ankleGap,cls).toBeGreaterThan(.13);
    expect(m.fold,cls).toBeLessThan(.85);
    expect(m.changes[0],cls).toBeLessThan(.066);
    expect(m.changes[1],cls).toBeLessThan(.175);
    expect(m.changes[2],cls).toBeLessThan(.16);
  }
});

it.each([30,60,120])('keeps the hips over reachable supports at a jog at %i Hz',hz=>{
  for(const flight of flights){
    const m=climb(flight,'scout',3.4,hz);
    expect(m.contacts,flight.name).toHaveLength(flight.count);
    expect(m.changes[0]*hz,flight.name).toBeLessThan(7);
    expect(m.changes[1]*hz,flight.name).toBeLessThan(23);
    expect(m.changes[2]*hz,flight.name).toBeLessThan(26);
    expect(m.slip,flight.name).toBeLessThan(.003);
  }
});
