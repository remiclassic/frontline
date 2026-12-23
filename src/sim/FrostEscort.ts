import { angleDiff, yawTo } from '../core/math';
import { MAP_HALF } from '../world/Layout';
import { alternateLeg } from './FrostCover';
import type { FrostOrder } from './Frostfall';
import type { FrostRescue } from './FrostRescue';
import type { Match } from './Match';

type Point={x:number;y:number;z:number};
export interface FrostEscortSave {
  id:string; pos:Point; yaw:number; stride:number;
  trail:Point[]; fear:number; cooldown:number;
}

const point=({x,y,z}:Point)=>({x,y,z});
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const valid=(q:Point)=>!!q&&[q.x,q.y,q.z].every(Number.isFinite)&&
  Math.max(Math.abs(q.x),Math.abs(q.z))<=MAP_HALF&&q.y>=-2&&q.y<65;
const lead=1.35,maxTrail=512;

/** A passenger is a nonblocking civilian. Record the leader's actual
 * resolved foot positions, including return landings, bridge crossings
 * and the station ramps. Never steer directly at a player on another floor. */
export class FrostEscort {
  readonly pos:Point;
  yaw=0;
  stride=0;
  speed=0;
  private joined=false;
  private trail:Point[]=[];
  private length=0;
  private fear=0;
  private cooldown=0;
  private retry=0;
  private readonly probe={x:0,z:0};

  constructor(private readonly m:Match,readonly rescue:FrostRescue,order:FrostOrder){
    this.pos=point(rescue);
    const s=order.resume?.escort;
    if(order.recruited!==false&&s?.id===rescue.id&&valid(s.pos)&&
       [s.yaw,s.stride,s.fear,s.cooldown].every(Number.isFinite)&&
       Array.isArray(s.trail)&&s.trail.length<=maxTrail&&s.trail.every(valid)){
      this.joined=true;
      this.yaw=s.yaw;this.stride=Math.max(0,s.stride);
      this.fear=Math.max(0,Math.min(2,s.fear));
      this.cooldown=Math.max(this.fear,Math.min(12,s.cooldown));
      Object.assign(this.pos,point(s.pos));
      this.trail=s.trail.map(point);
      this.measure();
    }else if(order.recruited){
      // Recruitment may have been written just before a checkpoint failed.
      // Recover the passenger at that checkpoint only on initial spawn.
      const {x,y,z}=order.entry;
      const start={x,y:y??m.terrain.heightAt(x,z),z};
      if(valid(start)){this.joined=true;Object.assign(this.pos,start);}
    }
    m.ev.on('explosion',q=>this.startle(q,24));
    m.ev.on('nightLunge',s=>this.startle(s.pos,10));
    m.ev.on('shot',q=>{
      if(q.type!=='miss')this.startle({x:q.ex,y:q.ey,z:q.ez},9);
    });
  }

  get phase(){return !this.joined?'hiding':this.fear>0?'frightened':'following';}
  get following(){return this.joined;}
  get distance(){return distance(this.pos,this.m.player.pos);}
  get canJoin(){
    const p=this.m.player,a=this.pos;
    return !this.joined&&p.state==='alive'&&Math.abs(p.pos.y-a.y)<=.9&&
      Math.hypot(p.pos.x-a.x,p.pos.z-a.z)<=2.35&&
      this.m.reachableSupply(p,a.x,a.y,a.z,2.52)<Infinity;
  }
  join(){
    if(!this.canJoin)return false;
    this.joined=true;
    this.record(this.m.player.pos);
    return true;
  }
  inside(q:Point,radius:number){
    return this.joined&&Math.abs(q.y-this.pos.y)<=1.5&&
      Math.hypot(q.x-this.pos.x,q.z-this.pos.z)<=radius;
  }

  /** Called only by the party transport after a lift or train journey
   * with a reserved seat. Ordinary pursuit never uses a position reset. */
  travelTo(p:Point){
    if(!this.joined||!valid(p))return false;
    Object.assign(this.pos,point(p));
    this.speed=this.length=this.retry=this.fear=0;
    this.trail.length=0;
    return true;
  }
  snapshot():FrostEscortSave|undefined{
    if(!this.joined)return;
    const {pos,yaw,stride,fear,cooldown}=this;
    return {id:this.rescue.id,pos:point(pos),yaw,stride,fear,cooldown,trail:this.trail.map(point)};
  }

