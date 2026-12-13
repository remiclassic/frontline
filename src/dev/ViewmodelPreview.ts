import * as T from 'three/webgpu';
import { WEAPONS } from '../config';
import { ViewModel } from '../render/ViewModel';
import { Soldier } from '../sim/Soldier';
import { Vehicle } from '../sim/Vehicle';
import type { CharacterId } from '../render/creatures/Fox';
import type { PlayerController } from '../player/PlayerController';
import type { Match } from '../sim/Match';
import { Motion } from '../render/viewmodel/Motion';

export const clips=['idle','walk','run','sprint','crouch','prone','jump','land','use','aim','fire','reload','switch','inspect','enter','exit','treatment','repair','swim','vault','climb','throw','wall'] as const;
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
  readonly match={player:this.player,trace:()=>({t:this.distance})} as unknown as Match;
  clip:Clip='idle';
  duration=3;
  time=0;
  constructor(){this.player.state='alive';}
  select(id:CharacterId,item:string,clip:Clip){
    this.model.setCharacter(id);
    const p=this.player;
    this.clip=clip;
    const def=WEAPONS[clip==='repair'?'repair':clip==='throw'?'grenade':item==='bandage'?'rifle':item];
    p.slots[0].def=def;
    this.duration=(clip==='reload'&&def.reload)|| (clip==='inspect'?2.8:clip==='switch'?1:3);
    this.pc.treatProg=item==='bandage'||clip==='treatment'?.5:0;
    this.seek(0);
  }
  seek(phase:number){
    this.time=0;
    Object.assign(this.model.motion,new Motion());
    this.tick(0);
    const target=this.duration*phase;
    while(this.time+1/60<target)this.tick(1/60);
    this.tick(target-this.time);
  }
  tick(dt:number){
    const {model,clip:c,pc,player:p}=this;
    this.time+=dt;
    const t=this.time,k=t/this.duration;
    p.sprinting=c==='sprint';p.crouch=c==='crouch';p.prone=c==='prone';
    p.swimming=c==='swim';p.vaulting=c==='vault';p.climbing=c==='climb';
    p.speed=p.sprinting?7:c==='walk'?2:c==='run'?5:p.prone?1.2:p.swimming?2:0;
    pc.bob=t*p.speed*1.95;p.pos.y=p.climbing?t:0;
    p.airborne=c==='jump'||p.vaulting||(c==='land'&&k<.35);
    pc.landDip=c==='land'&&k>=.35?.13*Math.exp(-28*(k-.35)):0;
    pc.onGround=!p.airborne&&!p.swimming&&!p.climbing;
    pc.using=c==='use'||c==='repair'||pc.treatProg>0;
    pc.ads=c==='aim'?T.MathUtils.smoothstep(k,0,.28)*(1-T.MathUtils.smoothstep(k,.73,1)):0;
    p.reloadT=c==='reload'?(1-k)*p.slot.def.reload:0;
    pc.switchT=c==='switch'?Math.max(0,.32-t):0;
    p.vehicle=(c==='enter'&&k>.4)||(c==='exit'&&k<.4)?this.vehicle:null;
    pc.cockpit=!!p.vehicle;
    if(c==='inspect')model.motion.inspect=Math.max(0,2.8-t+dt);
    if(c==='fire'&&t%.42<dt){
      if(model.modelFor(p.slot.def.id).melee)model.motion.slash=.39;
      else {model.motion.kick=.042;model.motion.flash=.05;}
    }
    if(c==='throw'&&t>=.8&&t-dt<.8)model.motion.toss=.38;
    this.distance=c==='wall'?.27:2;
    model.update(dt,pc,this.match);
    model.root.updateMatrixWorld(true);
  }
}
