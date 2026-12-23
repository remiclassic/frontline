import {BufferGeometry,BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide} from 'three/webgpu';
import {Vector3,Quaternion,Euler} from 'three/webgpu';
import {smoothstep,clamp,damp} from '../core/math';
import {solveLimb} from '../render/SoldierRig';

// Phase, hand xyz relative to shoulder height, blade yaw/elevation/edge,
// chest yaw, pitch, bank, knee compression and lateral shift.
const guard=[0,.34,-.19,-.29,.77,.42,.25,-.32,-.08,.05,.045,.01];
const left=[1,-.235,-.21,-.335,-1.64,-.53,-.46,.87,-.19,.14,.107,-.075];
const high=[1,.435,.085,-.174,1.88,.69,.25,-.91,.015,-.16,.068,.062];
const cuts=[
 [guard,[.23,.48,.065,-.09,2.07,.54,.27,-.97,.014,-.14,.092,.085],
 [.36,.448,.077,-.32,1.28,.42,.18,-.58,-.082,-.14,.074,.025],
 [.51,.101,-.033,-.576,-.05,-.06,-.22,.47,-.22,-.018,.13,-.063],
 [.69,-.211,-.177,-.402,-1.33,-.46,-.43,.99,-.248,.136,.145,-.086],left],
 [[0,...left.slice(1)],[.18,-.254,-.264,-.278,-1.9,-.68,-.67,1,-.2,.166,.166,-.083],
 [.41,-.075,-.14,-.54,-.56,-.27,-.35,.36,-.18,.065,.133,-.03],
 [.56,.232,.034,-.531,.54,.27,.15,-.36,-.096,-.064,.076,.043],
 [.77,.474,.138,-.24,1.71,.73,.34,-.99,.055,-.147,.045,.074],high],
 [[0,...high.slice(1)],[.21,.342,.293,-.07,1.49,1.72,.27,-.76,.123,-.175,.104,.085],
 [.335,.243,.328,-.228,.67,1.54,.14,-.43,.074,-.118,.066,.036],
 [.475,.105,.012,-.555,-.045,.013,-.08,.48,-.262,.064,.164,-.065],
 [.62,-.107,-.326,-.405,-.51,-.967,-.34,.88,-.353,.167,.217,-.081],
 [.76,-.062,-.303,-.36,-.86,-.813,-.45,.7,-.28,.116,.182,-.06],
 [1,...guard.slice(1)]]
];
function keyAt(keys,t,out){
 let i=1;
 while(i<keys.length-1&&keys[i][0]<t)i++;
 const a=keys[i-2],b=keys[i-1],c=keys[i],d=keys[i+1],span=c[0]-b[0],u=clamp((t-b[0])/span,0,1);
 for(let j=1;j<b.length;j++){
  const m=a?span*(c[j]-a[j])/(c[0]-a[0]):0,n=d?span*(d[j]-b[j])/(d[0]-b[0]):0;
  out[j]=b[j]+u*(m+u*(3*(c[j]-b[j])-2*m-n+u*(2*(b[j]-c[j])+m+n)));
 }
}
const V=Vector3,Q=Quaternion,dt=1/60;
const v=new V(),axis=new V(),local=new V(),origin=new V(),rot=new Q(),inv=new Q(),angles=new Euler(0,0,0,'YXZ');
const roll=new Q();
const palm=new V(.017,-.072,0),ankle=new V(0,.072,0);

