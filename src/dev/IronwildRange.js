import * as T from 'three/webgpu';
import {CharacterRig} from '../render/creatures/CharacterRig';
import {solveLimb} from '../render/SoldierRig';
import {Soldier} from '../sim/Soldier';
import {WEAPONS} from '../config';
import {smoothstep,lerp} from '../core/math';

const V=T.Vector3,up=new V(0,1,0),forward=new V(0,0,-1),rightAxis=new V(1,0,0);
export const firearms=['rifle','pistol','smr','carbine','dmr','lmg','pdw'];
function part(parent,geometry,color,lit=true){
 const mesh=new T.Mesh(geometry,lit?new T.MeshStandardMaterial({color,roughness:.58}):new T.MeshBasicMaterial({color}));
 parent.add(mesh);return mesh;
}
function rod(parent,r,color,r2=r){
 const mesh=part(parent,new T.CylinderGeometry(r2,r,1,8),color);
 return (a,b)=>{
  const axis=b.clone().sub(a);
  mesh.position.copy(a).lerp(b,.5);
  mesh.scale.y=axis.length();
  mesh.quaternion.setFromUnitVectors(up,axis.normalize());
 };
}

// Local -Z points downrange. Both tips flex as the distance from nock to grip grows.
class Recurve extends T.Group{
 constructor(){
  super();
  this.limbs=[-1,1].map(()=>[
   rod(this,.025,0x4c2a24),rod(this,.033,0xf4ba52),rod(this,.03,0x8b4626,.022),
   rod(this,.023,0xd48c3b,.015),rod(this,.015,0x66311c,.012),rod(this,.014,0xffd774,.006),
   rod(this,.0026,0xffedc9)]);
  this.tilt=new T.Quaternion();this.offset=new V();this.shaft=new V();this.anchor=new V();
  this.origin=new V();this.travel=new V();this.facing=new T.Quaternion();this.inverse=new T.Quaternion();
  this.arrow=new T.Group();this.add(this.arrow);
  rod(this.arrow,.007,0xe3b574)(new V(),new V(0,0,-.91));
  rod(this.arrow,.031,0xc7e5f5,0)(new V(0,0,-.9),new V(0,0,-.99));
  for(const sign of [-1,1])rod(this.arrow,.017,0x38ccbb,.004)(new V(0,.015*sign,-.025),new V(0,0,-.14));
 }
 // The tube, reserve shafts and active arrow share the shoulder frame.
 equipQuiver(shape){
  const tube=this.quiver=new T.Group();this.add(tube);
  const body=part(tube,new T.CylinderGeometry(.069,.052,.56,12),0x673b28);
  body.position.y=-.45;
  for(const h of [-.71,-.20,-.25]){
   const band=part(tube,new T.CylinderGeometry(.072,.072,.026,12),0xe69e43);
   band.position.y=h;
  }
  for(const x of [-.035,.032]){
   rod(tube,.007,0xe3b574)(new V(x,-.23,0),new V(x,.04,0));
   rod(tube,.02,0x38ccbb,.006)(new V(x,.04,0),new V(x,-.08,0));
  }
  this.socket=new V(.29,shape.torso*.47+.145,.24);
  this.stowed=this.arrow.clone();
  this.stowed.rotation.x=-Math.PI/2;
  tube.add(this.stowed);
 }
 pickup(base,frame,hand,grip,age,constrain){
  const tube=this.quiver;
  tube.position.copy(this.socket).applyQuaternion(frame);
  const reach=smoothstep(.14,.5,age);
  const pull=smoothstep(.5,.78,age),bring=smoothstep(.72,1.19,age);
  const wrist=tube.position.clone().add(new V(.17,.33,-.06).applyQuaternion(frame).multiplyScalar(pull));
  wrist.x+=.145*Math.sin(Math.PI*bring);
  tube.position.add(base);
  tube.quaternion.copy(frame);
  tube.rotateZ(-.32);
  this.stowed.visible=age<.5||age>1.58;
  if(age>=.14&&age<1.39){
   hand.lerp(wrist,reach*(1-bring));
   hand.lerp(grip.clone().add(new V(.024,.055,.156)),bring*(1-smoothstep(1.19,1.39,age)));
   constrain(hand,1);
  }
 }
 carry(hand,grip,age){
  if(age<.5)return;
  const a=this.arrow;
  a.visible=true;
  a.position.copy(hand);
  const axis=grip.clone().add(new V(.024,.055,0)).sub(hand).normalize();
  const out=new V(0,-1,0).applyQuaternion(this.quiver.quaternion);
  const u=smoothstep(.59,1.12,age);
  // Clear the shoulder on the outside before swinging the point downrange.
  out.lerp(axis,u);out.x+=.54*Math.sin(Math.PI*u);
  a.quaternion.setFromUnitVectors(forward,out.normalize());
 }
 // At release the shaft leaves the moving archer's coordinate frame.
 flight(age,time){
  // Keep the previous shaft flying when another draw starts. At 60 Hz
  // at most seven releases can overlap the 220 ms flight window.
  if(this.detached)for(const shot of this.detached){
   if(!shot.mesh.visible)continue;
   const elapsed=time-shot.start;
   if(elapsed>=.22){shot.mesh.visible=false;continue}
   this.project(shot.mesh,elapsed,shot.origin,shot.travel,shot.facing);
  }
  if(age<0&&this.airborne){
   this.airborne=false;
   this.detached??=[];
   let shot=this.detached.find(x=>!x.mesh.visible);
   if(!shot){
    shot={mesh:this.arrow.clone(),origin:new V(),travel:new V(),facing:new T.Quaternion()};
    this.add(shot.mesh);this.detached.push(shot);
   }
   shot.mesh.visible=true;shot.start=this.start;
   shot.origin.copy(this.origin);shot.travel.copy(this.travel);shot.facing.copy(this.facing);
   this.project(shot.mesh,time-shot.start,shot.origin,shot.travel,shot.facing);
  }
  if(age<0||age>=.22){this.airborne=false;return}
  const a=this.arrow;
  if(age===0||!this.airborne){
   this.start=time;
   a.getWorldPosition(this.origin);
   a.getWorldQuaternion(this.facing);
   this.travel.copy(forward).applyQuaternion(this.facing);
   this.airborne=true;
  }
  this.project(a,age,this.origin,this.travel,this.facing);
 }
 project(a,age,origin,travel,facing){
  a.position.copy(origin).addScaledVector(travel,age*24);
  this.worldToLocal(a.position);
  a.quaternion.copy(this.getWorldQuaternion(this.inverse).invert()).multiply(facing);
  a.updateMatrixWorld(true);
 }
 // Keep the arrow on the requested line even if one shoulder reaches
 // extension. Move the pair as a unit, then give up draw length if needed.
 align(grip,hand,pitch,weight,shoulder,reach,cheek){
  this.tilt.setFromAxisAngle(rightAxis,pitch*weight);
  if(!weight)return;
  const rest=this.offset.set(.024,.055,0).applyQuaternion(this.tilt);
  const shaft=this.shaft.copy(grip).add(rest).sub(hand);
  const length=shaft.length();
  shaft.lerp(this.anchor.set(0,Math.sin(pitch),-Math.cos(pitch)).multiplyScalar(length),weight);
  hand.lerp(cheek,weight);
  grip.copy(hand).add(shaft).sub(rest);
  const left=shoulder(0),right=shoulder(1);
  // At steep pitch or in crouch, shorten the draw along the arrow
  // before letting the support shoulder pull the string into the face.
  const fromShoulder=this.anchor.copy(grip).sub(left);
  if(fromShoulder.lengthSq()>reach*reach){
   const dir=shaft.normalize(),d=fromShoulder.dot(dir);
   const margin=d*d+reach*reach-fromShoulder.lengthSq();
   if(d>0&&margin>=0)grip.addScaledVector(dir,Math.sqrt(margin)-d);
  }
  const adjust=this.anchor.copy(grip).sub(left).clampLength(0,reach).add(left).sub(grip);
  grip.add(adjust);
  hand.add(adjust);
  // If the rear wrist is at extension too, shorten only along the shaft.
  const arm=adjust.copy(hand).sub(right);
  if(arm.lengthSq()>reach*reach){
   shaft.normalize();
   const dot=arm.dot(shaft);
   const disc=dot*dot+reach*reach-arm.lengthSq();
   if(dot<0&&disc>=0)hand.addScaledVector(shaft,-dot-Math.sqrt(disc));
   else hand.copy(arm.clampLength(0,reach)).add(right);
  }
 }
 show(grip,hand,age){

  const rest=grip.clone().add(new V(.024,.055,0).applyQuaternion(this.tilt));
  const slack=rest.clone().add(new V(0,0,.156).applyQuaternion(this.tilt));
  const nock=hand.clone().lerp(slack,smoothstep(0,.048,age)*(this.quiver?.visible?1-smoothstep(1.12,1.2,age):1));
  const force=smoothstep(.16,.69,nock.distanceTo(rest));
  for(const [i,sign] of [-1,1].entries()){
   let a=grip;
   const points=[[.095,0],[.134,0],[.31,.047],[.52-.048*force,.1+.085*force],
    [.632-.084*force,.166+.154*force],[.704-.095*force,.137+.166*force]];
   points.forEach(([h,z],k)=>{
    const b=grip.clone().add(new V(-sign*h*.095,sign*h,z).applyQuaternion(this.tilt));
    this.limbs[i][k](a,b);a=b;
   });
   this.limbs[i][6](a,nock);
  }
  this.arrow.visible=age<.22;
  if(age<=0){
   this.arrow.position.copy(hand);
   this.arrow.quaternion.setFromUnitVectors(forward,rest.sub(hand).normalize());
  }else this.arrow.position.copy(this.launch).addScaledVector(this.direction,age*24);
  if(age<=0){this.launch=hand.clone();this.direction=forward.clone().applyQuaternion(this.arrow.quaternion)}
 }
}

