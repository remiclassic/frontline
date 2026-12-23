import type { QuayRoute } from '../core/Quay';
import { angleDiff, clamp, damp, lerp, smoothstep } from '../core/math';
import { bearing, distance } from './QuayRun';

export type Worker='baker'|'porter';
export type BankPhase='inlet'|'moor'|'climb'|'signal'|'landing'|'meet'|'done';
export type BankInput={helm:number;throttle:number;brake:boolean;action:boolean};
type Point={x:number;z:number};
type Checkpoint=0|1|2;
const half=Math.PI/2;
export const locks=[{x:-16,z:26,name:'Millrace'},{x:-38,z:-25,name:'Narrows'}];
export const approach=(i:number)=>({x:locks[i].x,z:locks[i].z+8.5});
export const berth={x:25,z:-56};
export const lens={x:13,y:18.7,z:2};
export const keepers=[{walk:17,lane:-2.25},{walk:37,lane:2.25}];
export const workers={baker:{x:39,z:-58.24},porter:{x:39,z:-53.76}};
export const workerName={baker:'Mara',porter:'Penn'};
export const rise=(walk:number)=>1+clamp(walk,0,52)*.3;
export const bluff=(walk:number,lane=0)=>({
  x:13+lane+4*Math.sin(walk*Math.PI/27)*Math.sin(walk*Math.PI/54),y:rise(walk),z:58-walk
});
/** The shores, pilot's compass and Iona's rudder share the same bends. */
export function channel(z:number){
  return -34+18*smoothstep(69,34,z)-22*smoothstep(21,-17,z)+9*smoothstep(-29,-45,z);
}
const turnout=(x:number)=>lerp(-45,-56,smoothstep(-29,5,x));
const launch=(i:number)=>({x:channel(i?21:69),z:i?21:69,yaw:0});
const aperture=1.92;
const talkDistance=2.03;

/** A small, deterministic night crossing. An opened lock never closes on the
 * player. Iona drives the same channel with the same currents if you lead. */
