import * as T from 'three/webgpu';
import {Lists} from '../sim/Lists';
import {clamp,smoothstep,yawTo} from '../core/math';
import {ArsenalStudy,weapons} from './IronwildArsenal';
import {cueFor} from './IronwildImpact';
import {bridge} from './IronwildLiveBridge';

import {Fighter} from '../sim/Melee';
import {CLASS_CHARACTER} from '../sim/CreatureMovement';
import {DuelGuard} from './IronwildGuard';
import {RivalRig,RivalMotion} from './IronwildRival';
import {LongswordGrip} from './IronwildLongsword';
import {ExchangeMotion} from './IronwildExchange';
import {SandClearance} from './IronwildTail';

const step=1/60;
const profiles={
 spear:{reach:2.46,damage:26,cost:17,windup:.33,recovery:.37},
 daggers:{reach:1.27,damage:17,cost:10,windup:.195,recovery:.22},
 unarmed:{reach:1.09,damage:14,cost:8,windup:.18,recovery:.23}
};
function loadout(id,kind,shield){
 if(['shield','longsword','axe','maul'].includes(kind)){
  const red=id==='otter',board=kind==='shield';
  const f=new Fighter(red?5:0,red?1:0,board?'sabre':kind,board?shield:'none');
  const cls=Object.keys(CLASS_CHARACTER).find(key=>CLASS_CHARACTER[key]===id);
  const rig=board?new DuelGuard(f,cls):new RivalRig(f,cls);
  rig.deferTrail=true;
  return {id,kind,f,rig,props:[],grip:board?null:new LongswordGrip(),
   sand:red?new SandClearance():null,dispose(){rig.dispose()}};
 }
 return new ArsenalStudy(id,kind,'combo',id==='rabbit'?'otter':'rabbit',undefined,shield);
}
function pose(a,time){
 if(a.f.execution)return;
 const r=a.rig;
 r.tick(a.f,step,time);
 if(a.kind==='shield')r.pose.exchange.articulate(r);
 r.root.updateMatrixWorld(true);
 if(a.study){r.ribbon.mesh.visible=false;a.exhibit()}
}

