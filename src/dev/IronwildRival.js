import {MeleeFootwork} from '../render/MeleeFootwork';
import {MeleeRig} from '../render/MeleeRig';
import {Vector3,Quaternion} from 'three/webgpu';
import {MeleeMotion} from '../render/MeleeMotion';
import {smoothstep} from '../core/math';

// Deflect the training sword before the two-hand solver places the support
// hand. The shield is already posed for this tick. No changes to Fighter.
export function shieldRim(out,shield,side){
 return out.set(-side*(shield==='kite'?.324:.236),.115,-.118);
}

export class RivalMotion extends MeleeMotion{
 constructor(rival,hero,player){
  super();
  this.rival=rival;this.hero=hero;this.player=player;
  this.center=new Vector3();this.direction=new Vector3();
  this.glance=new Vector3();this.turn=new Quaternion();this.edge=new Vector3();
 }
 sample(f,t,preview,reduced,reset,p,move,step,first){
  this.compose(f,t,preview,reduced,reset,p,move,step,first);
  if(!reduced&&!this.before)this.exchange?.apply(this,f,p);
 }
 compose(f,t,preview,reduced,reset,p,move,step,first){
  const previous=this.phase;
  if(reset)this.returnAt=-Infinity;
  if(previous==='stagger'&&f.phase==='idle'&&f.impact?.kind==='break')this.returnAt=t;
  this.gather=0;
  if(f.phase==='recover'&&previous!=='recover'){
   this.catchWeight=this.weight;
   this.catchLoad=this.load;
  }
  super.sample(f,t,preview,reduced,reset,p,move,step,first);
  this.breath=this.before||reduced?0:Math.sin(t*2.4+f.id);
  this.sway=this.before||reduced?0:Math.sin(step-.47)*move;
  this.plant=0;this.catchStep=0;
  if(f.execution||reduced)return;
  const phase=f.phase,thrust=f.strike==='thrust',high=f.strike==='overhead';
  if(phase==='windup'||phase==='release'||phase==='recover'){
   const wind=phase==='windup',recover=phase==='recover';
   const amount=wind?smoothstep(0,.86,p):recover?1-smoothstep(.08,.94,p):1;
   const transfer=wind?0:recover?1:smoothstep(.015,thrust?.42:.56,p);
   if(wind&&f.impact&&['hit','recoil'].includes(f.impact.kind)&&f.impact.age<.68){
    this.catchStep=1-smoothstep(.14,.35,p);
   }
   const linked=f.combo>1||f.counter;
   const load=linked?(high?.65:.46):high?.84:thrust?.76:.62;
   // Keep the knees loaded across the link and settle before driving off.
   if(linked&&wind)this.load+=.105*(1-amount);
   this.weight+=amount*(load-(load+.78)*transfer-this.weight);
   this.load+=amount*(.12+.09*transfer);
   this.lean-=amount*transfer*(thrust?.09:.04);
   if(!this.before&&recover&&f.impact?.kind==='recoil'&&f.impact.age<.24){
    // A block interrupts release before the lunge reaches its full load.
    const keep=1-smoothstep(0,.37,p);
    this.weight+=(this.catchWeight-this.weight)*keep;
    this.load+=(this.catchLoad-this.load)*keep;
   }
   // Unweight the foot during anticipation. By release the body can
   // rotate over the planted sole without dragging it toward the target.
   if(this.before){
    const brace=f.evadeCounter||f.combo>1;
    this.plant=wind?(brace?smoothstep(.44,.94,p):0):
     recover?1-smoothstep(.06,.36,p):brace?1:smoothstep(0,thrust?.25:.33,p);
   }else{
    this.plant=wind?smoothstep(.44,.98,p):recover?(p<.18?1:0):1;
    const lookahead=Math.min(.16,Math.max(0,f.remaining),.24/Math.max(1,Math.hypot(f.vx,f.vz)));
    this.stepX=f.vx*lookahead;
    this.stepZ=f.vz*lookahead;
   }
  }else if(phase==='stagger'&&f.span<1){
   const recoil=f.impact?.kind==='recoil';
   const absorb=smoothstep(0,.29,p)*(1-smoothstep(.34,.88,p));
   const brace=smoothstep(.23,.65,p)*(1-smoothstep(.68,1,p));
   this.twist+=(recoil?f.side:f.impact?.side??1)*.22*absorb;
   this.weight+=.19*absorb-.26*brace;
   this.load+=.17*brace;
   this.catchStep=smoothstep(.32,.86,p);
  }else if(!this.before&&phase==='idle'&&f.impact?.kind==='break'){
   // Exhale over the back heel, then bring the point up as the fighter
   // regains strength. The fighter's stamina and input timing are untouched.
   const age=t-(this.returnAt??-Infinity);
   this.gather=smoothstep(0,.22,age)*(1-smoothstep(.28,.91,age))*(1-move);
   this.weight+=.36*this.gather;
   this.load+=.19*this.gather;
   this.twist-=.18*this.gather;
   this.lean-=.068*this.gather;
  }else if(phase==='guard'){
   const age=f.impact?.age??1;
   const catchBeat=smoothstep(0,.073,age)*(1-smoothstep(.08,.3,age));
   const parry=f.impact?.kind==='parry'?catchBeat:0;
   this.load+=.16*smoothstep(0,1,p)+.12*catchBeat;
   this.weight+=.34*catchBeat;
   this.twist+=.34*parry;
  }else if(phase==='dodge'){
   this.load+=.16*Math.sin(Math.PI*p);
   if(!this.before){
    const catchBeat=smoothstep(.55,.81,p)*(1-smoothstep(.81,1,p));
    this.load+=.21*catchBeat;
    this.bank+=.075*this.dodgeSide*catchBeat;
   }
   this.bank-=.12*this.dodgeSide*Math.sin(Math.PI*p);
  }
 }
 align(f,origin){
  super.align(f,origin);
  if(this.player.shield==='none')return;
  const hit=this.player.impact;
  const defended=hit&&(hit.kind==='block'||hit.kind==='parry')&&hit.age<.24;
  if(!defended&&(this.player.phase!=='guard'||f.phase!=='release'))return;
  const center=this.center.copy(this.hero.shield.position).applyQuaternion(this.hero.root.quaternion)
   .add(this.hero.root.position).sub(this.rival.root.position)
   .applyQuaternion(this.turn.copy(this.rival.root.quaternion).invert()).sub(origin);
  const dir=this.direction.set(0,1,0).applyQuaternion(this.aim);
  // Catch the edge near the upper outside rim and let the point slide
  // past the shield instead of driving through its center.
  if(center.z>=-.08||center.length()>1.55)return;
  const edge=shieldRim(this.edge,this.player.shield,f.side)
   .applyQuaternion(this.hero.shield.quaternion).applyQuaternion(this.hero.root.quaternion)
   .applyQuaternion(this.turn).add(center).normalize();
  const w=defended?1-smoothstep(.08,.24,hit.age):
   smoothstep(.04,.36,this.progressValue);
  const target=this.glance.copy(dir).lerp(edge,w).normalize();
  this.aim.premultiply(this.turn.setFromUnitVectors(dir,target));
 }
}

