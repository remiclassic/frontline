import { frostMetro, frostHollowMetro } from './Frostfall';

type Point={x:number;z:number};
/** [centre, width] of each opening in the two retaining walls. The
 * collision walls, navigation turns and chart use a single survey. */
export const interchanges=[[-196,10],[-165,18],[-141,12],[-52,10],[-18,12],[12,18],[42,10]];
const west=-9,east=9,vault=-24,door=-67.5;
const lane=(p:Point)=>p.x< -17.5?vault:p.x< -4.5?west:p.x>4.5?east:0;
const north=(p:Point)=>p.z< -95;
function cross(a:Point,b:Point,side?:boolean){
  let z=0,cost=Infinity;
  for(const [v] of interchanges){
    if(side!==undefined && (v< -95)!==side)continue;
    const t=Math.abs(a.z-v)*1.001+Math.abs(b.z-v);
    if(t<cost){z=v;cost=t;}
  }
  return z;
}

/** Build an orthogonal underground journey. Elevation is continuous on
 * both galleries. The middle service tracks are interrupted by two open
 * ramps, so crossing North Gate on foot requires one of the side aisles. */
export function belowRoute(from:Point,to:Point){
  const stops:Point[]=[];
  const add=(x:number,z:number)=>stops.push({x,z});
  let a=lane(from),b=lane(to),p=from,q=to;
  if(a===vault && b===vault){
    add(vault,p.z);add(vault,q.z);
  }else{
    if(a===vault){add(vault,p.z);add(vault,door);p={x:west,z:door};a=west;}
    if(b===vault){q={x:west,z:door};b=west;}
    if(a===b && (a!==0 || north(p)===north(q))){
      if(a===0 && Math.abs(p.x)<2.5 && Math.abs(q.x)<2.5)return [];
      add(a,p.z);add(a,q.z);
    }else{
      add(a,p.z);
      if(!a && !b){
        const z=cross(p,q,north(p)),v=cross(q,p,north(q));
        add(0,z);add(east,z);add(east,v);add(0,v);
      }else{
        const z=cross(p,q,!a?north(p):!b?north(q):undefined);
        add(a,z);add(b,z);
      }
      add(b,q.z);
    }
    if(lane(to)===vault){add(vault,door);add(vault,to.z);}
  }
  // Discard coincident stops and intermediate points along a straight
  // run. A follower can be given a new target midway across a portal.
  const route=[from];
  for(const pt of [...stops,to]){
    const last=route[route.length-1],prev=route[route.length-2];
    if(Math.hypot(pt.x-last.x,pt.z-last.z)<.2)continue;
    if(prev && ((pt.x===last.x&&last.x===prev.x)||(pt.z===last.z&&last.z===prev.z)))route.pop();
    route.push(pt);
  }
  if(route.at(-1)===to || Math.hypot(to.x-route.at(-1)!.x,to.z-route.at(-1)!.z)<.2)route.pop();
  // While crossing an opening the HUD continually recalculates the path.
  // Skip a short alignment turn back toward the old aisle once the new
  // one is already visible through the same doorway.
  const crossing=interchanges.some(([v,w])=>Math.abs(v-from.z)<w/2-1.4) || Math.abs(from.z-door)<1.4;
  if(Math.abs(from.z-to.z)<1.3&&(crossing||lane(from)===lane(to)))return [];
  if(crossing)while(route.length>=3 && Math.abs(route[1].z-from.z)<1.25 && Math.abs(route[2].z-from.z)<1.25)route.splice(1,1);
  return route.slice(1);
}

/** The final point is on the outdoor navigation grid above the ramp. */
export function passageExit(inside:Point,outside:Point){
  const ramps=north(inside)?frostHollowMetro:frostMetro;
  const side=outside.z>(ramps[0].z+ramps[1].z)/2?1:-1;
  const rim=ramps[side>0?0:1],foot={x:0,z:rim.z-26*side};
  return [...belowRoute(inside,foot),foot,{x:0,z:rim.z+3.5*side}];
}
export const frostPassage={between:belowRoute,exit:passageExit};
