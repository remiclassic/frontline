import {livingEnabled} from '../living/Traits';
/** Local sensory cues only. No rewards or authoritative combat decisions. */
export class WorldCues {
  readonly mechSteps=livingEnabled();
  // Optional Warcamp listeners only. Cues never grant inventory.
  onImpact?:(p:{x:number,y:number,z:number})=>void;
  onSound?:(x:number,z:number,radius:number)=>void;
  riverHare?:{x:number,z:number,yaw:number,pace:number,mode:string,hawk:number,visibleAt:number};
  trailHare?:{x:number,z:number,wet:boolean,fedUntil:number};
  groveHare?:{x:number,z:number,trust:number,seen:number,food?:{x:number,z:number}};
  readonly blooms=new Map<string,{x:number,y:number,z:number,ready:boolean,changed:number}>();
  private pulses=Array.from({length:32},()=>({x:0,z:0,radius:0,start:-Infinity}));
  private cursor=0;
  time=0;
  reset(){
    this.blooms.clear();this.onImpact=undefined;this.onSound=undefined;this.groveHare=undefined;this.trailHare=undefined;this.riverHare=undefined;
    for(const p of this.pulses)p.start=-Infinity;
  }
  bloom(key:string,x:number,y:number,z:number,ready:boolean){
    const old=this.blooms.get(key);
    if(!old||old.ready!==ready)this.blooms.set(key,{x,y,z,ready,changed:old?this.time:-Infinity});
  }
  noise(x:number,z:number,radius:number){
    this.onSound?.(x,z,radius);
    const p=this.pulses[this.cursor++%this.pulses.length];
    p.x=x;p.z=z;p.radius=radius;p.start=this.time;
  }
  // Fast escape, brief shelter, gradual return. Overlapping sounds never stack.
  alarm(x:number,z:number){
    let result=0;
    for(const p of this.pulses){
      const age=this.time-p.start;
      if(age>=5)continue;
      const d2=(x-p.x)**2+(z-p.z)**2;
      if(d2>=p.radius*p.radius)continue;
      result=Math.max(result,Math.min(1,age*2,(5-age)/3)*(1-d2/(p.radius*p.radius)));
    }
    return result;
  }
}
