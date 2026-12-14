import type { Door, Section } from './Dynamic';

interface Point { x:number; z:number }
export interface Room extends Point {
  y:number; w:number; d:number; yaw:number;
  demolished?:boolean;
  door?:Door; rear?:Section; gallery:boolean;
}
export interface Stop extends Point { level:number; narrow?:Room; passage?:Room|Section|Door; outdoor?:boolean }
export interface Journey { origin?:Room; entryOpen:boolean; exitOpen:boolean; stops:Stop[]; index:number; target?:Room; upper:boolean; expires:number; rear?:Section }

export function roomPoint(r:Room,u:number,v:number,level=0):Stop {
  const c=Math.cos(r.yaw), s=Math.sin(r.yaw);
  return {x:r.x+u*c+v*s,z:r.z-u*s+v*c,level};
}

/** Spatially indexed connectors layered over the existing outdoor A*. */
export class Indoor {
  rooms:Room[]=[];
  private bins=new Map<number,Room[]>();
  private key(x:number,z:number) { return Math.floor(x/16)+Math.floor(z/16)*4096; }
  add(r:Room) {
    this.rooms.push(r);
    const radius=Math.hypot(r.w,r.d)/2;
    for(let x=r.x-radius;x<=r.x+radius+16;x+=16) for(let z=r.z-radius;z<=r.z+radius+16;z+=16){
      const k=this.key(x,z), bin=this.bins.get(k);
      if(bin) bin.push(r); else this.bins.set(k,[r]);
    }
  }
  at(x:number,z:number,y:number) {
    const bin=this.bins.get(this.key(x,z));
    if (!bin) return;
    for(const r of bin) {
      if(r.demolished || y<r.y-1.2 || y>r.y+(r.gallery?5.4:2.1)) continue;
      const c=Math.cos(r.yaw),s=Math.sin(r.yaw),dx=x-r.x,dz=z-r.z;
      if(Math.abs(dx*c-dz*s)<r.w/2-0.12 && Math.abs(dx*s+dz*c)<r.d/2-0.12) return r;
    }
  }

  route(from:Point & {y:number},to:Point,ty:number,now:number):Journey|undefined {
    const a=this.at(from.x,from.z,from.y),b=this.at(to.x,to.z,ty);
    const high=!!a?.gallery && from.y>a.y+2.25, upper=!!b?.gallery && ty>b.y+2.25;
    if(a===b && high===upper) return;
    const stops:Stop[]=[];
    let rear:Section|undefined;
    const stairs=(r:Room,up:boolean)=>{
      const steps=[roomPoint(r,0,1.75),roomPoint(r,-2.32,1.75),roomPoint(r,-2.32,-2.99,1),roomPoint(r,0,-2.99,1)];
      if(!up) steps.reverse();
      for (const step of steps) {step.narrow=r; step.passage=r; stops.push(step);}
    };
    const portal=(r:Room,other:Point,enter:boolean)=>{
      const back=(other.x-r.x)*Math.sin(r.yaw)+(other.z-r.z)*Math.cos(r.yaw)>0 && r.rear?.stage===3;
      if (back) rear=r.rear;
      const sign=back?1:-1;
      const outer=roomPoint(r,0,sign*(r.d/2+1.75)), inner=roomPoint(r,0,sign*(r.d/2-1.18));
      outer.outdoor=enter; inner.narrow=r;
      inner.passage=outer.passage=back?r.rear:r.door;
      if (enter) stops.push(outer,inner); else stops.push(inner,{...outer,narrow:r});
    };
    if (a && high) stairs(a,false);
    if (a && a!==b) portal(a,to,false);
    if (b && a!==b) portal(b,from,true);
    if (b && upper) stairs(b,true);
    return {stops,index:0,origin:a,entryOpen:b?.rear?.stage===3,exitOpen:a?.rear?.stage===3,target:b,upper,expires:now+16,rear};
  }
}
