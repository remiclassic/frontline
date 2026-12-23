import { winding } from '../world/atlas/Windlass';
import { liftHeight } from '../world/atlas/Exchange';
import { freightLevel, railwayLevel } from '../world/atlas/Understep';

type Point={x:number;y:number;z:number};
type Stop=Point & {car?:number;approach?:boolean};
type Way=Stop[];
export type Transfer={steps:Way;index:number;goal:Point;until:number};
const at=(x:number,y:number,z:number,car?:number):Stop=>({x,y,z,car});
const routes:Record<string,Way[]>={cinder:[],exchange:[],understep:[],chainhaven:[],ebbgate:[],loft:[],lanternfleet:[],vermilion:[],windlass:[]};

// Ordered from public approach to upper exit. A car edge is only usable
// when its deck agrees with the boarding or disembarkation height.
const top=24.13;
for(const side of [-1,1]){
  // The rail deck is level with both road approaches, but the terrain
  // between them drops into the gorge. Stay on the narrow apron beside the cars.
  routes.cinder.push([at(side*54,34,9),at(side*54,34.15,30.85),
    at(-side*54,34.15,30.85),at(-side*54,34,9)]);
  routes.loft.push([at(side*25,34,5),at(side*25,39.3,-10),at(-side*25,39.3,-10)],
    [at(side*41,34,-29),at(0,42.1,-29)]);
  routes.lanternfleet.push([at(side*6.42,2.04,85),at(side*6.42,13.16,58.4),at(-side*6.42,13.16,58.4)]);
  // The cascade has a lower approach on the north bank.
  const bank=side>0?-10:-49;
  routes.vermilion.push([at(76,24,bank),at(102.45,41.6,bank),at(105,41.6,bank),at(105,41.6,-59-bank)]);
  routes.understep.push([at(side*90,4,-103),at(side*90,4.08,-96.5,-2),
    at(side*90,27,-96.5,-2),at(side*90,27,-89)]);
  // The upper ring joins the two banks. A follower can stay on the
  // suspended level when the player turns off a straight gallery.
  for(const start of [-1,1]){
    const z=start*15;
    routes.exchange.push([at(80*start,8,z),at(50*start,top,z),at(-43*start,top,z),
      at(-43*start,top,-z),at(43*start,top,-z)]);
    for(const bank of [-16,16]){
      routes.exchange.push([at(80*start,8,z),at(50*start,top,z),at(bank,top,z),
        at(bank,top,40*start),at(43*side,top,40*start),at(43*side,top,-40*start)]);
    }
  }
  const cable=side<0?-3:-4;
  routes.windlass.push([at(0,40.17,39*side),at(0,40.17,46*side,cable),at(0,50.17,46*side,cable),
    at(0,50.17,39*side),at(0,50.17,11*side)]);
  const z=15*side;
  for(const x of [-16,16]){
    routes.exchange.push([at(80*side,8,z),at(50*side,top,z),at(x,top,z),at(x,top,40*side),at(-x,top,40*side)]);
  }
  routes.exchange.push([at(80*side,8,z),at(50*side,top,z),at(32*side,top,z),at(0,top,z),at(-32*side,top,z)]);
  routes.exchange.push([at(80*side,8,z),at(50*side,top,z),at(43*side,top,z),
    at(43*side,top,-z),at(-32*side,top,-z)]);
  for(const x of [-32,0,32])for(const row of [0,side]){
    const w=row*30,i=(x/32+1)*3+row+1,dir=row?-side:side;
    const line=[at(x,8,w-dir*7),at(x,8.13,w,i),at(x,top,w,i),at(x,top,z)];
    // Continue across the upper concourse without cutting its open corners.
    for(const end of [-32,32])if(end!==x)routes.exchange.push([...line,at(end,top,z)]);
  }
  const x=83+21*side;
  routes.understep.push([at(x,4,-15),at(x,10,-32),at(83-21*side,10,-32)]);
  routes.ebbgate.push([at(-36.3,1.05,11*side),at(-17,4.65,11*side),at(-17,4.31,35.25*side),
    at(15,15.11,35.25*side),at(15,15.11,29*side),at(-11,15,29*side),at(-17,13,29*side),
    at(-23,13,29*side),at(-29,11,29*side)]);
  routes.chainhaven.push([at(24*side,84,-280),at(24*side,92,-300),at(-24*side,92,-300)]);
  for(const offset of [-6,6]){
    const u=54*side+offset;
    routes.chainhaven.push([at(u,60,-5),at(u,68,-26),at(54*side-offset,68,-26)]);
  }
}
routes.windlass.push([at(-28,40.17,0),at(-7,50.23,0)]);
routes.chainhaven.push([at(0,60,24),at(0,73,64),at(0,73,115)]);
routes.understep.push([at(-90,4,-8),at(-90,4.12,-15,-1),at(-90,16,-15,-1),at(-90,16,-22),at(-49,16,-22)],
  [at(-49,4,7),at(-49,16,-22),at(-90,16,-22)]);
