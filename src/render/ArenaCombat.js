import {ExchangeMotion} from '../dev/IronwildExchange';
import {cameraBeat,ready,wield,restore,release,perform,rack,prepare} from './CombatPerformance';
import {FootPlacement} from './FootPlacement';
import {DuelPerformer,FinishFit,clearFloor} from '../dev/IronwildFinishFit';
import {guideAnkles,guideSwordArm} from '../dev/IronwildJoints';
import {reaction} from '../dev/IronwildCinema';
import {SurfaceContact} from '../dev/IronwildSurface';
import {MeleeRig} from './MeleeRig';
import {MeleeMotion} from './MeleeMotion';
import {MeleeFootwork} from './MeleeFootwork';
import {DuelGuard} from '../dev/IronwildGuard';
import {RivalMotion,RivalRig} from '../dev/IronwildRival';
import {LongswordGrip} from '../dev/IronwildLongsword';

const enabled=typeof location==='undefined'||new URLSearchParams(location.search).get('ironwild')!=='0';
const classic=typeof location!=='undefined'&&new URLSearchParams(location.search).has('protectorReplay');
const empty={shield:'none'};
const cast=['leader','rifleman','medic','engineer','crewman','support','engineer','scout','leader','rifleman'];

// The arena reuses the same batched meshes when the rack changes hands.
// Select motion and foot contacts together without replacing the actor.
export class ArenaCombatRig extends DuelGuard {
 static rack(arena,changed){if(enabled)rack(arena,changed)}
 static prepare(arena){if(enabled)prepare(arena)}
 static perform(rigs){if(enabled&&!classic)perform(rigs)}
 static beat(cam,e,side){if(enabled&&!classic)cameraBeat(cam,e,side)}
 static sound(f,play){
  if(!enabled)return;
  const kind=f.arsenalKind||f.weapon;
  const finish=f.execution&&Math.abs(f.execution.frame-f.execution.impact)<3;
  if(finish)play('thud',.48,kind==='maul'?.54:.68);
  if(finish||f.arsenalKind)play(kind==='spear'||kind==='shield'?'wood':kind==='unarmed'?'cloth':'steel',finish?.58:.23,kind==='daggers'?1.52:kind==='maul'?.6:.89);
 }
 static impact(r,at,actor){
  if(!enabled||!actor.execution)return 1;
  if(r.contactPoint)at.copy(r.contactPoint);
  return actor.weapon==='maul'||actor.weapon==='axe'?1.28:1.14;
 }
 dispose(){
  restore(this);release(this);this.extra?.dispose();super.dispose();
 }
 constructor(f,cls,field){
  super(f,cls??cast[f.id%cast.length],field);
  if(field)this.infantry=new FootPlacement();
  this.boardMotion=this.pose;
  this.exchange=new ExchangeMotion();
  this.events=[];
  this.boardSteps=this.placement;
  this.standard=new MeleeMotion();
  this.steps=new MeleeFootwork();
  this.heavy=new RivalMotion(this,null,empty);
  this.heavySteps=RivalRig.prototype.createFootPlacement();
  this.heavySteps.motion=this.heavy;
  this.grip=new LongswordGrip();
  this.grip.bindSabre=false;
  const sample=this.protector.sample.bind(this.protector);
  this.performer=new DuelPerformer();
  this.protector.sample=(actor,p,t,disabled)=>sample(actor,p,t,disabled||this.refined);
 }
 posePelvis(){
  if(this.board)return super.posePelvis();
  return MeleeRig.prototype.posePelvis.call(this);
 }
 hold(...args){
  if(this.board)return super.hold(...args);
  return MeleeRig.prototype.hold.apply(this,args);
 }
 braceShield(...args){
  if(this.board)return super.braceShield(...args);
  return MeleeRig.prototype.braceShield.apply(this,args);
 }
 preview(f,dt,t,reduced){
  restore(this);release(this);
  this.owner=f;this.canFinish=false;this.coverWeight=0;
  this.board=this.refined=false;
  this.pose=this.standard;
  this.placement=this.steps;this.support=this.steps.support;
  const extra=ready(this,f);
  if(extra)this.pose=extra;
  super.preview(f,dt,t,reduced);
  if(extra)wield(this,f);
 }
 tick(f,dt,t,medium,reduced,at){
  if(!dt&&t===this.lastTime)return;
  restore(this);this.contactPoint=null;
  const extra=ready(this,f);
  this.refined=enabled&&!this.first&&!reduced&&!medium&&!f.rifle&&!f.execution&&f.hp>0;
  this.board=this.refined&&f.weapon==='sabre'&&f.shield!=='none';
  const heavy=!extra&&this.refined&&f.weapon!=='sabre';
  const steps=this.infantry??(this.board?this.boardSteps:heavy?this.heavySteps:this.steps);
  if(this.placement!==steps||this.owner!==f){
   this.coverWeight=0;this.exchange=new ExchangeMotion();
   this.owner=f;this.placement=steps;this.support=steps.support;steps.reset();
   this.boardReady=this.hasGrip=false;
   this.grip=new LongswordGrip();this.grip.bindSabre=false;
  }
  this.pose=extra||(this.board?this.boardMotion:heavy?this.heavy:this.standard);
  if(this.refined&&(this.board||heavy)){
   this.exchange.tick(f,this.events,dt,true);
   this.pose.exchange=this.exchange;
  }
  this.events.length=0;
  this.pose.guardRequested=f.phase==='guard';
  if(this.board&&!this.infantry)super.tick(f,dt,t,medium,reduced,at);
  else MeleeRig.prototype.tick.call(this,f,dt,t,medium,reduced,at);
  if(heavy){
   if(!this.infantry&&f.phase==='dodge'){
    this.root.position.y*=.27;
    this.shadow.position.y=.011-this.root.position.y;
   }
   finishGrip(this,f,dt);
  }
  if(extra)wield(this,f,dt);
  this.canFinish=enabled&&!!f.execution&&!reduced&&!this.first&&!medium;
  if(this.canFinish&&f.execution.source.execution&&classic)finishPose(this,f,dt);
 }
}

