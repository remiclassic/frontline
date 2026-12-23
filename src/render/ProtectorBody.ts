import { smoothstep } from '../core/math';
import type { Fighter } from '../sim/Melee';
import { LibraryPose } from './creatures/LibraryPose';
import bank from './protectorBody.json';

type Clip=keyof typeof bank;
const cache=new Map<Clip,{id:Clip;data:Float32Array}>();
function take(id:Clip){
  let clip=cache.get(id);
  if(!clip){
    const raw=atob(bank[id]),data=new Float32Array(raw.length/2);
    for(let i=0;i<data.length;i++){
      const bits=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
      data[i]=(bits<<16>>16)/16000;
    }
    clip={id,data};
    cache.set(id,clip);
  }
  return clip;
}

// Source frames at the start and end of the cutting motion.
const cuts={
  Attack_Combo01_1:[8,18],Attack_Combo01_2:[9,21],
  Attack_Combo01_3:[10,23],Attack_Combo01_4:[15,30],
  Attack06:[14,23],Attack08:[14,22],Defense_Counterattack01:[30,39],
};
const sequence=['Attack_Combo01_1','Attack_Combo01_2','Attack_Combo01_3','Attack_Combo01_4'] as const;

export class ProtectorBody {
  readonly pose=new LibraryPose();
  weight=0;
  clip?:Clip;


  sample(f:Fighter,p:number,t:number,disabled:boolean){
    this.clip=undefined;
    this.weight=0;
    if(!f.protector||disabled)return;
    const e=f.execution;
    if(e){
      const lead=e.source===f;
      this.play(lead?e.attack:e.reaction,e.frame,smoothstep(0,5,e.frame)*
        (lead?1-smoothstep(e.end-9,e.end,e.frame):1));
      return;
    }
    if(!f.hp||f.rifle)return;
    if(f.phase==='dodge'){
      const c=Math.cos(f.yaw),s=Math.sin(f.yaw);
      const x=f.dodgeX*c-f.dodgeZ*s,z=f.dodgeX*s+f.dodgeZ*c;
      const key=Math.abs(x)>Math.abs(z)?x>0?'Dodge_R':'Dodge_L':z>0?'Dodge_B':'Dodge_F';
      this.play(key,p*(take(key).data.length/45-1),Math.sin(Math.PI*p));
    }else if(f.shield!=='none'&&f.phase==='guard'){
      const hit=f.impact?.kind==='block'&&f.impact.age<.65;
      this.play(hit?'Defense_Hit':'Defense_Loop',hit?f.impact!.age*30:t*30%60,.78*p);
    }else if(f.phase==='windup'||f.phase==='release'||f.phase==='recover'){
      if(f.bashing)return;
      const key=f.counter?'Defense_Counterattack01':f.strike==='overhead'?'Attack06':
        f.strike==='thrust'?'Attack08':sequence[(f.id+f.slashIndex+3)%4];
      const [a,b]=cuts[key],end=take(key).data.length/45-1;
      const wind=f.phase==='windup',recover=f.phase==='recover';
      this.play(key,wind?a*p:recover?b+(end-b)*p:a+(b-a)*p,
        wind?smoothstep(0,.65,p):recover?1-smoothstep(.15,1,p):1);
    }
  }

  private play(key:Clip,frame:number,weight:number){
    this.clip=key;
    this.weight=weight;
    // Both actors must sample exactly the same instant, even on a camera cut.
    this.pose.read('Idle_Loop',frame/30,1,false,take(key));
  }
}
