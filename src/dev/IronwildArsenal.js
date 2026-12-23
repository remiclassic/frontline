import {ArsenalFinish} from './IronwildArsenalFinish';
import {Handling,handlingMenus} from './IronwildArsenalHandling';
import * as T from 'three/webgpu';
import {Fighter,ARENA_COMBOS} from '../sim/Melee';
import {CLASS_CHARACTER} from '../sim/CreatureMovement';
import {MeleeRig} from '../render/MeleeRig';
import {MeleeMotion} from '../render/MeleeMotion';
import {FIGURE} from '../render/creatures/Figure';
import {solveLimb} from '../render/SoldierRig';
import {smoothstep} from '../core/math';

export const roster=Object.values(CLASS_CHARACTER);
export const weapons={sabre:'Sabre',shield:'Sabre + shield',longsword:'Longsword',axe:'Axe',maul:'Maul',spear:'Spear',daggers:'Paired daggers',unarmed:'Unarmed'};
// Stance width, knee compression, shoulder turn, readiness tilt.
const traits={
 fox:[.01,.04,.16,-.04],badger:[.033,.22,.08,-.11],rabbit:[-.004,.12,.17,-.06],
 otter:[.02,.1,.12,-.045],stag:[.017,.03,.09,.02],owl:[.006,.06,.11,-.03],
 squirrel:[-.005,.15,.2,-.08],beaver:[.036,.18,.07,-.1]
};
// New exhibition tracks use the underlying fighter's authored locomotion clock.
// Entries give spine twist, lean, load and weight, then both fist positions
// relative to the shoulders' midpoint, blade bearing and elevation.
const studies={
 spear:[
  [0,-.26,-.05,.52,.19,-.08,.03,-.41,.19,-.04,-.24,.45,.24],
  [.25,-.52,-.09,.88,.8,-.04,.08,-.36,.21,.02,-.17,.64,.18],
  [.51,.28,-.29,.8,-.86,-.02,.08,-.5,.08,.04,-.39,.05,.05],
  [.71,.46,-.31,.91,-.95,-.02,.06,-.49,.06,.03,-.37,-.07,.03],
  [1,-.11,-.1,.65,-.18,-.08,.04,-.42,.18,0,-.24,.4,.15]
 ],
 daggers:[
  [0,-.34,-.18,.81,.15,-.24,.03,-.29,.21,-.18,-.24,.39,.1],
  [.24,-.72,-.24,1,.63,-.26,.02,-.32,.42,-.07,-.14,1.28,.3],
  [.53,.22,-.29,.92,-.8,-.26,.04,-.27,.14,-.02,-.5,.08,.01],
  [.79,.86,-.2,.7,-.71,-.29,.05,-.16,-.04,-.12,-.33,-1.16,-.36],
  [1,.44,-.17,.81,-.27,-.24,.06,-.24,.04,-.15,-.32,-.51,-.21]
 ],
 unarmed:[
  [0,-.24,-.14,.59,.05,-.17,.15,-.31,.19,.14,-.24,0,0],
  [.26,-.61,-.21,.93,.64,-.12,.19,-.32,.27,.02,-.16,0,0],
  [.49,.4,-.25,.63,-.79,-.15,.15,-.22,.1,.11,-.53,0,0],
  [.66,.63,-.23,.67,-.9,-.16,.13,-.22,.06,.13,-.51,0,0],
  [1,.21,-.17,.68,-.24,-.14,.16,-.32,.18,.14,-.25,0,0]
 ]
};
function interpolate(keys,t,a){
 let n=1;
 while(n<keys.length-1&&keys[n][0]<t)n++;
 const l=keys[n-1],r=keys[n],u=smoothstep(l[0],r[0],t);
 for(let i=1;i<l.length;i++)a[i]=l[i]+(r[i]-l[i])*u;
}
class ArsenalMotion extends MeleeMotion{
 constructor(kind,id){super();this.kind=kind;this.traits=traits[id];this.keys=studies[kind];this.values=new Float64Array(13)}
 sample(f,t,...args){
  super.sample(f,t,...args);
  const [width,sink,turn,lean]=this.traits,p=f.progress;
  const wind=f.phase==='windup',release=f.phase==='release',rest=f.phase==='recover';
  const held=wind?smoothstep(0,.92,p):release?1:rest?1-smoothstep(.16,.92,p):0;
  this.mirror=f.combo===2&&this.kind!=='spear'?-1:1;
  if(this.keys){
   const a=this.values;
   interpolate(this.keys,wind?.25*p:release?.25+.52*p:rest?.77+.23*p:0,a);
   const blend=rest?smoothstep(.13,.94,p):0;
   for(let i=1;i<a.length;i++)a[i]+=(this.keys[0][i]-a[i])*blend;
   // A mirrored cut opens from the same guard as the preceding recovery.
   if(this.mirror<0){
    const gather=wind?1-smoothstep(0,.88,p):blend;
    a[1]+=(-this.keys[0][1]-a[1])*gather;
    for(let j=0;j<3;j++){
     const sign=j===0?-1:1;
     a[5+j]+=(sign*this.keys[0][8+j]-a[5+j])*gather;
     a[8+j]+=(sign*this.keys[0][5+j]-a[8+j])*gather;
    }
   }
   this.twist=a[1]*this.mirror;this.lean=a[2];this.load=a[3];this.weight=a[4];
   if(this.kind==='spear'&&f.combo===2){
    const sweep=release?smoothstep(0,.9,p):rest?1:0;
    a[11]+=held*(.74-1.95*sweep);
    this.twist+=held*(sweep-.5);
   }
  }else{
   const heavy=this.kind==='maul',cleave=this.kind==='axe';
   const drop=release?smoothstep(.04,.68,p):rest?1:0;
   this.load+=held*(heavy?.23:cleave?.15:.05)*(.8+.2*drop);
   this.lean-=held*drop*(heavy?.095:cleave?.068:.025);
   this.bank+=cleave?.08*held*(1-2*drop):0;
  }
  if(this.handling){
   const k=this.handling.values;
   this.twist=k[1];this.lean=k[2];this.load=k[3];this.weight=k[4];
  }
  this.width+=width;
  this.load+=sink*(1-.68*held);
  this.twist*=1+turn;
  this.lean+=lean*(1-.7*held);
 }
}
function prop(spear){
 const group=new T.Group();
 function part(geometry,y,color){
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.54,metalness:.25}));
  mesh.position.y=y;group.add(mesh);
 }
 const length=spear?1.5:.11;
 part(new T.CylinderGeometry(.019,.022,spear?1.69:.21,8),spear?.655:.005,0x6a3521);
 part(new T.CylinderGeometry(.035,.035,.057,8),length,0xf5bd59);
 part(new T.ConeGeometry(.071,spear?.37:.31,5),length+(spear?.2:.17),0xcfe6ff);
 part(new T.CylinderGeometry(.032,.032,.048,8),spear?-.18:-.103,0xe49c46);
 if(!spear)part(new T.BoxGeometry(.21,.035,.044),.102,0xffcb66);
 return group;
}