function finishGrip(r,f,dt){
 r.root.updateMatrixWorld(true);
 r.grip.solve(r,f,r,dt);
}


// Fit the two rendered actors after both have sampled the same execution.
// Never change the simulation roots, contact clock or damage.
const pairs=new WeakMap();
function finishPose(r,f,dt){
 const e=f.execution;
 if(!e.source.execution||e.frame>=e.end)return;
 const lead=e.source===f;
 if(!lead){
  r.performer.stabilize(r,e);
  if(e.frame>=e.impact){
   reaction(r,e);
   clearFloor(r);
   r.performer.settleArms(r,e,dt);
  }
 }
 guideAnkles(r,lead);
 if(r.infantry){
  if(f.weapon==='sabre'&&(lead||e.frame<e.impact))guideSwordArm(r,e,dt);
  if(f.weapon!=='sabre')finishGrip(r,f,dt);
  return;
 }
 let pair=pairs.get(e);
 if(!pair){pair={fit:new FinishFit(e)};pairs.set(e,pair)}
 if(pair.frame!==e.frame){pair.frame=e.frame;pair.a=pair.b=null}
 if(lead)pair.a=r;else pair.b=r;
 const {a,b,fit}=pair;
 if(!a||!b)return;
 const sword=e.source.weapon==='sabre',long=e.source.weapon==='longsword';
 if(sword||long)fit.apply(a,b);
 if(!sword)a.grip.solve(a,e.source,b,dt);
 if(e.target.weapon!=='sabre')b.grip.solve(b,e.target,a,dt);
 else if(e.frame<e.impact)guideSwordArm(b,e,dt);
 if(sword||long){
  const sign=(long?[-1,-1,1]:[-1,1,1])[fit.take-1];
  pair.surface??=new SurfaceContact(a,b,sign,long);
  if(pair.surface.edge.length>1)pair.surface.fit(a,e);
  if(sword)guideSwordArm(a,e,dt);
 }
}
