import { QUAY_PAR, type QuayRoute } from '../core/Quay';
import { clamp, damp } from '../core/math';

/** Local harbour coordinates. A positive helm turns to starboard, yaw zero faces north. */
export const gates = [{x:0,z:36},{x:-19,z:0},{x:6,z:-39}];
const dock = {x:25,z:-56,r:5};
export const lights = [{x:-18,z:-36},{x:-5,z:-98}];
type Point = {x:number;z:number};
export const bearing = (a:Point,b:Point) => Math.atan2(a.x-b.x,a.z-b.z);
export const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.z-b.z);
const wrap = (v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
export type QuayPhase = 'race'|'choice'|'alongside'|'boarding'|'return'|'dock'|'walk'|'light'|'arrival';
export const boardingSeconds=2.9;
const marks = [{x:-3,z:68,t:0},{x:-4,z:36,t:6.45},{x:-23,z:0,t:12.8},{x:2,z:-39,t:QUAY_PAR},{x:-12,z:-80,t:28}];

/** The rival's course is independent of frame rate and player mistakes. */
export function pilotAt(seconds:number) {
  const j = marks.findIndex(m=>seconds<m.t);
  const i = j<0?marks.length-1:Math.max(1,j);
  const a=marks[i-1],b=marks[i], f=clamp((seconds-a.t)/(b.t-a.t),0,1);
  const c=marks[Math.max(0,i-2)],d=marks[Math.min(i+1,marks.length-1)];
  const axis=(key:'x'|'z',t:number)=>a[key]+.5*t*((b[key]-c[key])+t*((2*c[key]-5*a[key]+4*b[key]-d[key])+t*(3*(a[key]-b[key])+d[key]-c[key])));
  const at=(t:number)=>({x:axis('x',t),z:axis('z',t)});
  return {...at(f),yaw:bearing(at(f-.001),at(f+.001))};
}

export type QuayInput = {helm:number;throttle:number;brake:boolean};
export class QuayRun {
  phase:QuayPhase='race';
  boat={x:3,z:68,yaw:0};
  speed=0;
  gate=0;
  time=0;
  elapsed=0;
  travel=0;
  walk=0;
  lit=0;
  beam=Math.PI/2;
  hold=0;
  assisted=false;
  guide=false;
  misses=0;
  finished=false;
  private turn=0;
  private wasInside=false;
  private last={...this.boat};
  constructor(readonly route?:QuayRoute) {
    if(route){
      this.phase=route==='alongside'?'alongside':'dock';
      const p={x:6,z:-39};
      this.boat={...p,yaw:bearing(p,this.target!)};
      this.last={...this.boat};
    }
  }
  get ferryX(){return -19+Math.min(10,this.elapsed*1.12)}
  get target(): (Point & {r:number}) | undefined {
    switch(this.phase){
      case 'race':return {...gates[this.gate],r:10};
      case 'alongside':return {x:this.ferryX,z:-69,r:4.9};
      case 'return':case 'dock':return dock;
      case 'walk':return {x:56,z:-56,r:1};
      case 'light':return {...lights[this.lit],r:2.3};
    }
  }
  get walker(){return {x:32+this.walk,y:1+clamp((this.walk-8)*.5,0,7),z:-56}}
  get error(){
    const t=this.target;
    if(!t)return 0;
    if(this.phase==='light')return wrap(bearing({x:57,z:-56},t)-this.beam);
    return wrap(bearing(this.boat,t)-this.boat.yaw);
  }
  get progress(){
    if(this.phase==='light')return this.hold/.95;
    if(this.phase==='walk')return this.walk/24;
    if(this.phase==='boarding')return this.travel/boardingSeconds;
    return this.hold/(this.phase==='alongside'?3:1.2);
  }
  get mooring(){return this.phase==='alongside'||this.phase==='dock'||this.phase==='return'}
  get inRing(){const t=this.target;return !!t&&distance(this.boat,t)<=t.r}
  private next(phase:QuayPhase){
    this.phase=phase;this.hold=this.speed=this.turn=0;this.travel=0;
    this.wasInside=false;
    this.last={...this.boat};
  }
  /** Recovery never winds back the clock or undoes a rescue. */
  reset(){
    if(this.phase==='boarding'||this.phase==='arrival')return;
    this.misses++;
    this.hold=this.turn=this.speed=0;
    this.wasInside=false;
    if(this.phase==='walk')this.walk=0;
    else if(this.phase==='light')this.beam=Math.PI/2;
    else this.boat={...this.last};
  }
  step(dt:number,input:QuayInput) {
    if(this.finished||this.phase==='choice')return;
    this.elapsed+=dt;
    this.travel+=dt;
    if(this.phase==='boarding'){
      if(this.travel>=boardingSeconds){
        this.boat={x:this.ferryX,z:-70.5,yaw:0};
        this.boat.yaw=bearing(this.boat,dock);
        this.next('return');
      }
      return;
    }
    if(this.phase==='arrival'){
      this.finished=this.travel>=(this.route==='beacon'?5.5+boardingSeconds:3.4);
      return;
    }
    const directed=this.guide && input.throttle>0;
    let {helm,throttle,brake}=input;
    if(this.phase==='walk'){
      this.walk=clamp(this.walk+dt*4.15*(throttle||helm),0,24);
      if(this.walk>=24)this.next('light');
      return;
    }
    if(this.phase==='light'){
      if(directed)helm=clamp(-this.error*5,-1,1);
      this.beam=clamp(this.beam-helm*.72*dt,.64,2.22);
      if(Math.abs(this.error)<.085)this.hold+=dt;
      else {if(this.hold>0)this.misses++;this.hold=0}
      if(this.hold>=.95){
        this.lit++;this.hold=0;
        if(this.lit===2)this.next('arrival');
      }
      return;
    }
    const t=this.target!,boat=this.boat;
    const range=distance(boat,t);
    if(this.phase==='race')this.time+=dt;
    if(directed){
      this.assisted=true;
      helm=clamp(-this.error*2.25,-1,1);
      throttle=Math.max(.05,Math.cos(this.error));
      if(this.mooring && range<t.r*.62+Math.max(0,this.speed)*.28)brake=true;
    }
    const top=this.phase==='race'?8.4:9;
    this.turn=damp(this.turn,helm*1.55,10,dt);
    boat.yaw=wrap(boat.yaw-this.turn*dt);
    this.speed=damp(this.speed,brake?0:top*(throttle<0?throttle*.55:throttle),brake?7:throttle===0?2.3:1.45,dt);
    boat.x-=Math.sin(boat.yaw)*this.speed*dt;
    boat.z-=Math.cos(boat.yaw)*this.speed*dt;
    // Keep the bow outside the quay wall and the stalled boat.
    if(boat.x>28){boat.x=28;this.speed*=.5}
    if(Math.abs(boat.x-this.ferryX)<8.2&&Math.abs(boat.z+75)<4.5){
      boat.z=boat.z>-75?-70.5:-79.5;
      this.speed*=.5;
    }
    if(boat.x< -58||boat.z< -104||boat.z>87){this.reset();return}
    if(this.phase==='race'){
      // Cross the open span between the two posts in race order.
      if(Math.abs(boat.z-t.z)<.5&&Math.abs(boat.x-t.x)<=9){
        this.gate++;
        if(this.gate===gates.length)this.next('choice');
        else this.last={...boat,yaw:bearing(boat,gates[this.gate])};
      }else if(boat.z<t.z-9 && !this.wasInside){
        this.wasInside=true;this.misses++;
      }else if(boat.z>t.z+2)this.wasInside=false;
      return;
    }
    if(this.inRing){
      this.wasInside=true;
      if(Math.abs(this.speed)<2.05)this.hold+=dt;
      else this.hold=0;
    }else{
      if(this.wasInside)this.misses++;
      this.wasInside=false;this.hold=0;
    }
    if(this.progress<1)return;
    if(this.phase==='alongside'){
      this.next('boarding');
    }else {
      Object.assign(boat,dock,{yaw:-Math.PI/2});
      this.next(this.phase==='dock'?'walk':'arrival');
    }
  }
}
