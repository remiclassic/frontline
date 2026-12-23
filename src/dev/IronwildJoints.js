import {Quaternion,Vector3} from 'three/webgpu';
import {FIGURE} from '../render/creatures/Figure';
import {solveLimb} from '../render/SoldierRig';

const down=new Vector3(0,-1,0);
const rim=new Vector3(),point=new Vector3(),swing=new Quaternion(),level=new Quaternion();
const normal=new Vector3();
// Locate the lowest vertex in equipment space. A kite has an asymmetric
// point and a sabre has a curved tip, so the local Y axis is insufficient.
function clearance(item){
 const a=item.geometry.attributes.position;
 normal.set(0,1,0).applyQuaternion(level.copy(item.quaternion).invert());
 let min=Infinity;
 for(let k=0;k<a.count;k++){
  const h=normal.x*a.getX(k)+normal.y*a.getY(k)+normal.z*a.getZ(k);
  if(h<min){min=h;rim.fromBufferAttribute(a,k)}
 }
 return item.position.y+min;
}
// Keep the handle fixed. Turn the leading edge about the hand, then
// check the adjacent facet in case it became the new low point.
export function clearHeldEdge(item){
 for(let i=0;i<4;i++){
  const gap=clearance(item);
  if(gap>=.005)break;
  rim.applyQuaternion(item.quaternion);
  const length=rim.length();
  const h=.008-item.position.y;
  point.copy(rim).setY(0);
  if(point.lengthSq()<1e-6)point.set(-1,0,0);
  point.setLength(Math.sqrt(Math.max(0,length*length-h*h))).y=h;
  item.quaternion.premultiply(swing.setFromUnitVectors(rim.normalize(),point.normalize()));
 }
}

