import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { clamp, lerp, smoothstep } from '../core/math';
import type { Fighter } from '../sim/Melee';
import { LibraryPose } from './creatures/LibraryPose';
import { meleeTracks } from './meleeTracks';

import protector from './protectorTracks.json';

const protectorCuts={
  Defense_Counterattack01:[30,39], Attack06:[14,23],
  Attack08:[14,22], Attack04:[10,19], Attack01:[9,18],
};
const tracks={...meleeTracks,...protector};
type Clip=keyof typeof tracks;
const angles=new Euler(0,0,0,'YXZ');
const target=new Vector3();

// Times are frame landmarks in the FBX take. Retiming each section keeps
// the arena clock authoritative even across attacks of different durations.
const cuts={
  Attack1H01_R:[5,14], Attack2H01:[13,24], AttackPolearm01:[8,17], AttackShield01:[5,14],
};
export class MeleePerformance {
  readonly chest=new Quaternion();
  readonly wrists=[new Vector3(),new Vector3()];
  readonly elbows=[new Vector3(),new Vector3()];
  weight=0;
  sink=0;
  private comboPose?:LibraryPose;
  private idleSince=0;
  private carry=0;
  private sample(key:Clip,frame:number,mirror=1){
    const data=tracks[key],x=clamp(frame,0,data.length-1);
    const a=data[Math.floor(x)],b=data[Math.ceil(x)];
    const value=(i:number)=>lerp(a[i],b[i],x%1)*.0001;
    this.chest.setFromEuler(angles.set(clamp(value(0),-.42,.21),clamp(value(1)*mirror,-1.15,1.15),
      clamp(value(2)*mirror,-.18,.18)));
    this.sink=clamp((.88-value(3))*3,0,.88);
    for(let i=0;i<2;i++){
      const j=i?4:10;
      this.wrists[i].set(value(j),value(j+1),value(j+2));
      this.elbows[i].set(value(j+3),value(j+4),value(j+5)).normalize();
    }
  }

  field(id:string,t:number,age:number){
    const long=id==='timber'||id==='acorn'||id==='rowan';
    if(age>=0&&age<.39)this.sample(long?'Attack2H01':'Attack1H01_R',age/.39*(long?48:33));
    else this.sample(long?'CombatIdle2H01':'CombatIdle1H01',t*30%40);
  }

  arena(f:Fighter,t:number,p:number,move:number,first:boolean,reduced:boolean,preview:boolean){
    this.weight=0;
    if(f.phase!=='idle'||t<this.idleSince)this.idleSince=t;
    if(f.phase!=='windup')this.carry=0;
    if(preview||reduced||f.rifle)return;
    if(f.shield!=='none'&&!f.bashing){
      const scale=first?.36:1;
      let key:keyof typeof protector|undefined;
      let frame=0,weight=.58;
      if(f.phase==='idle'){
        key='Common_Idle';
        frame=t*30%60;
        weight=.32*(1-move*.7);
      }else if(f.phase==='guard'){
        const hit=f.impact?.kind==='block'&&f.impact.age<.55;
        key=hit?'Defense_Hit':p<1?'Defense_Start':'Defense_Loop';
        frame=hit?f.impact!.age*30:p<1?p*8:t*30%60;
      }else if(f.phase==='stagger'){
        key='Hit_F';
        frame=p*35;
        weight*=Math.sin(Math.PI*p);
      }else if(f.phase==='dodge'){
        const c=Math.cos(f.yaw),s=Math.sin(f.yaw);
        const x=f.dodgeX*c-f.dodgeZ*s,z=f.dodgeX*s+f.dodgeZ*c;
        key=Math.abs(x)>Math.abs(z)?x>0?'Dodge_R':'Dodge_L':z>0?'Dodge_B':'Dodge_F';
        frame=p*(protector[key].length-1);
        weight*=Math.sin(Math.PI*p);
      }else if(f.phase==='windup'||f.phase==='release'||f.phase==='recover'){
        key=f.evadeCounter?'Defense_Counterattack01':f.strike==='overhead'?'Attack06':
          f.strike==='thrust'?'Attack08':f.side<0?'Attack04':'Attack01';
        const [start,end]=protectorCuts[key];
        const wind=f.phase==='windup',recover=f.phase==='recover';
        frame=wind?p*start:recover?lerp(end,protector[key].length-1,p):lerp(start,end,p);
        weight=.52*(wind?smoothstep(0,.8,p):recover?1-smoothstep(0,.9,p):1-.88*Math.sin(Math.PI*p)**4);
      }
      if(key){
        this.sample(key,frame);
        this.weight=scale*weight;
        return;
      }
    }
    const long=f.weapon==='axe'||f.weapon==='maul';
    const idle=long?'CombatIdlePolearm01':f.weapon==='longsword'?'CombatIdle2H01':'CombatIdle1H01';
    const attack=f.bashing?'AttackShield01':long?'AttackPolearm01':f.weapon==='longsword'?'Attack2H01':'Attack1H01_R';
    const [start,end]=cuts[attack];
    const scale=first?.32:1;
    if(f.phase==='idle'){
      this.sample(idle,(t*30+f.id*7)%40);
      this.weight=.48*scale*(1-move)*smoothstep(0,.16,t-this.idleSince);
      this.carry=this.weight;
    }else if(f.phase==='stagger'||f.phase==='down'){
      const fall=f.phase==='down';
      this.sample(fall?'Death01':'CombatDamage01',p*(fall?22:30));
      this.weight=scale*.65*Math.sin(Math.PI*p);
    }else if(f.phase==='windup'||f.phase==='release'||f.phase==='recover'){
      const reverse=f.strike==='slash'&&f.side<0&&!f.bashing;
      const wind=f.phase==='windup',recover=f.phase==='recover';
      const frame=wind?p*start:recover?lerp(end,meleeTracks[attack].length-1,p):lerp(start,end,p);
      this.sample(attack,frame,reverse?-1:1);
      // Fit each linked section to the arena clock, preserving the contact frame.
      if(f.combo>=2&&!long&&!f.bashing){
        const pose=this.comboPose??=new LibraryPose();
        const heavy=f.weapon==='longsword';
        const portion=wind?p*.32:recover?.63+.37*p:.32+.31*p;
        const seconds=(f.combo-1+portion)*(heavy?130:90)/90;
        pose.read(heavy?'Sword_Heavy_Combo':'Sword_Regular_Combo',seconds,1);
        this.chest.slerp(pose.chest,.56);
        for(let i=0;i<2;i++)this.elbows[i].lerp(pose.sides[i].upper,.4).normalize();
      }
      const envelope=wind?smoothstep(.25,.95,p):recover?1-smoothstep(0,.92,p):1;
      if(wind&&p<.25&&this.carry&&!f.bashing){
        // Carry the resting pose through the first few frames of a charge.
        this.sample(idle,(t*30+f.id*7)%40);
        this.weight=this.carry*(1-smoothstep(0,.25,p));
        return;
      }
      // Give the game contact pose priority at the centre of the arc.
      const contact=f.phase==='release'?Math.sin(Math.PI*p)**4:0;
      this.weight=scale*envelope*(1-.86*contact)*(f.bashing?.38:reverse||f.strike!=='slash'?.44:.81);
    }
  }

  reach(i:number,hand:Vector3,shoulder:Vector3,span:number,amount:number){
    if(!this.weight)return;
    target.copy(this.wrists[i]).multiplyScalar(span);
    target.z=Math.min(-.08,target.z);
    target.add(shoulder);
    hand.lerp(target,amount*this.weight);
  }
}