// The existing Lists simulation arbitrates contact, parry, simultaneous
// attacks, lethal eligibility and round scoring. Only these two practice
// fighters substitute an Arsenal timeline for the Protector timeline.
export class LiveDuel {
 constructor(shield='kite',opponent='rival',seed,rabbit='shield',otter='longsword',winner){
  this.shield=shield;
  this.stage=new T.Group();
  this.blue=loadout('rabbit',Object.hasOwn(weapons,rabbit)?rabbit:'shield',shield);
  this.red=loadout('otter',Object.hasOwn(weapons,otter)?otter:'longsword',shield);
  this.hero=this.blue.rig;this.rival=this.red.rig;
  const m=this.match=new Lists(this.blue.f.weapon,seed,this.blue.f.shield,true);
  this.player=m.player;this.enemy=m.fighters[5];
  this.winner=['rabbit','otter'].includes(winner)?winner:null;
  this.opponent=opponent;
  for(const [a,f] of [[this.blue,this.player],[this.red,this.enemy]]){
   f.weapon=a.f.weapon;f.shield=a.f.shield;a.f=f;
   const profile=profiles[a.kind];
   if(profile)Object.defineProperty(f,'stats',{value:{...f.stats,...profile,name:weapons[a.kind]}});
   const start=f.finishWith.bind(f);
   f.finishWith=target=>{
    start(target);
    this.begin(f.execution);
   };
   f.advanceExecution=(dt,events)=>{
    const e=f.execution;
    if(e.source!==f)return;
    const prev=e.frame;
    e.frame+=dt*60;
    if(prev<e.impact-9&&e.frame>=e.impact-9)f.emit(events,'swing');
    if(prev<e.impact&&e.frame>=e.impact){
     const victim=e.target;
     f.emit(events,'hit',victim,victim.hp);
     victim.hp=0;f.kos++;
     victim.setPhase('down',.75);
     f.emit(events,'ko',victim);
    }
   };
  }
  for(const [a,b] of [[this.blue,this.red],[this.red,this.blue]]){
   a.f.protector=undefined;
   if(a.grip){
    a.rig.pose=new RivalMotion(a.rig,b.rig,b.f);
    a.grip.bindSabre=b.kind==='shield'||b.kind==='sabre';
   }
   if(a.grip||a.kind==='shield')a.rig.pose.exchange=new ExchangeMotion();
  }
  this.cues=[];this.falls=new Map();this.elapsed=this.until=this.wins=this.losses=0;
  this.message='';this.round=0;
  this.setup();
  this.pose();
 }
 pose(){
  // Sample the shield before its opponent aims at the rim.
  const first=this.blue.grip?this.red:this.blue;
  pose(first,this.elapsed);pose(first===this.red?this.blue:this.red,this.elapsed);
  for(const [a,b] of [[this.blue,this.red],[this.red,this.blue]]){
   a.grip?.solve(a.rig,a.f,b.rig,step);
   a.sand?.apply(a.rig);
   if(a.rig.deferTrail)a.rig.sampleTrail(a.f,this.elapsed);
  }
 }
 setup(){
  const m=this.match;
  this.round=m.round;
  this.hero.root.visible=this.rival.root.visible=true;
  this.charge=0;this.press=0;
  if(this.winner){
   const red=this.winner==='otter';
   const striker=red?this.enemy:this.player;
   this.mark=Math.max(1.06,striker.stats.reach-.24);
   (red?this.player:this.enemy).hp=1;
   m.trainer={plan:(me,foe)=>({
    yaw:yawTo(foe.x-me.x,foe.z-me.z),
    forward:this.distance>this.mark?.52:0,
    attack:red&&this.distance<=me.stats.reach-.05&&me.phase==='idle'?'slash':undefined
   })};
  }else if(this.opponent==='rival')m.trainer=undefined;
 }
 get distance(){return Math.hypot(this.player.x-this.enemy.x,this.player.z-this.enemy.z)}
 get yaw(){return yawTo(this.enemy.x-this.player.x,this.enemy.z-this.player.z)}
 get chain(){return !this.finish&&this.player.combo>0&&this.player.combo<3&&this.player.phase==='recover'}
 begin(e){
  const a=e.source===this.player?this.blue:this.red,b=a===this.blue?this.red:this.blue;
  const study=new ArsenalStudy(a.id,a.kind,'execution',b.id,b.kind,this.shield);
  const x=study.execution;
  e.impact=x.impact;e.end=x.end;e.attack=x.name;
  const group=new T.Group();
  const dx=-Math.sin(e.yaw)*x.distance,dz=-Math.cos(e.yaw)*x.distance;
  // Share the approach between the feet. Keep both endpoints inside
  // the rail even if the lethal strike starts in a corner.
  const anchor=(start,end,span,limit)=>clamp(start+.55*(end-start-span),
   -limit-Math.min(0,span),limit-Math.max(0,span));
  group.position.set(anchor(e.x,e.target.x,dx,10),0,anchor(e.z,e.target.z,dz,8));
  group.rotation.y=e.yaw;
  group.add(study.rig.root,x.other.root);this.stage.add(group);group.updateMatrixWorld(true);
  this.finish={group,study,attacker:e.source,pair:e,frame:-1,
   attackBlend:bridge(a,study.rig,study.props,group),
   receiveBlend:bridge(b,x.other,x.defenderProps||[],group)};
  this.hero.root.visible=this.rival.root.visible=false;
  this.message=(a===this.blue?'Rabbit':'Otter')+' · '+x.name;
  this.until=this.elapsed+x.end/60;
 }
 sample(){
  const c=this.finish,a=c.study,x=a.execution,e=c.pair;
  if(c.frame<x.end){
   // Slerping a heading past 90 degrees can leave the equivalent XYZ
   // Euler with X and Z both at pi. Reset those components before the
   // rig writes yaw, otherwise the receiver reverses on alternate ticks.
   a.rig.root.rotation.set(0,0,0);
   x.other.root.rotation.set(0,Math.PI,0);
   c.frame++;a.step();
   const phase=clamp(c.frame/Math.min(39,x.impact-21),0,1);
   const u=smoothstep(0,1,phase);
   if(u<1){c.attackBlend(u,phase);c.receiveBlend(u,phase)}
   for(const [f,r,base] of [[e.source,a.rig,e.source===this.player?this.hero:this.rival],
                             [e.target,x.other,e.target===this.player?this.hero:this.rival]]){
    const p=r.root.getWorldPosition(base.root.position);
    f.x=p.x;f.z=p.z;
   }
  }
 }
 step(dt,input={}){
  const p=this.player,m=this.match;
  this.elapsed+=dt;
  let action={};
  if(!this.finish&&m.phase==='fight'){
   if(this.winner){
    action={yaw:this.yaw,forward:this.distance>this.mark?.52:0,
     attack:this.winner==='rabbit'&&this.distance<=p.stats.reach-.05?'slash':undefined};
   }else{
    if(input.attack){this.press=this.elapsed+.18;this.move=input.strike||'slash';this.side=input.side}
    if(input.feint||input.dodge||input.guard)this.press=0;
    const guard=input.guard||input.parry||input.bash;
    const attack=this.press>this.elapsed||input.held;
    const overhead=input.leap||this.charge&&!input.charge;
    this.charge=input.charge&&!guard&&!input.dodge;
    action={forward:(input.forward||0)*(input.walk?.48:1),right:(input.right||0)*(input.walk?.48:1),
     yaw:this.yaw,guard,bash:input.bash||input.guard&&input.attack,dodge:input.dodge,feint:input.feint,
     side:this.side,attack:guard?undefined:overhead?'overhead':attack?this.move||'slash':undefined};
    if(action.attack)this.press=0;
   }
  }
  // Lists checks both flags for lethal pairing. Ordinary rendering must
  // use the shared directional step, without the paired full-body takes.
  p.protector=this.enemy.protector='bot';
  const events=m.step(dt,action);
  for(const a of [this.blue,this.red]){
   const {f,rig}=a;
   if(!f.execution)f.protector=undefined;
   rig.pose.exchange?.tick(f,events,dt,m.phase==='fight'&&!this.finish);
   rig.pose.guardRequested=f===p?!!action.guard:f.phase==='guard';
   rig.pose.returnAttack=f===p&&!!action.attack;
   rig.pose.returnDodge=f===p&&!!action.dodge;
  }
  if(this.round!==m.round){this.clean();this.setup()}
  if(this.finish)this.sample();
  else this.pose();
  this.cues.length=0;
  for(const event of events){
   const c=this.finish;
   if(event.kind==='ko'){
    if(m.winner===0)this.wins++;else if(m.winner===1)this.losses++;
   }
   if(c&&c.frame===0)continue;
   const cue=cueFor(this,event);
   if(!cue)continue;
   if(c){
    cue.from=c.study.rig;cue.to=c.study.execution.other;
    if(event.kind==='hit'){
     cue.kind='finish';cue.heavy=true;
     cue.contactPoint=c.study.rig.root.localToWorld(c.study.execution.point.clone());
    }
   }
   this.cues.push(cue);
  }
  return events;
 }
 clean(){
  if(!this.finish)return;
  this.finish.group.removeFromParent();this.finish.study.dispose();this.finish=null;
 }
 dispose(){
  this.clean();this.stage.removeFromParent();this.blue.dispose();this.red.dispose();
 }
}