// The trailing boot follows the lunge while the lead heel bears the cut.
class RivalFeet extends MeleeFootwork{
 anchor=new Vector3();
 takeoff=new Vector3();
 footprint=[new Vector3(),new Vector3()];
 placing=false;
 update(s,input,feet,width,stagger,kneel,sprint,spring,warp,height){
  const wasLeft=this.support[0].planted,wasRight=this.support[1].planted;
  for(let i=0;i<2;i++)this.footprint[i].copy(this.support[i].world);
  super.update(s,input,feet,width,stagger,kneel,sprint,spring,warp,height);
  const gait=s.gait,k=this.motion?.plant||0;
  const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
  if(warp||!k){
   this.placing=this.released=false;
   this.oldAnchor=null;
  }
  if(this.motion?.catchStep){
   // Shorten the recovery step as the rear leg takes the shove.
   for(let i=0;i<2;i++){
    const boot=this.support[i];
    if(boot.planted)continue;
    boot.world.y*=1-this.motion.catchStep;
    if(this.motion.catchStep===1)boot.planted=true;
    boot.local(s,feet[i],c,sn);
   }
  }else if(gait.mode==='dodge'){
   for(let i=0;i<2;i++){
    const boot=this.support[i];
    if(boot.planted)continue;
    const cap=this.motion.before?.113-.085*smoothstep(.5,.81,gait.dodgePhase):
     .089-.066*smoothstep(.44,.78,gait.dodgePhase);
    boot.world.y=cap*Math.tanh(boot.world.y/cap);
    boot.local(s,feet[i],c,sn);
   }
  }else if(k&&this.motion.before){
   const lead=this.support[0];
   if(!this.oldAnchor){
    this.oldAnchor=new Vector3(s.pos.x-.16*c-.23*sn,0,s.pos.z+.16*sn-.23*c);
    if(lead.planted&&lead.world.distanceTo(this.oldAnchor)<.19)this.oldAnchor.copy(lead.world);
   }
   if(Math.hypot(s.pos.x-this.oldAnchor.x,s.pos.z-this.oldAnchor.z)>.49)return;
   lead.world.lerp(this.oldAnchor,k);
   if(k===1)lead.planted=true;
   lead.local(s,feet[0],c,sn);
  }else if(k&&!this.released){
   const lead=this.support[0];
   if(!this.placing){
    this.placing=true;
    this.takeoff.copy(lead.world);
    this.anchor.set(-.16*c-.17*sn+this.motion.stepX,0,.16*sn-.17*c+this.motion.stepZ).clampLength(0,.36);
    this.anchor.x+=s.pos.x;
    this.anchor.z+=s.pos.z;
    this.stride=lead.world.distanceTo(this.anchor);
    if(lead.planted&&(this.stride<.12||k===1)){
     this.anchor.copy(lead.world);
     this.stride=0;
    }
   }
   if(Math.hypot(s.pos.x-this.anchor.x,s.pos.z-this.anchor.z)>.415){
    this.released=true;
    lead.world.copy(this.footprint[0]);
    lead.release();
    lead.local(s,feet[0],c,sn);
    return;
   }
   lead.world.lerpVectors(this.takeoff,this.anchor,k);
   lead.world.y+=Math.min(.084,this.stride*.26)*4*k*(1-k);
   lead.planted=!this.stride||k===1;
   lead.local(s,feet[0],c,sn);
  }
  // The gait can request a complete half-step in two ticks after a
  // stop. Carry the free heel through the arc before accepting touchdown.
  if(!this.motion?.before&&!warp&&input.dt>0&&gait.mode!=='dodge'&&!this.motion?.catchStep){
   for(let i=0;i<2;i++){
    const foot=this.support[i],from=this.footprint[i];
    if((!i&&k)||(foot.planted&&(i?wasRight:wasLeft)))continue;
    // A free leg approaching full extension has very little room
    // to flex when direction reverses. Ease the target in its hip lane.
    const side=i?.098:-.098;
    const dx=foot.world.x-s.pos.x-side*c,dz=foot.world.z-s.pos.z+side*sn;
    const radius=Math.hypot(dx,dz);
    if(radius>.29){
     const limit=.29+.085*Math.tanh((radius-.29)/.085);
     const adjust=limit/radius-1;
     foot.world.x+=dx*adjust;foot.world.z+=dz*adjust;
     foot.local(s,feet[i],c,sn);
    }
    const dist=foot.world.distanceTo(from);
    const max=input.dt*4.3;
    if(dist>max&&dist<.55){
     foot.world.lerp(from,1-max/dist);
     foot.world.y=Math.min(foot.world.y,from.y+input.dt*2.2);
     foot.planted=false;
     foot.local(s,feet[i],c,sn);
    }
   }
  }
  // A change of gait can request a fresh touchdown on an already
  // loaded boot. Keep the old footprint or start a step out of it.
  if(!this.motion?.before&&!warp&&input.dt>0)for(let i=0;i<2;i++){
   const boot=this.support[i],from=this.footprint[i];
   if(!(i?wasRight:wasLeft)||!boot.planted||boot.world.distanceToSquared(from)<.000001)continue;
   boot.world.copy(from);
   if(Math.hypot(s.pos.x-from.x,s.pos.z-from.z)>.38)boot.release();
   boot.local(s,feet[i],c,sn);
  }
 }
}
export class RivalRig extends MeleeRig{
 createFootPlacement(){return new RivalFeet()}
 update(s,input,...args){
  if(!this.ground)return super.update(s,input,...args);
  const y=s.pos.y;
  s.pos.y=this.ground(s.pos.x,s.pos.z);
  try{return super.update(s,{...input,ground:this.ground},...args)}
  finally{s.pos.y=y}
 }
 tick(f,dt,...args){
  this.placement.motion=this.pose;
  super.tick(f,dt,...args);
  if(!f.execution&&f.phase==='dodge'){
   this.root.position.y*=this.pose.before?.4:.27;
   this.shadow.position.y=.011-this.root.position.y;
  }
 }
}