export class ArsenalStudy{
 constructor(id,kind,action='combo',victimId,defenderKind='unarmed',shieldType='kite'){
  this.id=id;this.kind=kind;this.action=action;this.study=!!studies[kind];
  const weapon=kind==='spear'?'longsword':this.study||kind==='shield'?'sabre':kind;
  this.liveCast=!!victimId;
  const red=this.liveCast&&id==='otter';
  this.f=new Fighter(red?5:0,red?1:0,weapon,kind==='shield'?shieldType:'none');
  this.sequence=action==='combo'?ARENA_COMBOS[weapon]:[action];
  this.rig=new MeleeRig(this.f,Object.keys(CLASS_CHARACTER).find(key=>CLASS_CHARACTER[key]===id));
  this.motion=this.rig.pose=new ArsenalMotion(kind,id);
  if(Object.hasOwn(handlingMenus[kind]||{},action))this.handling=this.motion.handling=new Handling(action);
  this.props=[];
  if(this.study){
   this.rig.weapon.visible=false;
   this.rig.ribbon.mesh.visible=false;
   if(kind==='spear')this.props.push(prop(true));
   if(kind==='daggers')this.props.push(prop(false),prop(false));
   for(const item of this.props)this.rig.root.add(item);
  }
  if(action==='execution'){
   const gear=defenderKind==='spear'?[prop(true)]:defenderKind==='daggers'?[prop(false),prop(false)]:[];
   this.execution=new ArsenalFinish(this,victimId,defenderKind,shieldType,gear);
  }
  this.tick=0;this.next=0;this.done=false;
  this.hands=[new T.Vector3(),new T.Vector3()];
  this.axis=new T.Vector3();this.frame=new T.Quaternion();this.inv=new T.Quaternion();
  this.origin=new T.Vector3();this.pole=new T.Vector3();this.palm=new T.Quaternion();
  this.euler=new T.Euler(0,0,0,'YXZ');
 }
 step(){
  const f=this.f,r=this.rig,n=this.tick++;
  if(this.execution)return this.execution.step(n);
  if(this.handling){
   this.handling.sample(n);
   f.advance(1/60,{},[]);
   r.tick(f,1/60,n/60);
   this.handling.solve(r);
   this.done=n>=this.handling.end;
   return;
  }
  const queue=n===35||f.phase==='release'&&f.progress>.48&&f.combo===this.next;
  const attack=queue&&this.next<this.sequence.length?this.sequence[this.next++]:undefined;
  f.advance(1/60,{attack},[]);
  r.tick(f,1/60,n/60);
  if(this.study){r.ribbon.mesh.visible=false;this.exhibit()}
  if(this.next===this.sequence.length&&f.phase==='idle')this.done=true;
 }
 exhibit(){
  const r=this.rig,m=this.motion,k=m.values,s=FIGURE[this.id],reach=s.arm+s.fore-.009;
  const frame=this.frame.multiplyQuaternions(r.hips.quaternion,r.spine.quaternion);
  const inv=this.inv.copy(frame).invert();
  const origin=this.origin.copy(r.spine.position).applyQuaternion(r.hips.quaternion).add(r.hips.position);
  const [left,right]=this.hands,flip=m.mirror<0;
  left.set(flip?-k[8]:k[5],flip?k[9]:k[6],flip?k[10]:k[7]);
  right.set(flip?-k[5]:k[8],flip?k[6]:k[9],flip?k[7]:k[10]);
  const spear=this.kind==='spear';
  for(const hand of this.hands){
   hand.multiplyScalar(reach/.53);
   hand.y+=s.torso*.47;
   hand.applyQuaternion(inv);
  }
  if(spear){
   const item=this.props[0];
   item.quaternion.setFromEuler(this.euler.set(k[12]-Math.PI/2,k[11],0));
   const axis=this.axis.set(0,1,0).applyQuaternion(item.quaternion).applyQuaternion(inv);
   const span=reach*.48;
   // Keep the butt in front of the coat as the shoulders sweep across.
   // Reproject each wrist onto its own reach sphere after the correction.
   const front=-.165+Math.min(.19*axis.z,-span*axis.z);
   right.z=Math.min(right.z,front);
   for(let n=0;n<10;n++){
    right.z=Math.min(right.z,front);
    right.sub(r.armU[1].position).clampLength(0,reach).add(r.armU[1].position);
    left.copy(right).addScaledVector(axis,span).sub(r.armU[0].position).clampLength(0,reach).add(r.armU[0].position);
    right.copy(left).addScaledVector(axis,-span);
   }
   item.position.copy(right).applyQuaternion(frame).add(origin);
  }
  for(let i=0;i<2;i++){
   const sign=i?1:-1,hand=this.hands[i],arm=r.armU[i],fore=r.armL[i],paw=r.paws[i];
   hand.sub(arm.position).clampLength(0,reach).add(arm.position);
   solveLimb(arm,fore,hand,s.arm,s.fore,this.pole.set(sign*.86,-1,.26));
   paw.solve(arm,fore,r.weapon,undefined,0,0,true);
   const item=spear?this.props[0]:this.props[i];
   if(item){
    if(!spear){
     const active=sign===m.mirror;
     item.position.copy(hand).applyQuaternion(frame).add(origin);
     const aim=active?k[11]:.49,lift=active?k[12]:.72;
     const blend=m.mirror<0?(this.f.phase==='windup'?1-smoothstep(0,.88,this.f.progress):
      this.f.phase==='recover'?smoothstep(.13,.94,this.f.progress):0):0;
     item.quaternion.setFromEuler(this.euler.set(lift+((i?.1:.72)-lift)*blend-Math.PI/2,
      -sign*(aim+((i?.39:.49)-aim)*blend),0));
    }
    this.palm.multiplyQuaternions(inv,item.quaternion);
   }else this.palm.multiplyQuaternions(arm.quaternion,fore.quaternion);
   paw.place(this.palm,1,.95,1.36,1.2,.009);
  }
  r.root.updateMatrixWorld(true);
  for(const paw of r.paws)paw.mesh.skeleton.update();
 }
 dispose(){
  this.execution?.dispose();
  for(const item of this.props)item.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
  this.rig.dispose();
 }
}
