import * as T from 'three/webgpu';
import { clamp, damp, lerp, smoothstep, TAU } from '../core/math';
import type { Soldier, ZombieKind } from '../sim/Soldier';
import type { SovereignFight } from '../sim/SovereignFight';
import { infected } from '../sim/ZombieSurvival';
import { sharedMat } from '../world/Geo';
import { hollowForm } from './creatures/Hollow';
import { SovereignView } from './SovereignView';

function joint(parent:T.Object3D,name:string,geometry:T.BufferGeometry) {
  const part=new T.Mesh(geometry,sharedMat);
  part.name=name;
  part.castShadow=true;
  parent.add(part);
  return part;
}

/** Each reserved horde slot keeps the same joints for the entire match.
 * ActorBatch swaps the shared geometry in place if a new species spawns. */
export class ZombieView {
  readonly root=new T.Group();
  private hips=new T.Group();
  private body:T.Mesh;
  private head:T.Mesh;
  private jaw:T.Mesh;
  private eyes:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  private limbs:{side:number; thigh:T.Mesh; shin:T.Mesh; foot:T.Mesh; arm:T.Mesh; hand:T.Mesh}[]=[];
  private kind:ZombieKind;
  private spawn=0;
  private stride=0;
  private phase=0;
  private daze=0;
  private sovereign?:SovereignView;

  constructor(readonly s:Soldier) {
    const model=hollowForm(this.kind=s.zombie!);
    this.root.add(this.hips);
    this.root.visible=false;
    this.body=joint(this.hips,'Mantle',model.body);
    this.head=joint(this.body,'Skull',model.head);
    this.head.position.set(0,.775,-.032);
    this.jaw=joint(this.head,'Jaw',model.jaw);
    this.jaw.position.set(0,-.089,-.065);
    this.eyes=new T.Mesh(model.eyes,new T.MeshBasicMaterial({vertexColors:true}));
    this.eyes.name='Embers';
    this.head.add(this.eyes);
    for(const side of [-1,1]){
      const thigh=joint(this.hips,'Thigh',model.thigh);
      const shin=joint(thigh,'Shin',model.shin);
      const foot=joint(shin,'Foot',model.foot);
      shin.position.y=foot.position.y=-.424;
      const arm=joint(this.body,'Arm',model.arm);
      const hand=joint(arm,'Claw',model.hand);
      arm.position.set(side*.258,.477,.018);
      hand.position.y=-.344;
      this.limbs.push({side,thigh,shin,foot,arm,hand});
    }
    this.fit(this.kind);
  }

  private fit(kind:ZombieKind) {
    this.kind=kind;
    const g=hollowForm(kind);
    this.root.name='Hollow · '+kind;
    this.body.geometry=g.body;
    this.head.geometry=g.head;
    this.jaw.geometry=g.jaw;
    this.eyes.geometry=g.eyes;
    this.body.scale.set(g.build,1,Math.sqrt(g.build));
    this.head.scale.x=1/Math.sqrt(g.build);
    for(const l of this.limbs){
      l.thigh.position.x=.113*g.build*l.side;
      // Keep the leg's flexion plane unscaled so every sole meets the floor.
      l.thigh.scale.x=g.build;
      l.thigh.geometry=g.thigh;
      l.shin.geometry=g.shin;
      l.foot.geometry=g.foot;
      l.arm.geometry=g.arm;
      l.hand.geometry=g.hand;
      l.arm.scale.set(1,kind==='brute'?1.15:1,1);
    }
  }

