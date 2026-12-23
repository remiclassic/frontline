import {MeleeRig} from '../render/MeleeRig';
import {MeleeMotion} from '../render/MeleeMotion';
import {Fighter,ARENA_COMBOS} from '../sim/Melee';
import {smoothstep} from '../core/math';

// Phase, grip xyz, bearing, elevation, roll, chest yaw/pitch/bank,
// compression, rear-foot weight, shield cover and shield withdrawal.
// KayKit Medium horizontal, diagonal and chop are pose references. A
// mirrored opener keeps the shield lane clear. Time stays on Fighter.
const cuts=[
 [
 [0,.421,.054,-.263,1.51,.27,-.16,-.93,-.06,-.14,.54,.79,.59,0],
 [.25,.362,.05,-.443,.90,.21,-.19,-.64,-.11,-.08,.47,.19,.28,.25],
 [.51,.114,.01,-.562,0,.06,-.14,.18,-.167,.04,.54,-.65,.05,.87],
 [.78,-.051,-.062,-.41,-.94,-.11,-.04,.91,-.22,.125,.63,-.84,0,.98],
 [1,-.054,-.113,-.332,-1.46,-.21,.085,1,-.145,.154,.58,-.81,.03,.86]
 ],[
 [0,-.066,-.164,-.306,-1.47,-.38,3.06,1.03,-.15,.165,.66,-.84,.055,.81],
 [.24,-.033,-.145,-.431,-.93,-.31,2.9,.81,-.23,.125,.7,-.57,.055,.93],
 [.5,.136,-.012,-.555,0,.04,2.79,-.12,-.174,-.03,.53,.32,.15,.58],
 [.76,.352,.118,-.383,.96,.4,2.89,-.76,-.04,-.127,.35,.69,.47,.12],
 [1,.397,.164,-.236,1.45,.59,2.03,-.91,.025,-.135,.37,.79,.61,0]
 ],[
 [0,.312,.297,-.15,1.43,1.22,.32,-1.02,.133,-.16,.29,.84,.84,0],
 [.16,.323,.287,-.222,1.22,1.00,.19,-.89,.064,-.14,.34,.48,.69,.09],
 [.34,.288,.156,-.371,.69,.482,-.08,-.39,-.075,-.09,.51,-.21,.44,.36],
 [.51,.119,-.033,-.512,0,-.066,-.51,.21,-.233,.04,.79,-.81,.06,.95],
 [.70,-.019,-.233,-.434,-.66,-.46,-.43,.79,-.34,.136,1.01,-.97,0,1],
 [.86,-.053,-.278,-.343,-1.12,-.563,-.19,1.02,-.327,.18,.99,-.91,0,.95],
 [1,-.049,-.26,-.308,-1.43,-.56,-.09,1.06,-.277,.161,.89,-.88,.035,.87]
 ]
];
function sample(keys,t,out){
 let i=1;
 while(i<keys.length-1&&keys[i][0]<t)i++;
 const a=keys[i-2],b=keys[i-1],c=keys[i],d=keys[i+1],span=c[0]-b[0],u=Math.min(1,Math.max(0,(t-b[0])/span));
 for(let j=1;j<b.length;j++){
  const m=a?span*(c[j]-a[j])/(c[0]-a[0]):0,n=d?span*(d[j]-b[j])/(d[0]-b[0]):0;
  out[j]=b[j]+u*(m+u*(3*(c[j]-b[j])-2*m-n+u*(2*(b[j]-c[j])+m+n)));
 }
}
export class ShieldMotion extends MeleeMotion{
 constructor(){super();this.ironwild=true;this.values=new Float64Array(14);this.drive=0}
 sample(f,t,preview,reduced,reset,p,move,step,first){
  super.sample(f,t,preview,reduced,reset,p,move,step,first);
  this.drive=0;
  if(f.bashing||first||reduced||f.strike!=='slash'||f.combo<1)return;
  const k=this.values,last=f.combo===3;
  if(f.phase==='windup'||f.phase==='release'){
   const wind=f.phase==='windup';
   const index=this.exchange&&!last?(f.side===-1?1:0):f.combo-1;
   sample(cuts[index],wind?0:p,k);
   this.set(k[1],k[2],k[3],k[4],k[5],k[6],k[7],k[8],k[9],k[10],k[11]);
   this.cover=k[12];this.draw=k[13];
   this.drive=1;
   if(wind){
    const u=smoothstep(.01,last?.87:.97,p);
    this.towards(this.from,1-u);
    this.drive=u;
    const gather=Math.sin(Math.PI*smoothstep(0,.84,p))**2;
    this.load+=gather*(last?.21:.115);
    this.grip.z+=.046*gather;
    this.lean-=.064*gather;
   }
  }else if(f.phase==='recover'){
   // Catch the edge on the loaded leg. First two cuts stay outside the
   // guard until the chain window closes. Let the board lead the return.
   this.drive=1-smoothstep(.23,.95,p);
   this.towards(this.from,1-smoothstep(last?.18:.25,.96,p));
   const catchBeat=Math.sin(Math.PI*smoothstep(0,.41,p))**2;
   this.load+=catchBeat*(last?.14:.046);
   this.grip.y-=catchBeat*(last?.055:.018);
   this.cover+=.58*Math.sin(Math.PI*smoothstep(.24,.98,p))**2;
  }
 }
}
export class ShieldRig extends MeleeRig{
 constructor(f,cls='medic',field){super(f,cls,field);this.pose=new ShieldMotion();
  this.previousBoard=this.shield.position.clone();
  this.socket=this.previousBoard.clone();this.basis=this.hips.quaternion.clone();
 }
 braceShield(hand,shoulder,reach,torso,preview,space){
  this.previousBoard.copy(this.shield.position);
  super.braceShield(hand,shoulder,reach,torso,preview,space);
  if(!this.pose.drive)return;
  // Let the shield lag the torso as the sword accelerates. Project the
  // clamped grip back through the current chest before elbow IK.
  const board=this.shield.position;
  board.sub(this.previousBoard).clampLength(0,.099).add(this.previousBoard);
  const socket=this.socket.copy(this.spine.position).applyQuaternion(this.hips.quaternion).add(this.hips.position);
  const frame=this.basis.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion);
  hand.copy(board).sub(socket).applyQuaternion(frame.invert());
  hand.sub(shoulder).clampLength(0,reach).add(shoulder);
  board.copy(hand).applyQuaternion(frame.invert()).add(socket);
 }
 hold(f,dt,preview,blend){
  // Reduce the generic upper-body overlay while the new cut owns the wrist.
  const weight=this.arenaPerformance.weight;
  this.arenaPerformance.weight*=1-.87*this.pose.drive;
  super.hold(f,dt,preview,blend);
  this.arenaPerformance.weight=weight;
 }
}
export class ShieldStudy{
 constructor(refined,shield='kite',action='combo'){
  this.action=action;this.frame=0;this.next=0;this.hits=[];
  const f=this.f=new Fighter(0,0,'sabre',shield);
  this.rig=refined?new ShieldRig(f):new MeleeRig(f,'medic');
  this.rig.pose.ironwild=true;
  this.foe=new Fighter(1,1,'longsword');
  this.foe.reset(0,action==='bash'?-1.13:-1.52,Math.PI);
  this.dummy=new MeleeRig(this.foe,'engineer');
  this.pair=[f,this.foe];
 }
 step(){
  const n=this.frame++,dt=1/60,f=this.f,foe=this.foe;
  const queue=n===24||this.action==='combo'&&f.phase==='release'&&f.progress>=.5&&f.combo===this.next;
  const attack=queue&&this.next<3&&this.action!=='bash'?ARENA_COMBOS.sabre[this.next++]:undefined;
  f.advance(dt,{attack,guard:this.action==='bash'&&n>8&&n<80,bash:this.action==='bash'&&n===24},[]);
  foe.advance(dt,{},[]);
  const hp=foe.hp;f.contacts(this.pair,[]);
  if(foe.hp!==hp)this.hits.push([this.frame,foe.hp]);
  this.rig.tick(f,dt,n*dt);this.dummy.tick(foe,dt,n*dt);
  for(const actor of [this.rig,this.dummy]){
   actor.root.updateMatrixWorld(true);
   for(const paw of actor.paws)paw.mesh.skeleton.update();
  }
 }
 dispose(){this.rig.dispose();this.dummy.dispose()}
}
