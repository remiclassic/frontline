import type { MapDef } from './MapDef';

/** Stable addresses are shared by the field, the expedition map and the ledger.
 * Heights are standing surfaces in world coordinates, including the roof. */
export interface FrostSite {
  id:string; name:string; x:number; y:number; z:number;
  kind:'home'|'clinic'|'depot'|'lab'|'shop'|'relay'|'metro';
  tier:1|2|3;
}

export const frostHaven={x:0,y:8,z:115,r:22,name:'Lantern Yard'};
export const frostRefuge={x:-75,y:8,z:-175,r:11,name:'Bellflower House'};
export const frostEntries=[frostHaven,{x:-100,y:8,z:100,name:'West Checkpoint'},
  {x:0,y:8,z:-94,name:'North Gate'}];
// The chart, extraction timer and visible ring must agree for every exit.
export const frostExits=[
  {x:100,y:8,z:100,name:'East Convoy',
    route:{delay:10,radius:5,detail:'Call the convoy and hold the crossing. Noise draws a patrol.'}},
  {x:-100,y:8,z:-100,name:'North Beacon',
    route:{delay:16,radius:6,detail:'Signal an airlift. Loud and exposed. Grounded during whiteouts.'}},
  {x:0,y:3,z:-35,name:'Service Line',
    route:{delay:4,radius:3,detail:'Descend either ramp and follow the service tracks. Quiet exit.'}},
  {x:100,y:8,z:-250,name:'Last Bell',
    route:{delay:8,radius:5,detail:'Ring the bell for the north truck. Ashborn patrols hear the call.'}},
];
export const frostMetro=[{x:0,y:8,z:85,name:'South ramp'},{x:0,y:8,z:-85,name:'North ramp'}];
export const frostHollowMetro=[{x:0,y:8,z:-105,name:'Market ramp'},{x:0,y:8,z:-235,name:'Bell ramp'}];
export const frostRailStops=[
  {id:'rail0',name:'Platform Seven',x:9,y:3,z:12},
  {id:'rail1',name:'Hollow Station',x:9,y:3,z:-165},
];
export const frostPower={id:'rail-power',name:'Station breaker',x:-12,y:3,z:12};
export const frostUndercroft={id:'under-camp',name:'The Undercroft',x:-13,y:3,z:-165,r:7};
export const frostResearch={id:'aurora-vault',name:'Aurora Vault',x:-27,y:3,z:-75};
export const frostVaultLift=[
  {id:'vault-up',name:'Aurora Institute',x:-19,y:8,z:-82},
  {id:'vault-down',name:'Aurora Vault',x:-19,y:3,z:-82},
];
export const frostGarage={id:'mile-garage',name:'Argent Garage',x:-265,y:3,z:29};
export const frostGarageRamp={id:'ramp4',name:'Garage ramp',x:-265,y:8,z:90};
export const frostGarageLift=[
  {id:'mile-up',name:'Mile Freight',x:-259,y:8,z:18},
  {id:'mile-down',name:frostGarage.name,x:-259,y:3,z:18},
];

/** The sunken tram line is cut into the same 2.5 m height grid used for
 * character and camera collision. Above it a continuous road deck spans
 * the cut. Keep both ramp ends at exact grid intersections. */
export function frostGrade(x:number,z:number) {
  if(x< -240){
    if(x>=-280&&x<=-250&&z>=10&&z<=65)return 3;
    if(z>65&&z<90&&Math.abs(x+265)<=5)return 3+(z-65)*.2;
    return 8;
  }
  // Two side galleries continue underneath the streets while the middle
  // line climbs the original ramps. Their edges follow 2.5 m grid lines.
  if(z>=-205 && z<=55 && x>=-17.5 && x<=15 && Math.abs(x)>=7.5){
    if(x<=-12.5 && z>=-42.5 && z<=-30)return .2;
    return 3;
  }
  if(z>=-85 && z<=-62.5 && x>=-32.5 && x<=-17.5)return 3;
  const inside=z>=-95?85-Math.abs(z):65-Math.abs(z+170);
  return 8-5*Math.max(0,Math.min(1,(7.5-Math.abs(x))/2.5,inside/25));
}

