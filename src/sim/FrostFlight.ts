import { angleDiff,smoothstep,yawTo } from '../core/math';
import { crowdPose,frostCitizens,frostContacts,type FrostCitizen,type CrowdPose } from './FrostCrowd';
import { frostSurvivors } from './FrostSurvivors';
import { alternateLeg,coverRoute,openFloor,type StreetPoint } from './FrostCover';
import type { Breach } from './FrostBreach';
import type { Match } from './Match';

type Point=StreetPoint;
type Phase='running'|'hiding'|'returning';
type Noise=Point&{radius:number;time:number};
type Flight=Point&{
  who:FrostCitizen;mode:Phase;origin:Point;source:Point;path:Point[];target:number;
  due:number;until:number;clock:number;distance:number;yaw:number;pace:number;night:boolean;
};
const flights=new WeakMap<Match,FrostFlight>();
export function frostFlight(m:Match){
  let f=flights.get(m);
  if(!f){f=new FrostFlight(m);flights.set(m,f);}
  return f;
}
const sq=(a:Point,b:Point)=>(a.x-b.x)**2+(a.z-b.z)**2;
const point=(p:Point):Point=>({x:p.x,y:p.y,z:p.z});

/** Transient civilian reactions belong to this expedition, never to the
 * station records in the mail/quest save. Rendering and interaction query
 * the same mutable positions, including when they happen between ticks. */