// Hand targets in the actor frame relative to the shoulder line. KayKit's
// medium rig raises the nock before expanding the draw, then holds at 75%.
const bowKeys=[
 [0,-.16,-.34,-.41, -.018,-.263,-.225,-.14],
 [.16,-.118,-.31,-.43,.008,-.235,-.227,-.32],
 [.33,-.065,-.205,-.49,.047,-.142,-.285,-.56],
 [.5,.035,.035,-.57,.145,.086,-.29,-.82],
 [.76,.085,-.012,-.664,.171,.042,-.127,-1.04],
 [1,.085,-.012,-.664,.171,.042,-.127,-1.04]
];
function drawKey(t){
 let i=1;while(t>bowKeys[i][0]&&i<bowKeys.length-1)i++;
 const a=bowKeys[i-1],b=bowKeys[i],u=smoothstep(a[0],b[0],t);
 return a.map((x,k)=>lerp(x,b[k],u));
}

export class RangeRig extends CharacterRig{
 constructor(cls,id,action,original){
  const s=new Soldier(0,'Range',0,cls),def=WEAPONS[id==='bow'?'rifle':id];
  s.state='alive';s.spawnCount=1;s.isPlayer=true;
  s.slots[0]={def,ammo:def.mag,reserve:def.reserve,mode:0};
  super(s,null,'nwc',false,undefined,undefined,false);
  this.actor=s;this.id=id;this.action=action;this.original=original&&id!=='bow';
  this.fx=new T.Group();this.root.add(this.fx);
  if(id==='bow'){this.bow=new Recurve();this.fx.add(this.bow)}
  else{
   this.flash=new T.Group();this.fx.add(this.flash);
   const star=part(this.flash,new T.OctahedronGeometry(.057),0xffbb32,false);
   star.scale.set(.83,.74,2.4);star.position.z=-.099;
   const core=part(this.flash,new T.OctahedronGeometry(.056),0xfffbd6,false);
   core.position.z=-.046;
   this.light=new T.PointLight(0xffae49,0,1.8);this.flash.add(this.light);
  }
 }
 dispose(){
  this.disposeCape();
  this.fx.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
 }
 tick(n){
  const t=n/60,s=this.actor,hold=this.action==='aim'||this.action==='draw + hold';
  this.age=this.bow?t-2.45:Infinity;
  const cycle=this.id==='pistol'?.48:this.id==='dmr'?.58:60/s.slot.def.rpm;
  if(!this.bow&&this.action==='fire'&&t>=1.15){
   const index=Math.min(this.id==='pistol'||this.id==='dmr'?2:5,Math.floor((t-1.15+1e-6)/cycle));
   s.lastShotT=1.15+cycle*index;this.age=t-s.lastShotT;
  }
  if(hold||this.action==='ready')this.age=-1;

  const a=this.action==='ready'?0:smoothstep(.22,.89,t)*(hold?1:1-smoothstep(3.04,3.97,t));
  const kick=this.age>=0?Math.exp(-this.age*15):0;
  this.aim=a;this.kick=kick;this.time=t;
  s.aimWeight=a;
  this.update(s,{dt:1/60,t,aim:a,lie:0,prone:0,crouch:.1+a*.14,move:0,kick,reviving:false,ground:()=>0});
  // Scrubbing can solve many ticks between renderer frames.
  this.root.updateMatrixWorld(true);
  for(const paw of this.paws)paw.mesh.skeleton.update();
  if(this.bow)this.gun.visible=false;
  else{
   this.flash.visible=this.age>=0&&this.age<.049;
   if(this.flash.visible){
    this.muzzleWorld(this.flash.position);
    this.root.worldToLocal(this.flash.position);
    this.gun.getWorldQuaternion(this.flash.quaternion);
    this.flash.quaternion.premultiply(this.root.getWorldQuaternion(new T.Quaternion()).invert());
    this.flash.scale.setScalar(1.2-13*this.age);this.light.intensity=1.2;
   }
  }
  this.phase=this.bow?(this.age>=0?this.age<.22?'release':'recover':this.draw>.76?'anchor':this.draw?'draw':'ready'):
   kick>.15?'recoil':a>.97?'aim':a>.02?'transition':'ready';
 }
 solveArms(...args){
  if(this.original||!this.actor)return super.solveArms(...args);
  const a=this.aim,k=this.kick,pistol=this.id==='pistol',shape=this.figure;
  const reach=shape.arm+shape.fore-.003;
  const release=smoothstep(0,.14,this.age),recover=smoothstep(.28,1.28,this.age);
  this.draw=this.action==='ready'?0:Math.min(1,Math.max(0,(this.time-.24)/1.333))*(1-recover);
  const key=drawKey(this.draw);
  // Keep the bow shoulder extended through the loose before lowering.
  const follow=this.bow&&this.refined?smoothstep(0,.09,this.age)*(1-smoothstep(.12,.44,this.age)):0;
  const turn=this.bow?key[7]+.12*release*(1-recover):pistol?.22+.41*a:-.16-.43*a;
  this.spine.rotation.y+=turn;
  this.spine.rotation.x+=-.07*a+.092*k;
  
  
  const frame=this.hips.quaternion.clone().multiply(this.spine.quaternion),inv=frame.clone().invert();
  const local=v=>v.applyQuaternion(inv);
  const y=shape.torso*.47;
  const shoulder=i=>this.armU[i].position.clone().applyQuaternion(frame);
  const constrain=(point,i)=>{
   const origin=shoulder(i);return point.sub(origin).clampLength(0,reach).add(origin);
  };
  const g=this.gun,[left,right]=this.hand;
  if(this.bow){
   const grip=constrain(new V(key[1]-.026*follow,y+key[2]+.018*follow,key[3]),0);
   const hand=constrain(new V(key[4],y+key[5],key[6]),1);
   const line=this.refined?smoothstep(.18,.36,this.draw)*(1-smoothstep(.16,.49,this.age)):0;
   const cheek=this.head.position.clone().applyQuaternion(frame);
   // Raise the arrow in front of the face, then draw the nock back
   // toward the cheek as the bow arm extends. Preserve muzzle clearance.
   const gather=1-smoothstep(.34,.74,this.draw);
   cheek.x+=.154;
   cheek.y+=gather*(.15*Math.sin(this.actor.pitch)-.048)-.007;
   cheek.z-=.025+.15*gather*Math.cos(this.actor.pitch);
   this.bow.align(grip,hand,this.actor.pitch,line,shoulder,reach,cheek);
   constrain(hand.addScaledVector(new V(.136,.021,.168),release*(1-recover)),1);
   if(this.renock)hand.lerp(constrain(grip.clone().add(new V(.024,.055,.156)),1),this.renock);
   const base=this.spine.position.clone().applyQuaternion(this.hips.quaternion).add(this.hips.position);
   if(this.refined){
    this.bow.solveBase=base;
    this.bow.solveFrame=frame;
   }
   if(this.refined)this.bow.pickup(base,frame,hand,grip,this.age,constrain);
   const rest=grip.clone().add(base),nock=hand.clone().add(base);
   this.bow.show(rest,nock,this.age);
   if(this.refined)this.bow.carry(nock,rest,this.age);
   left.copy(local(grip));right.copy(local(hand));
   g.position.copy(left);g.quaternion.copy(inv);
  }else{
   const rotation=new T.Quaternion().setFromEuler(new T.Euler(-.58*(1-a)+(pistol?.32:.095)*k,.36*(1-a),-.16*(1-a)-.045*k,'YXZ'));
   const offset=new V(0,-.03,.02).applyQuaternion(rotation);
   const support=new V(0,0,['smr','pdw'].includes(this.id)?-.22:-.29).applyQuaternion(rotation);
   const grip=new V(lerp(.19,pistol?.131:.135,a),y+lerp(-.222,-.025,a)+k*.024,
    lerp(-.246,pistol?-.622:-.207,a)+.054*k);
   for(let i=0;i<4;i++){
    constrain(grip.add(offset),1).sub(offset);
    if(!pistol)constrain(grip.add(support),0).sub(support);
   }
   right.copy(local(grip.clone().add(offset)));
   left.copy(local(pistol?constrain(new V(-.33,y-.32,.006+.13*a),0):grip.clone().add(support)));
   g.position.copy(local(grip));g.quaternion.copy(inv).multiply(rotation);
  }
  g.updateMatrix();
  for(let i=0;i<2;i++){
   const high=this.bow&&i===1?this.draw:0;
   const pole=local(new V(i?1:-1,-1.23+high*1.54,.4+high*.62));
   solveLimb(this.armU[i],this.armL[i],this.hand[i],shape.arm,shape.fore,pole);
  }
 }
}
