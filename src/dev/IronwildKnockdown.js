import {Vector3,Quaternion,Euler} from 'three/webgpu';
import {FIGURE} from '../render/creatures/Figure';
import {solveLimb} from '../render/SoldierRig';
import {smoothstep} from '../core/math';

// Time, pelvis height, backward travel, pitch, roll, torso curl,
// left and right heel depth. Coordinates are in the fighter's frame.
const keys=[
 [0,.61,0,0,0,0,-.13,.13],
 [.09,.49,.085,.22,.08,-.04,-.16,.13],
 [.21,.24,.25,.59,.14,-.11,-.27,.02],
 [.31,.139,.31,1.565,.12,-.015,-.33,-.13],
 [.36,.165,.32,1.46,.09,-.04,-.32,-.14],
 [.44,.144,.32,1.545,.11,-.015,-.31,-.14],
 [.56,.19,.29,.92,.24,-.39,-.26,-.05],
 [.69,.239,.16,.31,.19,-.52,-.21,.26],
 [.77,.32,.08,-.08,.09,-.35,-.21,.32],
 [.88,.45,-.01,-.18,.04,-.15,-.21,.25],
 [1,.61,0,0,0,0,-.15,.12]
];
export function fallStage(t){
 return t<.3?'Falling':t<.46?'Grounded':t<.69?'Roll up':t<.82?'Brace': 'Rise';
}
export class Knockdown{
 constructor(r,impact,polish=true){
  this.grounded=polish&&r.character==='otter';
  this.lateral=Math.max(-1,Math.min(1,-(impact?.right??0)));
  this.entry=this.grounded?r.boot.map(boot=>boot.getWorldPosition(new Vector3())):null;
  this.scratch=new Vector3();
  this.level=new Quaternion();
  this.base=[new Vector3(),new Vector3()];
  this.baseTurn=[new Quaternion(),new Quaternion()];
  this.saved=[r.hips,r.spine,r.head,r.weapon,r.shield,...r.legU,...r.legL,...r.boot].map(o=>({o,p:new Vector3(),q:new Quaternion()}));
  this.values=new Float64Array(8);
 }
 restore(){
  if(!this.active)return;
  for(const {o,p,q} of this.saved){o.position.copy(p);o.quaternion.copy(q)}
  this.active=false;
 }
 apply(r,t){
  this.active=true;
  for(const {o,p,q} of this.saved){p.copy(o.position);q.copy(o.quaternion)}
  let i=1;
  while(i<keys.length-1&&keys[i][0]<t)i++;
  const a=keys[i-1],b=keys[i],u=(t-a[0])/(b[0]-a[0]);
  for(let j=1;j<8;j++){
   const m=(b[j]-(keys[i-2]||a)[j])*.5,n=((keys[i+1]||b)[j]-a[j])*.5;
   this.values[j]=a[j]+u*(m+u*(3*(b[j]-a[j])-2*m-n+u*(2*(a[j]-b[j])+m+n)));
  }
  const [,height,z,pitch,roll,curl,left,right]=this.values;
  const w=smoothstep(0,.14,t)*(1-smoothstep(.84,1,t));
  const h=r.hips,s=r.spine,shape=FIGURE[r.character];
  const socket=()=>s.position.clone().applyQuaternion(h.quaternion).add(h.position);
  const frame=()=>h.quaternion.clone().multiply(s.quaternion);
  if(this.grounded){
   // Cache the animated soles in actor space before displacing the pelvis.
   for(let j=0;j<2;j++){
    const q=this.baseTurn[j].copy(h.quaternion).multiply(r.legU[j].quaternion);
    this.base[j].copy(r.legU[j].position).applyQuaternion(h.quaternion).add(h.position)
     .addScaledVector(this.scratch.set(0,1,0).applyQuaternion(q),-shape.thigh)
     .add(this.scratch.copy(r.boot[j].position).applyQuaternion(q.multiply(r.legL[j].quaternion)));
    q.multiply(r.boot[j].quaternion);
   }
  }
  const old=socket(),inverse=frame().invert();
  h.position.lerp(new Vector3(-roll*.31,height,z),w);
  h.quaternion.slerp(new Quaternion().setFromEuler(new Euler(pitch,-roll,roll)),w);
  s.quaternion.slerp(new Quaternion().setFromEuler(new Euler(curl,.14,-roll*.42)),w);
  r.head.rotateX(-.25*w);
  if(this.grounded){
   h.position.x+=this.lateral*.16*w;
   h.rotateZ(-this.lateral*.25*w);
  }
  const delta=frame().multiply(inverse);
  for(const item of [r.weapon,r.shield]){
   item.position.sub(old).applyQuaternion(delta).add(socket());
   item.quaternion.premultiply(delta);
  }
  const inv=h.quaternion.clone().invert();
  for(let j=0;j<2;j++){
   const sign=j?1:-1,upper=r.legU[j],lower=r.legL[j],boot=r.boot[j];
   const calf=shape.shin-(this.grounded?.04:0);
   const target=new Vector3(sign*.17,.072,j?right:left);
   if(this.grounded){
    // Blend ankle targets before the solve. Blending the hip and knee
    // independently buried both soles during the last part of the rise.
    const heel=this.base[j],level=this.baseTurn[j];
    const tuck=smoothstep(.42,.62,t)*(1-smoothstep(.63,.79,t));
    const step=smoothstep(.09,.19,t)*(1-smoothstep(.19,.3,t));
    const lift=j?.087*tuck:.052*step;
    target.x+=this.lateral*.08*w;
    target.y+=lift;
    level.slerp(this.level,w);
    // During the first impulse the ordinary gait can still launch a
    // running step. Retain the visible contact instead of sampling it.
    if(t<.14){
     r.root.worldToLocal(heel.copy(this.entry[j]));
     level.identity();
    }
    heel.y=Math.max(0,heel.y);
    target.lerp(heel,1-w);
    target.addScaledVector(this.scratch.set(0,.072,0).applyQuaternion(level),1-w);
   }
   target.sub(h.position).applyQuaternion(inv);
   const pole=new Vector3(sign*.36,.54,-1).applyQuaternion(inv);
   if(this.grounded&&w<1){
    // Match the original knee plane at each end of the fall. The rig
    // measures the shin to the sole, so the solver needs ankle length.
    const source=this.scratch.set(0,-1,0).applyQuaternion(upper.quaternion);
    pole.lerp(source,1-w);
   }
   solveLimb(upper,lower,target,shape.thigh,calf,pole);
   if(!this.grounded){
    upper.quaternion.slerp(this.saved[5+j].q,1-w);
    lower.quaternion.slerp(this.saved[7+j].q,1-w);
   }
   const sole=h.quaternion.clone().multiply(upper.quaternion).multiply(lower.quaternion).invert();
   if(this.grounded)boot.quaternion.copy(sole).multiply(this.baseTurn[j]);
   else boot.quaternion.slerp(sole,w);
   boot.position.set(0,-.072,0).applyQuaternion(boot.quaternion);
   boot.position.y-=calf;
  }
 }
}
