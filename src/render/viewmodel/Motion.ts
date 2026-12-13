import * as T from 'three/webgpu';
import { clamp, damp, lerp } from '../../core/math';
import type { PlayerController } from '../../player/PlayerController';
import type { Gait } from '../../sim/Gait';
import type { Match } from '../../sim/Match';
import type { Door } from '../../world/Dynamic';
import { presentation, type Adjustment } from './Poses';
import type { Model } from './Equipment';

const ease=T.MathUtils.smoothstep;
export interface Preferences {
  reducedMotion:boolean; headBob:number; viewSway?:number; viewFov?:number;
  motionIntensity?:number; landingMotion?:number;
}
export const intensity=(p:Preferences)=>p.reducedMotion?0:clamp(p.motionIntensity??1,0,1);
export class Motion {
  time=0; kick=0; flash=0; inspect=0; release=0; switching=0;
  reach=0; stroke=0; rung=0; magHand=0; toss=0;
  action:'swim'|'climb'|'vault'|'drag'|'carry'='swim';
  vault=0; door=0; slash=0;
  doorTarget?:Door;
  private sprint=0; private crouch=0; private prone=0; private air=0;
  private use=0; private wall=0; private strafe=0; private gait=0;
  private push=0; private bank=0; private impact=0;
  private rise=0; private shoulder=0;
  private tilt=0; private turn=0;
  private direction=new T.Vector3();
  private brace=new T.Vector3();
  bind(m:Match){
    m.ev.on('playerFire',()=>{this.kick=Math.min(.056,this.kick+.036);this.flash=.045;this.inspect=0;});
    m.ev.on('swing',({s})=>{if(s===m.player)this.slash=.39;});
    m.ev.on('throw',()=>{this.toss=.38;this.inspect=0;});
    m.ev.on('place',()=>{this.release=.29;});
    m.ev.on('inspect',()=>{if(this.inspect<=0)this.inspect=2.8;});
    m.ev.on('reload',()=>{this.inspect=0;});
    m.ev.on('switch',()=>{this.inspect=0;});
    m.ev.on('door',({by,d})=>{if(by===m.player){this.door=.34;this.doorTarget=d;this.inspect=0;}});
  }
  private proximity(m:Match,cam:T.Camera){
    if(!m.trace)return 0; // studio
    const p=cam.position,dir=cam.getWorldDirection(this.direction);
    return 1-ease(m.trace(m.player.team,p.x,p.y-.09,p.z,dir.x,dir.y,dir.z,1.26,null).t,.28,1.26);
  }
  /** Shared by the camp and field rigs. Move the entire load before solving
   * the wrists so the two palms follow the same arc. The studio can supply
   * flight and impact directly when there is no simulation running. */
  travel(dt:number,mount:T.Group,gait:Gait,options:Preferences,weight:number,
    freedom=1,airborne=gait.airTime>0,dip=gait.landing*.21){
    const flight=airborne&&gait.mode!=='vault';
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
    const slide=gait.mode==='slide'?gait.slide:0;
    if(!k||(!tuck&&!slide&&this.air<.0001&&Math.abs(this.shoulder)<.0001&&this.impact<.0001&&gait.landingTime>.31))return;

    // Hands lag the upward impulse, float toward the apex and lift into
    // the catch. A small return after compression follows the same impact.
    const age=gait.landingTime;
    const kick=flight?gait.relaunchLift+.65*gait.kick:0;
    const rebound=gait.landing*ease(age,.09,.18)*(1-ease(age,.18,.31));
    const landing=(this.impact-.51*rebound)*(options.landingMotion??1);
    mount.position.x-=k*(.016*side+.007*this.shoulder);
    mount.position.y-=k*(.026*tuck+.009*this.air+.021*this.rise+.17*landing+.011*kick+.017*slide-.012*gait.dive);
    mount.position.z+=k*(.015*tuck+.026*forward+.011*this.air+.019*kick);
    const r=mount.rotation;
    r.set(r.x+k*(.038*this.air-.074*this.rise-.24*landing-.09*tuck-.045*forward),
      r.y+k*(.055*side+.024*this.shoulder),
      r.z-k*(.13*side+(.05+.034*kick)*this.shoulder),r.order);
  }
  advance(dt:number,pc:PlayerController,m:Match,cam:T.Camera,options:Preferences,
    id:string,model:Model,mount:T.Group,tune:Adjustment|undefined,pending:number){
    const p=m.player, pose=presentation(id), w=pose.weight;
    // The controller's damped zoom approaches one asymptotically. Finish the
    // sight movement while the lens settles so the reticle can lock exactly.
    const ads=model.mag?ease(pc.ads,0,.88):pc.ads,free=1-ads;
    const amount=intensity(options),sway=amount*(options.viewSway??1);
    // The studio supplies its own speed and phase without stepping a match.
    const gait=p.gait, speed=gait.active?gait.speed:p.speed;
    const stride=Math.min(1,speed/5)*(pc.onGround&&!p.swimming&&!p.climbing&&gait.mode!=='dodge'&&gait.mode!=='slide'?1:0);
    this.time+=dt;
    this.kick=damp(this.kick,0,17,dt);
    this.flash=Math.max(0,this.flash-dt);
    this.release=Math.max(0,this.release-dt);
    this.toss=Math.max(0,this.toss-dt);
    this.slash=Math.max(0,this.slash-dt);
    this.switching=Math.max(0,this.switching-dt);
    this.door=Math.max(0,this.door-dt);
    this.sprint=damp(this.sprint,p.sprinting&&gait.mode!=='dodge'?ease(speed,.5,5):0,11/w,dt);
    this.crouch=damp(this.crouch,p.crouch?1:0,10,dt);
    this.prone=damp(this.prone,p.prone?1:0,8,dt);
    this.use=damp(this.use,pc.using?1:0,13,dt);
    this.wall=damp(this.wall,this.proximity(m,cam),9,dt);
    this.gait=damp(this.gait,stride,10/w,dt);
    this.strafe=damp(this.strafe,clamp(gait.lateral*speed/5,-1,1),10/w,dt);
    this.push=damp(this.push,clamp(gait.accelForward/24,-1,1),14/w,dt);
    this.bank=damp(this.bank,clamp(gait.accelSide/24,-1,1),13/w,dt);
    this.inspect=Math.max(0,this.inspect-dt);
    if(ads>.2||p.sprinting||p.reloadT>0||gait.mode==='dodge')this.inspect=0;
    const phase=1-this.inspect/2.8;
    const inspection=ease(phase,0,.19)*(1-ease(phase,.81,1));
    this.tilt=damp(this.tilt,inspection,18,dt);
    this.turn=damp(this.turn,inspection*Math.sin(phase*Math.PI*2),18,dt);
    const reaching=(p.climbing||p.swimming||p.vaulting||!!p.dragging)&&!pc.using&&ads<.03&&p.reloadT<=0&&this.flash<=0;
    // Keep the outgoing action through release. Leaving a ladder should
    // return the palms to their sockets without a frame of swimming.
    if(reaching){
      this.action=p.climbing?'climb':p.vaulting?'vault':p.dragging?p.carrying?'carry':'drag':'swim';
      this.inspect=this.door=0;
    }
    this.reach=damp(this.reach,reaching?1:0,reaching?13:18,dt);
    if(this.reach<.001)this.reach=0;
    if(p.swimming)this.stroke+=dt*(1.8+Math.min(1,speed/3)*3.2);
    if(p.climbing)this.rung=(p.pos.y-(pc.ladder?.y0??0))/.34;
    if(p.vaulting)this.vault=clamp(1-(pc.vaultT??.35)/.65,0,1);

    const scale=pose.scale*(tune?.scale??1);
    const run=this.sprint*free, breath=sway*free*(1-.65*this.gait)*(1-.35*this.crouch-.5*this.prone);
    const bob=free*this.gait*amount*options.headBob;
    const near=this.wall*free*(1-this.use);
    const drift=free*sway;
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
    x-=(pc.swayX*.28+this.strafe*.014)*drift;
    y+=pc.swayY*.21*drift;
    ry-=pc.swayX*.88*drift;
    rx-=pc.swayY*.68*drift;
    rz-=(pc.swayX*.51+this.strafe*.07)*drift+pc.lean*.095*free;
    x-=.042*run+.017*near;y-=.059*run+.038*near+(.009*this.crouch+.016*this.prone)*free;
    ry+=.39*run+.21*near;rx-=.28*run+.22*near;
    rz+=.14*run+(.07*this.prone-.024*this.crouch)*free;
    z+=(model.melee?0:this.kick/(w+.25))+.032*near;
    // In aim the camera already supplies pitch recoil. Keep only the slide back.
    if(!model.melee)rx+=this.kick*(.26+.79*amount)*free;
    else if(this.slash>0){
      const phase=1-this.slash/.39;
      const arc=(ease(phase,0,.32)-ease(phase,.4,1))*(.22+.78*amount);
      x-=.21*arc;
      y+=.054*Math.sin(phase*Math.PI*2)*amount;
      z-=.132*arc;
      ry+=.59*arc;rx-=.85*arc;rz+=.68*arc;
    }

    this.magHand=0;
    if(model.mag){
      const f=p.reloadT>0&&p.slot.def.reload>0?clamp(1-p.reloadT/p.slot.def.reload,0,1):0;
      const tilt=ease(f,0,.16)*(1-ease(f,.8,1));
      const travel=ease(f,.22,.42)-ease(f,.48,.72);
      const seat=Math.sin(Math.PI*clamp((f-.72)/.09,0,1));
      this.magHand=ease(f,.03,.22)*(1-ease(f,.76,.95));
      model.mag.position.copy(model.magPos);
      model.mag.position.y-=travel*.32;
      model.mag.position.x-=travel*.053;
      rz-=.46*tilt;rx+=.17*tilt-.04*seat;ry+=.16*tilt;
      y+=tilt*.027+.008*seat;x-=tilt*.043;
    }
    const tilt=this.tilt*free,turn=this.turn*free;
    x-=tilt*.079;y+=tilt*.012;z-=tilt*.062;
    rz+=tilt*.17+turn*.66;ry+=tilt*.43+turn*.22;rx+=tilt*.072;
    const sw=pending?pending/.095:Math.max(this.switching/.184,pc.switchT/.208);
    const cast=this.toss>0;
    const swing=Math.sin(this.toss/.38*Math.PI);
    const drop=(cast?(id==='grenade'?0:swing):ease(sw,0,1))+Math.sin(this.release/.29*Math.PI)*.65;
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
    const lower=ease(this.reach,0,.55)*free;
    y-=lower*.29;rx-=lower*.42;
    mount.position.set(x,y,z);
    mount.scale.setScalar(scale);
    mount.rotation.set(rx,ry,rz,'YXZ');
    const mobility=free*(1-this.reach)*(1-this.use)*(1-this.wall)*(1-this.tilt)*(1-this.magHand)
      *(1-clamp(cast?swing:drop,0,1));
    this.travel(dt,mount,gait,options,w,mobility,p.airborne&&!p.vaulting,pc.landDip);
    mount.updateMatrix();
  }
}
