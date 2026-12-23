import { site } from './Places';
import type {PubView} from './TavernStage';

export interface SocialStation {
  x:number;
  z:number;
  range:number;
  label:string;
  route:'stakes'|'pub';
  view:PubView|'talk';
}

export function closestStation(stations:readonly SocialStation[],x:number,z:number){
  let best:SocialStation|undefined, distance=Infinity;
  for(const station of stations){
    const d=Math.hypot(x-station.x,z-station.z);
    if(d<=station.range&&d<distance){distance=d;best=station;}
  }
  return best;
}

// Interaction points are on the aisle side of the benches, in building space.
export const acornStations:SocialStation[]=[
  {x:-1.38,z:-4.72,range:1.28,label:'Five-card draw',route:'stakes',view:'poker'},
  {x:-1.38,z:-3.28,range:1.25,label:'Blackjack',route:'stakes',view:'blackjack'},
  {x:1.38,z:-3.8,range:1.58,label:'Dice · Pig & Whistle',route:'stakes',view:'dice'},
  {x:2.68,z:-1.48,range:1.49,label:'Piano · Forte',route:'pub',view:'piano'},
  {x:-1.32,z:-5.99,range:1.84,label:'Oak · Beer & banter',route:'pub',view:'bar'},
  {x:-1.12,z:-1.68,range:1.03,label:'Spar with Biscuit',route:'pub',view:'brawl'},
  {x:-2.81,z:-5.84,range:1.1,label:'Talk to Pip',route:'pub',view:'talk'},
  {x:2.6,z:-5.65,range:1.13,label:'Hearth · House activities',route:'pub',view:'home'},
];

export function acornStation(x:number,z:number){
  const p=site('tavern');
  if(x<p.x+.78||x>p.x+6.5)return;
  return closestStation(acornStations,z-p.z,p.x-x);
}
