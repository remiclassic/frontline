import {expect,it} from 'vitest';
import {Mesh,Object3D,Vector3} from 'three/webgpu';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import {FieldCape} from '../src/render/creatures/FieldCape';
import {FIGURE} from '../src/render/creatures/Figure';
import type {CharacterId} from '../src/render/creatures/Fox';
import {characterKit,characterLabel} from '../src/render/creatures/Species';
import {expressiveHead} from '../src/render/creatures/Faces';
import {Soldier} from '../src/sim/Soldier';

class Sample extends CharacterRig {
  get surface(){return this.spine.children[0];}
  get face(){return this.head.geometry;}
  heightRange(root:Object3D){
    const p=new Vector3();
    let min=Infinity,max=-Infinity;
    this.root.updateMatrixWorld(true);
    root.traverseVisible(o=>{
      if(!(o instanceof Mesh))return;
      const positions=o.geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        const y=p.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld).y;
        min=Math.min(min,y);max=Math.max(max,y);
      }
    });
    return {min,max};
  }
}

it('shares the expressive head and swaps to a single face without losing triangles or finish',()=>{
  for(const id of Object.keys(FIGURE) as CharacterId[]){
    const hero=characterKit(id,0).head;
    const parts=expressiveHead(id,hero);
    expect(expressiveHead(id,hero)).toBe(parts);
    for(const key of ['position','normal','color','finish']){
      const count=parts.expression.attributes[key].count;
      expect(count).toBeGreaterThan(0);
      expect(count+parts.skull.attributes[key].count).toBe(hero.attributes[key].count);
    }
    const s=new Soldier(4,id,0,characterLabel(id).cls);
    const rig=new Sample(s,null,'nwc',false,id);
    const eyes=rig.root.getObjectByName('Gaze') as Mesh;
    expect(eyes.geometry).toBe(parts.expression);
    rig.setLod(1);
    expect(eyes.visible).toBe(false);
    expect(rig.face).toBe(characterKit(id,1).head);
    rig.setLod(0);
    expect(eyes.visible).toBe(true);
    expect(rig.face).toBe(parts.skull);
  }
});

it('leads a glance, settles the load after acceleration and bounds a long frame',()=>{
  const s=new Soldier(1,'Bramble',0,'rifleman');
  s.state='alive';s.lastHurtT=s.lastShotT=-99;
  const rig=new Sample(s,null,'nwc',false,'badger');
  const eyes=rig.root.getObjectByName('Gaze')!;
  let t=8;
  const step=(dt:number)=>{
    rig.update(s,{dt,t:t+=dt,lie:0,prone:0,crouch:0,move:0,kick:0,reviving:false,ground:()=>0});
    expect(Math.abs(rig.surface.position.y)).toBeLessThanOrEqual(.009);
    expect(Math.abs(eyes.rotation.y)).toBeLessThanOrEqual(.03);
  };
  rig.attention=.4;rig.friendly=1;
  s.gait.accelForward=32;s.gait.accelSide=-37;
  step(1/30);
  expect(eyes.rotation.y).toBeGreaterThan(0);
  expect(eyes.scale.y).toBeGreaterThan(1);
  step(.16);
  expect(Math.abs(rig.surface.position.y)).toBeGreaterThan(.001);
  s.gait.accelForward=s.gait.accelSide=0;
  rig.attention=0;
  for(let i=0;i<60;i++)step(1/30);
  expect(rig.surface.position.y).toBeCloseTo(0,6);
  expect(rig.surface.rotation.z).toBeCloseTo(0,5);
  expect(eyes.rotation.y).toBeCloseTo(0,6);
});

it('keeps shared cape patterns independent and matches Three face normals through motion',()=>{
  const kit=characterKit('fox',0);
  const first=new FieldCape(kit.cape,kit.capeDrop), second=new FieldCape(kit.cape,kit.capeDrop);
  first.pose(.1,.7,1);
  const resting=first.mesh.geometry.attributes.position.array.slice();
  const g=second.mesh.geometry;
  second.target.set(.6,-.3,.9);
  for(const phase of [0,.67,1.8]){
    second.step(1/30,1);
    second.pose(phase,.94,phase===0?0:1);
    const reference=g.clone();
    reference.computeVertexNormals();
    expect(g.attributes.normal.array).toEqual(reference.attributes.normal.array);
    reference.dispose();
  }
  expect(g.attributes.position.array).not.toEqual(resting);
  expect(first.mesh.geometry.attributes.position.array).toEqual(resting);
  first.mesh.geometry.dispose();
  g.dispose();
});

