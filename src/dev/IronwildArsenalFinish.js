import {CLASS_CHARACTER} from '../sim/CreatureMovement';
import {lowerGrip} from '../render/MeleeArt';
import * as T from 'three/webgpu';
import {Fighter} from '../sim/Melee';
import {MeleeRig} from '../render/MeleeRig';
import {MeleeMotion} from '../render/MeleeMotion';
import {FIGURE} from '../render/creatures/Figure';
import {solveLimb} from '../render/SoldierRig';
import {smoothstep} from '../core/math';
import {Knockdown} from './IronwildKnockdown';

// Name, frame of impact, local contact on equipment, offhand socket,
// chamber and follow-through [yaw, elevation, fist x, height, depth],
// direction of torso drive and length of fall.
const takes={
 sabre:['Draw cut',58,[.152,.956,0],0,[1.36,.47,.36,.08,.22],[-1.22,-.28,-.04,-.15,.34],1,33],
 shield:['Rim check',65,[0,.1,-.13],0,[.91,.66,.38,-.04,.17],[.7,.47,.38,-.21,.2],-1,29],
 longsword:['Descending cross',74,[-.011,1.24,0],-.144,[1.21,1.27,.24,.21,.24],[-1.05,-.45,-.035,-.14,.38],1,36],
 axe:['Crook and cleave',77,[-.167,1.035,0],-.25,[1.4,.76,.38,.15,.22],[-.95,-.42,.01,-.18,.39],1,31],
 maul:['Hammer fall',88,[-.17,1.114,.07872],-.24,[.41,1.49,.11,.27,.21],[-.27,-.52,.068,-.15,.39],.54,24],
 spear:['Long drive',68,[0,1.807,0],.255,[-.58,.21,.24,-.04,.165],[.25,.04,.08,.04,.22],.56,39],
 daggers:['Crossing blades',52,[0,.39,0],0,[1.18,.28,.39,-.08,.19],[-1.28,-.36,.02,-.11,.3],1,26],
 unarmed:['Rising cross',60,[0,0,0],0,[0,0,.31,-.23,.135],[0,0,.07,.16,.365],1,31]
};
// Torso-local impact marker, lateral impulse, curl, shoulder roll, vertical impulse.
const impacts={
 sabre:[.135,.262,-.12,-.96,-.42,-.39,0],
 shield:[-.08,.385,-.185,.38,.31,.21,.038],
 longsword:[-.13,.468,-.126,.76,-.15,.41,0],
 axe:[.134,.335,-.16,-1,-.35,-.56,-.038],
 maul:[-.056,.31,-.16,.12,-.57,.15,-.105],
 spear:[.012,.27,-.17,.09,-.42,.06,0],
 daggers:[-.095,.34,-.177,.84,-.27,.43,-.024],
 unarmed:[0,.555,-.214,-.44,.47,-.23,.139]
};
class ReceiverMotion extends MeleeMotion{
 sample(...args){
  super.sample(...args);
  const t=this.age??-1,shock=smoothstep(0,6,t)*(1-smoothstep(6,18,t));
  this.lean=-.22+.42*shock;this.twist=-.2+this.side*.44*shock;
  this.load=.81+(.2+this.compression)*shock;this.weight=.24+.64*shock;
 }
}
function seat(r,i,hand,palm,grip,pole){
 const shape=FIGURE[r.character],arm=r.armU[i],fore=r.armL[i],paw=r.paws[i];
 solveLimb(arm,fore,hand,shape.arm,shape.fore,pole.set(i?.92:-.92,-1,.28));
 paw.solve(arm,fore,r.weapon,undefined,0,0,true);
 if(!palm)paw.grasp(grip);
 else paw.place(palm,1,grip,1.32,1.16,.016);
}
function refresh(r){
 r.root.updateMatrixWorld(true);
 for(const paw of r.paws)paw.mesh.skeleton.update();
}
// Project a preferred mark onto visible triangles instead of placing
// the spark on an invisible socket floating above the coat.
function project(point,parts){
 const tri=new T.Triangle(),test=new T.Vector3(),best=point.clone();
 let distance=Infinity;
 for(const mesh of parts){
  const local=mesh.worldToLocal(point.clone());
  const {index,attributes}=mesh.geometry;
  const count=index?.count??attributes.position.count;
  for(let j=0;j<count;j+=3){
   mesh.getVertexPosition(index?index.getX(j):j,tri.a);
   mesh.getVertexPosition(index?index.getX(j+1):j+1,tri.b);
   mesh.getVertexPosition(index?index.getX(j+2):j+2,tri.c);
   tri.closestPointToPoint(local,test);
   const d=test.distanceToSquared(local);
   if(d<distance){distance=d;mesh.localToWorld(best.copy(test))}
  }
 }
 return point.copy(best);
}
const ready=[.32,.64,.12,-.08,.35];
// Release transforms live in the receiving rig's space. The world bridge
// can translate or rotate the entire pair without changing the drop path.
class GearDrop{
 constructor(item,hand,kind){
  this.item=item;this.hand=hand;this.kind=kind;
  const sign=this.sign=hand?1:-1;
  this.release=hand?5:8;
  this.anchor=new T.Vector3();this.start=new T.Quaternion();
  this.rotation=new T.Quaternion();this.up=new T.Vector3();
  const shield=kind==='shield',pole=kind==='spear',heavy=kind==='maul'||kind==='axe';
  this.speed=shield?.89:pole?1.29:heavy?1.06:1.36;
  this.velocity=heavy?.24:shield?.57:.78;
  this.roll=sign*(shield?.38:heavy?.46:.65);
  this.rest=new T.Quaternion().setFromEuler(new T.Euler(shield?Math.PI/2:-Math.PI/2,
    shield?.37:sign*(pole?-1.22:-.81),0,'YXZ'));
  // Sample the actual equipment, including the simple grouped props used
  // by the spear and daggers. Cache the vertices once per performance.
  const points=[],v=new T.Vector3();
  item.updateWorldMatrix(true,true);
  const inverse=item.matrixWorld.clone().invert();
  item.traverse(node=>{
   if(!node.isMesh)return;
   const local=inverse.clone().multiply(node.matrixWorld),pos=node.geometry.attributes.position;
   for(let j=0;j<pos.count;j++){
    v.fromBufferAttribute(pos,j).applyMatrix4(local);
    points.push(v.x,v.y,v.z);
   }
  });
  this.vertices=new Float32Array(points);
 }
 height(rotation){
  const a=this.vertices,u=this.up.set(0,1,0).applyQuaternion(this.rotation.copy(rotation).invert());
  let min=0;
  for(let i=0;i<a.length;i+=3)min=Math.min(min,u.x*a[i]+u.y*a[i+1]+u.z*a[i+2]);
  return .004-min;
 }
 advance(t){
  const item=this.item;
  if(t<=this.release||!this.airborne){
   this.anchor.copy(item.position);this.start.copy(item.quaternion);
   this.airborne=t>=this.release;
   this.firstBounce=undefined;
   return;
  }
  const age=(t-this.release)/60;
  const elapsed=this.firstBounce===undefined?0:age-this.firstBounce;
  const travel=age-elapsed+.11*(1-Math.exp(-9*elapsed));
  const bounce=elapsed>0?Math.abs(Math.sin(24*elapsed))*Math.exp(-10*elapsed):0;
  const y=this.anchor.y+this.velocity*age-4.905*age*age;
  const q=item.quaternion.slerpQuaternions(this.start,this.rest,smoothstep(0,.48,age));

  item.rotateZ(this.roll*(Math.sin(Math.PI*Math.min(1,age/.48))+.45*bounce));
  const ground=this.height(q);
  if(y<=ground&&this.firstBounce===undefined)this.firstBounce=age;
  item.position.copy(this.anchor);
  item.position.x+=this.sign*this.speed*travel;
  item.position.z+=.26*travel;
  item.position.y=this.firstBounce===undefined?y:ground+.094*bounce;
 }
}
export class ArsenalFinish{
 constructor(study,victimId='otter',defenderKind='unarmed',shieldType='kite',props=[]){
  this.study=study;
  const kind=study.kind;
  [this.name,this.impact,this.contact,this.gap,this.coil,this.exit,this.side,this.duration]=takes[kind];
  this.track=impacts[kind];
  if(kind==='spear'||kind==='daggers')this.contact=[0,kind==='spear'?1.885:.435,0];
  else if(kind!=='unarmed'){
   const item=kind==='shield'?study.rig.shield:study.rig.weapon;
   const mark=item.localToWorld(new T.Vector3(...this.contact));
   this.contact=item.worldToLocal(project(mark,[item])).toArray();
  }
  this.end=this.impact+84;
  this.defenderKind=defenderKind;this.defenderProps=props;
  const weapon=defenderKind==='spear'?'longsword':props.length||defenderKind==='unarmed'||defenderKind==='shield'?'sabre':defenderKind;
  const blue=study.f.team===1;
  this.victim=new Fighter(blue?0:study.liveCast?5:1,blue?0:1,weapon,defenderKind==='shield'?shieldType:'none');
  this.victim.yaw=Math.PI;
  this.other=new MeleeRig(this.victim,Object.keys(CLASS_CHARACTER).find(cls=>CLASS_CHARACTER[cls]===victimId));
  this.other.pose=new ReceiverMotion();this.other.pose.side=this.side;
  this.other.pose.compression=Math.max(0,-this.track[6])*4;
  const v=this.other;
  this.gear=[];
  v.weapon.visible=!props.length&&defenderKind!=='unarmed';
  for(const prop of props)v.root.add(prop);
  if(defenderKind!=='unarmed'){
   this.gear.push(new GearDrop(props.at(-1)||v.weapon,1,defenderKind==='shield'?'sabre':defenderKind));
   if(v.shield.visible||props.length===2)this.gear.push(new GearDrop(props[0]||v.shield,0,defenderKind));
   const shape=FIGURE[v.character];
   this.defenderGap=defenderKind==='spear'?(shape.arm+shape.fore-.009)*.48:-lowerGrip(weapon);
   this.defenderHands=[new T.Vector3(),new T.Vector3()];
  }
  const shape=FIGURE[study.id],reach=shape.arm+shape.fore-.01;
  if(kind==='spear'&&study.liveCast)this.gap=(shape.arm+shape.fore-.009)*.48;
  this.distance=new T.Vector3(...this.contact).length()+.21+reach*(kind==='spear'?.32:kind==='unarmed'?(study.id==='stag'?.93:1.06):kind==='shield'?.97:.76);
  if(kind==='unarmed')this.distance-=.055;
  if(kind==='maul'||kind==='axe')this.distance-=.09;
  this.victim.z=-this.distance;
  this.frame=new T.Quaternion();this.inv=new T.Quaternion();this.turn=new T.Quaternion();
  this.palm=new T.Quaternion();this.euler=new T.Euler(0,0,0,'YXZ');
  for(const key of ['origin','point','target','axis','pole','delta','extra'])this[key]=new T.Vector3();
  this.burst=new T.Group();
  const geometry=new T.OctahedronGeometry(1),material=new T.MeshBasicMaterial({color:0xffde89});
  for(let i=0;i<13;i++)this.burst.add(new T.Mesh(geometry,material));
  this.burst.visible=false;
  study.rig.root.add(this.burst);
  this.pose=new Float64Array(5);
  this.values=new Float64Array(11);
  study.motion.handling=this;
 }
 step(n,forward=0,clock=n){
  const a=this.study,r=a.rig,v=this.other,k=this.values,t=n-this.impact;
  const load=smoothstep(8,this.impact-16,n);
  const drive=smoothstep(-16,4,t);
  const rest=smoothstep(13,63,t);
  const force=load*(1-rest),kind=a.kind;
  k[1]=-.18+force*(this.side*(-.64+1.36*drive));
  k[2]=-.08+force*(.13-.41*drive);
  k[3]=.44+force*(.31+.19*drive);
  k[4]=.05+force*(.76-1.69*drive);
  if(kind==='maul'){
   k[2]+=.15*force*(1-2*smoothstep(0,10,t));
   k[3]+=.39*force*smoothstep(0,11,t);
  }else if(kind==='unarmed'){
   k[2]+=.16*force*drive;
   k[3]+=.42*force*(1-1.5*drive);
  }else if(kind==='axe')k[1]+=.29*force*(2*drive-1);
  a.f.advance(1/60,{forward},[]);r.tick(a.f,1/60,clock/60);
  v.pose.age=t;
  this.fall?.restore();
  v.tick(this.victim,1/60,clock/60);
  const [x,y,z,lateral,curl,roll,lift]=this.track;
  if(t===0)this.fall=new Knockdown(v,{right:lateral});
  if(t>=0)this.fall.apply(v,Math.min(.44,.44*t/this.duration));
  const shock=smoothstep(0,6,t)*(1-smoothstep(6,this.duration*.72,t));
  v.spine.rotateX(curl*shock);
  v.spine.rotateZ(roll*shock);
  v.head.rotateX(.34*curl*shock);
  v.hips.position.y+=Math.max(0,lift)*shock;
  if(t>this.duration*.42){
   // Let the shoulders take the landing. Limit neck extension against
   // the actual skull and ears while the back rolls onto the floor.
   for(let pass=0;pass<3;pass++){
    v.root.updateMatrixWorld(true);
    let floor=1;
    for(const mesh of [v.head,...v.ears]){
     const m=mesh.matrixWorld.elements,attr=mesh.geometry.attributes.position;
     for(let j=0;j<attr.count;j++){
      floor=Math.min(floor,m[1]*attr.getX(j)+m[5]*attr.getY(j)+m[9]*attr.getZ(j)+m[13]);
     }
    }
    if(floor>=.002)break;
    v.spine.rotateX(-Math.min(.102,(.008-floor)*1.78));
   }
  }
  const slack=smoothstep(0,this.duration*.81,t);
  if(this.gear.length)this.receiveGear(t,slack);
  else for(let i=0;i<2;i++){
   const arm=v.armU[i],sign=i?1:-1;
   const hand=this.extra.copy(arm.position);
   // A stagger opens the guard in two beats. Leave the chest clear
   // before the weapon arrives, then carry each arm into the fall.
   const delay=i?0:3;
   const open=smoothstep(-25+delay,-7+delay,t)*(1-slack);
   hand.x+=sign*(-.08+.35*slack+.235*open);
   hand.y-=(i?.135:.20)*open;
   hand.z+=.195*open;
   hand.y-=.09+.29*slack;hand.z-=.31-.26*slack;
   seat(v,i,hand,null,.84-.62*slack,this.pole);
  }
  refresh(v);
  if(t<=0){
   this.target.copy(v.spine.position).applyQuaternion(v.hips.quaternion).add(v.hips.position);
   this.target.addScaledVector(this.delta.set(x,y,z).applyQuaternion(v.spine.quaternion).applyQuaternion(v.hips.quaternion),1);
   v.root.localToWorld(this.target);
   if(t>=-10){
    // Resolve the outward-facing surface first. An interior nearest
    // triangle can otherwise put a thrust through the front of the coat.
    const incoming=new T.Vector3(0,0,-1).transformDirection(r.root.matrixWorld);
    const ray=new T.Raycaster(this.target.clone().sub(incoming),incoming,0,1.35);
    const parts=[v.spine.children[0],v.head,...v.armU];
    const first=ray.intersectObjects(parts,false)[0];
    if(first)this.target.copy(first.point);
    else project(this.target,parts);
   }
   r.root.worldToLocal(this.target);
  }
  this.strike(t,load,rest);
  if(t===0){
   this.error=this.point.distanceTo(this.target);
   this.burst.position.copy(this.point);
  }
  this.burst.visible=t>=0&&t<13;
  if(this.burst.visible)for(let i=0;i<this.burst.children.length;i++){
   const spark=this.burst.children[i],angle=i*2.4;
   const radius=(.09+.025*t)*(.7+.16*(i%4));
   spark.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius-.0009*t*t,.35*Math.sin(i)*radius);
   spark.rotation.z=angle;
   spark.scale.set(.071,.014,.018).multiplyScalar(1-t/13);
  }
  this.label=this.name+' · '+(t<-16?'Chamber':t<0?'Drive':t<4?'Contact':t<this.duration?'Fall':t<63?'Recover':'Settled');
  a.done=n>=this.end;
 }
 receiveGear(t,slack){
  const v=this.other,kind=this.defenderKind,shape=FIGURE[v.character],reach=shape.arm+shape.fore-.009;
  const chest=this.frame.multiplyQuaternions(v.hips.quaternion,v.spine.quaternion);
  const base=this.origin.copy(v.spine.position).applyQuaternion(v.hips.quaternion).add(v.hips.position);
  const [left,right]=this.defenderHands;
  const gap=this.defenderGap;
  const open=smoothstep(-26,-5,t),shock=smoothstep(0,6,t);
  const spear=kind==='spear',two=!!gap;
  const main=this.gear[0].item;
  // A defeated heavy guard rolls off line before the blow. Keep the
  // head of the weapon below the incoming strike until it leaves the grip.
  const heavy=kind==='axe'||kind==='maul';
  // The forward hand carries a defeated spear away from the attacker's
  // face. The long shaft clears the incoming blade on the open side.
  const yaw=spear?.5+.38*open:two?-.35-open*(heavy?.93:.53):-.53-.59*open;
  const elevation=(two?.98:.7)-(spear?1.02:kind==='axe'?.76:heavy?.99:.19)*open+.08*shock;
  const motion=this.palm.setFromEuler(this.euler.set(elevation-Math.PI/2,yaw,0));
  const axis=this.axis.set(0,1,0).applyQuaternion(motion);
  const shoulder=v.armU[1].position;
  right.copy(shoulder);
  right.x+=two?-.135+.23*open:.032+.159*open;
  right.y-=.107+.141*open-.036*shock;
  right.z-=.327-.11*open;
  for(let j=0;j<10;j++){
   right.sub(shoulder).clampLength(0,reach).add(shoulder);
   if(!two)break;
   const other=v.armU[0].position;
   left.copy(right).addScaledVector(axis,gap).sub(other).clampLength(0,reach).add(other);
   right.copy(left).addScaledVector(axis,-gap);
  }
  main.position.copy(right).applyQuaternion(chest).add(base);
  main.quaternion.multiplyQuaternions(chest,motion);
  if(!two){
   left.copy(v.armU[0].position);
   left.x-=.034+.126*open;left.y-=.08+.139*open;left.z-=.32-.16*open;
   if(this.gear[1]){
    const off=this.gear[1].item;
    off.position.copy(left).applyQuaternion(chest).add(base);
    off.quaternion.setFromEuler(this.euler.set(kind==='shield'?.11:-.87,.31+.72*open,-.09));
    off.quaternion.premultiply(chest);
   }
  }
  for(let i=0;i<2;i++){
   const hold=two||i?this.gear[0]:this.gear[1];
   const hand=this.defenderHands[i],sign=i?1:-1;
   const release=hold?smoothstep(hold.release-2,hold.release+2,t):1;
   const free=hold?smoothstep(hold.release,hold.release+12,t):slack;
   this.extra.copy(v.armU[i].position);
   this.extra.x+=sign*.27;this.extra.y-=.38;this.extra.z-=.05;
   hand.lerp(this.extra,free);
   if(hold){
    this.palm.copy(chest).invert().multiply(hold.item.quaternion);
    this.palm.slerp(this.turn.identity(),free);
   }
   seat(v,i,hand,hold?this.palm:null,.9-.74*release,this.pole);
   if(hold&&release)v.paws[i].grasp(.91-.84*release);
  }
  for(const g of this.gear)g.advance(t);
 }
 strike(t,load,rest){
  const a=this.study,r=a.rig,kind=a.kind,s=FIGURE[a.id],reach=s.arm+s.fore-.01;
  const frame=this.frame.multiplyQuaternions(r.hips.quaternion,r.spine.quaternion);
  const inv=this.inv.copy(frame).invert(),axis=this.axis;
  const origin=this.origin.copy(r.spine.position).applyQuaternion(r.hips.quaternion).add(r.hips.position);
  const [left,right]=a.hands,shield=kind==='shield',fist=kind==='unarmed';
  const item=kind==='spear'?a.props[0]:kind==='daggers'?a.props[1]:r.weapon;
  const pass=kind==='maul'||kind==='axe'?smoothstep(-9,11,t):smoothstep(-13,14,t);
  const contact=smoothstep(-9,0,t)*(1-smoothstep(kind==='spear'?6:0,kind==='sabre'?9:kind==='axe'?9:kind==='maul'?11:17,t));
  for(let i=0;i<5;i++)this.pose[i]=ready[i]+load*(1-rest)*(this.coil[i]+pass*(this.exit[i]-this.coil[i])-ready[i]);
  const pose=this.pose;
  right.set(pose[2],pose[3],-pose[4]).multiplyScalar(reach/.53);
  right.y+=s.torso*.47;
  if(shield){
   // Let the shield lead. Park the sabre beside the rear hip.
   right.set(.34*reach/.53,s.torso*.47-.22,-.19);
  }
  const swing=smoothstep(-16,-1,t)*(1-smoothstep(0,14,t));
  if(kind==='maul')right.y+=.235*swing;
  if(kind==='axe'){right.y+=.14*swing;right.x-=.07*swing}
  if(kind==='sabre')right.y-=.126*swing;
  if(kind==='longsword'){right.x+=.145*swing;right.y+=.112*swing}
  if(kind==='spear'){
   // Chamber beside the ribs, then extend through the last six frames.
   const gather=load*(1-rest)*(1-smoothstep(-9,0,t));
   right.z+=.135*gather;
   right.x+=.066*gather;
  }
  const hit=this.delta.set(...this.contact);
  const roll=kind==='maul'?-1.51:kind==='axe'?-.84:kind==='longsword'?-.51:kind==='sabre'?.18:0;
  item.quaternion.setFromEuler(this.euler.set(shield?-1.79:pose[1]-Math.PI/2,shield?-1.29:-pose[0],0));
  if(roll)item.quaternion.multiply(this.turn.setFromAxisAngle(this.axis.set(0,1,0),roll));
  if(contact&&!shield){
   const aim=this.extra.copy(this.target).sub(origin).sub(right);
   if(!fist){
    axis.copy(hit).applyQuaternion(item.quaternion).normalize();
    this.turn.setFromUnitVectors(axis,aim.normalize());
    this.turn.slerp(this.palm.identity(),1-contact);
    item.quaternion.premultiply(this.turn);
   }
   right.lerp(aim.copy(this.target).sub(origin).sub(hit.applyQuaternion(item.quaternion)),contact);
  }
  right.applyQuaternion(inv);
  axis.set(0,1,0).applyQuaternion(item.quaternion).applyQuaternion(inv);
  for(let j=0;j<10;j++){
   const shoulder=r.armU[1].position;
   right.sub(shoulder).clampLength(0,reach).add(shoulder);
   if(!this.gap)break;
   const other=r.armU[0].position;
   left.copy(right).addScaledVector(axis,this.gap).sub(other).clampLength(0,reach).add(other);
   right.copy(left).addScaledVector(axis,-this.gap);
  }
  item.position.copy(right).applyQuaternion(frame).add(origin);
  this.palm.multiplyQuaternions(inv,item.quaternion);
  seat(r,1,right,fist?null:this.palm,.93,this.pole);
  if(!this.gap){
   left.copy(r.armU[0].position);
   left.x-=.055;left.y-=.136;left.z-=.32;
   if(shield){
    r.shield.quaternion.setFromEuler(this.euler.set(.06,-.22*(1-contact),.1));
    const catchPoint=this.extra.copy(this.target).sub(origin).sub(hit.applyQuaternion(r.shield.quaternion)).applyQuaternion(inv);
    left.lerp(catchPoint,contact);
   }else if(kind==='daggers'){
    left.x-=.085*load*(1-pass);left.z-=.095*pass*(1-rest);
    a.props[0].quaternion.setFromEuler(this.euler.set(-.81,.84-.95*pass*(1-rest),0));
   }else if(fist){left.x+=.14;left.y+=.26}
   const shoulder=r.armU[0].position;
   left.sub(shoulder).clampLength(0,reach).add(shoulder);
   const second=shield?r.shield:a.props[0];
   if(second){
    second.position.copy(left).applyQuaternion(frame).add(origin);
    this.palm.multiplyQuaternions(inv,second.quaternion);
   }
  }
  seat(r,0,left,this.gap||shield||kind==='daggers'?this.palm:null,fist?.94:.61,this.pole);
  refresh(r);
  if(fist&&contact){
   // The wrist socket lies inside the glove. Seat the curled middle
   // finger instead, allowing the wrist to follow the forearm naturally.
   const glove=r.paws[1].mesh;
   if(!this.knuckle){
    const aim=glove.localToWorld(new T.Vector3(.016,.011,-.09));
    this.knuckle=glove.worldToLocal(project(aim,[glove]));
   }
   const finger=()=>r.root.worldToLocal(glove.localToWorld(this.point.copy(this.knuckle)));
   const goal=finger().clone().lerp(this.target,contact);
   for(let j=0;j<5;j++){
    const delta=this.extra.subVectors(goal,finger()).applyQuaternion(inv);
    if(delta.lengthSq()<1e-7)break;
    const shoulder=r.armU[1].position;
    right.add(delta).sub(shoulder).clampLength(0,reach).add(shoulder);
    seat(r,1,right,null,.93,this.pole);
    refresh(r);
   }
   finger();
   return;
  }
  const edge=shield?r.shield:item;
  this.point.set(...this.contact).applyQuaternion(edge.quaternion).add(edge.position);
 }
 dispose(){
  for(const item of this.defenderProps)item.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
  this.other.dispose();this.burst.children[0].geometry.dispose();this.burst.children[0].material.dispose();
 }
}