  /** Return a newly mounted figure once so the actor batch can adopt it. */
  update(dt:number,time:number,frenzy:number,stunned=false,boss?:SovereignFight,reduced=false) {
    const s=this.s, dead=s.state!=='alive';
    this.root.visible=!!s.zombie && s.spawnCount>0 && (!dead||s.deadT<3.2);
    if(!this.root.visible)return;
    if(boss?.actor===s){
      const added=!this.sovereign;
      if(!this.sovereign){
        this.sovereign=new SovereignView();
        this.root.add(this.sovereign);
      }
      this.hips.visible=false;
      this.sovereign.visible=true;
      this.root.position.copy(s.pos);
      this.root.position.y=s.bodyY;
      this.root.rotation.y=s.yaw;
      this.sovereign.pose(s,dt,time,boss,reduced);
      return added?this.sovereign:undefined;
    }
    this.hips.visible=true;
    if(this.sovereign)this.sovereign.visible=false;
    if(this.kind!==s.zombie)this.fit(s.zombie!);
    const brute=this.kind==='brute', run=this.kind==='runner';
    this.root.position.copy(s.pos);
    this.root.position.y=s.bodyY;
    this.root.rotation.y=s.yaw;
    const fall=dead?smoothstep(0,.47,s.deadT):0;
    if(dead)this.root.position.y-=smoothstep(2.3,3.2,s.deadT)*.54;
    const speed=s.gait.active?s.gait.speed:s.speed;
    const move=dead?0:Math.min(speed/1.75,1);
    if(this.spawn!==s.spawnCount){
      this.spawn=s.spawnCount;
      this.stride=move;
      this.phase=s.id*2.3;
      this.daze=0;
    }
    const daze=this.daze=damp(this.daze,stunned&&!dead?1:0,14,dt);
    this.stride=damp(this.stride,move,14,dt);
    const moving=this.stride*(1-fall);
    const length=s.gait.active?s.gait.stride:1.1+speed*.2;
    this.phase=s.gait.active?s.walkPhase:(this.phase+TAU*dt*speed/length)%TAU;
    const step=Math.cos(this.phase)*moving;
    const breath=time*(brute?2.9:4.2)+s.id*2.7;
    const limp=s.id%2?-1:1;
    const hit=dead?0:1-smoothstep(0,.24,time-s.impactAt);
    const howl=!dead&&s.howling>0?smoothstep(0,.42,1.8-s.howling):0;
    const frantic=!dead&&frenzy>0?smoothstep(0,.6,frenzy):0;
    // Draw back, snap through contact, then drag the swiping paw across.
    const prep=!dead&&s.windup>0?smoothstep(0,.7,1-s.windup/infected[this.kind].windup):0;
    const strike=dead?0:smoothstep(0,.32,s.zombieStrike);
    const pull=prep*smoothstep(0,.13,s.windup);
    const swing=Math.max(strike,prep-pull);
    const tilt=lerp(-.205-(run?.1:.035)*moving-.145*swing+.15*pull+.19*howl+.14*hit-.13*daze,0,fall);
    const sway=(.046*Math.sin(breath)+.073*step+.058*limp)*(1-fall);
    const height=.864+Math.sin(breath)*.009-.041*Math.abs(step)-.035*pull-.032*swing;
    this.hips.position.set(0,lerp(height,brute?.245:.19,fall),-.68*Math.sin(tilt));
    this.hips.rotation.x=fall*1.55;
    this.body.rotation.set(tilt,limp*(.45*pull-.46*swing)+.13*step,sway,'YXZ');
    this.head.rotation.set(-tilt-.104+.13*hit+.52*howl+.048*Math.sin(breath*2.9)-.56*daze,
      -.09*step,.115*limp-sway*.7+.076*Math.sin(breath*1.67),'YXZ');
    this.jaw.rotation.x=-.175-.09*Math.sin(breath*2)-.55*swing-.85*howl-.18*frantic;
    this.eyes.visible=!dead;
    this.eyes.material.color.setScalar(lerp(2.7+howl*4+frantic*2+pull*2,.34,daze));

    for(const {side,thigh,shin,foot,arm,hand} of this.limbs){
      // Match planted travel to the simulation's stride length, then solve
      // both leg links to the ankle and roll the toes on the return stroke.
      const phase=(this.phase/TAU+(side<0?.5:0))%1;
      const stance=s.gait.active?s.gait.stance:.42;
      const air=Math.max(0,(phase-stance)/(1-stance));
      const travel=air>0?.5-smoothstep(0,1,air):phase/stance-.5;
      const lift=Math.sin(air*Math.PI)**2*moving*(run?.25:side===limp?.128:.182);
      const z=lerp(side*.078-this.hips.position.z,travel*Math.min(.76,length*stance),moving);
      const y=height-.09-lift;
      const bend=Math.acos(clamp(Math.hypot(y,z)/.848,0,1));
      thigh.rotation.x=lerp(Math.atan2(-z,y)+bend,.19+side*.092,fall);
      shin.rotation.x=lerp(-2*bend,-.24,fall);
      foot.rotation.x=-thigh.rotation.x-shin.rotation.x-.23*Math.sin(air*TAU)*moving;

      const lead=brute||limp===side;
      const reach=run?.48:lead?1.16:.51;
      const raise=lead?1.41*pull+.64*swing:-.45*pull+.23*swing;
      const curl=run?.84:lead?.35:.64;
      arm.rotation.set(lerp(reach*(1-daze)+raise+.096*Math.sin(breath)-step*side*(run?.68:.28)-.66*howl,
        -.12,fall),side*(.1-.52*pull+.29*swing),side*(.16+(lead?-.33:.38)*pull+1.12*howl+.34*fall),'YZX');
      hand.rotation.x=lerp(curl+.49*pull-.31*swing+.12*Math.sin(breath*1.7),.21,fall);
    }
  }

  dispose(){
    this.eyes.material.dispose();
    this.sovereign?.dispose();
  }
}
