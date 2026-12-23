import { clamp } from '../core/math';

export type FloorPoint={x:number,z:number};
type Obstacle=FloorPoint&{w:number,d:number,solid:boolean};
type Body=FloorPoint&{r:number};
export const range=(a:FloorPoint,b:FloorPoint)=>Math.hypot(b.x-a.x,b.z-a.z);
export const bearing=(a:FloorPoint,b:FloorPoint)=>Math.atan2(b.x-a.x,b.z-a.z);
export const offset=(p:FloorPoint,yaw:number,n:number)=>({x:p.x+n*Math.sin(yaw),z:p.z+n*Math.cos(yaw)});

/** Shared collision, visibility and companion navigation for room expeditions.
 * Obstacles can open during play. Boats, gates and fallen pillars all use
 * the same live footprint as the renderer. */
export class DungeonFloor<T extends Obstacle>{
  constructor(readonly width:number,readonly depth:number,readonly fixtures:T[]){}
  private overlaps(f:T,x:number,z:number,r:number){
    return Math.abs(x-f.x)<f.w/2+r&&Math.abs(z-f.z)<f.d/2+r;
  }
  private outside(x:number,z:number,r:number){
    return Math.abs(x)>this.width/2-r||Math.abs(z)>this.depth/2-r;
  }
  blocked(p:FloorPoint,r:number){
    return this.outside(p.x,p.z,r)||this.fixtures.some(f=>f.solid&&this.overlaps(f,p.x,p.z,r));
  }
  /** Slide along faces for controlled movement, including diagonal rolls. */
  slide(body:Body,yaw:number,amount:number){
    const p=offset(body,yaw,amount),r=body.r;
    const x=clamp(p.x,r-this.width/2,this.width/2-r),z=clamp(p.z,r-this.depth/2,this.depth/2-r);
    if(!this.fixtures.some(f=>f.solid&&this.overlaps(f,x,body.z,r)))body.x=x;
    if(!this.fixtures.some(f=>f.solid&&this.overlaps(f,body.x,z,r)))body.z=z;
  }
  /** Return the clear length of a straight move and the first obstacle. */
  cast(p:FloorPoint,yaw:number,length:number,r:number){
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    let distance=length,hit:T|undefined;
    for(const [at,limit,v] of [[p.x,this.width/2-r,dx],[p.z,this.depth/2-r,dz]]){
      if(Math.abs(v)>1e-7)distance=Math.min(distance,(Math.sign(v)*limit-at)/v);
    }
    for(const f of this.fixtures){
      if(!f.solid)continue;
      let enter=0,exit=distance;
      for(const [d,h,v] of [[f.x-p.x,f.w/2+r,dx],[f.z-p.z,f.d/2+r,dz]]){
        if(Math.abs(v)<1e-7){
          if(Math.abs(d)>=h)exit=-1;
        }else{
          const t=d/v,span=h/Math.abs(v);
          enter=Math.max(enter,t-span);exit=Math.min(exit,t+span);
        }
      }
      if(enter<exit){hit=f;distance=enter}
    }
    return {distance:Math.max(0,distance),hit};
  }
  clear(a:FloorPoint,b:FloorPoint,r=0){
    const length=range(a,b);
    return this.cast(a,bearing(a,b),length,r).distance>=length-1e-6;
  }

  // Build a sparse visibility graph only when a destination is occluded.
  // Paths terminate at the closest reachable edge of interactive scenery.
  waypoint(body:Body,target:FloorPoint):FloorPoint{
    const r=body.r;
    if(this.clear(body,target,r))return target;
    const nodes:FloorPoint[]=[body];
    for(const f of this.fixtures)if(f.solid){
      for(const sx of [-1,1])for(const sz of [-1,1]){
        const p={x:f.x+sx*(f.w/2+r+.15),z:f.z+sz*(f.d/2+r+.15)};
        if(!this.blocked(p,r))nodes.push(p);
      }
    }
    const cost=nodes.map((_,i)=>i?Infinity:0),prev=nodes.map(()=>0),done=new Set<number>();
    let best=Infinity,goal=0,finish=target;
    while(done.size<nodes.length){
      let i=-1,score=best;
      for(let j=0;j<nodes.length;j++){
        const s=cost[j]+range(nodes[j],target);
        if(!done.has(j)&&s<score){score=s;i=j}
      }
      if(i<0)break;
      done.add(i);
      const node=nodes[i],yaw=bearing(node,target),length=range(node,target),ray=this.cast(node,yaw,length,r);
      if(ray.distance>=length-.01||ray.hit===target){
        goal=i;best=score;finish=offset(node,yaw,Math.max(0,ray.distance-.02));break;
      }
      for(let j=1;j<nodes.length;j++){
        const to=nodes[j],d=cost[i]+range(node,to);
        if(!done.has(j)&&d<cost[j]&&this.clear(node,to,r)){cost[j]=d;prev[j]=i}
      }
    }
    if(!goal)return finish;
    while(prev[goal]!==0)goal=prev[goal];
    return nodes[goal];
  }
}
