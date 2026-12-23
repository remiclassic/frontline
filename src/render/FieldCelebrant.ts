import { TEAMS } from '../config';
import type { Look } from '../core/Career';
import type { FieldCelebration } from '../sim/FieldCelebration';
import { Soldier } from '../sim/Soldier';
import { CampRig } from '../warcamp/CampActor';
import { release } from '../world/Geo';
import type { RigInput, SoldierRig } from './SoldierRig';

/** The same full-body choreography as the Warcamp preview. Use a standing
 * render proxy so camera pitch, aim, and live AI never drive the performance. */
export class FieldCelebrant extends CampRig {
  private readonly actor:Soldier;
  private readonly frame:RigInput;
  private lastTime=-Infinity;
  private until=-1;
  private move='';
  private still=false;

  constructor(s:Soldier,look:Look|null,ground:RigInput['ground'],readonly previous:SoldierRig|null) {
    const actor=new Soldier(s.id,s.name,s.team,s.cls);
    actor.captain=s.captain;
    actor.state='alive';
    actor.yaw=s.yaw;
    actor.pos.copy(s.pos);
    actor.kills=s.kills;
    super(actor,look,false,true,undefined,TEAMS[s.team].faction);
    this.actor=actor;
    this.frame={ground,dt:0,t:0,lie:0,prone:0,crouch:0,move:0,kick:0,reviving:false,poise:0};
    this.friendly=1;
    this.quiet=true;
    if(previous)previous.root.visible=false;
  }

  private sample(move:FieldCelebration,age:number,t:number,dt:number) {
    const frame=this.frame;
    frame.dt=dt;
    frame.t=t;
    this.update(this.actor,frame,true);
    this.relax(this.actor,t,dt,0,move.id,this.still,false,frame.ground,age);
  }

  play(s:Soldier,move:FieldCelebration,time:number,reduced:boolean,seek:boolean) {
    const delta=time-this.lastTime;
    const restart=(!reduced&&(seek||delta<0||delta>.2))||this.until!==s.celebrationUntil||
      this.move!==move.id||this.still!==reduced;
    this.lastTime=time;
    if(!restart&&(reduced||!delta)&&this.actor.pos.equals(s.pos)&&this.actor.yaw===s.yaw)return;
    this.actor.pos.copy(s.pos);
    this.actor.yaw=s.yaw;
    this.until=s.celebrationUntil;
    this.move=move.id;
    this.still=reduced;
    this.force.lids=reduced?0:undefined;
    if(this.aura)this.aura.reduced=reduced;
    if(reduced){
      // Settle the selected key pose once, without hops or confetti.
      for(let i=0;i<(restart?6:1);i++)this.sample(move,1,1,.08);
      return;
    }
    const age=Math.max(0,move.duration-(this.until-time));
    // A replay cut or late appearance needs a short lead-in for the wrist
    // and cloth solvers. A paused frame must still show the sampled beat.
    if(restart){
      for(let i=Math.min(7,Math.floor(age/.05));i>=0;i--)
        this.sample(move,age-i*.05,time-i*.05,.05);
    }else this.sample(move,age,time,Math.min(.08,delta));
  }

  override dispose(){
    this.root.removeFromParent();
    super.dispose();
    release(this.root);
  }
}
