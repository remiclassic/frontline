import * as T from 'three/webgpu';
import { CampRig } from '../warcamp/CampActor';
import type { MotionClip } from '../render/creatures/LibraryPose';
import type { CharacterId } from '../sim/CreatureMovement';
import { characterLabel } from '../render/creatures/Species';
import { Soldier } from '../sim/Soldier';
import type { Move } from './Road';
import { SoundCues } from '../audio/SoundCues';
import {HandProps,take,seconds,type Variant} from './FieldKit';
export {seconds,lengthOf,block} from './FieldKit';

export class Performer extends CampRig{
  person:Soldier;
  clock=0;
  private props:HandProps;
  private cue=new SoundCues(()=>this.clock);
  private last='';
  constructor(id:CharacterId){
    const info=characterLabel(id);
    const soldier=new Soldier(2,info.name,0,info.cls);
    soldier.isPlayer=true;soldier.state='alive';soldier.spawnCount=1;
    super(soldier,null,true,false);
    this.person=soldier;
    this.sounds=this.cue;
    this.props=new HandProps(id,this.armL);
  }
  animate(key:Move,p:number,dt:number,variant:Variant,before=false){
    const h=this.person;
    this.clock+=dt;
    if(this.last!==key){this.cue.emit(2,1.3,0,.7,12);this.last=key;}
    const run=key.includes('Run01_'),walk=key.includes('Walk_');
    const speed=run?4.8:walk?1.55:0;
    h.speed=speed;
    h.pos.z-=speed*dt;
    h.gait.step(h,dt,0,-speed*dt,0);
    const moving=Number(!!speed);
    this.update(h,{t:this.clock,dt,move:moving,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:()=>0,poise:1},true);
    this.root.position.set(0,0,0);
    this.props.hide();
    if(before){
      this.relax(h,this.clock,dt,moving,key==='Sitting_Talking_Loop'?'sit':key==='Yes'?'talk':key==='Consume'?'sit':'idle',false,false,()=>0);
      return;
    }
    const track=take(key,variant);
    const time=p*seconds(key,variant);
    this.playMotion(track?'Idle_Loop':key as MotionClip,time,dt,false,track);
    this.props.show(key,p);
    if(key==='NinjaJump_Idle_Loop')this.root.position.y=.51;
    if(key==='NinjaJump_Start')this.root.position.y=.51*p*p;
    if(key==='NinjaJump_Land')this.root.position.y=.51*(1-p)**3;
    // Authored heights vary between the two skeletons. Keep the soles on the stage.
    if(!key.startsWith('Ninja')&&!key.startsWith('Sitting')){
      this.root.updateMatrixWorld(true);
      const floor=Math.min(...this.boot.map(boot=>boot.matrixWorld.elements[13]));
      this.root.position.y+=T.MathUtils.clamp(.025-floor,-.35,.32);
    }
  }
}