// Preserve the elbow bend plane across the hand/shoulder singularity.
// A fixed hint alone flips sides when the sword crosses that line.
function guideArm(r,pair,dt,i){
 const arm=r.armU[i],fore=r.armL[i],paw=r.paws[i].mesh;
 const shape=FIGURE[r.character],weapon=i?r.weapon:r.shield;
 const state=r.protector;
 const old=i?state.armGuide:state.shieldGuide;
 const raw=weapon.quaternion.clone();
 const strike=pair.attack.endsWith('3')?59:pair.impact;
 const contact=i&&pair.source.weapon==='sabre'&&Math.abs(pair.frame-strike)<7;
 // Carry equipment orientation across abrupt reversals in captured
 // chest rotation. The actual cut remains controlled by SurfaceContact.
 if(old?.pair===pair&&!contact){
  weapon.quaternion.copy(old.turn.rotateTowards(weapon.quaternion,dt*(i?18:14)));
  const push=weapon.position.clone().sub(old.position).clampLength(0,dt*8.4);
  weapon.position.copy(old.position).add(push);
 }
 // As the torso dives under a throw, fold the shield arm toward the
 // ribs first. The residual tip correction then requires less wrist roll.
 if(!i&&weapon.position.y<.68){
  const raise=Math.min(.24,Math.max(0,.036-clearance(weapon)));
  weapon.position.y+=raise;
 }
 const hand=r.spine.worldToLocal(weapon.getWorldPosition(new Vector3()));
 const reach=hand.clone().sub(arm.position);
 const axis=reach.clone().normalize();
 const hint=down.clone().applyQuaternion(arm.quaternion);
 const tangent=hint.addScaledVector(axis,-hint.dot(axis));
 if(tangent.lengthSq()<1e-6)tangent.set(1,-1,0).projectOnPlane(axis);
 tangent.normalize();
 if(old?.pair===pair){
  const angle=axis.angleTo(old.axis);
  if(angle>dt*16){
   const arc=new Quaternion().setFromUnitVectors(old.axis,axis);
   axis.copy(old.axis).applyQuaternion(new Quaternion().slerp(arc,dt*16/angle));
  }
 }
 const palm=arm.quaternion.clone().multiply(fore.quaternion).multiply(paw.quaternion);
 if(old?.pair===pair){
  const pole=old.pole.applyQuaternion(new Quaternion().setFromUnitVectors(old.axis,axis));
  const turn=Math.atan2(axis.dot(pole.clone().cross(tangent)),pole.dot(tangent));
  tangent.copy(pole.applyAxisAngle(axis,Math.max(-dt*8,Math.min(dt*8,turn))));
 }
 const a=shape.arm,b=shape.fore;
 const bend=Math.acos(Math.max(-1,Math.min(1,(reach.lengthSq()-a*a-b*b)/(2*a*b))));
 let flex=Math.min(2.48,bend);
 if(old?.pair===pair)flex=Math.min(old.flex+dt*18,Math.max(old.flex-dt*18,flex));
 const span=Math.sqrt(a*a+b*b+2*a*b*Math.cos(flex));
 hand.copy(arm.position).addScaledVector(axis,span);
 weapon.position.copy(r.root.worldToLocal(r.spine.localToWorld(hand.clone())));
 {
  if(weapon.position.y<(i?1.01:.68))clearHeldEdge(weapon);
  const basis=r.hips.quaternion.clone().multiply(r.spine.quaternion);
  const turn=weapon.quaternion.clone().multiply(raw.invert());
  palm.premultiply(basis).premultiply(turn).premultiply(basis.invert());
 }
 solveLimb(arm,fore,hand,a,b,tangent);
 const wrist=arm.quaternion.clone().multiply(fore.quaternion).invert().multiply(palm);
 if(old?.pair===pair)wrist.copy(old.wrist.rotateTowards(wrist,dt*16));
 paw.quaternion.copy(wrist);
 state[i?'armGuide':'shieldGuide']={pair,pole:tangent,axis,flex,wrist,turn:weapon.quaternion.clone(),position:weapon.position.clone()};
 r.root.updateMatrixWorld(true);
 paw.skeleton.update();
}
export function guideSwordArm(r,pair,dt){
 guideArm(r,pair,dt,1);
 if(r.shield.visible)guideArm(r,pair,dt,0);
}
// Keep the toe from folding up against the shin in the low poses.
// Correct swing only, preserving the captured foot heading and support.
export function guideAnkles(r,standing=false){
 let lift=0;
 for(const boot of r.boot){
  const shaft=down.clone().applyQuaternion(boot.quaternion);
  const angle=shaft.angleTo(down);
  const limit=1.20;
  if(angle>limit){
   const correction=new Quaternion().setFromUnitVectors(shaft,down);
   boot.quaternion.premultiply(new Quaternion().slerp(correction,1-limit/angle));
   boot.updateWorldMatrix(true,true);
  }
  // Boot origins describe a heel contact. When the toe is lower than
  // the heel, rock the boot back toward level within the ankle budget.
  const m=boot.matrixWorld.elements;
  if(m[13]>.34)continue;
  const a=boot.geometry.attributes.position;
  let low=0;
  for(let k=0;k<a.count;k++)low=Math.min(low,m[1]*a.getX(k)+m[5]*a.getY(k)+m[9]*a.getZ(k)+m[13]);
  if(low>=-.003)continue;
  const basis=boot.parent.getWorldQuaternion(level);
  const sole=point.set(0,1,0).applyQuaternion(boot.quaternion).applyQuaternion(basis);
  swing.setFromUnitVectors(sole,normal.set(0,1,0));
  const fraction=Math.min(1,-low*4.2/Math.max(.001,2*Math.acos(Math.min(1,swing.w))));
  swing.slerp(new Quaternion(),1-fraction);
  const trial=boot.quaternion.clone().premultiply(basis).premultiply(swing).premultiply(basis.invert());
  const bend=down.angleTo(point.copy(down).applyQuaternion(trial));
  if(bend>limit)trial.premultiply(new Quaternion().slerp(swing.setFromUnitVectors(point,down),1-limit/bend));
  boot.quaternion.copy(trial);
  boot.updateWorldMatrix(true,true);
  // If leveling the boot leaves the sole buried during a fall, lift the
  // extended leg from the hip. Preserve knee and ankle flexion.
  const thigh=boot.parent.parent;
  for(let pass=0;pass<4;pass++){
   let depth=0;
   for(let k=0;k<a.count;k++){
    const y=m[1]*a.getX(k)+m[5]*a.getY(k)+m[9]*a.getZ(k)+m[13];
    if(y<depth){depth=y;point.fromBufferAttribute(a,k)}
   }
   if(depth>=-.003)break;
   const pivot=thigh.getWorldPosition(new Vector3());
   point.applyMatrix4(boot.matrixWorld).sub(pivot);
   const lever=Math.hypot(point.x,point.z);
   if(lever<.10){
    // With the heel directly beneath the hip, the knee has better
    // leverage. Limit the correction to the existing hinge plane.
    const shin=boot.parent;
    const axis=new Vector3().crossVectors(down,down.clone().applyQuaternion(shin.quaternion));
    if(axis.lengthSq()<1e-7)break;
    axis.normalize();
    const local=shin.parent.getWorldQuaternion(level).invert();
    const offset=point.add(pivot).sub(shin.getWorldPosition(new Vector3())).applyQuaternion(local);
    const gradient=offset.cross(normal.set(0,1,0).applyQuaternion(local)).dot(axis);
    if(Math.abs(gradient)<.055)break;
    const bend=down.angleTo(down.clone().applyQuaternion(shin.quaternion));
    const step=Math.max(-.065,-bend+.035,Math.min(.065,2.45-bend,-depth/gradient));
    shin.quaternion.premultiply(swing.setFromAxisAngle(axis,step));
    shin.updateWorldMatrix(true,true);
    continue;
   }
   const parent=thigh.parent.getWorldQuaternion(level);
   normal.set(-point.z,0,point.x).normalize().applyQuaternion(parent.invert());
   thigh.quaternion.premultiply(swing.setFromAxisAngle(normal,Math.min(.078,-depth/lever)));
   thigh.updateWorldMatrix(true,true);
  }
  if(standing)for(let i=0;i<a.count;i++){
   lift=Math.max(lift,-(m[1]*a.getX(i)+m[5]*a.getY(i)+m[9]*a.getZ(i)+m[13]));
  }
 }
 // During the final rise a straight support leg can exhaust both hinge
 // ranges. Raise the pelvis and attached items together as a last resort.
 if(lift>.003){
  for(const part of [r.hips,r.weapon,r.shield])part.position.y+=lift;
  r.root.updateMatrixWorld(true);
 }
}
