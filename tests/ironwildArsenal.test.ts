import {expect,it} from 'vitest';
import {Vector3,Triangle} from 'three/webgpu';
import {ArsenalStudy,roster,weapons} from '../src/dev/IronwildArsenal';
import {FIGURE} from '../src/render/creatures/Figure';

for(const name of Object.keys(weapons)){
 it('arsenal '+name+' completes across all bodies',()=>{
  const v=new Vector3(),w=new Vector3();
  let peak=0;
  for(const id of roster){
   const study=new ArsenalStudy(id,name),r=study.rig;
   let combo=0;
   for(let n=0;n<325&&!study.done;n++){
    study.step();r.root.updateMatrixWorld(true);
    combo=Math.max(combo,study.f.combo);
    for(let j=0;j<2;j++){
     r.joints.paws[j].mesh.getWorldPosition(v);
     if(!Number.isFinite(v.lengthSq()))throw Error(name+' '+id+' '+n);
     if(!study.props.length)continue;
     const shape=FIGURE[id as keyof typeof FIGURE];
     const span=(shape.arm+shape.fore-.009)*.48;
     const item=study.props[name==='spear'?0:j];
     item.localToWorld(w.set(0,name==='spear'&&!j?span:0,0));
     peak=Math.max(peak,w.distanceTo(v));
    }
   }
   expect(study.done,id).toBe(true);
   expect(combo,id).toBe(3);
   study.dispose();
  }
  expect(peak).toBeLessThan(.01);
 },30000);
}
for(const action of ['pommel','half','draw','carry']){
 it('arsenal '+action+' seats the grip through the study',()=>{
  const v=new Vector3(),w=new Vector3();
  let err=0,ground=10;
  for(const id of roster){
   const study=new ArsenalStudy(id,action==='draw'?'sabre':'longsword',action),r=study.rig;
   for(let n=0;n<235&&!study.done;n++){
    study.step();
    for(let j=0;j<2;j++){
     if(!j&&(action==='draw'||action==='carry'||study.handling.open>.01))continue;
     r.joints.paws[j].mesh.getWorldPosition(v);
     r.weapon.localToWorld(w.set(0,j?0:study.handling.values[10],0));
     err=Math.max(err,w.distanceTo(v));
    }
    ground=Math.min(ground,r.weapon.localToWorld(w.set(action==='draw'?.158:0,action==='draw'?.962:1.27,0)).y);
   }
   expect(study.done).toBe(true);
   study.dispose();
  }
  expect(err).toBeLessThan(.01);
  expect(ground).toBeGreaterThan(.01);
 },30000);
}
for(const name of Object.keys(weapons)){
 it('paired finish '+name+' makes contact and settles',()=>{
  const errors:number[]=[];
  let grip=0;const point=new Vector3(),palm=new Vector3();
  for(const id of roster){
   const study=new ArsenalStudy(id,name,'execution'),pair=study.execution;
   for(let n=0;n<=pair.end;n++){
    study.step();
    expect(pair.burst.visible).toBe(n>=pair.impact&&n<pair.impact+13);
    if(n===pair.impact){
     errors.push(pair.error);
     // Independently verify the impact against the visible receiver.
     const v=pair.other,tri=new Triangle(),near=new Vector3();
     const hit=study.rig.root.localToWorld(pair.point.clone());
     let gap=Infinity;
     for(const mesh of [v.spine.children[0],v.head,...v.armU]){
      const p=mesh.worldToLocal(hit.clone()),g=mesh.geometry;
      for(let j=0;j<(g.index?.count??g.attributes.position.count);j+=3){
       tri.a.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(j):j);
       tri.b.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(j+1):j+1);
       tri.c.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(j+2):j+2);
       gap=Math.min(gap,p.distanceTo(tri.closestPointToPoint(p,near)));
      }
     }
     expect(gap).toBeLessThan(.01);
     if(name==='longsword'||name==='sabre'){
      expect(Math.abs(pair.contact[2])).toBeLessThan(.001);
      // Match a non-central point on the sharpened taper.
      const [x,y]=pair.contact;
      const expected=name==='longsword'?-.038*(1.27-y)/.104:.158-(.962-y)*.087/.081;
      expect(Math.abs(x-expected)).toBeLessThan(.002);
     }
    }
    if(name!=='unarmed'){
     const item=name==='daggers'?study.props[1]:name==='spear'?study.props[0]:study.rig.weapon;
     study.rig.joints.paws[1].mesh.getWorldPosition(palm);
     grip=Math.max(grip,item.getWorldPosition(point).distanceTo(palm));
     if(pair.gap){
      study.rig.joints.paws[0].mesh.getWorldPosition(palm);
      grip=Math.max(grip,item.localToWorld(point.set(0,pair.gap,0)).distanceTo(palm));
     }
    }
   }
   expect(study.done).toBe(true);
   study.dispose();
  }
  expect(grip).toBeLessThan(.01);
  expect(Math.max(...errors)).toBeLessThan(.01);
 },30000);
}