export class Refinement {
 constructor(){
  this.feet=[0,1].map(()=>({point:new V(),held:false,delta:new V(),last:new V(),lift:0,rotation:new Q()}));
  this.sight=new Q();
  this.stock=new V();this.stockTime=-1;
  this.key=new Float32Array(12);
  this.armPoles=[new V(-.8,-1,.35),new V(.8,-1,.35)];
  this.brake=0;this.speed=0;this.sway=0;this.blade=0;this.lastYaw=0;this.lead=0;
 }
 // A short taper sampled from the actual Royal Sabre tip. Each pair
 // stays in world coordinates until projected back onto the moving actor.
 sweep(r){
  const age=(r.I.t-r.actor.lastShotT)*r.actor.slot.def.rpm/60;
  if(!this.blade||!r.actor.swordStep||age<.24||age>.87){
   if(this.ribbon)this.ribbon.visible=false;
   this.samples=0;return;
  }
  if(!this.ribbon){
   const geom=new BufferGeometry(),index=[];
   this.path=Array.from({length:14},()=>new V());
   this.points=new BufferAttribute(new Float32Array(42),3);
   this.tint=new BufferAttribute(new Float32Array(56),4);
   for(let i=0;i<12;i+=2)index.push(i,i+1,i+2,i+1,i+3,i+2);
   geom.setIndex(index);geom.setAttribute('position',this.points);geom.setAttribute('color',this.tint);
   this.ribbon=new Mesh(geom,new MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:DoubleSide}));
   this.ribbon.frustumCulled=false;r.fx.add(this.ribbon);
  }
  this.samples=Math.min(7,(this.samples||0)+1);
  for(let j=this.samples*2-1;j>=2;j--)this.path[j].copy(this.path[j-2]);
  this.path[0].set(0,.245,.017).applyMatrix4(r.gun.matrixWorld);
  this.path[1].set(0,.473,.097).applyMatrix4(r.gun.matrixWorld);
  const strength=smoothstep(.24,.4,age)*(1-smoothstep(.63,.86,age));
  for(let i=0;i<this.samples;i++){
   const t=i/6;
   for(let j=0;j<2;j++){
    const k=2*i+j;
    v.copy(this.path[k]).lerp(this.path[2*i+1],t*t);
    r.root.worldToLocal(v);
    this.points.setXYZ(k,v.x,v.y,v.z);
    this.tint.setXYZW(k,1,.84,.47,j?.43*(1-t)*strength:0);
   }
  }
  this.points.needsUpdate=this.tint.needsUpdate=true;
  this.ribbon.geometry.setDrawRange(0,(this.samples-1)*6);this.ribbon.visible=true;
 }
 begin(r){
  const s=r.actor;
  this.brake=damp(this.brake,clamp(this.speed-s.speed,-.35,.55),14,r.I.dt);
  this.speed=s.speed;
  this.sway=damp(this.sway,s.gait.lateral||0,9,r.I.dt);
  this.blade=0;
  this.lead=0;
  if(!r.melee)return;
  const age=r.I.t-s.lastShotT,step=s.swordStep;
  const u=step?age*s.slot.def.rpm/60:2;
  if(step&&u<=1.02)keyAt(cuts[step-1],u,this.key);
  else if(step===1||step===2){
   keyAt([ [0,...cuts[step-1].at(-1).slice(1)], [1,...guard.slice(1)] ],(u-1)/.65,this.key);
  }else this.key.set(guard);
  this.blade=smoothstep(.26,.64,r.I.t-r.swapAt)*(1-s.gait.dodge);
  this.lead=this.blade*(1-r.I.move)*(step===1?smoothstep(.04,.43,u)*(1-smoothstep(1.08,1.63,u)):
   step===2?1-smoothstep(1.08,1.63,u):step===3?1-smoothstep(.73,1,u):0);
 }
 sword(r){
  const k=this.key,w=this.blade,g=r.gun,shape=r.figure;
  // Blend into the draw from the outgoing swap pose, never the bind pose.
  r.spine.quaternion.slerp(rot.setFromEuler(angles.set(k[8],k[7],k[9])),w);
  inv.multiplyQuaternions(r.hips.quaternion,r.spine.quaternion).invert();
  const height=shape.torso*.47;
  for(let i=0;i<2;i++){
   const arm=r.armU[i],hand=r.hand[i];
   if(i)local.set(k[1],k[2]+height,k[3]);
   else local.set(-.297-.093*Math.abs(k[7]),height-.248+.052*k[7],-.138+.239*k[7]);
   local.applyQuaternion(inv).sub(arm.position).clampLength(0,shape.arm+shape.fore-.005).add(arm.position);
   hand.lerp(local,w);
   axis.set(i?.97:-.89,-.93+(i?Math.max(0,k[2])*2:0),.31+.23*Math.abs(k[7]));
   solveLimb(arm,r.armL[i],hand,shape.arm,shape.fore,axis);
  }
  // This model's blade runs along +Y, with its wrist socket below the guard.
  rot.setFromEuler(angles.set(k[5]-Math.PI/2,-k[4],0))
    .multiply(roll.setFromAxisAngle(axis.set(0,1,0),k[6])).premultiply(inv);
  g.quaternion.slerp(rot,w);
  g.position.copy(r.hand[1]).sub(v.copy(palm).applyQuaternion(g.quaternion));
  g.updateMatrix();
 }
 firearm(r){
  const s=r.actor,g=r.gun,shape=r.figure;
  if(r.bow||r.melee||r.I.t-r.swapAt<.65||!r.o.ik)return;
  const layers=r.interaction.layers;
  const w=(1-layers.swap)*(1-s.gait.dodge)*smoothstep(.65,.81,r.I.t-r.swapAt);
  const t=s.reloadT?1-s.reloadT/s.slot.def.reload:0;
  // Bring the well to the support hand, pause during insertion, then seat
  // the magazine and roll the receiver upright. Move both sockets with it.
  const open=smoothstep(.012,.17,t)*(1-smoothstep(.72,.96,t));
  const seat=Math.sin(Math.PI*smoothstep(.615,.764,t))**2;
  const check=s.slot.ammo===0?Math.sin(Math.PI*smoothstep(.77,.95,t)):0;
  const aim=r.aim*(1-layers.reload);
  const strafe=clamp(this.sway,-1,1);
  const speed=clamp(s.speed/7.65,0,1);
  // A short delayed shoulder response trails the receiver's initial kick.
  this.shoulder=damp(this.shoulder??0,r.kick,16,r.I.dt);
  const pulse=2*this.shoulder*(1-open);
  // Resist the stride while the support hand is away from the fore-end.
  // Settle the shoulder into the returning stock after seating the mag.
  const settle=smoothstep(.71,.84,t)*(1-smoothstep(.84,1,t));
  const brace=open*speed;
  const tilt=.21*open+.09*check-.045*brace*strafe;
  r.spine.rotation.z+=w*(-.054*strafe*(1-.55*open)+.045*open);
  r.spine.rotation.x+=w*(-.135*this.brake+.048*seat+.036*aim+.039*pulse-.052*settle);
  r.spine.rotation.y+=w*(.113*open-.085*aim+.018*pulse);
  rot.setFromEuler(angles.set(w*(-.148*open+.062*seat-.088*check+.07*this.brake-.04*aim-.027*pulse),
   w*(.085*aim-.12*open),w*(tilt+.045*strafe*(1-aim))));
  origin.copy(g.position);
  g.position.add(v.set(-.047*open+.015*aim,-.018*open+.025*seat-.028*speed*(1-aim)*(1-open),-.03*open+.024*check-.024*aim+.017*settle).multiplyScalar(w));
  for(const h of r.hand)h.sub(origin).applyQuaternion(rot).add(g.position);
  g.quaternion.premultiply(rot);
  // Roll and lean can pull the muzzle away from the lab aim line.
  // Steer around the firing wrist and keep both hands on the receiver.
  // Leave breathing drift and the initial recoil free.
  const lock=r.aimLine?w*smoothstep(.55,.95,aim):
   .9*w*smoothstep(.72,.98,aim)*(1-smoothstep(.04,.42,r.kick));
  if(lock>0&&!s.reloadT){
   inv.multiplyQuaternions(r.hips.quaternion,r.spine.quaternion).invert();
   axis.set(0,0,-1).applyQuaternion(g.quaternion);
   if(r.aimLine)local.copy(r.aimLine).applyQuaternion(inv);
   else local.set(0,Math.sin(s.pitch),-Math.cos(s.pitch)).applyQuaternion(inv);
   rot.setFromUnitVectors(axis,local);
   this.sight.identity().slerp(rot,lock);
   const wrist=r.hand[1];
   g.position.sub(wrist).applyQuaternion(this.sight).add(wrist);
   r.hand[0].sub(wrist).applyQuaternion(this.sight).add(wrist);
   g.quaternion.premultiply(this.sight);
  }
  // Bridge the authored reload and ready grips in character coordinates.
  // Move both sockets with the prop before projecting reach constraints.
  inv.multiplyQuaternions(r.hips.quaternion,r.spine.quaternion);
  origin.copy(r.spine.position).applyQuaternion(r.hips.quaternion).add(r.hips.position);
  if(r.I.t-this.stockTime<.026&&this.stockId===s.slot.def.id){
   v.copy(r.hand[1]).applyQuaternion(inv).add(origin).sub(this.stock)
    .clampLength(0,3.25*r.I.dt).add(this.stock).sub(origin)
    .applyQuaternion(rot.copy(inv).invert()).sub(r.hand[1]);
   g.position.add(v);
   for(const h of r.hand)h.add(v);
  }
  for(let pass=0;pass<4;pass++)for(let i=0;i<2;i++){
   const h=r.hand[i],shoulder=r.armU[i].position;
   v.copy(h).sub(shoulder).clampLength(0,shape.arm+shape.fore-.004).add(shoulder).sub(h);
   for(const hand of r.hand)hand.add(v);
   g.position.add(v);
  }
  this.stock.copy(r.hand[1]).applyQuaternion(inv).add(origin);this.stockTime=r.I.t;this.stockId=s.slot.def.id;
  g.updateMatrix();
  for(let i=0;i<2;i++){
   // Preserve the current elbow plane across source and reload handoffs.
   v.copy(r.armL[i].position).applyQuaternion(r.armU[i].quaternion).normalize();
   v.x+=(i?1:-1)*(.39+.24*open);v.y-=.36;v.z+=.13;
   const pole=this.armPoles[i].lerp(v,.29);
   solveLimb(r.armU[i],r.armL[i],r.hand[i],shape.arm,shape.fore,pole);
  }
 }
 plant(r){
  const s=r.actor,k=this.key,w=this.blade;
  const shape=r.figure,calf=shape.shin-.04;
  const yawDelta=Math.abs(s.yaw-this.lastYaw);this.lastYaw=s.yaw;
  for(let i=0;i<2;i++)r.boot[i].getWorldQuaternion(this.feet[i].rotation);
  if(w){
   r.hips.position.y-=w*k[10];
   r.hips.position.x+=w*k[11];
   r.hips.position.z-=.066*this.lead;
   r.hips.rotation.y+=w*k[7]*.19;
   inv.multiplyQuaternions(r.hips.quaternion,r.spine.quaternion).invert();
   r.head.quaternion.slerp(inv.multiply(rot.setFromEuler(angles.set(-.074,-.06*k[7],-.04*k[9]))),.87*w);
  }
  // Keep the old boot matrices until the two world-space targets have
  // been captured. Re-solve knees around the newly weighted pelvis.
  r.hips.updateWorldMatrix(true,false);
  for(let i=0;i<2;i++){
   const boot=r.boot[i],f=this.feet[i],u=r.legU[i],l=r.legL[i];
   origin.setFromMatrixPosition(boot.matrixWorld);
   const clearance=r.soles[i];
   const travel=Math.hypot(origin.x-f.last.x,origin.z-f.last.z);
   f.last.copy(origin);
   // The low crouch animation sweeps the free boot very close to the
   // ground. Release on velocity as well as clearance, then lift the toe.
   const swinging=r.I.crouch>.45&&s.speed>.09&&travel>.019;
   f.lift=damp(f.lift,swinging?.052*r.I.crouch:0,swinging?56:22,dt);
   const eligible=!swinging&&!r.actions.dodging&&yawDelta<.046&&s.speed<6.5;
   if(!eligible||clearance>.043||f.point.distanceToSquared(origin)>.021)f.held=false;
   if(!f.held&&eligible&&clearance<.017){
    f.point.copy(origin);f.held=true;
   }
   if(f.held){
    v.copy(f.point).sub(origin);v.y=0;
    v.clampLength(0,.092);
    f.delta.lerp(v,smoothstep(.043,.014,clearance)*.8+.16);
   }else f.delta.multiplyScalar(.59);
   if(!w&&f.delta.lengthSq()<1e-9&&f.lift<.0002)continue;
   local.copy(ankle).applyQuaternion(f.rotation).add(origin).add(f.delta);
   local.y+=f.lift;
   if(w&&i===0){
    local.add(v.set(-.072*this.lead,.071*Math.sin(Math.PI*this.lead),-.19*this.lead).applyQuaternion(r.root.quaternion));
   }
   r.hips.worldToLocal(local);
   axis.set(i?.23:-.23,.1,-1);
   solveLimb(u,l,local,shape.thigh,calf,axis);
   r.hips.getWorldQuaternion(inv).multiply(u.quaternion).multiply(l.quaternion).invert();
   boot.quaternion.multiplyQuaternions(inv,f.rotation);
   boot.position.set(0,-.072,0).applyQuaternion(boot.quaternion);boot.position.y-=calf;
  }
  r.root.updateMatrixWorld(true);
  this.sweep(r);
 }
}
