import type { Door, Section } from './Dynamic';

interface Point { x:number; z:number }
interface Link { ends:[Room,Room]; level:number; across:boolean; z:number }
export interface Room extends Point {
  y:number; w:number; d:number; yaw:number;
  demolished?:boolean;
  door?:Door; rear?:Section; gallery:boolean;
  /** Repeated flights with a return aisle on each landing. Both ends
   * of these through-buildings have an open street entrance. */
  flights?:{count:number;rise:number;offset:number;landing:number};
  /** A tunnel under a crossable street, with a ramp at each end. */
  ramps?:{length:number;rise:number;positive?:boolean};
  /** A shared lower-level route between separate tunnels and platforms.
   * The last exit point is on the outdoor navigation grid. */
  passage?:{between:(from:Point,to:Point)=>Point[];exit:(from:Point,to:Point)=>Point[]};
  /** A walk between aligned landings. Each end names an occupied room. */
  link?:Link;
  walks?:Link[];
}
export interface Stop extends Point { level:number; narrow?:Room; passage?:Room|Section|Door; outdoor?:boolean }
export interface Journey { origin?:Room; entryOpen:boolean; exitOpen:boolean; stops:Stop[]; index:number; target?:Room; upper:boolean; expires:number; rear?:Section }

export function roomPoint(r:Room,u:number,v:number,level=0):Stop {
  const c=Math.cos(r.yaw), s=Math.sin(r.yaw);
  return {x:r.x+u*c+v*s,z:r.z-u*s+v*c,level};
}

export function roomLevel(r:Room|undefined,y:number|undefined) {
  if(!r || y===undefined)return 0;
  return r.flights?Math.min(r.flights.count,Math.max(0,Math.round((y-r.y)/r.flights.rise)))
    : Number(r.gallery && y>r.y+2.25);
}

/** Spatially indexed connectors layered over the existing outdoor A*. */
export class Indoor {
  rooms:Room[]=[];
  private bins=new Map<number,Room[]>();
  private key(x:number,z:number) { return Math.floor(x/16)+Math.floor(z/16)*4096; }
  add(r:Room) {
    this.rooms.push(r);
    if(r.link)for(const end of r.link.ends)(end.walks??=[]).push(r.link);
    const c=Math.abs(Math.cos(r.yaw)),s=Math.abs(Math.sin(r.yaw));
    const dx=(r.w*c+r.d*s)/2,dz=(r.d*c+r.w*s)/2;
    for(let x=r.x-dx;x<=r.x+dx+16;x+=16) for(let z=r.z-dz;z<=r.z+dz+16;z+=16){
      const k=this.key(x,z), bin=this.bins.get(k);
      if(bin) bin.push(r); else this.bins.set(k,[r]);
    }
  }
  at(x:number,z:number,y:number) {
    const bin=this.bins.get(this.key(x,z));
    if (!bin) return;
    for(const r of bin) {
      if(r.demolished || y<r.y-1.2) continue;
      const c=Math.cos(r.yaw),s=Math.sin(r.yaw),dx=x-r.x,dz=z-r.z;
      const depth=Math.abs(dx*s+dz*c);
      if(Math.abs(dx*c-dz*s)>=r.w/2-.12 || depth>=r.d/2-.12)continue;
      const incline=r.ramps?.positive?dx*s+dz*c:depth;
      const roof=r.ramps?2.1+r.ramps.rise*Math.max(0,1-(r.d/2-incline)/r.ramps.length)
        : r.flights?r.flights.count*r.flights.rise+2.1 : r.gallery?5.4:2.1;
      if(y<=r.y+roof)return r;
    }
  }