export class BankRun{
  phase:BankPhase;
  checkpoint:Checkpoint;
  guide=false;
  elapsed=0;
  misses=0;
  hold=0;
  crossed=false;
  finished=false;
  first?:Worker;
  second?:Worker;
  choice:Worker='baker';
  boat=launch(0);
  speed=0;
  walk=0;
  lane=0;
  walking=0;
  turn=0;
  lamps=0;
  beam=half;
  opened=0;
  opening=[0,0];
  landing=0;
  private shore={x:31.62,y:1,z:-56};
  private grounded=false;
  private warning=0;
  constructor(readonly route:QuayRoute,checkpoint:Checkpoint=0,first?:Worker){
    this.checkpoint=checkpoint;
    this.phase=route==='alongside'?'inlet':'climb';
    if(checkpoint===2){
      this.phase='meet';this.first=first;
      if(first){
        this.choice=first==='porter'?'baker':'porter';
        this.shore.x=37.4;this.shore.z=workers[first].z;
      }
      this.opened=this.lamps=2;this.opening=[1,1];
      this.beam=bearing(lens,locks[1]);this.boat={...berth,yaw:-half};
    }else if(route==='beacon'){
      this.boat={...approach(0),yaw:0};
      if(checkpoint){
        this.phase='signal';this.walk=55;this.lamps=2;
      }
    }else if(checkpoint){
      this.boat=launch(1);this.opened=1;this.opening[0]=1;
    }
  }
  get walker(){return this.checkpoint===2?this.shore:bluff(this.walk,this.lane)}
  get pilot(){return this.route==='alongside'}
  get flood(){
    const z=this.boat.z;
    if(this.opened===2&&z<=-45)return 0;
    return (Math.sin(z*.063)*.78+Math.sin(this.elapsed*.73-z*.15)*.42)*
      smoothstep(.08,1.28,Math.abs(this.speed));
  }
  get aligned(){return Math.abs(this.error)<.079}
  get green(){return (this.elapsed+this.opened*.93)%6.4<3.65}
  get signalling(){
    return this.phase==='signal'&&this.opened<2&&distance(this.boat,approach(this.opened))<4.1;
  }
  get call(){
    return this.phase==='inlet'&&this.opened<2&&distance(this.boat,approach(this.opened))<=4.1;
  }
  get nearby(){return this.phase==='meet'&&distance(this.shore,workers[this.choice])<talkDistance}
  get target():Point|undefined{
    if(this.phase==='climb'){
      const stop=keepers[this.lamps];
      return stop?bluff(stop.walk,stop.lane):bluff(55);
    }
    if(this.phase==='meet')return workers[this.choice];
    if(this.phase==='signal')return this.opened<2?locks[this.opened]:undefined;
    if(this.phase==='moor')return berth;
    if(this.phase==='inlet')return this.opened<2?approach(this.opened):{x:-29,z:-45};
  }
  get distance(){
    const target=this.target;
    if(!target)return 0;
    return distance(this.phase==='signal'?lens:this.phase==='climb'||this.phase==='meet'?this.walker:this.boat,target);
  }
  /** Compass error relative to the direction of the chase camera. */
  get error(){
    const t=this.target;
    if(!t)return 0;
    if(this.phase==='signal')return angleDiff(this.beam,bearing(lens,t));
    if(this.phase==='climb')return bearing(this.walker,t);
    if(this.phase==='meet')return angleDiff(-half,bearing(this.shore,t));
    return angleDiff(this.phase==='moor'?-half:0,bearing(this.boat,t));
  }
  get objective(){
    switch(this.phase){
      case 'inlet':return this.opened===2?'Round the headland':'Pilot the '+locks[this.opened].name+' inlet';
      case 'moor':return 'Tie up at Gull Quay';
      case 'climb':return this.lamps===2?'Reach the signal lens':'Light the trail · '+(this.lamps+1)+' / 2';
      case 'signal':return this.opened===2?'Bring Iona home':'Signal '+locks[this.opened].name+' · '+(this.opened+1)+' / 2';
      case 'landing':return 'Gull Quay · Workers ashore';
      case 'meet':return this.first?'Find '+workerName[this.choice]:'Hear the night crew';
      case 'done':return 'Both names in the book';
    }
  }
  get detail(){
    switch(this.phase){
      case 'climb':return this.lamps===2?'The crew is with you':(this.lamps?'Right':'Left')+' lantern · '+Math.round(this.distance)+' m';
      case 'signal':
        if(!this.signalling)return this.opened===2?'Iona has both lights':'Iona is through the first lock';
        return this.green?this.aligned?'Clear water · Send the signal':'Clear water · Centre the beam':'Red tide light · Wait for green';
      case 'inlet':
        if(this.warning>0)return 'Shallows · Steer back to the channel';
        if(this.call)return Math.abs(this.speed)<1?'Hold your position · Call Iona':'Slow down to call Iona';
        if(this.opened&&this.opening[this.opened-1]<1)return 'Iona heard you · Lock opening';
        return this.opened===2?'Steer right past the last lights':
          Math.abs(this.flood)<.28?'Slack water · Aim for the amber ring':'Current pulls '+(this.flood<0?'left':'right')+' · Aim for the ring';
      case 'moor':return this.distance<4.1?'Inside the ring · Secure the line':'Follow the pier lights';
      case 'meet':return this.nearby?'Talk to '+workerName[this.choice]:this.first?'One name still missing':'Mara on the left · Penn on the right';
      default:return 'The night crossing is open';
    }
  }
  get hint(){
    if(this.phase==='landing'||this.phase==='done')return '';
    if(this.phase==='meet'&&!this.first&&!this.nearby)
      return (this.guide?'Hold W · ':'W to walk · ')+'A for Mara · D for Penn';
    if(this.guide)return 'Hold W to follow the guide';
    switch(this.phase){
      case 'inlet':case 'moor':
        if(this.call||this.phase==='moor'&&this.distance<=4.1)return 'Space to brake · Hold E to '+(this.call?'call Iona':'tie up');
        return 'W forward · A / D steer · Space to brake';
      case 'climb':return this.lamps<2?'W climb · A / D move · Hold E by the lamp':'W to the signal lens';
      case 'signal':return this.opened===2?'Watch the launch':this.signalling?'A / D aim · Hold E on green':'A / D to aim at the next lock';
      case 'meet':return this.nearby?'Hold E to hear '+workerName[this.choice]:'W to walk · A / D move across the pier';
    }
  }
  get progress(){
    if(this.hold>0)return Math.min(1,this.hold);
    switch(this.phase){
      case 'landing':return this.landing/3.6;
      case 'inlet':return clamp((69-this.boat.z)/114,0,1);
      case 'moor':return clamp(1-this.distance/56,0,1);
      case 'signal':return this.opened*.5;
      case 'climb':return this.walk/55;
      case 'meet':return this.first?.5:0;
      default:return 1;
    }
  }
  /** Restore only the current approach. Earlier lanterns, locks and
   * conversations stay in place. */
  reset(){
    if(this.phase==='landing'||this.finished)return;
    this.misses++;this.hold=this.walking=0;
    if(this.phase==='climb'){
      this.walk=this.lamps?keepers[this.lamps-1].walk+1:0;
      this.lane=0;
    }else if(this.phase==='signal'){
      this.beam=this.opened?bearing(lens,locks[0]):half;
    }else if(this.phase==='meet'){
      Object.assign(this.shore,{x:31.62,z:-56});
    }else{
      this.speed=0;this.grounded=false;this.warning=0;
      this.boat=this.phase==='moor'?{x:-29,z:-45,yaw:-half}:
        this.opened===2?{x:-38,z:-30,yaw:0}:launch(this.opened);
    }
  }
  private ready(dt:number,active:boolean,secs:number){
    if(!active){
      if(this.hold>.05)this.misses++;
      this.hold=0;return false;
    }
    this.hold+=dt/secs;
    if(this.hold<1)return false;
    this.hold=0;return true;
  }
  step(dt:number,input:BankInput){
    if(this.finished||this.crossed||dt<=0)return;
    this.elapsed+=dt;this.warning-=dt;
    this.walking=0;
    for(let i=0;i<this.opened;i++)this.opening[i]=Math.min(1,this.opening[i]+dt/aperture);
    const directed=this.guide&&input.throttle>0;
    const use=directed||input.action;
    switch(this.phase){
      case 'climb':this.lead(dt,input,directed,use);break;
      case 'meet':this.meet(dt,input,directed,use);break;
      case 'signal':{
        if(this.opened<2){
          const aim=directed?clamp(-this.error*5,-1,1):input.helm;
          this.beam=clamp(this.beam-aim*.78*dt,.56,2.73);
        }
        if(this.signalling){
          this.speed=0;
          if(this.ready(dt,this.aligned&&this.green&&use,.8))this.opened++;
        }else this.sail(dt,input,true,false);
        break;
      }
      case 'inlet':case 'moor':this.sail(dt,input,directed,use);break;
      case 'landing':
        this.landing+=dt;
        if(this.landing>=3.6)this.crossed=true;
        break;
    }
  }
  private lead(dt:number,input:BankInput,guide:boolean,use:boolean){
    const lamp=keepers[this.lamps];
    const last=this.walk,previous=this.lane;
    const lateral=guide?clamp(((lamp?.lane??0)-this.lane)*2,-1,1):input.helm;
    // Stop within reach of the lantern, leaving room for its pedestal.
    this.lane=clamp(this.lane+lateral*dt*3.05,-1.39,1.39);
    this.walk=clamp(this.walk+input.throttle*dt*3.2,0,lamp?.walk??55);
    this.walking=clamp(Math.hypot(this.walk-last,this.lane-previous)/dt/3,0,1);
    if(this.walking>.01)this.turn=Math.atan2(previous-this.lane,this.walk-last);
    if(lamp&&this.ready(dt,this.distance<1.72&&use,1.15))this.lamps++;
    if(!lamp&&this.walk>=55){
      this.phase='signal';this.checkpoint=1;this.lane=0;
    }
  }
  private meet(dt:number,input:BankInput,guide:boolean,use:boolean){
    const p=this.shore,x=p.x,z=p.z;
    if(!this.first&&input.helm!==0)this.choice=input.helm<0?'baker':'porter';
    const t=workers[this.choice];
    const lateral=guide?clamp((t.z-p.z)*2,-1,1):input.helm;
    p.z=clamp(p.z+dt*2.3*lateral,-58.49,-53.51);
    p.x=clamp(p.x+dt*input.throttle*2.44,31.62,37.74);
    if(!this.first&&!guide&&Math.abs(p.z+56)>.13)this.choice=p.z< -56?'baker':'porter';
    this.walking=clamp(Math.hypot(p.x-x,p.z-z)/dt/2.37,0,1);
    this.turn=this.walking>.01?Math.atan2(x-p.x,z-p.z):bearing(p,t);
    if(this.ready(dt,this.nearby&&use,.57)){
      if(!this.first){
        this.first=this.choice;this.choice=this.first==='baker'?'porter':'baker';
      }else{
        this.second=this.choice;this.phase='done';this.finished=true;
      }
    }
  }
  private sail(dt:number,input:BankInput,powered:boolean,use:boolean){
    const b=this.boat,moor=this.pilot?this.phase==='moor':b.z<=-45;
    const lock=this.opened<2?approach(this.opened):undefined;
    if(this.opened&&this.opening[this.opened-1]<1){
      this.speed=0;return;
    }
    const stop=moor?berth:lock;
    const range=stop?distance(b,stop):Infinity;
    const base=moor?-half:0;
    let helm=input.helm,throttle=input.throttle,brake=input.brake;
    if(powered){
      const path=moor?{x:Math.min(b.x+5,berth.x),z:turnout(b.x+5)}:
        {x:channel(Math.max(b.z-6,lock?.z??-45)),z:b.z-6};
      const target=stop&&range<8?stop:path;
      helm=clamp(-angleDiff(base,bearing(b,target))/1.12,-1,1);
      throttle=1;brake=range<2.4+Math.max(this.speed,0)*.2;
    }
    const pace=this.pilot?4.85:6.7;
    b.yaw=damp(b.yaw,base-1.12*helm,4.35,dt);
    this.speed=damp(this.speed,brake?0:pace*(throttle<0?throttle*.56:throttle),brake?8.5:2.7,dt);
    b.x+=(-Math.sin(b.yaw)*this.speed+(moor?0:this.flood))*dt;
    b.z-=Math.cos(b.yaw)*this.speed*dt;
    if(moor){
      b.x=clamp(b.x,-34,26);
      b.z=clamp(b.z,-64,-38);
      const tied=range<=4.1&&Math.abs(this.speed)<1;
      if(this.pilot?this.ready(dt,tied&&use,1.24):tied){
        this.phase='landing';this.speed=0;this.boat={...berth,yaw:-half};
      }
      return;
    }
    b.z=Math.min(73,b.z);
    if(lock&&b.z<lock.z-1.2)b.z=lock.z-1.2;
    // The collision walls follow the actual shoal. The bow can slide
    // along them while the captain steers back to clear water.
    const mid=channel(b.z),wide=lock&&b.z<=lock.z+3?3:7.55;
    const hit=Math.abs(b.x-mid)>wide;
    if(hit){
      b.x=clamp(b.x,mid-wide,mid+wide);
      if(!this.grounded){this.misses++;this.warning=1.6}
    }
    this.grounded=hit;
    if(this.pilot&&this.call&&Math.abs(this.speed)<1){
      if(this.ready(dt,use,1.25)){
        this.opened++;this.checkpoint=1;this.speed=0;
      }
    }else if(this.pilot)this.hold=0;
    if(b.z<=-45){
      b.z=-45;b.yaw=-half;this.speed=0;
      if(this.pilot)this.phase='moor';
    }
  }
}
