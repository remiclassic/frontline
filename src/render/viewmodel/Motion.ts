import * as T from 'three/webgpu';
import { clamp, damp, lerp } from '../../core/math';
import type { PlayerController } from '../../player/PlayerController';
import { CameraSweep, equipmentContact } from '../../player/CameraSweep';
import type { Gait } from '../../sim/Gait';
import type { Match } from '../../sim/Match';
import type { Door } from '../../world/Dynamic';
import { response } from '../BodyReaction';
import type { ArmSupport } from './Arm';
import { presentation, type Adjustment } from './Poses';
import type { Model } from './Equipment';
import { AdditivePose, catchEmpty, slash, stow, styleFor } from './Clips';
import { TraversalPose } from './TraversalPose';

const ease=T.MathUtils.smoothstep;
export interface Preferences {
  reducedMotion:boolean; headBob:number; viewSway?:number; viewFov?:number;
  motionIntensity?:number; landingMotion?:number;
}
export const intensity=(p:Preferences)=>p.reducedMotion?0:clamp(p.motionIntensity??1,0,1);
export class Motion {
  time=0; kick=0; flash=0; inspect=0; release=0; switching=0;
  reach=0; stroke=0; rung=0; magHand=0; toss=0;
  private swimDriveK=0;
  get swimDrive(){return ease(this.swimDriveK,0,1);}
  readonly magPoint=new T.Vector3();
  seatPulse=0;
  action:'swim'|'climb'|'vault'|'scramble'|'drag'|'carry'='swim';
  scramble=0;
  readonly ledge=new T.Vector3();
  readonly alongLedge=new T.Vector3();
  vault=0; door=0; slash=0;
  doorTarget?:Door;
  readonly support:ArmSupport={prone:0,lead:0,wallSide:0};
  private sprint=0; private crouch=0; private prone=0; private air=0;
  private crawlForward=0;
  private use=0; private wall=0; private strafe=0; private gait=0;
  private push=0; private bank=0; private impact=0;
  private rise=0; private shoulder=0;
  private tilt=0; private inspectPhase=0; private inspectFade=0;
  private shotAge=1;
  private readonly layer=new AdditivePose();
  private readonly traversal=new TraversalPose();
  private lookX=0; private lookY=0;
  private fired=false;
  private readonly sweep=new CameraSweep();
  private origin=new T.Vector3();
  private direction=new T.Vector3();
  private brace=new T.Vector3();
  private reloading='';
  private reloadPhase=0;
  private reloadFade=0;
  emptyReload=false;
  bind(m:Match){
    m.ev.on('playerFire',()=>{this.fired=true;this.shotAge=0;this.kick=Math.min(.056,this.kick+.036);this.flash=.045;this.inspect=0;});
    m.ev.on('swing',({s})=>{if(s===m.player){this.slash=.39;this.inspect=0;}});
    m.ev.on('throw',()=>{this.toss=.38;this.inspect=0;});
    m.ev.on('place',()=>{this.release=.29;});
    m.ev.on('inspect',()=>{if(this.inspect<=0)this.inspect=2.8;});
    m.ev.on('reload',()=>{this.inspect=0;});
    m.ev.on('switch',()=>{this.inspect=0;});
    m.ev.on('door',({by,d})=>{if(by===m.player){this.door=.34;this.doorTarget=d;this.inspect=0;}});
  }
  private proximity(m:Match,cam:T.Camera,depth:number){
    // Measure from the unobstructed socket. Feeding last frame's lowered
    // transform back into the query makes an item seesaw at a wall.
    const dir=cam.getWorldDirection(this.direction);
    const p=this.origin.set(.055,-.09,0).applyQuaternion(cam.quaternion).add(cam.position);
    return equipmentContact(this.sweep,m,p.x,p.y,p.z,dir.x,dir.y,dir.z,depth);
  }
  get obstruction(){return this.wall;}