  private startle(q:Point,r:number){
    if(!this.joined||this.cooldown>0||Math.abs(this.pos.y-q.y)>4.5)return;
    const night=this.m.battle.time==='night';
    if(distance(q,this.pos)>r*(night?1.35:1))return;
    // A running fight must never keep the passenger pinned indefinitely.
    this.fear=night?1.75:1.1;
    this.cooldown=12;
  }

  private measure(){
    this.length=0;
    let prev=this.pos;
    for(const q of this.trail){this.length+=distance(prev,q);prev=q;}
  }

  // Coalesce short straight sections. Keep the exact turn at a doorway
  // and both sides of a riser, even on a very high frame rate.
  private record(p:Point){
    const route=this.trail,last=route.at(-1)??this.pos;
    const d=distance(last,p);
    if(d<.001)return;
    const prev=route.at(-2);
    if(prev){
      const before=distance(prev,last),after=distance(prev,p);
      if(after<2&&before+d-after<.00002){
        Object.assign(last,point(p));this.length+=after-before;
        return;
      }
    }
    // Cap the queue even when the street has been sealed off. Keep the
    // nearest steps intact so recovery still starts at the civilian.
    if(route.length===maxTrail){
      route.pop();
      this.measure();
    }
    this.length+=distance(route.at(-1)??this.pos,p);
    route.push(point(p));
  }

  private detour(){
    if(this.retry>0)return;
    this.retry=.35;
    // Try rejoining a little farther along the same floor after a new
    // barricade. The player can also backtrack to collect a stranded NPC.
    const route=this.trail;
    // The obstruction can appear after the leader passes it. Back up
    // half a step to leave enough room to turn out around its corners.
    const a=this.pos,b=route[0],r=Math.hypot(b.x-a.x,b.z-a.z);
    const back=r>.001?{x:a.x+.5*(a.x-b.x)/r,y:a.y,z:a.z+.5*(a.z-b.z)/r}:undefined;
    const turn=back&&alternateLeg(this.m,a,back)?.length===2?back:a;
    for(let i=route.length-1,checks=0;i>=0&&checks<5;i--){
      const q=route[i];
      if(Math.abs(q.y-this.pos.y)>.12||distance(this.pos,q)>10)continue;
      checks++;
      const path=alternateLeg(this.m,turn,q);
      if(!path)continue;
      route.splice(0,i,...path.slice(turn===a?1:0,-1));
      this.measure();
      return;
    }
  }

  private advance(travel:number){
    const a=this.pos;
    let moved=0;
    while(travel>.00001&&this.trail.length){
      const b=this.trail[0],d=distance(a,b);
      if(d<.00001){this.trail.shift();continue;}
      const step=Math.min(travel,d,.18),f=step/d;
      const dx=b.x-a.x,dz=b.z-a.z;
      const x=a.x+dx*f,y=a.y+(b.y-a.y)*f,z=a.z+dz*f;
      this.probe.x=x;this.probe.z=z;
      // A slightly smaller footprint than the player allows for the
      // straight chords between sampled points along a rounded corner.
      if(this.m.col.resolveCircle(this.probe,.29,y,1.32)){
        this.detour();break;
      }
      if(Math.abs(dx)+Math.abs(dz)>.001)
        this.yaw+=angleDiff(this.yaw,yawTo(dx,dz))*(1-Math.exp(-step*6));
      a.x=x;a.y=y;a.z=z;
      if(step>=d)this.trail.shift();
      travel-=step;moved+=step;
      this.length=Math.max(0,this.length-step);
    }
    return moved;
  }

  tick(dt:number){
    const m=this.m,p=m.player;
    if(dt<=0||p.state!=='alive')return;
    this.speed=0;
    if(this.joined){
      this.record(p.pos);
      this.fear=Math.max(0,this.fear-dt);
      this.cooldown=Math.max(0,this.cooldown-dt);
      this.retry=Math.max(0,this.retry-dt);
      if(!this.cooldown)for(const s of m.soldiers){
        const t=Math.max(s.lastShotT,s.lastHurtT);
        if(t>=0&&m.time-t<.23)this.startle(s.pos,15);
        if(this.cooldown)break;
      }
      if(!this.fear&&this.length>lead+.005){
        const excess=this.length-lead;
        const moved=this.advance(Math.min(excess,dt*Math.min(8.85,excess*4.8)));
        this.speed=moved/dt;
        this.stride+=moved;
      }
    }
    if(this.speed<.2&&this.distance<7){
      const dir=yawTo(p.pos.x-this.pos.x,p.pos.z-this.pos.z);
      this.yaw+=angleDiff(this.yaw,dir)*(1-Math.exp(-dt*4));
    }
  }
}
