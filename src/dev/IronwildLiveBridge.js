import {Vector3,Quaternion} from 'three/webgpu';
import {smoothstep} from '../core/math';
import {solveLimb} from '../render/SoldierRig';
import {FIGURE} from '../render/creatures/Figure';

// Transfer the actual last rendered pose into the pair's local frame.
// Reconstruct the equipment around the blended wrists, including the
// leading hand of a spear and the trailing hand of a great weapon.
export function bridge(old,r,props,group){
 const from=old.rig;
 const start=group.worldToLocal(from.root.getWorldPosition(new Vector3()));
 const angle=group.getWorldQuaternion(new Quaternion()).invert().multiply(from.root.getWorldQuaternion(new Quaternion()));
 const parts=o=>[o.hips,o.spine,o.head,...o.legU,...o.legL,...o.boot,...o.armU,...o.armL,...o.paws.map(p=>p.mesh),o.weapon,o.shield,...o.ears,...o.tail];
 const prior=parts(from).concat(old.props);
 const bones=parts(r).concat(props).map((bone,i)=>[bone,prior[i].position.clone(),prior[i].quaternion.clone()]);
 const kind=old.kind,two=['longsword','maul','spear','axe'].includes(kind);
 const item=props.at(-1)||r.weapon;
 const off=kind==='shield'?r.shield:kind==='daggers'?props[0]:null;
 const shape=FIGURE[r.character],down=new Vector3(0,-1,0);
 const toLocal=o=>r.root.worldToLocal(o.getWorldPosition(new Vector3()));
 const palm=i=>toLocal(r.paws[i].mesh);
 const original=two?from.paws[0].mesh.getWorldPosition(new Vector3()):null;
 const initialGap=two?(old.props[0]||from.weapon).worldToLocal(original).y:0;
 const soles=rig=>rig.boot.map(b=>({p:b.getWorldPosition(new Vector3()),q:b.getWorldQuaternion(new Quaternion())}));
 const entry=soles(from);
 let first=entry[1].p.y>entry[0].p.y?1:0;
 const travel=r.root.position.clone();
 // When opening a long gap, the rear foot must clear the front foot
 // first. Moving the lifted lead boot first would cross the legs.
 let initialized=false;
 return (u,phase)=>{
  const exit=soles(r);
  if(!initialized){
   initialized=true;
   travel.copy(r.root.position).sub(start).applyQuaternion(group.quaternion);
   if(travel.length()>.24){
    first=entry[1].p.clone().sub(entry[0].p).dot(travel)>0?1:0;
   }
  }
  const finalGap=two?item.worldToLocal(r.paws[0].mesh.getWorldPosition(new Vector3())).y:0;

  r.root.position.lerp(start,1-u);r.root.quaternion.slerp(angle,1-u);
  for(const [bone,p,q] of bones){
   bone.position.lerp(p,1-u);bone.quaternion.slerp(q,1-u);
  }
  // Take up the separation in two beats rather than sliding both feet.
  for(let i=0;i<2;i++){
   const early=first===i;
   const t=smoothstep(early?0:.44,early?.56:1,phase);
   const a=entry[i],b=exit[i],stride=a.p.distanceTo(b.p);
   const target=a.p.clone().lerp(b.p,t);
   target.y=Math.max(0,target.y)+Math.sin(Math.PI*t)*Math.min(.095,stride*.34);
   const sole=a.q.clone().slerp(b.q,t);
   target.add(new Vector3(0,.072,0).applyQuaternion(sole));
   const top=r.legU[i],shin=r.legL[i],boot=r.boot[i];
   const pole=new Vector3(i?.4:-.4,.38,-1).applyQuaternion(r.hips.quaternion.clone().invert());
   const hip=r.hips.getWorldQuaternion(new Quaternion());
   const oldA=top.quaternion.clone(),oldB=shin.quaternion.clone();
   solveLimb(top,shin,r.hips.worldToLocal(target),shape.thigh,shape.shin-.04,pole);
   const weight=smoothstep(0,.1,u)*(1-smoothstep(.89,1,u));
   top.quaternion.slerp(oldA,1-weight);shin.quaternion.slerp(oldB,1-weight);
   boot.quaternion.slerp(hip.multiply(top.quaternion).multiply(shin.quaternion).invert().multiply(sole),weight);
   const offset=new Vector3(0,-.072,0).applyQuaternion(boot.quaternion);
   offset.y-=shape.shin-.04;
   boot.position.lerp(offset,weight);
  }
  const low=Math.min(...r.boot.map(b=>b.getWorldPosition(new Vector3()).y));
  const drop=Math.min(.09,low)*smoothstep(0,.09,u)*(1-smoothstep(.94,1,u));
  r.hips.position.y-=drop;
  if(kind!=='unarmed'){
   const right=palm(1),left=palm(0);
   item.position.copy(right);
   if(off)off.position.copy(left);
   if(two){
    const gap=initialGap+(finalGap-initialGap)*u;
    const axis=new Vector3(0,1,0).applyQuaternion(item.quaternion);
    const along=left.clone().sub(right).normalize().multiplyScalar(Math.sign(gap));
    item.quaternion.premultiply(new Quaternion().setFromUnitVectors(axis,along));
    const inv=r.hips.quaternion.clone().multiply(r.spine.quaternion).invert();
    const shoulders=r.armU.map(o=>toLocal(o));
    const reach=shape.arm+shape.fore-.003;
    for(let j=0;j<10;j++){
     right.sub(shoulders[1]).clampLength(0,reach).add(shoulders[1]);
     left.copy(right).addScaledVector(along,gap).sub(shoulders[0]).clampLength(0,reach).add(shoulders[0]);
     right.copy(left).addScaledVector(along,-gap);
    }
    item.position.copy(right);
    for(let i=0;i<2;i++){
     const top=r.armU[i],elbow=r.armL[i],wrist=r.paws[i].mesh;
     const hand=(i?right:left).sub(shoulders[i]).applyQuaternion(inv).add(top.position);
     const pole=down.clone().applyQuaternion(top.quaternion);
     const grip=top.quaternion.clone().multiply(elbow.quaternion).multiply(wrist.quaternion);
     solveLimb(top,elbow,hand,shape.arm,shape.fore,pole);
     wrist.quaternion.copy(top.quaternion).multiply(elbow.quaternion).invert().multiply(grip);
    }
   }
  }
  r.root.updateMatrixWorld(true);
  for(const p of r.paws)p.mesh.skeleton.update();
 };
}
