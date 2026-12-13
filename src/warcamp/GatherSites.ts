import type { Source } from '../core/Economy';

// x,z are walkable approach points. The resource stands just ahead. Bridge
// travel uses the deck height because the riverbed is several metres below.
function pair(source:Source,name:string,directions:string,verb:string,spots:[number,number,number][]) {
  return spots.map(([x,z,yaw],i)=>{
    const reach=source==='fish'?1.73:source==='herb'?1.65:2.1;
    return {source,name,directions,verb,x,z,yaw,key:source+(i+1),
      cx:x-reach*Math.sin(yaw),cz:z-reach*Math.cos(yaw),deck:source==='fish'?2.15:undefined};
  });
}
const west=Math.PI/2;
export const GATHER_SITES=[
  ...pair('wood','Mill Grove','Through the west gate, south of the training grounds','Cut timber',[[-36,7,west],[-36,13,west]]),
  ...pair('ore','Copper Cut','Between the infirmary and the west wall','Mine ore',[[-25,-16,west],[-25,-23,west]]),
  ...pair('herb','Sorrel’s Garden','West of the main avenue, near the tailor','Pick herbs',[[-6.4,14.3,west],[-6.4,18.7,west]]),
  ...pair('fish','East Bridge','Follow the north road past the motor pool','Haul fish trap',[[112.9,-40,0],[122.2,-40,Math.PI]]),
  ...pair('scrap','Breaker’s Yard','Beyond the east gate, beside the motor pool','Salvage parts',[[36.5,-6,west],[36.5,4.5,west]]),
];
export type GatherSite = typeof GATHER_SITES[number];
export const gatherSite=(key:string)=>GATHER_SITES.find(p=>p.key===key);
export function gatheringAt(x:number,z:number){
  let nearby:GatherSite|undefined,limit=2.78**2;
  for(const p of GATHER_SITES){
    const d=(x-p.cx)**2+(z-p.cz)**2;
    if(d<limit){nearby=p;limit=d;}
  }
  return nearby;
}