it('bends the cape train while keeping adjoining fabric and trim joined through LOD swaps',()=>{
  const s=new Soldier(1,'Hawthorn',0,'leader');
  s.state='alive';s.sprinting=true;s.speed=6;
  s.gait.active=true;s.gait.speed=6;s.gait.forward=1;s.gait.turnRate=5;
  const rig=new Sample(s,null);
  for(let i=0;i<34;i++){
    s.walkPhase+=.23;
    rig.update(s,{dt:1/60,t:8+i/60,lie:0,prone:0,crouch:0,move:1,kick:0,reviving:false,ground:()=>0});
  }
  const vertices=(span:Mesh)=>{
    const entries=new Map<string,Vector3>(), positions=span.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      const point=new Vector3().fromBufferAttribute(positions,i);
      entries.set(point.toArray().join(','),point.applyMatrix4(span.matrixWorld));
    }
    return entries;
  };
  for(const lod of [0,1,0] as const){
    rig.setLod(lod);
    rig.root.updateMatrixWorld(true);
    const kit=characterKit('fox',lod), yoke=rig.root.getObjectByProperty('geometry',kit.cape[0]) as Mesh;
    const bands=yoke.children[0].children.filter(o=>o.visible) as Mesh[];
    if(!lod){
      expect(bands).toHaveLength(1);
      const positions=bands[0].geometry.attributes.position;
      const points=new Map<string,Vector3>();
      let index=0, motion=0;
      for(const panel of kit.cape.slice(1)){
        const rest=panel.attributes.position;
        let joined=0;
        const previous=new Set(points.keys());
        for(let i=0;i<rest.count;i++){
          const p=new Vector3().fromBufferAttribute(rest,i), key=p.toArray().join(',');
          const moved=new Vector3().fromBufferAttribute(positions,index++);
          if(previous.has(key))joined++;
          if(points.has(key))expect(moved.distanceTo(points.get(key)!)).toBeLessThan(.000001);
          points.set(key,moved);
          if(p.y>=0)expect(moved.distanceTo(p)).toBeLessThan(.000001);
          motion=Math.max(motion,p.distanceTo(moved));
        }
        if(previous.size)expect(joined).toBeGreaterThanOrEqual(10);
      }
      expect(index).toBe(positions.count);
      expect(motion).toBeGreaterThan(.08);
      continue;
    }
    expect(bands).toHaveLength(kit.cape.length-1);
    const atRest=new Vector3(0,-kit.capeDrop,0), moving=atRest.clone().applyMatrix4(bands[bands.length-1].matrix);
    expect(moving.distanceTo(atRest)).toBeGreaterThan(.025);
    expect(bands[0].matrix.equals(bands[bands.length-1].matrix)).toBe(false);
    for(let i=1;i<bands.length;i++){
      const upper=vertices(bands[i-1]),lower=vertices(bands[i]);
      const seam=[...upper].filter(([key])=>lower.has(key));
      expect(seam.length).toBeGreaterThanOrEqual(10);
      for(const [key,point] of seam)expect(point.distanceTo(lower.get(key)!)).toBeLessThan(.000001);
    }
  }
});

it('lays the full brush alongside the body in prone and both resting fall poses',()=>{
  for(const id of Object.keys(FIGURE) as CharacterId[])for(const pose of [0,1,2]){
    const s=new Soldier(pose,id,0,characterLabel(id).cls);
    s.state=pose===2?'alive':'down';
    s.prone=pose===2;
    const rig=new Sample(s,null,'nwc',false,id);
    const tail=rig.root.getObjectByProperty('geometry',characterKit(id,0).tail[0]) as Mesh;
    rig.update(s,{dt:.05,t:8,lie:+!s.prone,prone:+s.prone,crouch:0,move:0,kick:0,reviving:false,ground:()=>0});
    const {min,max}=rig.heightRange(tail);
    expect(min,id+' '+pose).toBeGreaterThan(-.012);
    expect(max,id+' '+pose).toBeLessThan(.44);
  }
});

it('rests on the floor with the full visible body clear in both fall directions and on either knee',()=>{
  for(const id of Object.keys(FIGURE) as CharacterId[])for(const pose of [0,1,2,3]){
    const s=new Soldier(pose,id,0,characterLabel(id).cls);
    s.state='down';
    const rig=new Sample(s,null,'nwc',false,id);
    for(let i=0;i<45;i++){
      rig.update(s,{dt:.04,t:i*.04+8,lie:1,prone:0,crouch:0,move:0,kick:0,reviving:false,ground:()=>0});
    }
    for(const lod of [0,1] as const){
      rig.setLod(lod);
      const {min}=rig.heightRange(rig.root);
      const poseName=id+' fall '+pose+' LOD '+lod;
      expect.soft(min,poseName).toBeGreaterThan(-.015);
      expect.soft(min,poseName).toBeLessThan(.03);
    }
  }
});

it('ripples across the sprinting hem, carries momentum through a stop and settles',()=>{
  const s=new Soldier(3,'Hawthorn',0,'leader');
  s.state='alive';s.gait.active=true;
  const rig=new Sample(s,null);
  const train=rig.root.getObjectByName('Flowing train') as Mesh;
  const kit=characterKit('fox',0), rest=kit.cape.slice(1).flatMap(g=>{
    const p=g.attributes.position;
    return Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i));
  });
  const edge=rest.filter(p=>p.y<-.85*kit.capeDrop).sort((a,b)=>a.x-b.x);
  const left=rest.indexOf(edge[0]),right=rest.indexOf(edge[edge.length-1]);
  const delta=(i:number)=>new Vector3().fromBufferAttribute(train.geometry.attributes.position,i).sub(rest[i]);
  let t=0;
  const step=(move:number)=>{
    s.sprinting=!!move;s.speed=s.gait.speed=move*7;s.gait.forward=move;
    s.walkPhase+=.23*move;
    rig.update(s,{dt:1/60,t:t+=1/60,lie:0,prone:0,crouch:0,move,kick:0,reviving:false,ground:()=>0});
    return delta(left).z-delta(right).z;
  };
  for(let i=0;i<90;i++)step(1);
  const twist=Array.from({length:120},()=>step(1));
  expect(Math.max(...twist)-Math.min(...twist)).toBeGreaterThan(.09);
  for(let i=0;i<6;i++)step(0);
  expect(delta(left).z+delta(right).z).toBeGreaterThan(.14);
  for(let i=0;i<180;i++)step(0);
  expect(delta(left).length()).toBeLessThan(.065);
  expect(delta(right).length()).toBeLessThan(.065);
});