  private timers(dt:number){
    this.time+=dt;
    // A new event belongs to this frame. It must be displayed even when
    // the previous frame interval was longer than the event's duration.
    if(!this.fired){
      this.shotAge+=dt;
      this.kick=damp(this.kick,0,17,dt);
      this.flash=Math.max(0,this.flash-dt);
    }
    this.fired=false;
    this.release=Math.max(0,this.release-dt);
    this.toss=Math.max(0,this.toss-dt);
    this.slash=Math.max(0,this.slash-dt);
    this.switching=Math.max(0,this.switching-dt);
    this.door=Math.max(0,this.door-dt);
    this.inspect=Math.max(0,this.inspect-dt);
  }

  /** No geometry evaluation in chase view. Continue to age one-shots so
   * returning to first person cannot replay an old toss, hit or landing. */
  hidden(dt:number){
    this.timers(dt);
    this.flash=this.reach=this.swimDriveK=this.door=this.inspect=this.magHand=0;
    this.reloading='';
    this.emptyReload=false;
    this.air=this.rise=this.shoulder=this.impact=this.wall=this.tilt=this.inspectFade=0;
    this.shotAge=1;
    this.seatPulse=this.support.transfer=0;
    this.support.contactRotation=undefined;
    this.strafe=this.bank=this.push=this.lookX=this.lookY=0;
    this.gait=this.sprint=this.use=this.crouch=this.prone=this.crawlForward=0;
    this.support.prone=this.support.lead=this.support.wallSide=0;
    this.support.fold=0;
    this.traversal.reset();
    this.brace.setScalar(0);
  }

