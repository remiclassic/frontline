import type {Collider,RayHit} from '../world/Colliders';
import {frostBuildings} from '../world/Frostfall';
import type {FrostCitizen} from './FrostCrowd';
import type {Match} from './Match';

export type StreetPoint={x:number;y:number;z:number};
type Candidate=StreetPoint&{score:number};
const gap=(a:StreetPoint,b:StreetPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const hit:RayHit={t:0,nx:0,ny:0,nz:0,mat:0};
const nearby:Collider[]=[];
const probe={x:0,z:0};
const inset=.69;
const clamp=(n:number,w:number)=>Math.max(-w,Math.min(w,n));

/** Heavy coats need elbow room. Keep routes on the starting floor so
 * evacuees never take a shortcut through a lifted platform or stairwell. */
export function openFloor(m:Match,x:number,y:number,z:number,r=.38){
  probe.x=x;probe.z=z;
  return !m.col.resolveCircle(probe,r,y,1.8,.13)&&
    Math.abs(Math.max(m.terrain.heightAt(x,z),m.col.groundTop(x,z,y))-y)<.14;
}

function clear(m:Match,a:StreetPoint,b:StreetPoint){
  // Interval and radius give a continuous 35 cm swept footprint, even
  // around the thin corners of the angled shop windows.
  const steps=Math.ceil(gap(a,b)/.25)||1;
  for(let i=1;i<=steps;i++){
    const f=i/steps;
    if(!openFloor(m,a.x+(b.x-a.x)*f,a.y,a.z+(b.z-a.z)*f))return false;
  }
  return true;
}

function obstacle(m:Match,a:StreetPoint,b:StreetPoint){
  const d=gap(a,b);
  if(d>.1&&m.col.raycast(a.x,a.y+.74,a.z,(b.x-a.x)/d,0,(b.z-a.z)/d,d-.05,hit))return hit.collider;
}

/** Try the two routes around the first obstruction. This includes curling
 * around a van, or a kitchen counter between a cook and the threat. */
function detour(m:Match,a:StreetPoint,b:StreetPoint){
  const c=obstacle(m,a,b);
  if(!c)return;
  const corners:StreetPoint[]=[];
  for(const u of [-c.hx-inset,c.hx+inset])for(const v of [-c.hz-inset,c.hz+inset]){
    const x=c.x+u*c.c+v*c.s,z=c.z-u*c.s+v*c.c;
    if(Math.hypot(x-a.x,z-a.z)>13||!openFloor(m,x,a.y,z))continue;
    corners.push({x,y:a.y,z});
  }
  corners.sort((u,v)=>gap(a,u)+gap(b,u)-gap(a,v)-gap(b,v));
  for(const u of corners){
    if(!clear(m,a,u))continue;
    if(clear(m,u,b))return [a,u,b];
    for(const v of corners){
      if(u===v||gap(a,u)+gap(u,v)+gap(v,b)>16)continue;
      if(clear(m,u,v)&&clear(m,v,b))return [a,u,v,b];
    }
  }
}

/** Re-check just the interrupted leg when the street changes underneath
 * the route. A closed door never becomes a teleport to the old station. */
export function alternateLeg(m:Match,a:StreetPoint,b:StreetPoint){
  if(!openFloor(m,b.x,b.y,b.z))return;
  return clear(m,a,b)?[a,b]:detour(m,a,b);
}

/** A weighted shortlist of reachable cover faces on the live collision
 * map. Prefer a blocked view from the disturbance, separation from the
 * crowd and a route away from the disturbance. Never move a collider. */
export function coverRoute(m:Match,who:FrostCitizen,a:StreetPoint,source:StreetPoint,
  reserved:readonly StreetPoint[],night:boolean):StreetPoint[]{
  const dx=a.x-source.x,dz=a.z-source.z,d=Math.hypot(dx,dz)||1;
  const dir=Math.atan2(dx,dz)+.55*(who.phase-.5);
  const lot=who.survivor&&frostBuildings.find(b=>b.id===who.survivor!.lot);
  const target=lot?5:night?8.8:6.3;
  const picks:Candidate[]=[];
  function offer(x:number,z:number,shield:number){
    const r=Math.hypot(a.x-x,a.z-z);
    if(r<2.2||r>12.4)return;
    if(lot&&(Math.abs(x-lot.x)>lot.w/2-.85||Math.abs(z-lot.z)>lot.d/2-.85))return;
    // Avoid new hiding spots in the middle of the through aisle, on the
    // raised station rails or immediately underneath a market counter.
    if(lot&&Math.abs(x-lot.x)<1.18)return;
    if(a.y<6&&x>11&&x<16)return;
    const away=(x-a.x)*Math.sin(dir)+(z-a.z)*Math.cos(dir);
    const dist=Math.hypot(x-source.x,z-source.z);
    if(dist<Math.min(2.25,d))return;
    const score=shield+away*.74-Math.abs(r-target)*.79-Math.max(0,d-dist)*1.5;
    for(const q of reserved){
      if(Math.abs(q.y-a.y)<1&&(q.x-x)**2+(q.z-z)**2<1.28**2)return;
    }
    picks.push({x,y:a.y,z,score});
  }
  m.col.near(a.x,a.z,12,nearby);
  for(const c of nearby){
    if(c.y0>a.y+.56||c.y1<a.y+.7||c.r<.39)continue;
    const u=(a.x-c.x)*c.c-(a.z-c.z)*c.s,v=(a.x-c.x)*c.s+(a.z-c.z)*c.c;
    if(Math.abs(u)>c.hx+13||Math.abs(v)>c.hz+13)continue;
    const farX=(c.x-source.x)*c.c-(c.z-source.z)*c.s;
    const farZ=(c.x-source.x)*c.s+(c.z-source.z)*c.c;
    const strength=Math.min(2.2,c.y1-a.y);
    for(const s of [-1,1]){
      const X=s*(c.hx+inset),Z=s*(c.hz+inset);
      const tx=clamp(u+(who.phase-.5)*2,c.hx*.83),tz=clamp(v+(.5-who.phase)*2,c.hz*.83);
      offer(c.x+X*c.c+tz*c.s,c.z-X*c.s+tz*c.c,strength+(s*farX>0?3:0));
      offer(c.x+tx*c.c+Z*c.s,c.z-tx*c.s+Z*c.c,strength+(s*farZ>0?3:0));
    }
  }
  // In the open, head for the lee of the nearest curb and get low.
  for(let i=0;i<13;i++){
    const t=dir+(i%2===0?1:-1)*Math.ceil(i*.5)*.48;
    for(const r of [target,3.6])offer(a.x+r*Math.sin(t),a.z+r*Math.cos(t),-1.3);
  }
  picks.sort((p,q)=>q.score-p.score);
  let score=-Infinity,best:StreetPoint[]=[a],tries=0,bends=0;
  for(const q of picks){
    if(q.score+7<score||tries>=13)break;
    if(!openFloor(m,q.x,q.y,q.z))continue;
    tries++;
    const blocked=obstacle(m,q,source);
    const value=q.score+(blocked?7:0);
    if(value<=score)continue;
    const path=clear(m,a,q)?[a,q]:bends++<3?detour(m,a,q):undefined;
    if(!path)continue;
    let cost=0;
    for(let k=1;k<path.length;k++)cost+=gap(path[k-1],path[k]);
    const weight=value-(cost-gap(a,q))*.61;
    if(weight>score&&cost<=16){score=weight;best=path;}
  }
  return best;
}
