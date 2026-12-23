import * as T from 'three/webgpu';
import {FIGURE} from '../render/creatures/Figure';
import {solveLimb} from '../render/SoldierRig';
import {smoothstep} from '../core/math';

export const handlingMenus={
 longsword:{pommel:'Pommel strike',half:'Half-sword thrust',carry:'Shoulder carry'},
 sabre:{draw:'Draw · return to hip'}
};
// Frame, chest twist and lean, knee compression, weight, right fist
// relative to the shoulder line, blade pitch and yaw, support hand offset.
const guard=[0,-.21,-.08,.46,.04,.08,-.115,-.35,-.83,-.18,-.144];
const tracks={
 pommel:[
  guard,[23,-.46,-.11,.58,.37,.14,-.08,-.32,-.52,-.56,-.144],
  [42,-.68,-.16,.84,.8,.19,.047,-.29,.52,.96,-.144],
  [52,-.43,-.19,.85,.45,.2,.065,-.31,.98,.83,-.144],
  [63,.42,-.29,.72,-.92,.13,.089,-.445,1.22,.48,-.144],
  [68,.46,-.31,.81,-.94,.13,.085,-.436,1.22,.47,-.144],
  [85,.06,-.14,.73,-.32,.19,.02,-.31,.77,.97,-.144],
  [105,-.3,-.076,.51,.2,.18,.008,-.39,-.19,.42,-.144],
  [138,...guard.slice(1)]
 ],
 half:[
  guard,[22,-.29,-.1,.54,.34,.122,-.13,-.29,-.73,.55,-.144],
  [45,-.39,-.12,.61,.52,.14,-.14,-.237,-.96,.84,.33],
  [61,-.48,-.16,.8,.8,.15,-.056,-.16,-1.38,.56,.33],
  [75,.25,-.32,.79,-.83,.074,.035,-.23,-1.55,.31,.33],
  [83,.31,-.3,.88,-.9,.072,.02,-.24,-1.57,.29,.33],
  [106,-.32,-.15,.7,.29,.14,-.09,-.235,-1.19,.79,.33],
  [130,-.26,-.09,.54,.14,.11,-.131,-.292,-.81,.63,-.144],
  [159,...guard.slice(1)]
 ],
 carry:[
  guard,[26,-.34,-.08,.46,.36,.19,-.11,-.32,-.15,.2,-.144],
  [57,-.21,-.02,.34,.41,.253,-.176,-.26,1.04,.11,-.144],
  [81,-.15,-.04,.38,.46,.25,-.18,-.24,1.08,.12,-.144],
  [110,-.18,-.022,.35,.4,.249,-.175,-.248,1.07,.11,-.144],
  [134,-.3,-.079,.5,.23,.188,-.08,-.34,.05,.31,-.144],
  [160,...guard.slice(1)]
 ],
 draw:[
  [0,-.14,-.025,.33,.31,.31,-.39,.01,1.99,.06,0],
  [23,-.24,-.1,.52,.57,.31,-.39,.01,1.99,.06,0],
  [45,-.56,-.12,.68,.71,.34,-.26,-.24,1.89,.36,0],
  [63,-.34,-.1,.49,.07,.41,-.13,-.33,1.03,1.35,0],
  [85,.18,-.14,.63,-.57,.323,-.043,-.421,-.85,-.38,0],
  [113,-.17,-.08,.52,.03,.27,-.095,-.36,-.84,-.11,0],
  [143,-.28,-.1,.52,.18,.4,-.12,-.32,.92,1.27,0],
  [165,-.42,-.12,.66,.42,.34,-.26,-.24,1.89,.36,0],
  [191,-.14,-.025,.33,.31,.31,-.39,.01,1.99,.06,0]
 ]
};
export class Handling{
 constructor(name){
  this.name=name;this.keys=tracks[name];this.end=this.keys.at(-1)[0];
  this.values=new Float64Array(11);
  this.frame=new T.Quaternion();this.inv=new T.Quaternion();this.palm=new T.Quaternion();
  this.axis=new T.Vector3();this.origin=new T.Vector3();this.pole=new T.Vector3();
  this.left=new T.Vector3();this.right=new T.Vector3();this.euler=new T.Euler(0,0,0,'YXZ');
 }
 sample(n){
  this.n=n;
  let i=1;
  while(i<this.keys.length-1&&n>this.keys[i][0])i++;
  const a=this.keys[i-1],b=this.keys[i],u=smoothstep(a[0],b[0],n);
  for(let j=1;j<a.length;j++)this.values[j]=a[j]+(b[j]-a[j])*u;
  this.label=this.name==='draw'?(n<24?'Hip':n<86?'Draw':n<114?'Guard':'Return'):
   this.name==='carry'?(n<57?'Raise':n<111?'Carry':'Lower'):
   this.name==='half'?(n<23?'Present':n<46?'Regrip':n<62?'Load':n<84?'Thrust':n<107?'Withdraw':'Return'):
   n<43?'Chamber':n<53?'Load':n<69?'Strike':'Recover';
 }
 solve(r){
  const k=this.values,item=r.weapon,shape=FIGURE[r.character],reach=shape.arm+shape.fore-.007;
  const frame=this.frame.multiplyQuaternions(r.hips.quaternion,r.spine.quaternion);
  const inv=this.inv.copy(frame).invert(),axis=this.axis;
  const origin=this.origin.copy(r.spine.position).applyQuaternion(r.hips.quaternion).add(r.hips.position);
  const left=this.left,right=this.right;
  const n=this.n,draw=this.name==='draw',carry=this.name==='carry';
  const free=draw?1:carry?smoothstep(14,40,n)*(1-smoothstep(115,144,n)):0;
  const opening=this.name==='half'?Math.max(Math.sin(Math.PI*smoothstep(22,45,n)),Math.sin(Math.PI*smoothstep(106,130,n))):0;
  this.open=opening;
  // The two wrists share a single blade transform. The offhand opens,
  // clears the quillons and settles around the ricasso before extension.
  item.quaternion.setFromEuler(this.euler.set(k[8],k[9],0));
  axis.set(0,1,0).applyQuaternion(item.quaternion);
  right.set(k[5],k[6],k[7]).multiplyScalar(reach/.53);
  right.y+=shape.torso*.47;
  const shoulder=r.armU[1].position,other=r.armU[0].position;
  for(let i=0;i<12;i++){
   right.sub(shoulder).clampLength(0,reach).add(shoulder);
   left.copy(right).addScaledVector(axis,k[10]);
   left.x-=.178*opening;
   left.sub(other).clampLength(0,reach).add(other);
   if(free<1){
    this.pole.copy(left).addScaledVector(axis,-k[10]);
    this.pole.x+=.178*opening;
    right.lerp(this.pole,1-free);
   }
  }
  right.sub(shoulder).clampLength(0,reach).add(shoulder);
  left.lerp(this.pole.set(-shape.shoulder-.06,shape.torso*.47-.69*reach,-.2),free);
  item.position.copy(right).applyQuaternion(frame).add(origin);
  this.palm.copy(item.quaternion);
  item.quaternion.premultiply(frame);
  for(let i=0;i<2;i++){
   const arm=r.armU[i],fore=r.armL[i],paw=r.paws[i],hand=i?right:left;
   solveLimb(arm,fore,hand,shape.arm,shape.fore,this.pole.set(i?.82:-.82,-1,.31));
   paw.solve(arm,fore,item,undefined,0,0,true);
   if(i===0&&free>0)this.palm.slerp(this.inv.multiplyQuaternions(arm.quaternion,fore.quaternion),free);
   if(i===1)this.palm.multiplyQuaternions(this.frame.invert(),item.quaternion);
   const release=i?0:Math.max(free*.69,opening);
   paw.place(this.palm,1,.86-.69*release,1.31-.95*release,1.2-.48*release,.012+.04*release);
  }
  r.root.updateMatrixWorld(true);
  for(const paw of r.paws)paw.mesh.skeleton.update();
 }
}