const flat=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y);

// The engine runs one active landscape. Re-sample the start of each
// exposed staircase after terrain generation, including editor adjustments.
export function fitAtlasRoutes(id:string,ground:(x:number,z:number)=>number){
  if(id==='vermilion')for(const way of routes.vermilion){
    const foot=way[0];
    foot.y=ground(foot.x,foot.z);
  }
}

function project(p:Point,way:Way){
  let closest=Infinity,index=0,point=way[0];
  for(let i=1;i<way.length;i++){
    const a=way[i-1],b=way[i],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/(x*x+y*y+z*z)));
    const q=at(a.x+t*x,a.y+t*y,a.z+t*z);
    const d=dist(q,p);
    if(d<closest){closest=d;index=i-1+t;point=q;}
  }
  return {point,index,closest};
}

function onDeck(id:string,p:Point,way:Way){
  return id==='cinder'?p.z>10.5&&p.y>33&&p.y<35.2:p.y>way[0].y+1.1;
}

export function elevated(id:string,p:Point){
  return routes[id]?.some(way=>onDeck(id,p,way) && project(p,way).closest<3.8)??false;
}

export function transfer(id:string,p:Point,goal:Point,time:number,leg?:'exit'|'entry'):Transfer|undefined{
  let best=Infinity,steps:Way|undefined;
  const fromAbove=leg!=='entry'&&elevated(id,p),toAbove=leg!=='exit'&&elevated(id,goal);
  if(!fromAbove&&!toAbove)return;
  for(const way of routes[id]??[]){
    const a=project(p,way),b=project(goal,way);
    const start=fromAbove&&a.closest<3.8&&onDeck(id,p,way);
    const end=toAbove&&b.closest<3.8&&onDeck(id,goal,way);
    if(!start&&!end)continue;
    // Don't use one flight to approach a different deck from underneath.
    if(!end && toAbove || !start && fromAbove)continue;
    const lo=start?a.index:0,hi=end?b.index:0;
    if(Math.abs(lo-hi)<.01)continue;
    const path=way.filter((_,i)=>i>=Math.min(lo,hi)&&i<=Math.max(lo,hi));
    if(hi<lo)path.reverse();
    if(start&&a.closest>.6 && way[Math.ceil(lo)].car===undefined)path.unshift(a.point);
    if(end)path.push(b.point);
    let cost=0,last=p;
    for(const q of path){cost+=dist(last,q);last=q;}
    cost+=dist(last,goal);
    if(cost<best){best=cost;steps=path;}
  }
  if(steps)return {steps,index:0,goal,until:time+90+best/3};
  if(fromAbove&&toAbove && dist(p,goal)>6){
    // No continuous gallery. Descend, hand the surface leg back to A*,
    // then approach the destination stairs on the other network.
    const exit=transfer(id,p,goal,time,'exit');
    const entry=transfer(id,p,goal,time,'entry');
    if(exit&&entry&&flat(exit.steps.at(-1)!,entry.steps[0])>3){
      entry.steps[0]={...entry.steps[0],approach:true};
      return {steps:[...exit.steps,...entry.steps],index:0,goal,until:time+180+flat(p,goal)/3};
    }
  }
}

export function nextStop(plan:Transfer,p:Point,time:number){
  while(plan.index<plan.steps.length){
    const q=plan.steps[plan.index],d=flat(p,q);
    if(d<.52&&Math.abs(p.y-q.y)<.82){plan.index++;continue;}
    if(q.car!==undefined){
      const height=q.car===-4?40.17+10*winding(time)
        :q.car===-3?40.17+10*(1-winding(time))
        :q.car===-2?railwayLevel(time)
        :q.car===-1?freightLevel(time):liftHeight(q.car,time);
      // Wait just outside a moving shaft or ride in the middle of the car.
      if(Math.abs(height-q.y)>.16 && (d>4.1 || d<.7))return 'wait';
    }
    return q;
  }
}
