import {clearHeldEdge} from './IronwildJoints';
import {Euler,Quaternion,Vector3} from 'three/webgpu';
import {smoothstep} from '../core/math';
import {ProtectorBody} from '../render/ProtectorBody';

// The arena ends the round on impact. Run the last motion on the local
// duel clock so the equipment can settle after Fighter.progress reaches 1.
export class Drop{
 constructor(item,hand,shield,side){
  this.item=item;this.hand=hand;this.shield=shield;
  this.localGrip=hand.getWorldQuaternion(new Quaternion()).invert()
   .multiply(item.getWorldQuaternion(new Quaternion()));
  this.rotation=new Quaternion();
  this.release=shield?.185:.105;
  this.start=item.position.clone();this.turn=item.quaternion.clone();
  this.end=new Vector3(shield?-.73:.65,.01,-.28);
  this.rest=new Quaternion().setFromEuler(new Euler(shield?Math.PI/2:-Math.PI/2,shield?.45*side:-.52,0,'YXZ'));
  this.point=new Vector3();
  this.end.y=this.floor(this.rest);
 }
 floor(q){
  const a=this.item.geometry.attributes.position;
  let min=0;
  for(let i=0;i<a.count;i++)min=Math.min(min,this.point.fromBufferAttribute(a,i).applyQuaternion(q).y);
  return .006-min;
 }
 sampleWorld(root,t){
  if(t<this.release){
   this.sample(root,t);
   clearHeldEdge(this.item);
   this.turn.copy(this.item.quaternion);
   return;
  }
  // Once released, the item no longer follows the victim's root travel.
  if(!this.anchor)this.anchor=root.matrixWorld.clone();
  this.sample(root,t);
  this.item.position.applyMatrix4(this.anchor);
  root.worldToLocal(this.item.position);
  this.rotation.setFromRotationMatrix(this.anchor);
  this.item.quaternion.premultiply(this.rotation).premultiply(this.rotation.copy(root.quaternion).invert());
 }
 sample(root,t){
  const {item,start,turn,end,rest,shield}=this;
  if(t<this.release){
   root.worldToLocal(this.hand.getWorldPosition(start));
   this.rotation.copy(root.quaternion).invert()
    .multiply(this.hand.getWorldQuaternion(item.quaternion)).multiply(this.localGrip);
   turn.rotateTowards(this.rotation,.14);
   item.position.copy(start);item.quaternion.copy(turn);
   return;
  }
  const age=t-this.release;
  const flight=Math.sqrt(2*Math.max(.01,start.y-end.y)/9.81)+.055;
  const u=Math.min(1,age/flight),bounce=age-flight;
  const slide=.84*u+.16*smoothstep(0,.34,bounce);
  item.position.lerpVectors(start,end,slide);
  item.quaternion.slerpQuaternions(turn,rest,smoothstep(0,1,u));
  if(this.tumble&&u<1){
   const arc=Math.sin(Math.PI*u);
   item.position.x+=.14*arc;
   item.rotateZ(-.46*arc);
  }
  if(bounce<0){
   item.position.y=start.y+(end.y-start.y)*u+4.905*flight*flight*u*(1-u);
   item.position.y=Math.max(item.position.y,this.floor(item.quaternion));
  }else if(bounce<.45){
   const wobble=Math.sin(31*bounce)*Math.exp(-10*bounce);
   item.rotateZ(wobble*(shield?.44:.16));
   item.position.y=this.floor(item.quaternion)+.055*Math.abs(wobble);
  }
 }
}

export class DuelKnockout{
 constructor(r,f,time,fall){
  // A lethal follow-up can arrive before the fighter gets up. Keep the
  // grounded base instead of starting another collapse from full height.
  this.grounded=fall&&fall.before>.19&&fall.before<.69?fall:null;
  this.time=time;this.side=f.impact?.side||1;
  this.source=new ProtectorBody();
  this.take=f.impact?.strike==='overhead'?1:this.side>0?2:3;
  this.entry=[r.spine,r.head,...r.armU,...r.armL,...r.paws.map(p=>p.mesh)].map(o=>[o,o.quaternion.clone()]);
  this.items=[new Drop(r.weapon,r.paws[1].mesh,false,this.side)];
  if(r.shield.visible)this.items.push(new Drop(r.shield,r.paws[0].mesh,true,this.side));
 }
 sample(r,time){
  const t=time-this.time;
  if(this.grounded){
   const start=this.grounded.before;
   this.grounded.apply(r,start+(.34-start)*smoothstep(0,.32,t));
  }
  const recoil=smoothstep(0,.105,t)*(1-smoothstep(.12,.38,t));
  const weight=(this.grounded?.18:.64)*smoothstep(.025,.14,t)*(1-smoothstep(.24,.49,t));
  if(weight){
   // Start the victim track at the matching Protector impact marker.
   this.source.play('Sword_Executed'+this.take,[0,49,31,18][this.take]+30*t,weight);
   const pose=this.source.pose;
   r.spine.quaternion.slerp(pose.chest,weight*.52);
   for(let i=0;i<2;i++)pose.sides[i].arm(r.spine.quaternion,r.armU[i].quaternion,r.armL[i].quaternion,weight);
  }
  for(const [o,q] of this.entry)o.quaternion.slerp(q,1-smoothstep(0,.155,t));
  r.spine.rotateY(this.side*.29*recoil);
  r.head.rotateX(.18*recoil);
  r.head.rotateZ(-.16*this.side*recoil);
  r.root.updateMatrixWorld(true);
  for(const drop of this.items)drop.sample(r.root,t);
 }
}