// Six lots on each avenue. The last number selects the cache floor. Zero is
// ground level, the number of storeys puts the cache on the roof.
type Lot=[id:string,name:string,kind:Exclude<FrostSite['kind'],'metro'>,w:number,d:number,levels:number,floor:number];
const lots:Lot[]=[
  ['yards','Parcel Exchange','depot',28,20,1,0],
  ['bakery','Last Loaf','shop',20,18,1,0],
  ['aid','Finch Infirmary','clinic',22,20,2,0],
  ['co-op','Lantern Co-op','shop',24,18,2,0],
  ['refuge','Birch Hostel','home',18,24,3,1],
  ['repair','Tram Workshop','depot',30,24,1,0],

  ['works','Winch Works','depot',28,22,2,1],
  ['cinema','The Matinee','shop',26,20,2,0],
  ['orchard','Orchard House','home',20,22,3,2],
  ['ward','Mercy Ward','clinic',26,24,3,1],
  ['switch','Switch House','relay',18,20,2,2],
  ['dorm','Foundry Flats','home',22,22,3,0],

  ['courts','Copper Courts','home',24,24,3,2],
  ['clinic','Keel Dispensary','clinic',22,20,3,0],
  ['vault','Civic Archive','lab',28,24,2,1],
  ['arcade','The Arcade','shop',24,20,2,0],
  ['dispatch','East Dispatch','depot',30,22,2,1],
  ['signal','Signal Hall','relay',18,18,2,0],

  ['survey','Survey Bureau','lab',22,24,3,2],
  ['tower','Tower Nine','relay',20,20,3,3],
  ['aurora','Aurora Institute','lab',24,22,4,2],
  ['glass','Glass House','home',20,22,4,3],
  ['plant','Frost Turbines','depot',30,22,2,0],
  ['annex','Research Annex','lab',26,24,2,2],

  // The Hollow Streets. Low commercial blocks give way to the tenements,
  // then a last row of fortified terraces along the northern tram terminus.
  ['hs-pantry','Winter Pantry','shop',30,24,3,0],
  ['hs-tallow','Tallow Mansions','home',26,28,5,3],
  ['hs-willow','Willow Walk','home',22,26,4,1],
  ['hs-market','Glass Market','shop',26,22,4,2],
  ['hs-dye','Blue Dye Works','depot',30,20,2,1],
  ['hs-lofts','Needle Lofts','home',22,26,7,6],

  ['hs-law','Chancery Flats','home',24,26,6,4],
  ['hs-refuge',frostRefuge.name,'clinic',28,24,3,0],
  ['hs-hotel','The Hartswell','home',26,28,8,7],
  ['hs-exchange','Switchboard Hall','relay',22,22,6,3],
  ['hs-ash','Ashborn Heights','home',30,28,8,8],
  ['hs-stores','Mercer Passage','shop',28,24,3,0],

  ['hs-court','Candle Court','home',26,28,6,5],
  ['hs-bath','Mineral Baths','shop',30,22,3,0],
  ['hs-belfry','The Belfry','relay',24,22,8,8],
  ['hs-archive','Cold Archive','lab',26,28,6,5],
  ['hs-salt','Salt Exchange','depot',26,24,4,2],
  ['hs-scope','Observatory Row','home',20,26,4,3],
];
const mile:[number,number,...Lot][]=[
  [-222,75,'fm-outfit','The Winter Arcade','shop',26,24,4,0],
  [-222,25,'fm-mall','Argent Department Store','shop',30,28,4,2],
  [-222,-25,'fm-exchange','Crown Exchange','relay',26,24,9,8],
  [-222,-75,'fm-suites','Opaline Suites','home',24,26,9,7],
  [-265,25,'fm-parcel','Mile Freight','depot',26,24,4,1],
  [-265,-25,'fm-trust','Gilt Trust','lab',26,24,9,9],
];
export const frostBuildings=lots.map(([id,name,kind,w,d,levels,floor],i)=>{
  const x=i%6*50-125,z=75-Math.floor(i/6)*50;
  const tier:FrostSite['tier']=z>50?1:z< -50?3:2;
  return {id,name,kind,w,d,levels,floor,x,z,tier};
}).concat(mile.map(([x,z,id,name,kind,w,d,levels,floor])=>({
  id,name,kind,w,d,levels,floor,x,z,tier:3 as const
})));

/** Eastbound roof walks align with the south landing, away from the stair
 * cut. The north/south links turn two chains into alternate street routes. */