  /** Reload timing belongs to the slot. Keep the last pose on an
   * interrupted outgoing item until it clears the frame during holster. */
  private reload(dt:number,m:Match,id:string,pending:number){
    const p=m.player, slot=p.slot;
    if(this.reloading!==id){
      this.reloading=id;
      this.reloadFade=this.reloadPhase=0;
      this.emptyReload=false;
    }
    if(p.reloadT>0 && slot.def.reload>0 && slot.def.id===id){
      this.reloadPhase=clamp(1-p.reloadT/slot.def.reload,0,1);
      this.emptyReload=slot.ammo<=0;
      this.reloadFade=1;
    }else if(!pending){
      this.reloadFade=this.reloadPhase>.95 ? 0 : Math.max(0,this.reloadFade-dt/.18);
      if(this.reloadFade===0)this.emptyReload=false;
    }
    return ease(this.reloadFade,0,1);
  }
  /** Shared by the camp and field rigs. Move the entire load before solving
   * the wrists so the two palms follow the same arc. The studio can supply
   * flight and impact directly when there is no simulation running. */
  travel(dt:number,mount:T.Group,gait:Gait,options:Preferences,weight:number,
    freedom=1,airborne=gait.airTime>0,dip=gait.landing*.21){
    const flight=airborne&&gait.mode!=='vault'&&gait.mode!=='scramble';
    const response=19/Math.sqrt(weight);
    this.air=damp(this.air,flight?1:0,response,dt);
    this.rise=damp(this.rise,flight?clamp(gait.vy/4,-1,1):0,response,dt);
    this.shoulder=damp(this.shoulder,flight?gait.airLead:0,response*.74,dt);
    this.impact=damp(this.impact,clamp(dip,0,.18),26/weight,dt);
    // The initial lag reverses into the braking step. When a ledge cuts
    // the bound short, release the hold gradually into freefall.
    if(gait.dodge){
      const lag=gait.dodge*(1-1.5*ease(gait.dodgePhase,.33,.88));
      this.brace.set(lag*gait.dodgeSide,gait.dodge,lag*gait.dodgeForward);
    }else if(this.brace.y){
      this.brace.multiplyScalar(Math.exp(-response*dt));
      if(this.brace.y<.0001)this.brace.setScalar(0);
    }
    const {x:side,y:tuck,z:forward}=this.brace;
    const k=freedom*intensity(options)*(options.viewSway??1);
    const pose=this.traversal;
    const moving=pose.sample(dt,gait,weight,options.landingMotion??1);
    this.support.fold=Math.min(1,k)*pose.fold;
    if(!k||(!tuck&&!moving&&this.air<.0001&&Math.abs(this.shoulder)<.0001&&this.impact<.0001&&gait.landingTime>.31))return;

    // Hands lag the upward impulse, float toward the apex and lift into
    // the catch. A small return after compression follows the same impact.
    const age=gait.landingTime;
    const kick=flight?gait.relaunchLift+.65*gait.kick:0;
    const rebound=gait.landing*ease(age,.09,.18)*(1-ease(age,.18,.31));
    const landing=(this.impact-.51*rebound)*(options.landingMotion??1)*(1-.73*Math.max(gait.roll,gait.combatDive));
    mount.position.addScaledVector(pose.offset,k);
    mount.position.x-=k*(.016*side+.007*this.shoulder);
    mount.position.y-=k*(.026*tuck+.009*this.air+.021*this.rise+.17*landing+.011*kick-.012*gait.dive);
    mount.position.z+=k*(.015*tuck+.026*forward+.011*this.air+.019*kick);
    const r=mount.rotation;
    r.set(r.x+k*(pose.turn.x+.038*this.air-.074*this.rise-.24*landing-.09*tuck-.045*forward),
      r.y+k*(pose.turn.y+.055*side+.024*this.shoulder),
      r.z+k*(pose.turn.z-.13*side-(.05+.034*kick)*this.shoulder),r.order);
  }
  advance(dt:number,pc:PlayerController,m:Match,cam:T.Camera,options:Preferences,
    id:string,model:Model,mount:T.Group,tune:Adjustment|undefined,pending:number){
    const p=m.player, pose=presentation(id), w=pose.weight, style=styleFor(id);
    // The controller's damped zoom approaches one asymptotically. Finish the
    // sight movement while the lens settles so the reticle can lock exactly.
    const ads=model.mag?ease(pc.ads,0,.88):pc.ads,free=1-ads;
    const amount=intensity(options),sway=amount*(options.viewSway??1);
    // The studio supplies its own speed and phase without stepping a match.
    const gait=p.gait, speed=gait.active?gait.speed:p.speed;
    const scrambling=gait.mode==='scramble';
    const evading=gait.mode==='dodge'||gait.mode==='slide'||gait.mode==='roll'||gait.mode==='combatDive'||
      gait.mode==='wallRun'||scrambling;
    const stride=Math.min(1,speed/5)*(pc.onGround&&!p.swimming&&!p.climbing&&!evading?1:0);
    this.timers(dt);
    // A hard landing already folds the arms. Let that compression start
    // before adding the running hold, even if Sprint stayed down in air.
    const resume=1-gait.landing*(1-ease(gait.landingTime,0,.115));
    this.sprint=damp(this.sprint,p.sprinting&&!evading?ease(speed,.5,5)*resume:0,11/w,dt);
    this.crouch=damp(this.crouch,p.crouch?1:0,10,dt);
    // Splay the elbows before touching down. The dive already supplies
    // the catch, so skip the standing-to-prone dip on top of that catch.
    const plant=gait.combatDive*ease(gait.divePhase,.34,.58)*Math.min(1,sway);
    this.prone=damp(this.prone,p.prone?1:plant,8,dt);
    this.use=damp(this.use,pc.using?1:0,13,dt);
    const scale=pose.scale*(tune?.scale??1);
    const depth=clamp(-pose.at[2]-(tune?.offset[2]??0)-model.muzzle.z*scale+.045,.6,1.65);
    const obstacle=this.proximity(m,cam,depth);
    this.wall=damp(this.wall,obstacle,obstacle>this.wall?25:9,dt);
    this.gait=damp(this.gait,stride,10/w,dt);
    this.strafe=damp(this.strafe,clamp(gait.lateral*speed/5,-1,1),10/w,dt);
    this.crawlForward=damp(this.crawlForward,p.prone?(gait.active?gait.forward:1):0,13,dt);
    this.push=damp(this.push,clamp(gait.accelForward/24,-1,1),14/w,dt);
    this.bank=damp(this.bank,clamp(gait.accelSide/24,-1,1),13/w,dt);
    this.lookX=damp(this.lookX,pc.swayX,17/w,dt);
    this.lookY=damp(this.lookY,pc.swayY,17/w,dt);
    if(ads>.2||p.sprinting||p.reloadT>0||evading||gait.chainJump||gait.wallKick||pc.using||pending)this.inspect=0;
    const reaching=(p.climbing||p.swimming||p.vaulting||scrambling||!!p.dragging)&&!pc.using&&ads<.03&&p.reloadT<=0&&this.flash<=0;
    // Keep the outgoing action through release. Leaving a ladder should
    // return the palms to their sockets without a frame of swimming.
    if(reaching){
      this.action=p.climbing?'climb':scrambling?'scramble':p.vaulting?'vault':p.dragging?p.carrying?'carry':'drag':'swim';
      this.inspect=this.door=0;
    }
    // Keep the last sampled key while a higher-priority action takes over.
    if(this.inspect>0){
      this.inspectPhase=1-this.inspect/2.8;
      this.inspectFade=1;
    }else this.inspectFade=Math.max(0,this.inspectFade-dt/(this.flash>0?.085:.16));
    this.tilt=ease(this.inspectFade,0,1)*ease(this.inspectPhase,0,.2)*(1-ease(this.inspectPhase,.77,1));
    // Start letting go as the hips clear the lip. Keep the last ledge
    // when the controller releases the anchor on the final frame.
    if(scrambling){
      this.scramble=gait.scramblePhase;
      const c=Math.cos(p.yaw),sn=Math.sin(p.yaw);
      this.alongLedge.set(gait.wallSide*sn+gait.wallForward*c,0,gait.wallSide*c-gait.wallForward*sn);
      if(p.vaultPoint)this.ledge.copy(p.vaultPoint);
      else this.ledge.set(p.pos.x-sn*.5,p.pos.y+gait.ledgeHeight,p.pos.z-c*.5);
    }
    if(reaching&&scrambling){
      // Individual palms and the held item each ease this shared phase.
      // Clamp changes on an interrupted vault or delayed transition.
      const span=Math.min(1,this.scramble/.43,(1.06-this.scramble)/.55);
      this.reach=clamp(span,this.reach-5.3*dt,this.reach+5.3*dt);
    }else this.reach=damp(this.reach,reaching?1:0,reaching?13:18,dt);
    if(this.reach<.001)this.reach=0;
    if(p.swimming){
      this.stroke=gait.active?gait.strokePhase+p.id:this.stroke+dt*(1.8+Math.min(1,speed/3)*3.2);
      const forward=gait.active?Math.max(0,gait.forward):1;
      this.swimDriveK=damp(this.swimDriveK,ease(speed,.14,1.85)*forward,5,dt);
    }else if(!this.reach)this.swimDriveK=0;
    if(p.climbing)this.rung=(p.pos.y-(pc.ladder?.y0??0))/.34;
    if(p.vaulting)this.vault=clamp(1-(pc.vaultT??.35)/.65,0,1);

    const near=this.wall*free*(1-this.use);
    const run=this.sprint*free*(1-.65*near), breath=sway*free*(1-.65*this.gait)*(1-.35*this.crouch-.5*this.prone);
    const bob=free*this.gait*amount*options.headBob*(1-this.prone)*(1-.7*this.tilt);
    const drift=free*sway*(1-.54*this.prone-.35*p.wallBrace)*(1-.67*this.tilt);
    const t=this.time/Math.sqrt(w);
    let x=(pose.at[0]+(tune?.offset[0]??0))*free;
    let y=lerp(pose.at[1]+(tune?.offset[1]??0),-model.sight.y*scale,ads);
    let z=lerp(pose.at[2]+(tune?.offset[2]??0),id==='optic'?-.17:model.base==='pistol'?-.435:-.505,ads);
    let rx=(pose.angles[0]+(tune?.turn[0]??0))*free;
    let ry=(pose.angles[1]+(tune?.turn[1]??0))*free;
    let rz=(pose.angles[2]+(tune?.turn[2]??0))*free;
    const phaseLag=pc.bob-.28*w;
    x+=Math.sin(t*.88)*.0024*breath+Math.sin(phaseLag)*.009*bob;
    y+=Math.sin(t*1.84)*.0032*breath+Math.cos(2*phaseLag)*.006*bob;
    // Lag the change in body velocity, not the view direction or lens.
    // All offsets precede the socket solve and fade completely in aim.
    x-=this.bank*.018*drift;
    z+=this.push*.027*drift;
    rx-=this.push*.032*drift;
    rz+=this.bank*.048*drift+Math.sin(phaseLag)*.022*bob;
    rx+=Math.sin(t*1.84+.6)*.004*breath;
    // Translation follows the turn immediately. The far end and the
    // roll catch up more slowly on heavy items. Aim retains zero drift.
    x-=(pc.swayX*.22+this.strafe*.014)*drift;
    y+=pc.swayY*.17*drift;
    ry+=this.lookX*.46*drift;
    rx+=this.lookY*.36*drift;
    rz-=(this.lookX*.45+this.strafe*.07)*drift+pc.lean*.095*free;
    // Use the same distance clock as the body. Each elbow takes a turn
    // pulling the chest ahead, sideways or back while the hands stay on
    // their sockets. In aim only the shoulders keep moving.
    const phaseAngle=gait.active?p.walkPhase:pc.bob;
    const low=this.prone*(1-this.reach);
    const crawl=low*ease(this.gait,0,.24)*sway;
    const lead=Math.cos(phaseAngle)*crawl*this.crawlForward;
    const shift=Math.sin(phaseAngle)*crawl;
    const pull=Math.sin(2*phaseAngle-.45*w);
    const lateral=low*clamp(this.strafe/.24,-1,1)*sway;
    this.support.prone=low;
    this.support.lead=lead;
    const settle=4*low*(1-low)*sway*(1-gait.combatDive);
    const loose=free*(1-this.use)*(1-this.tilt)*(1-this.wall*.7);
    x+=(.018*shift-.021*lateral*pull-.018*low)*loose;
    y-=(.024*settle+.007*crawl*Math.cos(2*phaseAngle)-.004*low)*loose;
    z+=(.043*settle+.027*low+.026*pull*crawl*this.crawlForward)*loose;
    rx-=(.073*settle+.012*pull*crawl)*loose;
    ry+=(.017*lead-.021*low)*loose;
    rz+=(.13*settle+.094*low+.048*shift)*loose;

    // When braced or looking up past an edge, tuck the load towards the
    // chest instead of pitching it into the floor as the sweep clears.
    const tuck=model.mag?Math.max(low,p.wallBrace,ease(this.direction.y,.2,.8)):0;
    const lowerAtWall=near*(1-tuck);
    const brace=p.wallBrace*free;
    x-=.042*run+.017*lowerAtWall+brace*(.017+.024*p.wallSide);
    y-=.059*run+.051*lowerAtWall+.009*this.crouch*free-.009*brace;
    ry+=.39*run+.32*lowerAtWall-.019*brace;
    rx-=.28*run+.36*lowerAtWall;
    rz+=.14*run-.024*this.crouch*free+.067*p.wallSide*brace;
    z+=.077*near+.044*near*tuck+.034*brace;
    // The shoulder catches the initial impulse, then settles past rest
    // once. Aligned sights keep translation along the lens axis only.
    if(model.mag){
      const age=this.shotAge/Math.sqrt(w);
      const catchUp=ease(age,.032,.12)*(1-ease(age,.12,.24))*amount;
      const recoil=(this.kick-.009*catchUp)*style.recoil;
      z+=recoil/(w+.25);
      rx+=recoil*(.26+.79*amount)*free;
      rz-=recoil*.37*free*amount;
    }

    const load=this.reload(dt,m,id,pending);
    this.magHand=this.seatPulse=0;
    if(model.mag){
      const f=this.reloadPhase, empty=this.emptyReload;
      const seat=style.returnAt-.036;
      const out=ease(f,style.take,empty?.365:.42), back=ease(f,empty?.455:.495,seat);
      const travel=load*(out-back);
      // Separate outward and return arcs. Rotation only starts once clear
      // of the parent mesh. Sample the same moving point for paw and glint.
      const twist=load*ease(out,.4,1)*(1-ease(back,0,.55))*amount;
      const arc=travel*style.swing*(empty?.045:.088)+.058*back*(1-back)*4*load;
      this.magHand=load*ease(f,.028,style.take)*(1-ease(f,style.returnAt,.95));
      this.seatPulse=load*Math.sin(Math.PI*clamp((f-seat)/.071,0,1));
      const piece=model.mag;
      piece.position.copy(model.magPos);
      piece.position.y-=travel*(empty?.354:.278);
      piece.position.x-=arc;
      piece.position.z+=travel*(empty?.022:.087)+twist*.031;
      piece.rotation.set(-.24*twist,.32*twist,-.18*twist,'YXZ');
      this.magPoint.copy(model.magEdge).applyQuaternion(piece.quaternion).add(piece.position);
    }
    this.support.transfer=this.magHand;
    this.support.contactRotation=model.mag?.quaternion;
    const sw=clamp(pending?pending/.095:Math.max(this.switching/.184,pc.switchT/.208),0,1);
    const cast=this.toss>0;
    const swing=Math.sin(this.toss/.38*Math.PI);
    const drop=(cast&&id!=='grenade'?swing:0)+Math.sin(this.release/.29*Math.PI)*.65;
    y-=drop*.42;rx-=drop*.68;rz+=drop*.19;
    if(cast&&id==='grenade'){
      x-=swing*.06;y+=swing*.045;z-=swing*.21;
      rx+=swing*.36;rz-=swing*.35;
    }
    const work=this.use*free, rhythm=Math.sin(this.time*(id==='repair'?16:7))*sway;
    y+=work*(.021+rhythm*.005);z-=work*(.067+rhythm*.009);
    x-=work*(id==='bandage'?.02:.054);rz+=work*rhythm*(id==='bandage'?.13:.038);rx-=work*.11;
    if(id==='bandage'&&pc.treatProg){
      const wrap=Math.sin(pc.treatProg*6*Math.PI);
      rx+=.15*wrap*work*amount;
      y-=.019*Math.abs(wrap)*work*amount;
    }else if(id==='repair'){
      rz+=.14*rhythm*work;
      z+=.024*rhythm*work;
    }
    // Lower only to the rim of the frame. Hands peel off the same moving
    // sockets and the equipment is hidden once out of view.
    const lower=(this.action==='scramble'?ease(this.reach,.29,.88):ease(this.reach,0,.55))*free;
    y-=lower*.29;rx-=lower*.42;
    mount.position.set(x,y,z);
    mount.scale.setScalar(scale);
    mount.rotation.set(rx,ry,rz,'YXZ');
    if(this.inspectFade)this.layer.apply(mount,style.inspect,this.inspectPhase,
      ease(this.inspectFade,0,1)*free*(.56+.44*amount));
    if(model.melee&&this.slash>0)this.layer.apply(mount,slash,1-this.slash/.39,.25+.75*amount);
    if(load&&model.mag){
      this.layer.apply(mount,style.reload,this.reloadPhase,load*(.68+.32*amount));
      if(this.emptyReload)this.layer.apply(mount,catchEmpty,this.reloadPhase,load*amount);
    }
    if(sw&&!cast)this.layer.apply(mount,pending?stow:style.draw,pending?sw:1-sw,1);
    const mobility=free*(1-this.reach)*(1-this.use)*(1-this.wall)*(1-this.tilt)*(1-this.magHand)
      *(1-clamp(cast?swing:sw+drop,0,1));
    this.travel(dt,mount,gait,options,w,mobility,p.airborne&&!p.vaulting,pc.landDip);
    this.support.wallSide=clamp(p.wallBrace*p.wallSide+Math.min(1,mobility*sway)*this.traversal.wall,-1,1);
    // Sample the same impact as the visible torso. Move the held object
    // before solving both palms. No camera, controls or shot state changes.
    const age=m.time-p.impactAt;
    if(age>=0&&age<.85&&mobility>0&&sway){
      const impulse=response(age,p.blast?12:17)*mobility*sway*(p.blast?1.25:1)/Math.sqrt(w);
      const c=Math.cos(pc.yaw), s=Math.sin(pc.yaw);
      const side=(p.impactX*c-p.impactZ*s)*impulse;
      const back=(p.impactX*s+p.impactZ*c)*impulse;
      mount.position.x+=.019*side;
      mount.position.y-=.01*Math.hypot(side,back);
      mount.position.z+=.022*back;
      mount.rotation.z-=.058*side;
      mount.rotation.x+=.036*back;
    }
    mount.updateMatrix();
  }
}