  route(from:Point & {y:number},to:Point,ty:number|undefined,now:number):Journey|undefined {
    const origin=this.at(from.x,from.z,from.y),target=ty===undefined?undefined:this.at(to.x,to.z,ty);
    // A squad may lose sight of a moving leader on the span, or be on
    // the span when the leader returns inside. Pick the nearer doorway.
    const endRoom=(room:Room|undefined,other:Point)=>{
      if(!room?.link)return room;
      const [first,last]=room.link.ends;
      const before=room.link.across?other.x<room.x:other.z<room.z;
      return before?first:last;
    };
    const a=endRoom(origin,to),b=endRoom(target,from);
    // A two-dimensional patrol point in the tunnel belongs to the patrol's
    // own level, even when there's a second street directly overhead.
    if(a?.ramps && ty===undefined && this.at(to.x,to.z,a.y)===a)return;
    const start=roomLevel(a,from.y),end=roomLevel(b,ty),upper=roomLevel(target,ty)>0;
    const through=a?.passage && a.passage===b?.passage;
    if(!through && origin===target && start===end) return;
    const stops:Stop[]=[];
    let rear:Section|undefined;
    const stairs=(r:Room,start:number,end:number)=>{
      const steps:Stop[]=[];
      const f=r.flights;
      if(f) {
        for(let i=Math.min(start,end);i<Math.max(start,end);i++)
          steps.push(roomPoint(r,0,-f.landing,i),roomPoint(r,f.offset,-f.landing,i),
            roomPoint(r,f.offset,f.landing,i+1),roomPoint(r,0,f.landing,i+1));
      } else steps.push(roomPoint(r,0,1.75),roomPoint(r,-2.32,1.75),roomPoint(r,-2.32,-2.99,1),roomPoint(r,0,-2.99,1));
      if(start>end) steps.reverse();
      for (const step of steps) {step.narrow=r; step.passage=r; stops.push(step);}
    };
    const portal=(r:Room,other:Point,enter:boolean)=>{
      if(r.passage){
        const points=r.passage.exit(enter?to:from,other)
          .map((p,i,path)=>({...p,level:0,outdoor:enter&&i===path.length-1}));
        stops.push(...(enter?points.reverse():points));
        return;
      }
      if(r.ramps){
        const side=(other.x-r.x)*Math.sin(r.yaw)+(other.z-r.z)*Math.cos(r.yaw)>0?1:-1;
        const rim=roomPoint(r,0,side*(r.d/2+3.5));
        const foot=roomPoint(r,0,side*(r.d/2-r.ramps.length-1));
        rim.outdoor=enter;
        if(enter)stops.push(rim,foot);else stops.push(foot,rim);
        return;
      }
      const back=(other.x-r.x)*Math.sin(r.yaw)+(other.z-r.z)*Math.cos(r.yaw)>0 && (!!r.flights || r.rear?.stage===3);
      if (back) rear=r.rear;
      const sign=back?1:-1;
      const outer=roomPoint(r,0,sign*(r.d/2+(r.flights?3.5:1.75))), inner=roomPoint(r,0,sign*(r.d/2-1.18));
      outer.outdoor=enter; inner.narrow=r;
      inner.passage=outer.passage=back?r.rear:r.door;
      if (enter) stops.push(outer,inner); else stops.push(inner,{...outer,narrow:r});
    };
    const landing=(r:Room,link:Link)=>{
      // East/west paths turn from the centre aisle before crossing the
      // roof. The direct diagonal from a stair would cross the open well.
      const z=link.across?link.z:r.z+Math.sign(link.z-r.z)*(r.d/2-1.25);
      stops.push({x:r.x,z,level:link.level});
    };
    if(origin?.link && a)landing(a,origin.link);
    const walk=a && b && a!==b ? a.walks?.find(w=>w.ends.includes(b) && start+end>=w.level):undefined;
    if(through && a?.passage){
      for(const p of a.passage.between(from,to))stops.push({...p,level:0});
      if(!stops.length && a===b)return;
    }else if(a && b && walk){
      if(start!==walk.level)stairs(a,start,walk.level);
      landing(a,walk);
      landing(b,walk);
      if(end!==walk.level)stairs(b,walk.level,end);
    }else{
      if(a && (a===b?start!==end:start)) stairs(a,start,a===b?end:0);
      if(a && a!==b) portal(a,to,false);
      if(b && a!==b) portal(b,from,true);
      if(b && a!==b && end) stairs(b,0,end);
    }
    if(target?.link && b)landing(b,target.link);
    return {stops,index:0,origin,entryOpen:target?.rear?.stage===3,exitOpen:origin?.rear?.stage===3,target,upper,
      expires:now+16+(a?.flights || b?.flights?stops.length*2:0)+(a?.passage||b?.passage?96:a?.ramps||b?.ramps?48:0)+(walk?12:0),rear};
  }
}
