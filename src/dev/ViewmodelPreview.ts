import * as T from 'three/webgpu';
import { WEAPONS } from '../config';
import { refillDuration } from '../render/ReloadPhase';
import { EventBus } from '../core/Events';
import { ViewModel } from '../render/ViewModel';
import { Soldier } from '../sim/Soldier';
import { controlHub, controlTurn } from '../render/SeatLayout';
import { steeringGeometry } from '../render/VehicleInterior';
import { Vehicle } from '../sim/Vehicle';
import type { CharacterId } from '../render/creatures/Fox';
import type { PlayerController } from '../player/PlayerController';
import type { Match } from '../sim/Match';

const pitchAxis=new T.Vector3(1,0,0);

export const clips=['idle','walk','run','sprint','crouch','prone','crawl-fire','jump','land','use','aim','strafe-aim','fire','wall-aim',
  'reload','reload-empty','reload-moving','switch','inspect','enter','exit','treatment','repair','swim','vault','climb','throw','quick-throw',
  'impact-left','impact-right','blast','wall'] as const;
export type Clip=typeof clips[number];

/** A deterministic source of gameplay inputs for the studio and regression suite. */
export class Preview {
  readonly camera=new T.PerspectiveCamera(75,1.6,.07,1400);
  readonly options={data:{headBob:1,viewSway:1,viewFov:54,reducedMotion:false}};
  readonly model=new ViewModel(this.camera,0,null,this.options);
  readonly player=new Soldier(0,'study',0,'rifleman');
  readonly vehicle=new Vehicle(0,{x:0,z:0,yaw:0,team:0,type:'rover'});
  readonly pc={yaw:0,lean:0,swayX:0,swayY:0,landDip:0,bob:0,ads:0,switchT:0,using:false,treatProg:0,scoped:false,cockpit:false,onGround:true} as PlayerController;
  distance=2;
  readonly match={player:this.player,ev:new EventBus(),trace:()=>({t:this.distance})} as unknown as Match;
  clip:Clip='idle';
  private swapTo='rifle';
  duration=3;
  time=0;
  readonly wheel=new T.Mesh(steeringGeometry(false),this.model.layer.equipment);
  constructor(){
    this.player.state='alive';
    this.player.seat=0;
    this.model.bind(this.match);
    this.wheel.visible=false;
    this.model.root.add(this.wheel);
    this.model.root.addEventListener('removed',()=>this.wheel.geometry.dispose());
  }
  select(id:CharacterId,item:string,clip:Clip){
    this.model.setCharacter(id);
    const p=this.player;
    p.clearLean();
    this.pc.lean=this.pc.pitch=p.pitch=0;
    this.camera.rotation.set(0,0,0,'YXZ');
    this.clip=clip;
    const def=WEAPONS[clip==='repair'?'repair':clip==='throw'?'grenade':item==='bandage'?'rifle':item];
    this.swapTo=def.id;
    p.slots[0].def=def;
    p.slots[0].ammo=clip==='reload-empty'?0:Math.max(1,def.mag-1);
    const refill=clip.startsWith('reload')?refillDuration(def.id):0;
    p.slot.refillAt=refill?0:undefined;
    this.duration=refill||(clip.startsWith('reload')&&def.reload)|| (clip==='inspect'?2.8:clip==='switch'||clip==='quick-throw'?1:3);
    p.impactAt=-99;
    if(clip==='impact-left'||clip==='impact-right'||clip==='blast'){
      this.duration=1;
      p.impact(.42,clip==='impact-left'?-1:clip==='impact-right'?1:0,clip==='blast'?-1:0,55,clip==='blast');
    }
    this.pc.treatProg=(item==='bandage'&&clip!=='switch')||clip==='treatment'?.5:0;
    this.seek(0);
  }
  seek(phase:number){
    this.time=0;
    this.player.lastShotT=-99;
    if(this.clip==='switch')this.player.slot.def=WEAPONS[this.swapTo==='pistol'?'rifle':'pistol'];
    this.model.resetPresentation(this.pc.treatProg?'bandage':this.player.slot.def.id);
    this.tick(0);
    const target=this.duration*phase;
    while(this.time+1/60<target)this.tick(1/60);
    this.tick(target-this.time);
  }
  tick(dt:number){
    const {model,clip:c,pc,player:p}=this;
    this.time+=dt;
    const t=this.time,k=t/this.duration;
    this.match.time=t;
    const crawl=c==='crawl-fire',wall=c==='wall-aim';
    p.sprinting=c==='sprint';p.crouch=c==='crouch';p.prone=c==='prone'||crawl;
    p.swimming=c==='swim';p.vaulting=c==='vault';p.climbing=c==='climb';
    p.speed=p.sprinting?7:c==='walk'||c==='reload-moving'?2:c==='strafe-aim'?3.2:c==='run'?5:p.prone?1.2:p.swimming?2:0;
    p.gait.lateral=c==='strafe-aim'?1:0;
    pc.bob=t*p.speed*(p.prone?2*Math.PI/.98:1.95);p.pos.y=p.climbing?t:0;
    p.airborne=c==='jump'||p.vaulting||(c==='land'&&k<.35);
    pc.landDip=c==='land'&&k>=.35?.13*Math.exp(-28*(k-.35)):0;
    pc.onGround=!p.airborne&&!p.swimming&&!p.climbing;
    pc.using=c==='use'||c==='repair'||pc.treatProg>0;
    pc.ads=c==='aim'||c==='strafe-aim'?T.MathUtils.smoothstep(k,0,.28)*(1-T.MathUtils.smoothstep(k,.73,1)):0;
    const armed=(crawl||wall)&&!!model.modelFor(p.slot.def.id).mag&&!pc.using;
    if(armed){
      // Include a free-aim shot on the move, then settle into the sight.
      pc.ads=T.MathUtils.smoothstep(k,.37,.51)*(1-T.MathUtils.smoothstep(k,.7,.83));
    }
    if(wall){
      p.wallSide=1;
      p.wallBrace=T.MathUtils.smoothstep(k,.04,.23)*(1-T.MathUtils.smoothstep(k,.83,.99));
      pc.lean=p.lean=-p.wallBrace;
      pc.pitch=p.pitch=1.24*T.MathUtils.smoothstep(k,.15,.44)*(1-T.MathUtils.smoothstep(k,.72,.96));
      this.camera.rotation.set(pc.pitch,0,this.options.data.reducedMotion?0:-pc.lean*.15,'YXZ');
    }
    p.reloadT=c.startsWith('reload')?(1-k)*p.slot.def.reload:0;
    // Show the full outgoing and incoming silhouettes in the studio. The
    // authoritative slot changes before the presentation finishes lowering.
    const exchanging=c==='switch'&&t>=.2;
    if(exchanging)p.slot.def=WEAPONS[this.swapTo];
    pc.switchT=exchanging?Math.max(0,.52-t):0;
    p.vehicle=(c==='enter'&&k>.4)||(c==='exit'&&k<.4)?this.vehicle:null;
    pc.cockpit=!!p.vehicle;
    if(c==='inspect')model.motion.inspect=Math.max(0,2.8-t+dt);
    if((c==='fire'||(armed&&k>.24&&k<.82))&&t%.42<dt){
      if(model.modelFor(p.slot.def.id).melee)this.match.ev.emit('swing',{s:p});
      else {p.lastShotT=t;this.match.ev.emit('playerFire',p.slot.def);}
    }
    if(c==='throw'||c==='quick-throw'){
      const start=c==='throw'?.8:.3;
      model.motion.toss=t>=start?Math.max(0,.38-(t-start)+dt):0;
    }
    this.distance=c==='wall'?.27:wall?.45+1.55*T.MathUtils.smoothstep(-p.lean,.25,.88):2;
    // The studio renders only the arm layer. Put the rover's wheel in
    // camera space using the same seated eye height and pitch as the driver.
    const wheel=this.wheel;
    wheel.visible=!!p.vehicle&&p.seat===0;
    if(wheel.visible){
      wheel.rotation.set(.19,0,controlTurn(this.vehicle),'XYZ');
      wheel.position.set(0,controlHub.height-1.12,-controlHub.forward-.055)
        .applyAxisAngle(pitchAxis,.19);
    }
    model.update(dt,pc,this.match,wheel.visible?wheel:undefined);
    model.root.updateMatrixWorld(true);
  }
}
