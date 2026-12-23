import type { Vehicle } from './Vehicle';
import { clamp } from '../core/math';

type Contact = readonly [x:number,z:number];
const pair=(x:number,z:number):Contact[]=>[[-x,z],[x,z]];
// Axle centres in vehicle space. Also used by the renderer for wheel travel.
const axles:Record<string,Contact[]>={
  tinstride:[...pair(.243,-.425),...pair(.243,.425)],
  rover:[...pair(1.02,-1.35),...pair(1.02,1.35)],
  atv:[...pair(.66,-.82),...pair(.66,.82)],
  medic:[...pair(1.15,-2),...pair(1.15,1.9)],
  truck:[...pair(1.2,-2.5),...pair(1.2,1),...pair(1.2,2.4)],
  recovery:[...pair(1.18,-1.95),...pair(1.18,.94),...pair(1.18,2.2)],
  amphibian:[...pair(1.12,-1.55),...pair(1.12,0),...pair(1.12,1.55)],
  apc:[...pair(1.42,-2.1),...pair(1.42,0),...pair(1.42,2.1)],
  sidecar:[[-.45,-1],[-.45,1],[.94,.45]],
  tank:[...pair(1.62,-2.8),...pair(1.62,0),...pair(1.62,2.8)]
};

export class Suspension {
  readonly contacts:Contact[];
  readonly travel:Float64Array;
  private heave=0;
  private pitchRate=0;
  private rollRate=0;
  private lastSpeed=0;
  private initialized=false;
  get simulated(){return this.initialized;}
  constructor(id:string){
    this.contacts=axles[id]??[];
    this.travel=new Float64Array(this.contacts.length);
  }
  reset(){
    this.initialized=false;
    this.heave=this.pitchRate=this.rollRate=this.lastSpeed=0;
    this.travel.fill(0);
  }
  travelAt(x:number,z:number){
    for(let i=0;i<this.contacts.length;i++){
      const p=this.contacts[i];
      if(p[0]===x&&p[1]===z)return this.travel[i];
    }
    return 0;
  }
  // Fit the contact plane about the axle centroid, then integrate the three
  // sprung degrees of freedom. Substeps keep rebound stable on slow ticks.
  step(v:Pick<Vehicle,'pos'|'yaw'|'pitch'|'roll'|'speed'|'steer'|'passengers'|'driver'|'tow'> &
    {type:Vehicle['type']|'tinstride',variant?:Vehicle['variant']},dt:number,ground:(x:number,z:number,y:number)=>number,floor:number){
    const points=this.contacts,n=points.length;
    if(!n||dt<=0)return;
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw);
    let y=0,x=0,z=0,xx=0,zz=0,xz=0,xy=0,zy=0;
    for(let i=0;i<n;i++){
      const [u,w]=points[i];
      const h=Math.max(floor,ground(v.pos.x+u*c+w*s,v.pos.z-u*s+w*c,v.pos.y+.6));
      this.travel[i]=h;
      y+=h;x+=u;z+=w;xx+=u*u;zz+=w*w;xz+=u*w;xy+=u*h;zy+=w*h;
    }
    xx-=x*x/n;zz-=z*z/n;xz-=x*z/n;xy-=x*y/n;zy-=z*y/n;
    const det=xx*zz-xz*xz;
    const across=(xy*zz-zy*xz)/det,along=(zy*xx-xy*xz)/det;
    const level=(y-x*across-z*along)/n;
    const heavy=v.type==='tank'||v.type==='apc';
    const flex=heavy?.52:v.type==='atv'||v.variant==='sidecar'?1.18:1;
    const accel=this.initialized?clamp((v.speed-this.lastSpeed)/dt,-24,18):0;
    this.lastSpeed=v.speed;
    const pitch=-Math.atan(along)+flex*accel*.0025;
    const roll=Math.atan(across)+flex*clamp(v.speed*v.steer/12,-1,1)*.052;
    const sag=Math.min(.041,v.passengers*.006+(v.driver ? .008 : 0)+(v.tow ? .011 : 0));
    if(!this.initialized||Math.abs(level-v.pos.y)>1.5||dt>.25){
      this.reset();
      this.initialized=true;this.lastSpeed=v.speed;
      v.pos.y=level-sag;v.pitch=pitch;v.roll=roll;
    }else{
      const steps=Math.ceil(dt*120),h=dt/steps,k=heavy?19:15;
      for(let i=0;i<steps;i++){
        this.heave+=h*((level-sag-v.pos.y)*k*k-1.42*k*this.heave);
        this.pitchRate+=h*((pitch-v.pitch)*185-17*this.pitchRate);
        this.rollRate+=h*((roll-v.roll)*217-18*this.rollRate);
        v.pos.y+=this.heave*h;v.pitch+=this.pitchRate*h;v.roll+=this.rollRate*h;
      }
    }
    const limit=heavy?.112:.169;
    for(let i=0;i<n;i++){
      const [u,w]=points[i];
      this.travel[i]=clamp(this.travel[i]-v.pos.y+w*Math.sin(v.pitch)-u*Math.sin(v.roll)*Math.cos(v.pitch),-limit,limit);
    }
  }
}
