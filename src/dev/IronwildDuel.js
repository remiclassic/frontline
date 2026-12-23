import {BladeSweep} from './IronwildSweep';
import {ExchangeMotion} from './IronwildExchange';
import {guideSwordArm,guideAnkles} from './IronwildJoints';
import {SurfaceContact} from './IronwildSurface';
import {SandClearance} from './IronwildTail';
import {reaction,accents} from './IronwildCinema';
import {LongswordGrip} from './IronwildLongsword';
import {DuelPerformer,FinishFit,clearFloor} from './IronwildFinishFit';
import {Drop,DuelKnockout} from './IronwildKnockout';
import {Knockdown} from './IronwildKnockdown';
import {RivalMotion,RivalRig} from './IronwildRival';
import {cueFor} from './IronwildImpact';
import {SHIELDS} from '../sim/Melee';
import {Lists} from '../sim/Lists';
import {smoothstep,yawTo} from '../core/math';
import {DuelGuard} from './IronwildGuard';


export class Duel {
 constructor(shield='kite',opponent='rival',seed=Math.random()*0xffffffff,physical=true){
  this.match=new Lists('sabre',seed,shield,true);
  this.player=this.match.player;
  this.enemy=this.match.fighters[5];
  // Enable the paired tracks only during a finisher.
  this.executions=opponent==='rival';
  this.player.protector=this.enemy.protector=undefined;
  this.hero=new DuelGuard(this.player);
  this.rival=new RivalRig(this.enemy,'engineer');
  this.hero.deferTrail=this.rival.deferTrail=true;
  this.hero.protector=new DuelPerformer();this.rival.protector=new DuelPerformer();
  this.longsword=new LongswordGrip();this.sand=new SandClearance();
  this.rival.pose=new RivalMotion(this.rival,this.hero,this.player);
  if(physical){
   this.hero.sweep=new BladeSweep(true);
   this.rival.sweep=new BladeSweep(false);
   this.hero.pose.exchange=new ExchangeMotion();
   this.rival.pose.exchange=new ExchangeMotion();
  }
  this.opponent=opponent;this.elapsed=0;this.clock=0;
  this.wins=this.losses=0;this.message='';this.until=0;
  this.guarding=0;this.queued=0;this.bash=0;this.dodge=0;
  this.lastRound=1;
  this.liveFalls=opponent==='rival';
  this.falls=new Map();this.knockouts=new Map();
  this.exitMove=null;
  this.cues=[];this.pose(0);
 }
 get distance(){return Math.hypot(this.enemy.x-this.player.x,this.enemy.z-this.player.z)}
 get yaw(){return yawTo(this.enemy.x-this.player.x,this.enemy.z-this.player.z)}
 get chain(){
  const p=this.player;
  return !p.bashing&&p.combo>0&&p.combo<3&&(p.phase==='release'&&p.progress>=.32||p.phase==='recover');
 }
 pose(dt){
  for(const [f,rig] of [[this.player,this.hero],[this.enemy,this.rival]]){
   const fall=this.falls.get(f);
   if(f.phase==='down'&&!f.execution&&!this.knockouts.has(f))this.knockouts.set(f,new DuelKnockout(rig,f,this.elapsed,fall));
   if(f.phase!=='down')this.knockouts.delete(f);
   fall?.restore();
   rig.tick(f,dt,this.elapsed,!!this.medium,false,this.match.poses[f.id]);
   if(rig===this.hero)rig.pose.exchange?.articulate(rig);
   if(rig.ground){
    const {x,z}=rig.root.position;
    rig.root.position.y+=rig.ground(x,z);
   }
   if(fall){
    if(f.phase==='stagger'&&f.hp)fall.apply(rig,f.progress);
    else this.falls.delete(f);
   }
   this.knockouts.get(f)?.sample(rig,this.elapsed);
   if(this.exitPose?.rig===rig){
    const amount=1-smoothstep(0,.3,this.elapsed-this.exitPose.time);
    for(const [o,pos,rot] of this.exitPose.bones){
     o.position.lerp(pos,amount);o.quaternion.slerp(rot,amount);
    }
    if(!rig.protector.legacy){
     if(rig===this.rival&&this.fit?.pair===this.exitPair)
      this.fit.holdStance(rig,smoothstep(0,.46,amount));
     else clearFloor(rig);
    }
    if(!amount)this.exitPose=null;
   }
   const pair=f.execution;
   if(pair?.target===f){
    rig.protector.stabilize(rig,pair);
    if(!rig.protector.legacy&&rig===this.hero&&pair.frame<pair.impact)guideSwordArm(rig,pair,dt);
   }
   if(pair&&pair.target===f&&pair.frame>=pair.impact){
    reaction(rig,pair);
    if(!rig.protector.legacy)clearFloor(rig);
    if(rig===this.rival&&!rig.protector.legacy){
     this.longsword.solve(rig,f,this.hero,dt);
    }
    if(!rig.protector.legacy)rig.protector.settleArms(rig,pair,dt);
    if(this.dropPair!==pair){
     this.dropPair=pair;
     this.drops=[new Drop(rig.weapon,rig.paws[1].mesh,false,1)];
     if(rig===this.rival&&!rig.protector.legacy&&pair.attack.endsWith('2')){
      // Carry the blade away from the rolling shoulder on release.
      const sword=this.drops[0];
      sword.end.set(1.05,sword.end.y,.32);
      sword.tumble=true;
     }
     if(rig.shield.visible)this.drops.push(new Drop(rig.shield,rig.paws[0].mesh,true,1));
    }
    rig.root.updateMatrixWorld(true);
    for(const item of this.drops)item.sampleWorld(rig.root,(pair.frame-pair.impact)/30);
   }
   // The final grip pass updates both palm skeletons. Skip the
   // intermediate upload unless another consumer needs the base pose.
   if(rig===this.rival&&!pair&&f.hp&&!rig.protector.legacy)continue;
   rig.root.updateMatrixWorld(true);
   for(const paw of rig.paws)paw.mesh.skeleton.update();
  }
  const pair=this.player.execution;
  if(pair&&pair.source.execution&&!this.hero.protector.legacy){
   if(this.fit?.pair!==pair)this.fit=new FinishFit(pair);
   const rabbit=pair.source===this.player;
   this.fit.apply(rabbit?this.hero:this.rival,rabbit?this.rival:this.hero);
  }
  if(pair&&!this.hero.protector.legacy){
   guideAnkles(this.hero,pair.source===this.player);
   guideAnkles(this.rival,pair.source===this.enemy);
  }
  const received=this.enemy.execution;
  if(!this.rival.protector.legacy&&!(received?.target===this.enemy&&received.frame>=received.impact))this.longsword.solve(this.rival,this.enemy,this.hero,dt);
  if(!this.longsword.before&&!this.rival.protector.legacy)this.sand.apply(this.rival);
  if(pair&&pair.source.execution&&!this.hero.protector.legacy){
   const rabbit=pair.source===this.player;
   const a=rabbit?this.hero:this.rival,b=rabbit?this.rival:this.hero;
   const sign=(rabbit?[-1,1,1]:[-1,-1,1])[this.fit.take-1];
   this.fit.surface??=new SurfaceContact(a,b,sign);
   this.fit.surface.fit(a,pair);
   if(rabbit)guideSwordArm(a,pair,dt);
  }
  if(this.hero.deferTrail)this.hero.sampleTrail(this.player,this.elapsed);
  if(this.rival.deferTrail)this.rival.sampleTrail(this.enemy,this.elapsed);
 }
 knockDown(f){
  const rig=f===this.player?this.hero:this.rival;
  this.falls.set(f,new Knockdown(rig,f.impact,!this.longsword.before));
  f.span=1.65;
  if(f===this.player){
   this.exitMove=null;
   this.guarding=this.dodge=this.queued=this.bash=0;
  }
 }
 recoveryInput(input,dt){
  const p=this.player;
  if(!this.falls.has(p)||p.phase!=='stagger'){this.exitMove=null;return input}
  // Remember a late tap and its direction, but submit only on the tick
  // that ends stagger. Fighter still checks stamina and evade cooldown.
  if(p.remaining<=.35){
   if(input.dodge)this.exitMove={dodge:true,right:input.right||0,forward:input.forward||0};
   else if(input.guard)this.exitMove=null;
   else if(input.attack)this.exitMove={attack:true,strike:input.strike,side:input.side};
  }
  if(p.remaining>dt+.00001)return {guard:input.guard,held:input.held};
  return {...input,...this.exitMove};
 }
 sweepContacts(f,r,v){
  const sweep=r.sweep;
  if(!sweep)return;
  sweep.sample(r);
  if(f.execution||!f.hp||f.bashing)return;
  const cue=this.cues.find(c=>c.from===r&&c.kind!=='swing');
  if(cue){
   const bind=r===this.hero&&v.pose.phase==='guard'&&this.longsword.contact;
   const point=bind||sweep.contact(v,cue.kind==='block'||cue.kind==='parry');
   if(point)cue.contactPoint=point;
  }else if(f.phase==='release'&&!r.pose.exchange.outcome){
   const contactPoint=sweep.rail();
   if(contactPoint){
    r.pose.exchange.start(f,'wall');
    this.cues.push({kind:'wall',side:f.side,from:r,to:v,contactPoint});
   }
  }
 }
 step(dt,input={}){
  const m=this.match,p=this.player;
  // Practice supplies a bounded 1v1, separation, scoring and resets.
  // Removing its scripted drill routes the opponent through Rival.plan.
  if(this.opponent==='rival')m.trainer=undefined;
  this.elapsed+=dt;
  const active=m.phase==='fight';
  if(active)input=this.recoveryInput(input,dt);
  // Charging is a held preparation. Only the normal overhead request on
  // release enters Fighter, with its full windup, stamina and lockout.
  const motion=this.hero.pose.exchange;
  if(motion){
   if(input.leap&&active&&p.phase==='idle')input={...input,attack:true,strike:'overhead'};
   const ready=active&&p.phase==='idle'&&!p.execution&&!input.dodge&&!input.guard&&!input.parry&&!input.attack&&!input.feint&&!input.bash;
   if(ready&&input.charge)motion.charge=Math.min(.65,(motion.charge||0)+dt);
   else{
    if(ready&&motion.charge)input={...input,attack:true,strike:'overhead'};
    motion.charge=0;
   }
  }

  if(!active){
   this.exitMove=null;
   this.guarding=this.queued=this.bash=this.dodge=0;
  }else{
   if(input.parry)this.guarding=this.elapsed+SHIELDS[p.shield].parry;
   if(input.bash)this.bash=this.elapsed+.16;
   if(input.attack){
    this.queued=this.elapsed+.23;
    this.nextStrike=input.strike||'slash';
    this.nextSide=input.side;
   }
   if(input.feint)this.queued=0;
   if(input.dodge){this.dodge=this.elapsed+.13;this.queued=this.bash=0}
   if(input.guard||input.parry)this.queued=0;
  }
  const guard=input.guard||this.guarding>this.elapsed;
  // Visual preparation only. Fighter still decides when guard is active.
  this.hero.pose.guardRequested=active&&guard;
  this.hero.pose.returnDodge=this.dodge>this.elapsed||!!this.exitMove?.dodge;
  this.hero.pose.returnAttack=!guard&&(input.held||this.exitMove?.attack||this.queued>this.elapsed);
  const canAct=p.phase==='idle'||p.phase==='guard';
  const bash=active&&canAct&&(this.bash>this.elapsed||guard&&input.attack&&!p.riposte&&!p.evadeWindow);
  const dodge=active&&this.dodge>this.elapsed;
  // Submit a confirmed evade return to Fighter's existing plant queue.
  const returning=p.phase==='dodge'&&p.evadeWindow>0;
  // Let Fighter consume the buffered press on the first legal tick.
  const resume=p.phase==='stagger'&&p.remaining<=dt+.00001&&!guard;
  const slash=active&&!bash&&!dodge&&(canAct||this.chain||returning||resume)&&
   (input.attack||this.queued>this.elapsed||input.held&&!guard&&(canAct||returning||resume||p.phase==='release'&&p.progress>=.48));
  const strike=this.queued>this.elapsed?this.nextStrike:'slash';
  const side=this.queued>this.elapsed?this.nextSide:undefined;
  if(slash||bash){this.queued=this.bash=0}
  if(dodge)this.dodge=0;
  const pace=input.walk?.48:1;
  for(const [f,fall] of this.falls)fall.before=f.progress;
  const enabled=this.executions&&!this.falls.size;
  p.protector=this.enemy.protector=enabled?'bot':undefined;
  const playing=p.execution;
  const events=m.step(dt,{forward:(input.forward||0)*pace,right:(input.right||0)*pace,yaw:this.yaw,
   guard:guard||bash,bash,dodge,feint:input.feint,attack:slash?strike:undefined,side});
  motion?.tick(p,events,dt,active);
  motion?.leap(p,active&&input.leap&&slash,dt);
  this.rival.pose.exchange?.tick(this.enemy,events,dt,active);
  for(const f of [p,this.enemy])if(!f.execution)f.protector=undefined;
  if(playing&&!playing.source.execution&&this.exitPair!==playing){
   this.exitPair=playing;
   const rig=playing.source===p?this.hero:this.rival;
   this.exitPose={rig,time:this.elapsed,bones:[rig.hips,rig.spine,rig.head,...rig.legU,...rig.legL,...rig.boot,
    ...rig.armU,...rig.armL,...rig.paws.map(paw=>paw.mesh),rig.weapon,rig.shield]
    .map(o=>[o,o.position.clone(),o.quaternion.clone()])};
  }
  if(m.round!==this.lastRound){this.lastRound=m.round;this.until=0}
  // Repeated hits still deal damage. Preserve the current rise instead
  // of replaying the fall or snapping upright on a short stagger.
  for(const [f,fall] of this.falls){
   if(f.phase==='stagger'&&f.span!==1.65){
    f.progress=Math.min(1,fall.before+dt/1.65);f.span=1.65;
   }
  }
  this.cues.length=0;
  for(const e of events){
   const pair=m.fighters[e.source]?.execution;
   if(pair&&e.kind==='hit'&&pair.frame<pair.impact)continue;
   const cue=cueFor(this,e);
   if(pair&&e.kind==='hit')cue.kind='finish';
   if(cue)this.cues.push(cue);
   const defended=e.target===p.id;
   const text=e.kind==='parry'?(defended?'Parry · strike now':'Opponent parried'):
    e.kind==='block'?(defended?'Blocked':'Guarded'):
    e.kind==='break'?'Guard broken':e.kind==='evade'?(defended?'Evaded · counter':'Opponent evaded'):
    e.kind==='hit'?(defended?'Hit  −'+e.damage:(p.bashing?'Shield bash':'Strike '+p.combo)+'  ·  '+e.damage):'';
   if(text){this.message=text;this.until=this.elapsed+.56}
  }
  if(p.execution&&m.phase==='fight'){
   this.message=(p.execution.source===p?'Rabbit':'Otter')+' · Finisher '+p.execution.attack.slice(-1);
   this.until=this.elapsed+.1;
  }
  if(active&&m.phase==='break'){if(m.winner===0)this.wins++;if(m.winner===1)this.losses++}
  if(active&&m.phase==='fight')for(const e of events){
   if(e.kind!=='hit'&&e.kind!=='break')continue;
   const f=e.target===p.id?p:this.enemy;
   if(!f.hp||f.phase!=='stagger'||this.falls.has(f))continue;
   const heavy=e.kind==='break'||f.impact?.kind==='bash'||f.impact?.strike==='overhead'||m.fighters[e.source].combo===3;
   if((this.liveFalls&&heavy)||(this.practiceFall&&f===p&&!this.drilled)){
    this.knockDown(f);
    this.drilled=true;
    this.message=(f===p?'Knocked down':'Opponent down')+' · '+e.damage;
    this.until=this.elapsed+.56;
   }
  }
  // Only the crowd viewer opts into pose decimation. Keep advancing
  // Fighter, round resolution and input queues on every simulation tick.
  const pair=p.execution||this.enemy.execution;
  if(this.lod&&!pair&&!this.falls.size&&p.hp&&this.enemy.hp){
   const lod=this.lod;
   lod.elapsed=Math.min(.1,lod.elapsed+dt);
   if(!lod.visible||++lod.tick%lod.interval)return events;
   dt=lod.elapsed;lod.elapsed=0;
   this.medium=lod.batched??(lod.interval>1);
  }else if(this.lod){
   this.lod.elapsed=0;this.medium=false;
  }
  this.pose(dt);
  if(pair)accents(this,pair);
  this.sweepContacts(p,this.hero,this.rival);
  this.sweepContacts(this.enemy,this.rival,this.hero);
  return events;
 }
 dispose(){this.hero.dispose();this.rival.dispose()}
}