export class FrostFlight{
  private readonly displaced=new Map<string,Flight>();
  private readonly delays=new Map<string,number>();
  private readonly sounds:Noise[]=[];
  private last=-1;
  private scanAt=0;
  private nextPlan=0;
  constructor(private readonly m:Match){
    // One listener per match. A distant impact can send people running
    // even when nobody in their own street has fired.
    m.ev?.on('shot',e=>{
      if(e.type!=='miss')this.noise({x:e.ex,y:e.ey,z:e.ez},.58);
    });
    m.ev?.on('explosion',e=>this.noise(e,1.46));
    m.ev?.on('nightLunge',s=>this.noise(s.pos,.76));
  }
  private noise(p:Point,radius:number){
    if(!p||!Number.isFinite(p.x+p.y+p.z))return;
    if(this.sounds.length===24)this.sounds.shift();
    this.sounds.push({...point(p),radius,time:this.m.time});
  }
  state(id:string):Phase|undefined{return this.displaced.get(id)?.mode;}
  get count(){return this.displaced.size;}
  at<T extends Point&{id:string}>(record:T,id=record.id):T{
    const f=this.displaced.get(id);
    if(!f)return record;
    return {...record,x:f.x,y:f.y,z:f.z};
  }
  private near<T extends Point&{id:string}>(records:readonly T[],p:Point,range:number){
    let best:T|undefined,limit=range*range;
    for(const q of records){
      const actual=this.displaced.get(q.id)??q;
      if(Math.abs(p.y-actual.y)>.9)continue;
      const d=sq(actual,p);
      if(d<=limit){best=q;limit=d;}
    }
    return best&&this.at(best);
  }
  contact(p:Point,range=2.35){return this.near(frostContacts,p,range);}
  survivor(p:Point,range=2.25){return this.near(frostSurvivors,p,range);}
  private normal(who:FrostCitizen){
    const m=this.m,city=m.frostfall!.city;
    return crowdPose(who,city.clock-(this.delays.get(who.id)??0),city.active,m.player.pos);
  }
  pose(who:FrostCitizen):CrowdPose{
    const f=this.displaced.get(who.id);
    if(!f)return this.normal(who);
    const {x,y,z,yaw,distance,pace,mode}=f,player=this.m.player.pos;
    const attention=mode==='hiding'&&Math.abs(y-player.y)<1?.57*(1-smoothstep(1.8,3.7,Math.sqrt(sq(f,player)))):0;
    const look=attention?yaw+angleDiff(yaw,yawTo(player.x-x,player.z-z))*attention:yaw;
    const tucked=mode==='hiding'?smoothstep(0,1.25,f.until-this.m.time):.35;
    return {x,y,z,distance,yaw:look,pace,attention,alarm:mode==='returning'?.22:1,
      huddle:tucked,breakTime:true,lookUp:0,flight:mode};
  }
  /** Scan short-lived sources in a narrow window. Don't attach a moving
   * danger zone to somebody who fired once and then ran a block away. */
  private hear(now:number,breach?:Breach){
    const m=this.m,night=m.battle?.time==='night',radius=night?46:30;
    const threats=this.sounds.splice(0).filter(q=>now-q.time<.72);
    for(const s of m.soldiers??[]){
      const recent=Math.max(s.lastShotT,s.lastHurtT);
      if(recent>=0&&now-recent<.4){
        threats.push({...point(s.pos),time:recent,radius:1});
      }else if(s.state==='alive'&&s.zombie){
        threats.push({...point(s.pos),time:now,radius:.27});
      }
    }
    if(breach&&breach.remaining>-.4)threats.push({...point(breach),time:now,radius:.38});
    const e=m.frostfall!.city.active;
    if(e&&(e.kind==='fire'||e.kind==='turf'))threats.push({...point(e),time:now,radius:.71});
    if(!threats.length)return;
    for(const who of frostCitizens){
      const f=this.displaced.get(who.id);
      let origin:Point|undefined=f??(!who.to?who:undefined);
      let source:Noise|undefined,closest=1;
      for(const danger of threats){
        const dy=who.y-danger.y,r=radius*danger.radius;
        if(Math.abs(dy)>7.6||Math.abs(dy)>r*.23)continue;
        if(!origin){
          const end=who.to!;
          if(danger.x<Math.min(who.x,end.x)-r||danger.x>Math.max(who.x,end.x)+r||
            danger.z<Math.min(who.z,end.z)-r||danger.z>Math.max(who.z,end.z)+r)continue;
          origin=this.normal(who);
        }
        const d=(f?Math.min(sq(f,danger),sq(f.origin,danger)):sq(origin,danger))+dy*dy*16;
        if(d>=closest*r*r)continue;
        closest=d/(r*r);source=danger;
      }
      if(!source||!origin)continue;
      const until=now+(night?14:7)+5*who.phase;
      if(f){
        f.until=Math.max(f.until,until);
        if(f.mode==='returning'){
          f.mode='running';f.target++;f.night=night;
        }
        continue;
      }
      const p=this.normal(who);
      if(who.to)m.col.resolveCharacter(p,.35,p.y,1.77);
      this.displaced.set(who.id,{who,...point(p),origin:point(p),source,mode:'running',
        yaw:p.yaw,clock:m.frostfall!.city.clock,night,until,distance:p.distance,pace:0,
        due:now+(night?.025:.078)+who.phase*(night?.24:.49),path:[],target:0});
    }
  }
  private plan(f:Flight){
    const reserved:Point[]=[];
    for(const q of this.displaced.values()){
      if(q===f||Math.abs(f.y-q.y)>1||sq(f,q)>32**2)continue;
      reserved.push(q.path.at(-1)??q.origin);
    }
    f.path=coverRoute(this.m,f.who,f.origin,f.source,reserved,f.night);
    f.target=1;
    if(f.path.length<2)f.mode='hiding';
  }
  private advance(f:Flight,now:number,dt:number){
    const m=this.m;
    if(f.mode==='hiding'){
      if(now<f.until){
        f.pace=0;
        const face=yawTo(f.source.x-f.x,f.source.z-f.z);
        f.yaw+=angleDiff(f.yaw,face)*(1-Math.exp(-dt*3));
        return;
      }
      f.mode='returning';f.target=f.path.length-2;
    }
    const sprint=f.mode==='running';
    let travel=dt*(sprint?(f.night?5.36:4.62)+f.who.phase:1.55+f.who.phase*.54);
    const direction=sprint?1:-1;
    while(travel>1e-5){
      const q=f.path[f.target];
      if(!q){
        f.pace=0;
        if(sprint)f.mode='hiding';
        else{
          // Resume the interrupted walk at its exact departure phase.
          if(f.who.to)this.delays.set(f.who.id,(this.delays.get(f.who.id)??0)+m.frostfall!.city.clock-f.clock);
          this.displaced.delete(f.who.id);
        }
        return;
      }
      const dx=q.x-f.x,dz=q.z-f.z,d=Math.hypot(dx,dz);
      if(d<1e-5){f.target+=direction;continue;}
      const step=Math.min(travel,d,.22),x=f.x+step*dx/d,z=f.z+step*dz/d;
      // A door can close, or a barricade appear, while the civilian moves.
      if(!openFloor(m,x,f.y,z,.34)){
        f.pace=0;
        const bypass=alternateLeg(m,point(f),q);
        if(bypass&&bypass.length>2){
          const middle=bypass.slice(1,-1);
          if(sprint)f.path.splice(f.target,0,...middle);
          else{
            f.path.splice(f.target+1,0,...middle.reverse());
            f.target+=middle.length;
          }
        }else if(sprint){
          // The old hiding spot is no longer accessible. Stay low at
          // the new obstacle and retrace only the traversed segment.
          f.path.splice(f.target,Infinity,point(f));f.mode='hiding';
        }else f.due=now+.5;
        return;
      }
      f.x=x;f.z=z;
      f.yaw+=angleDiff(f.yaw,yawTo(dx,dz))*(1-Math.exp(-step*6));
      f.distance+=step;f.pace=1;
      travel-=step;
      if(step>=d)f.target+=direction;
    }
  }
  update(breach?:Breach){
    const m=this.m,now=m.time??0;
    if(!m.col||!m.frostfall||!m.terrain||now===this.last)return;
    if(now<this.last){
      this.displaced.clear();this.delays.clear();this.sounds.length=0;this.scanAt=this.nextPlan=0;
    }
    const dt=this.last<0?0:Math.max(0,now-this.last);
    this.last=now;
    if(now>=this.scanAt){
      this.scanAt=now+.12;this.hear(now,breach);
    }
    // Space the expensive collision surveys within the startle interval
    // instead of asking every resident of the market on a single frame.
    this.nextPlan=Math.max(this.nextPlan,now-Math.min(.05,dt));
    for(const f of this.displaced.values()){
      if(now<f.due)continue;
      if(!f.path.length){
        if(this.nextPlan>now)continue;
        this.nextPlan+=.018;
        this.plan(f);
      }
      this.advance(f,now,Math.min(dt,now-f.due));
    }
  }
}
