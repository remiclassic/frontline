import type { FrostEvent,FrostFaction } from './FrostCity';

/** The radio, the map and the physical props share these standing points.
 * A delivery is carried separately from the eight loot slots. Its two
 * possible recipients compete for a single dispatch and a single payout. */
export type LocalKind='kitchen'|'clinic'|'vigil'|'pumps'|'dispatch'|'salvage';
export type District='Outer Barricades'|'Hollow Streets'|'Frozen Mile';
export type EventProp='kettle'|'parcel'|'dynamo'|'lantern'|'pump'|'truck'|'medical';
export type EventStop={
  x:number;y:number;z:number;site:string;action:string;detail:string;prop:EventProp;
  wait?:number;faction?:FrostFaction;
};
export type LocalCall={
  kind:LocalKind;district:District;name:string;duration:number;
  faction:FrostFaction;opponent:FrostFaction;stops:EventStop[];other?:EventStop;
  outcome:string;
};
export type EventEffect={kind:LocalKind;until:number;alternate:boolean;lost:boolean};
export const localCalls:LocalCall[]=[
  {kind:'kitchen',district:'Outer Barricades',name:'The last hot pot',duration:125,
    faction:'free',opponent:'ashborn',outcome:'Hot soup · Stay warm for two minutes',
    stops:[
      {x:-50,y:8,z:50,prop:'kettle',site:'Kitchen cart',action:'Carry the soup',
        detail:'Pippa saved one pot. Take it to the Finch volunteers or the Lantern Yard night shift.'},
      {x:-50,y:8,z:81,prop:'medical',site:'Finch volunteers',action:'Feed the Finch volunteers',faction:'white',
        detail:'Choose one handoff. Finch helps the White Lanterns. The Yard helps the Free Survivors.'},
    ],other:{x:0,y:8,z:98,prop:'kettle',site:'Yard night shift',action:'Feed the night shift',faction:'free',
      detail:'Bring the soup to the night shift outside Lantern Yard.'}},
  {kind:'clinic',district:'Outer Barricades',name:'Finch on reserve',duration:95,
    faction:'white',opponent:'hollow',outcome:'First aid · The field clinic heals nearby travellers',
    stops:[
      {x:-25,y:8,z:50,prop:'dynamo',site:'Finch Street generator',action:'Prime the clinic dynamo',
        detail:'The field clinic needs a steady current. Start its generator and stay within six metres.'},
      {x:-25,y:8,z:50,prop:'dynamo',site:'Finch Street generator',action:'Connect the clinic',wait:7,
        detail:'Stay within six metres for seven seconds, then connect the clinic. Leaving resets the charge.'},
    ]},
  {kind:'vigil',district:'Hollow Streets',name:'Candles for Bellflower',duration:135,
    faction:'white',opponent:'ashborn',outcome:'Lantern vigil · Softer footsteps for two minutes',
    stops:[
      {x:-50,y:8,z:-150,prop:'lantern',site:'East lantern',action:'Light the first lantern',
        detail:'Light three memorial lanterns along the street outside Bellflower House.'},
      {x:-75,y:8,z:-150,prop:'lantern',site:'Middle lantern',action:'Light the second lantern',
        detail:'Follow the lanterns west past Bellflower House.'},
      {x:-100,y:8,z:-150,prop:'lantern',site:'West lantern',action:'Light the last lantern',
        detail:'Finish the vigil at the western junction.'},
    ]},
  {kind:'pumps',district:'Hollow Streets',name:'Thaw the mains',duration:115,
    faction:'rail',opponent:'hollow',outcome:'Steam vents · Warm up beside the repaired pumps',
    stops:[
      {x:50,y:8,z:-150,prop:'pump',site:'Market valve',action:'Open the intake',
        detail:'Two frozen valves feed the tenements. Open the market intake and vent the pressure north of it.'},
      {x:50,y:8,z:-185,prop:'pump',site:'North valve',action:'Bleed the line',
        detail:'The second valve is on the avenue north of Glass Market.'},
      {x:50,y:8,z:-185,prop:'pump',site:'North valve',action:'Restart the pumps',wait:5,
        detail:'Stay within six metres for five seconds, then restart the pumps. Leaving resets the pressure.'},
    ]},
  {kind:'dispatch',district:'Frozen Mile',name:'One crate, two claims',duration:135,
    faction:'archive',opponent:'ashborn',outcome:'Courier pass · A two-minute truce at a distance',
    stops:[
      {x:-244,y:8,z:50,prop:'parcel',site:'Department store loading bay',action:'Collect the sealed crate',
        detail:'A single crate survived the freeze. The Archivists and Railway Union both need it.'},
      {x:-244,y:8,z:0,prop:'parcel',site:'Crown Exchange',action:'Deliver to the Archivists',faction:'archive',
        detail:'Choose one recipient. Go north to the Archivists or east to the Railway Union.'},
    ],other:{x:-200,y:8,z:50,prop:'truck',site:'Viaduct transfer',action:'Deliver to the Railway Union',
      faction:'rail',detail:'Take the crate to the union at the viaduct.'}},
  {kind:'salvage',district:'Frozen Mile',name:'The stranded hauler',duration:135,
    faction:'rail',opponent:'ashborn',outcome:'Mobile depot · Free resupply beside the hauler',
    stops:[
      {x:-200,y:8,z:-50,prop:'parcel',site:'East loading bay',action:'Collect the spare drive belt',
        detail:'Bring a drive belt from the east loading bay to a stalled hauler near Opaline Suites.'},
      {x:-244,y:8,z:-50,prop:'truck',site:'Stranded hauler',action:'Fit the drive belt',
        detail:'Head west to the stranded freight truck near Opaline Suites.'},
      {x:-244,y:8,z:-50,prop:'truck',site:'Stranded hauler',action:'Start the engine',wait:6,
        detail:'Stay within six metres for six seconds while the engine warms up. Then turn the key.'},
    ]},
];
export const callFor=(kind:unknown)=>localCalls.find(q=>q.kind===kind);
const district=(p:{x:number;z:number}):District=>p.x< -184?'Frozen Mile':p.z< -100?'Hollow Streets':'Outer Barricades';

/** Prefer local problems, then the closest unanswered neighbourhood.
 * Vary which call wins a tie by run and cycle, independently of combat RNG. */
export function chooseCall(p:{x:number;z:number},recent:LocalKind[],run:number,serial:number){
  const candidates=localCalls.filter(q=>!recent.includes(q.kind));
  const local=candidates.filter(q=>q.district===district(p));
  const distance=(q:LocalCall)=>Math.hypot(q.stops[0].x-p.x,q.stops[0].z-p.z);
  return local.length?local[(run+Math.floor(serial/2))%local.length]:
    candidates.sort((a,b)=>distance(a)-distance(b))[0]??localCalls[0];
}
export function callAt(q:LocalCall,phase:number,id:string,until:number,alternate=false):FrostEvent{
  const final=phase===q.stops.length-1,stop=alternate&&final&&q.other?q.other:q.stops[phase];
  const alt=final&&!alternate?q.other:undefined;
  return {...stop,kind:q.kind,phase,id,until,duration:q.duration,district:q.district,
    name:q.name+' · '+(phase+1)+'/'+q.stops.length,
    faction:stop.faction??q.faction,opponent:q.opponent,
    alternative:alt&&{...alt,id:id+'-alt',name:alt.site}};
}
export function effectSite(f:EventEffect){
  const q=callFor(f.kind)!;
  return f.alternate&&q.other?q.other:q.stops[q.stops.length-1];
}