export const frostLanding=5.7;
export const frostBridges=[
  ['yards','bakery'],['aid','co-op'],['works','cinema'],['orchard','ward'],
  ['courts','clinic'],['vault','arcade'],['dispatch','signal'],['survey','tower'],['aurora','glass'],['plant','annex'],
  ['tower','clinic'],['plant','dispatch'],['dispatch','switch'],
  ['hs-pantry','survey'],['hs-willow','aurora'],['hs-market','glass'],['hs-dye','plant'],
  ['hs-court','hs-law'],['hs-bath','hs-refuge'],['hs-belfry','hs-hotel'],['hs-archive','hs-exchange'],
  ['hs-salt','hs-scope'],
  ['fm-mall','fm-outfit'],['fm-suites','fm-exchange'],
  ['fm-parcel','fm-mall'],['fm-trust','fm-exchange'],
].map(([first,last])=>{
  const a=frostBuildings.find(b=>b.id===first)!,b=frostBuildings.find(b=>b.id===last)!;
  const across=a.z===b.z;
  const x=across?(a.x+a.w/2+b.x-b.w/2)/2:a.x;
  const z=across?a.z+frostLanding:(a.z+a.d/2+b.z-b.d/2)/2;
  const w=across?b.x-a.x-(a.w+b.w)/2:3.5,d=across?3.5:b.z-a.z-(a.d+b.d)/2;
  return {a,b,x,z,w,d,across};
});

/** The old cooperative covered walkways still link apartments below the
 * roofline. Floor zero is always the street. North lot first. */
const skywalks:[string,string,number][]=[
  ['hs-refuge','hs-tallow',1],['hs-hotel','hs-willow',2],
  ['hs-exchange','hs-market',2],['hs-ash','hs-dye',1],
  ['hs-salt','hs-ash',3],['hs-scope','hs-stores',2],
  ['fm-exchange','fm-mall',3],['fm-trust','fm-parcel',2],
];
export const frostWalks=skywalks.map(([first,last,floor])=>{
  const a=frostBuildings.find(b=>b.id===first)!,b=frostBuildings.find(b=>b.id===last)!;
  const lo=a.z+a.d/2,hi=b.z-b.d/2;
  return {a,b,x:a.x,y:8+4*floor,z:(hi+lo)/2,w:4,d:hi-lo,floor};
});

const supplies=frostBuildings.map(({id,name,kind,x,z,floor,tier})=>({id,name,kind,x,y:8+floor*4,z,tier}));
export const frostSites:FrostSite[]=[
  ...supplies.filter(b=>b.z>=-100&&b.x>=-184),
  {id:'tram',name:'Platform Seven',kind:'metro',x:0,y:3,z:23,tier:2},
  {id:'substation',name:'Flood Control',kind:'metro',x:0,y:3,z:-47,tier:3},
  ...supplies.filter(b=>b.z< -100),
  {id:'hs-platform',name:'Hollow Station',kind:'metro',x:0,y:3,z:-150,tier:3},
  {id:'hs-pump',name:'Ashwater Pump',kind:'metro',x:0,y:3,z:-201,tier:3},
  ...supplies.filter(b=>b.x< -184),
];

export const FROSTFALL:MapDef={
  id:'frostfall',name:'Frostfall',size:600,biome:'Frostfall',season:'Winter',
  description:'Leave Lantern Yard for the Outer Barricades, visit the tenements of Hollow Streets or follow the viaduct west to The Frozen Mile.',
  terrain:{seed:6314,base:8,amp:0,freq:.01,detail:0,border:0,siteMin:8,siteMax:8},
  hq:[{x:0,z:115},{x:50,z:-100}],
  objectives:[
    {id:'A',name:'West Checkpoint',x:-100,z:100,r:10},
    {id:'B',name:'Lantern Yard',x:0,z:115,r:22},
    {id:'C',name:'Station Square',x:0,z:0,r:12},
    {id:'D',name:'North Beacon',x:-100,z:-100,r:10},
    {id:'E',name:'East Convoy',x:100,z:100,r:10},
  ], koth:2,
  roads:[
    ...[-150,-100,-50,0,50,100,150].map(x=>[[x,-265],[x,135]]),
    ...[-250,-200,-150,-100,-50,0,50,100].map(z=>[[z>=-100?-280:-170,z],[170,z]]),
    ...[-200,-244].map(x=>[[x,-109],[x,109]]),
  ],
  trenches:[],fields:[],props:[],vehicles:[],
  vegetation:{treeA:'snowpine',treeB:'dead',forest:1,lone:0,bushes:0,grass:0,rocks:0,tint:[1,1,1],hay:false},
  buildings:{walls:[0x8ca5ac],roofs:[0xe6f2fc],flatRoofs:true},
  palette:{grassA:0xaec6d2,grassB:0xe4eff6,dry:0xcad7dd,forest:0x849cae,dirt:0x586d7d,dirtDark:0x30465c,
    wet:0x688699,hq:0x889eaf,rock:0x445565,rockHi:0x97aabe},
  water:{color:0x315263,opacity:.9},
  lighting:{sun:0xffddb2,sky:0xcddeff,fog:1.28,exposure:.94,snow:.16},
  weather:{allowed:['clear','overcast','fog','rain'],default:'overcast',time:'morning',precip:'snow'},
  audio:{ambience:'wind'},modes:[],
};
