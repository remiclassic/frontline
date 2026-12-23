import {Vector3,Quaternion,Euler,Matrix4} from 'three/webgpu';
import {solveLimb} from '../render/SoldierRig';
import {FIGURE} from '../render/creatures/Figure';
import {lowerGrip} from '../render/MeleeArt';
import {smoothstep} from '../core/math';

// Protector frame, grip midpoint in chest space, blade bearing and elevation
// in actor space. Keep the guard clear of the muzzle during the gather.
const paths=[
 [[0,.06,.32,-.38,.28,.68],[13,-.09,.39,-.36,-.86,.64],[26,.07,.39,-.38,.46,.82],
 [38,.13,.49,-.31,1.29,.74],[44,.115,.46,-.35,1.12,.44],[49,0,.39,-.41,0,0],
 [55,-.13,.31,-.34,-1.24,-.26],[65,-.1,.25,-.34,-.98,-.41],[82,.05,.32,-.37,.17,.65]],
 [[0,.06,.32,-.38,.28,.68],[10,.095,.38,-.36,.71,.74],[21,-.09,.28,-.33,-1.08,-.46],
 [26,-.13,.29,-.34,-.94,-.29],[31,.01,.39,-.4,0,.05],[38,.115,.52,-.32,1.16,.91],
 [52,.12,.42,-.33,1.28,.57],[65,.08,.28,-.37,.69,.12],[76,.05,.32,-.37,.17,.65]],
 [[0,.06,.32,-.38,.28,.68],[9,.12,.32,-.33,1.06,.29],[18,.075,.27,-.37,1.3,-.35],
 [27,-.08,.43,-.34,-.81,.58],[40,.095,.47,-.32,.89,.89],[49,.12,.62,-.27,.87,1.28],
 [54,.105,.57,-.34,.4,.56],[59,.02,.38,-.41,0,-.45],
 [62,.016,.335,-.424,0,-.52],[67,.023,.384,-.388,0,-.46],[78,.018,.36,-.4,0,-.5],
 [94,.02,.37,-.4,0,-.48],[104,.1,.41,-.34,.76,.04],[118,.05,.32,-.37,.17,.65]]
];
function sample(keys,t){
 let j=1;
 while(j<keys.length-1&&keys[j][0]<t)j++;
 const a=keys[j-1],b=keys[j],u=smoothstep(a[0],b[0],t);
 return a.map((x,i)=>x+(b[i]-x)*u);
}
const up=new Vector3(0,1,0);
export class LongswordGrip{
 constructor(){
  this.handle=new Vector3();this.continuous=false;
  this.edge=new Vector3();this.lift=new Vector3();this.adjust=new Quaternion();
  this.chest=new Quaternion();
  this.fore=new Quaternion();this.transport=new Quaternion();
  this.hand=new Vector3();this.normal=new Vector3();this.cross=new Vector3();
  this.basis=new Matrix4();this.poles=[new Vector3(-1.2,-.77,-.55),new Vector3(1.2,-.77,-.55)];
  this.palms=[new Quaternion(),new Quaternion()];
  this.previous=[new Quaternion(),new Quaternion()];
  this.mid=new Vector3();this.turn=new Quaternion();this.last=[null,null];
 }
 solve(r,f,v,dt){
  const e=f.execution;
  if(!f.hp||e&&e.target===f&&e.frame>=e.impact+3.15){
   if(f.hp){
    const shape=FIGURE[r.character];
    const arm=r.armU[0],lower=r.armL[0];
    const free=r.spine.worldToLocal(r.paws[0].mesh.getWorldPosition(new Vector3()));
    free.x=Math.min(free.x,-.29);free.z=Math.min(free.z,-.16);
    solveLimb(arm,lower,free,shape.arm,shape.fore,new Vector3(-1,-.7,-.4));
    r.root.updateMatrixWorld(true);
   }
   this.continuous=false;this.ready=false;this.last.fill(null);return;
  }
  const item=r.weapon,shape=FIGURE[r.character],half=lowerGrip(f.weapon)/2;
  const reach=shape.arm+shape.fore-.009;
  const t=e?.frame||0,take=e?.source===f?Number(e.attack.slice(-1)):0;
  const w=take?smoothstep(0,8,t)*(1-smoothstep(e.end-10,e.end,t)):0;
  const socket=r.spine.position.clone().applyQuaternion(r.hips.quaternion).add(r.hips.position);
  const chest=r.hips.quaternion.clone().multiply(r.spine.quaternion);
  const mid=item.position.clone().addScaledVector(up.clone().applyQuaternion(item.quaternion),-half).sub(socket).applyQuaternion(chest.clone().invert());
  const target=item.quaternion.clone();
  let contact=0;
  if(w){
   const [,x,y,z,bearing,elevation]=sample(paths[take-1],t);
   mid.lerp(new Vector3(x,y,z),w);
   const low=take===3?smoothstep(46,60,t)*(1-smoothstep(94,108,t)):0;
   const twist=take===3?.25*Math.sin(bearing):-.47*Math.sin(bearing);
   // Compress over the planted lead leg, absorb the stop, then draw
   // the shoulders back before the hands lift the point clear.
   const load=take===3?smoothstep(55,62,t)-smoothstep(62,69,t):0;
   const release=take===3?smoothstep(77,94,t)-smoothstep(94,108,t):0;
   const face=new Quaternion().setFromEuler(new Euler(-.11-.73*low-.085*load+.105*release,twist,-.06,'YXZ'));
   chest.slerp(face,w*.87);
   r.spine.quaternion.copy(r.hips.quaternion).invert().multiply(chest);
   r.head.quaternion.slerp(chest.clone().invert().multiply(new Quaternion().setFromEuler(new Euler(-.09-.53*low,0,0))),w*.88);
   target.slerp(new Quaternion().setFromEuler(new Euler(elevation-Math.PI/2,-bearing,0,'YXZ')),w);
   contact=take===3?low:smoothstep(e.impact-5,e.impact,t)*(1-smoothstep(e.impact,e.impact+5,t));
  }
  if(e&&e.target===f&&!this.before){
   // The captured victim has no two-handed weapon track. Keep the
   // guard outside the blow, then let it fold away with the shoulders.
   const brace=smoothstep(0,8,t);
   const give=smoothstep(e.impact-7,e.impact+3,t);
   mid.lerp(new Vector3(.06,.33-.14*give,-.36),brace);
   target.slerp(new Quaternion().setFromEuler(new Euler(-.97-.65*give,-.89-.44*give,-.15,'YXZ')),brace);
  }
  if(!e){
   const p=r.pose.progressValue,phase=f.phase;
   const guard=phase==='guard',evade=phase==='dodge';
   const high=f.strike==='overhead',thrust=f.strike==='thrust';
   const age=f.impact?.age??1;
   const beat=smoothstep(0,.07,age)*(1-smoothstep(.09,.29,age));
   const sweep=f.impact?.kind==='parry'?beat:0;
   if(phase==='stagger'){
    // Preserve the interrupted cut or guard, then fold the hands in as
    // the shoulders absorb the hit. Keep the edge outboard on the ground.
    if(this.phase!=='stagger'||this.impact!==f.impact){
     this.impact=f.impact;
     this.hitMid=this.ready?this.mid.clone():mid.clone();
     this.hitTurn=this.ready?this.turn.clone():target.clone();
    }
    const fall=f.span>1,parried=f.impact?.kind==='recoil';
    const side=parried?f.side:(f.impact?.side??1);
    const catchHit=smoothstep(0,fall?.12:.31,p);
    const floor=fall?smoothstep(.1,.32,p)*(1-smoothstep(.49,.76,p)):0;
    const settle=smoothstep(fall?.66:.34,1,p);
    const grip=new Vector3(.085*side,.39+(parried?.09:0)-.17*floor,-.345-.045*floor);
    const angle=fall?-.88-.59*floor:side*(parried?1.13:.71);
    const lift=fall?.92-.81*floor:parried?.63:.86;
    const arc=new Quaternion().setFromEuler(new Euler(lift-Math.PI/2,-angle,-.14,'YXZ'));
    const ready=new Quaternion().setFromEuler(new Euler(.52-Math.PI/2,-.21,-.14,'YXZ'));
    mid.copy(this.hitMid).lerp(grip,catchHit).lerp(new Vector3(.045,.32,-.36),settle);
    target.copy(this.hitTurn).slerp(arc,catchHit).slerp(ready,settle);
   }else if(guard||evade||phase==='idle'){
    const lane=evade?r.pose.dodgeSide:0;
    const rise=evade?Math.sin(Math.PI*p):0;
    const breath=r.pose.breath||0,sway=r.pose.sway||0,gather=r.pose.gather||0;
    const side=guard?-.09+.13*sweep:.045-.09*lane*rise+.012*sway;
    const lift=guard?.42+.085*sweep-.054*beat:.32+.065*rise;
    mid.set(side-.042*gather,lift+.007*breath-.048*gather,guard?-.395+.055*beat:-.36);
    const angle=guard?-.59+1.03*sweep:.21-.34*lane*rise;
    const elevation=(guard?.86+.28*sweep:.52+.38*rise)+.017*breath+.034*sway-.21*gather;
    target.setFromEuler(new Euler(elevation-Math.PI/2,-angle,-.14,'YXZ'));
   }else if(phase==='windup'||phase==='release'||phase==='recover'){
    const wind=phase==='windup',rest=phase==='recover';
    const u=wind?0:rest?1:p;
    // Carry the actual two-hand pose across the action boundary. The
    // preceding action can end anywhere in recovery or a moving parry.
    if(wind&&this.phase!=='windup'&&this.ready){
     this.entryMid=this.mid.clone();
     this.entryTurn=this.turn.clone();
    }
    if(wind&&this.entryMid){
     mid.copy(this.entryMid);
     target.copy(this.entryTurn);
    }else if(rest){
     mid.set(.045,.32,-.36);
     target.setFromEuler(new Euler(.52-Math.PI/2,-.21,-.14,'YXZ'));
    }
    const checked=!this.before&&rest&&f.impact?.kind==='recoil'&&f.impact.age<.55;
    if(checked&&this.phase!=='recover'){
     this.stopMid=this.mid.clone();this.stopTurn=this.turn.clone();
    }
    const weight=wind?smoothstep(0,f.counter?.78:.94,p):rest?1-smoothstep(.19,.96,p):1;
    const pass=smoothstep(.04,.84,u),reach=Math.sin(Math.PI*u);
    const side=f.side*(1-2*pass);
    const grip=high?new Vector3(.03,.64-.39*pass,-.31-.1*reach):
     thrust?new Vector3(.066*(1-reach),.315+.08*reach,-.31-.14*reach):
     new Vector3(.12*side,.38+.11*side,-.33-.084*reach);
    mid.lerp(checked&&this.stopMid?this.stopMid:grip,weight);
    const bearing=high?.16*(1-pass):thrust?.22*(1-reach):1.32*side;
    const pitch=high?1.56-1.98*smoothstep(.02,.71,u):thrust?.16-.12*reach:.42*side;
    const arc=new Quaternion().setFromEuler(new Euler(pitch-Math.PI/2,-bearing,-.14,'YXZ'));
    target.slerp(checked&&this.stopTurn?this.stopTurn:arc,weight);
    const defended=v.pose.guardRequested||v.pose.lift>.1;
    if(!wind&&!rest&&defended)target.slerp(item.quaternion,smoothstep(.1,.38,u));
    else if(!wind&&!rest)contact=smoothstep(.14,.39,u)*(1-smoothstep(.48,.69,u));
   }
  }
  const extra=r.pose.exchange;
  if(!e&&extra&&!this.before){
   const v=extra.values;
   mid.z+=v[1]*.68;mid.y+=v[2]*.8;
   target.premultiply(extra.delta.setFromEuler(extra.euler.set(v[7]*.8,v[8]*extra.side*.8||0,0)));
  }
  this.phase=e?'execution':f.phase;
  // The opening slash hands off to a different torso clip in two ticks.
  // Limit the chest turn before solving both reach spheres.
  if(this.ready&&dt){
   chest.copy(this.chest.rotateTowards(chest,dt*9.5));
   r.spine.quaternion.copy(r.hips.quaternion).invert().multiply(chest);
  }
  this.chest.copy(chest);
  mid.x=Math.max(-.14,Math.min(.14,mid.x));
  mid.y=Math.max(.17,Math.min(.68,mid.y));
  mid.z=Math.min(-.345,mid.z);
  if(!this.ready||!dt){this.mid.copy(mid);this.turn.copy(target);this.ready=true}
  this.mid.add(mid.sub(this.mid).clampLength(0,dt*3.8));
  const inverse=chest.clone().invert();
  const center=this.mid.clone();
  if(contact){
   const aim=v.spine.getWorldPosition(new Vector3()).lerp(v.head.getWorldPosition(new Vector3()),take===3?.32:.62);
   const origin=center.clone().applyQuaternion(chest).add(socket);
   const direction=r.root.worldToLocal(aim).sub(origin).normalize();
   const floor=(.04-origin.y)/(1.27+half);
   if(take===3&&direction.y<floor){
    direction.setY(0).setLength(Math.sqrt(Math.max(0,1-floor*floor)));direction.y=floor;
   }
   const axis=up.clone().applyQuaternion(target);
   target.slerp(new Quaternion().setFromUnitVectors(axis,direction).multiply(target),contact);
  }
  // The bevel runs along local X. Roll during the lift, then keep
  // the bevel in the vertical cutting plane even as the aim changes.
  if(take){
   const swing=smoothstep(e.impact-12,e.impact-3,t)*(1-smoothstep(e.impact+2,e.impact+11,t));
   target.multiply(new Quaternion().setFromAxisAngle(up,[0,-1.09,-.68,.50][take]*swing));
  }
  if(take===3&&t>29&&t<115){
   const roll=smoothstep(29,46,t)*(1-smoothstep(97,115,t));
   const down=new Vector3(0,-1,0).applyQuaternion(target.clone().invert());
   const angle=Math.atan2(-down.z,down.x);
   target.multiply(new Quaternion().setFromAxisAngle(up,angle*roll));
  }
  const settling=!e&&(f.phase==='recover'||f.phase==='windup');
  this.turn.rotateTowards(target,dt*(settling&&!f.counter?11:18));
  item.quaternion.copy(this.turn);
  const axis=up.clone().applyQuaternion(this.turn).applyQuaternion(inverse);
  // Absorb the abrupt torso reversal of a blocked cut in the elbows.
  // Use actor space so locomotion and authoritative root motion stay intact.
  if(this.continuous&&dt&&!this.before&&(e?t<9||take===3&&t>49&&t<62:f.phase!=='release')){
   const offset=this.edge.copy(center).applyQuaternion(chest).add(socket).sub(this.handle);
   center.copy(offset.clampLength(0,dt*(e?3.65:4.6))).add(this.handle).sub(socket).applyQuaternion(inverse);
  }
  // Solve both shoulders again if the blade would cross the sand. Rotate
  // about the midpoint of the hilt so neither palm releases the weapon.
  for(let pass=0;pass<2;pass++){
   // Intersect both shoulder reach spheres with the chest clearance plane.
   for(let n=0;n<10;n++){
    const x=center.x,y=center.y,z=center.z;
    for(let i=0;i<2;i++){
     const offset=(i?half:-half),shoulder=r.armU[i].position;
     center.addScaledVector(axis,offset).sub(shoulder).clampLength(0,reach).add(shoulder).addScaledVector(axis,-offset);
    }
    const width=.045+half*axis.x;
    center.x=Math.max(-Math.max(.005,width),Math.min(Math.max(.005,width),center.x));
    center.z=Math.min(center.z,-.24-half*Math.abs(axis.z));
    if(Math.abs(center.x-x)+Math.abs(center.y-y)+Math.abs(center.z-z)<1e-6)break;
   }
   if(pass||this.before)break;
   const y=this.lift.copy(center).applyQuaternion(chest).y+socket.y+r.root.position.y;
   const floor=(.035-y)/(1.27+half);
   const edge=this.edge.copy(up).applyQuaternion(this.turn);
   if(edge.y>=floor)break;
   this.lift.copy(edge).setY(0);
   if(this.lift.lengthSq()<1e-6)this.lift.set(0,0,-1);
   this.lift.setLength(Math.sqrt(Math.max(0,1-floor*floor))).y=floor;
   this.turn.premultiply(this.adjust.setFromUnitVectors(edge,this.lift));
   item.quaternion.copy(this.turn);
   axis.copy(this.lift).applyQuaternion(inverse);
  }
  this.handle.copy(center).applyQuaternion(chest).add(socket);
  this.continuous=true;
  item.position.copy(center).addScaledVector(axis,half).applyQuaternion(chest).add(socket);
  for(let i=0;i<2;i++){
   const sign=i?1:-1,arm=r.armU[i],lower=r.armL[i],paw=r.paws[i];
   const hand=this.hand.copy(center).addScaledVector(axis,sign*half);
   solveLimb(arm,lower,hand,shape.arm,shape.fore,this.poles[i]);
   const fore=this.fore.copy(arm.quaternion).multiply(lower.quaternion);
   const z=this.normal.copy(up).applyQuaternion(fore);
   z.addScaledVector(axis,-axis.dot(z));
   if(z.lengthSq()<.001)z.set(0,0,1).addScaledVector(axis,-axis.z);
   z.normalize();
   const palm=this.palms[i].setFromRotationMatrix(this.basis.makeBasis(this.cross.crossVectors(axis,z),axis,z));
   if(this.last[i]){
    const prev=this.last[i];
    const transported=this.transport.setFromUnitVectors(this.cross.copy(up).applyQuaternion(prev),axis).multiply(prev);
    palm.copy(transported.rotateTowards(palm,dt*10));
   }
   this.last[i]=this.previous[i].copy(palm);
   paw.solve(arm,lower,item,undefined,0,0,true);
   paw.place(palm,1,.76,1.27,1.12,.012);
  }
  r.root.updateMatrixWorld(true);
  for(const paw of r.paws)paw.mesh.skeleton.update();
  this.contact=null;
  if(!e&&f.phase==='guard'&&this.bindSabre!==false)this.bind(r,f,v);
 }
 bind(r,f,v){
  const hit=f.impact;
  const hold=r.pose.exchange&&!this.before&&hit?.kind==='block'&&v.pose.phase==='recover';
  const caught=hit&&(hit.kind==='block'||hit.kind==='parry')&&hit.age<(hold?.31:.22);
  const weight=caught?1-smoothstep(hold?.16:.055,hold?.31:.22,hit.age):
   v.pose.phase==='release'?smoothstep(.12,.35,v.pose.progressValue)*(1-smoothstep(.5,.7,v.pose.progressValue)):0;
  if(!weight)return;
  // Rotate the incoming edge around the closed fist to meet the forte.
  const edge=v.weapon,hand=v.paws[1].mesh;
  // Let the sabre run down the forte as the defending shoulders load.
  const seat=hold?.115*smoothstep(0,.14,hit.age):0;
  const point=r.weapon.localToWorld(new Vector3(0,.43-seat,0));
  const aim=v.root.worldToLocal(point.clone()).sub(edge.position);
  const distance=aim.length();
  if(distance>1.15)return;
  if(weight>.96&&distance<.975)this.contact=point;
  const curve=.158*Math.pow(Math.max(0,Math.min(1,(distance-.11)/.852)),3);
  const axis=new Vector3(curve,Math.max(.16,distance),0).normalize().applyQuaternion(edge.quaternion);
  const turn=new Quaternion().setFromUnitVectors(axis,aim.normalize()).slerp(new Quaternion(),1-weight);
  edge.quaternion.premultiply(turn);
  const fore=v.hips.quaternion.clone().multiply(v.spine.quaternion).multiply(v.armU[1].quaternion).multiply(v.armL[1].quaternion);
  hand.quaternion.premultiply(fore).premultiply(turn).premultiply(fore.invert());
  v.root.updateMatrixWorld(true);
  hand.skeleton.update();
 }
}
