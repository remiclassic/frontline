import { angleDiff, smoothstep, yawTo } from '../core/math';
import type { CharacterId } from '../render/creatures/Fox';
import type { FrostEvent } from './FrostCity';
import { frostSurvivors, type FrostSurvivor } from './FrostSurvivors';

type Position={x:number;y:number;z:number};
type District='outer'|'hollow'|'mile';
export type FrostContact=Position&{id:string;name:string;role:string;detail:string;district:District};

/** Street addresses, separate from patrols, rescued townsfolk and merchants.
 * Contacts stay at their jobs even while the passing customers change shift. */
export const frostContacts:readonly FrostContact[]=[
  {id:'pippa',name:'Pippa',role:'Cook',district:'outer',x:-13.5,y:8,z:111.9,
    detail:'I count bowls at sundown. If I ever run short, there’s a flour bin at the Last Loaf, west of Finch.'},
  {id:'moss',name:'Moss',role:'Orderly',district:'outer',x:-28,y:8,z:88,
    detail:'We still leave a light on in Finch Infirmary. Look for the red cross above the roofs when the streets fill with fog.'},
  {id:'orin',name:'Orin',role:'Platform clerk',district:'outer',x:7,y:3,z:15,
    detail:'Platform Seven used to have six neighbours. These days our last line runs north to Hollow Station.'},
  {id:'nia',name:'Nia',role:'Herbalist',district:'hollow',x:46.6,y:8,z:-128,
    detail:'I send dry leaves to Bellflower House. The white lanterns west of the tracks mark the way in.'},
  {id:'vale',name:'Vale',role:'Bell ringer',district:'hollow',x:96,y:8,z:-254,
    detail:'The clock stopped at five to ten. The north truck still comes when you signal under the tower.'},
  {id:'lotte',name:'Lotte',role:'Volunteer',district:'hollow',x:-78,y:8,z:-160,
    detail:'There are warm beds in Bellflower House. Leave your wet boots by the door and I’ll find a blanket.'},
  {id:'abe',name:'Abe',role:'Porter',district:'mile',x:-203.8,y:8,z:70,
    detail:'I keep the Winter Arcade shutters oiled. The signs are hard to read in snow, so follow the brass lamps.'},
  {id:'sylvie',name:'Sylvie',role:'Appraiser',district:'mile',x:-240,y:8,z:-28,
    detail:'The clerks at Crown Exchange could see the whole Mile from up there. Now someone else keeps watch.'},
  {id:'ivo',name:'Ivo',role:'Archivist',district:'mile',x:-256,y:8,z:-75,
    detail:'That winged memorial was our meeting place. If you get separated, look for the blue globe west of the shops.'},
];

export function nearbyContact(p:Position,range=2.35):FrostContact|undefined{
  let best:FrostContact|undefined,limit=range*range;
  for(const q of frostContacts){
    if(Math.abs(p.y-q.y)>.95)continue;
    const d=(p.x-q.x)**2+(p.z-q.z)**2;
    if(d<=limit){best=q;limit=d;}
  }
  return best;
}

export type Occupation='cook'|'porter'|'vendor'|'medic'|'patient'|'traveller'|'reader'|'guide'|'visitor'|'bundle'|'radio';
export type FrostCitizen=Position&{
  id:string;species:CharacterId;district:District;job:Occupation;yaw:number;
  to?:{x:number;z:number};phase:number;coat:number;size:number;contact?:FrostContact;survivor?:FrostSurvivor;
};
const N=0,E=-Math.PI/2,S=Math.PI,W=Math.PI/2;
const furs:CharacterId[]=['rabbit','otter','stag','squirrel','badger','owl','fox','beaver'];
const dyes=[0x803237,0x286769,0x3e557b,0x974d2e,0xa17a3b,0x54476c,0x6a783f,0x724234];

/** Each route is a surveyed straight run between stops. Leave the centre
 * of the road, doors, hatches and the boarding strip open. No soldier,
 * collision or navigation slots are consumed by the street population. */
function population(){
  const people:FrostCitizen[]=[];
  let district:District='outer';
  function add(job:Occupation,x:number,z:number,yaw:number,y=8,to?:{x:number;z:number},contact?:FrostContact){
    const i=people.length,phase=((i+1)*.61803398875)%1;
    const species=furs[(i*5+Math.floor(i/8)*3)%8];
    const coat=job==='medic'?0xd8cba4:job==='patient'?0x80949a:dyes[(i*3+Math.floor(i/5))%8];
    people.push({job,x,y,z,yaw,to,contact,district:contact?.district??district,species,phase,coat,
      size:.91+.146*phase,id:contact?.id??'local-'+i});
  }
  function walk(job:Occupation,x:number,z:number,u:number,v:number,y=8){
    add(job,x,z,yawTo(u-x,v-z),y,{x:u,z:v});
  }
  const roles:Occupation[]=['cook','medic','reader','vendor','guide','medic','porter','reader','guide'];
  const facing=[N,S,W,E,S,S,E,W,E];
  frostContacts.forEach((q,i)=>add(roles[i],q.x,q.z,facing[i],q.y,undefined,q));

  // Lantern Yard. Kitchen queue, dispensary, tailors and mechanics, people
  // warming their paws at both barrels, meals at the common table.
  add('visitor',-12.33,111.49,S);add('traveller',-11.37,111.64,S);
  add('medic',13.29,114.27,N);add('patient',12.58,111.78,S);add('reader',14.01,111.57,S);
  add('visitor',-8.07,116.79,W);add('porter',8.11,119.5,E);
  add('visitor',-6.22,108.89,E);add('guide',-4.34,109.62,N);
  add('visitor',5.84,109.34,N-.57);add('traveller',4.23,106.81,S+.46);
  add('reader',5.51,125.03,S);add('visitor',6.72,128.98,N);
  add('visitor',-5.8,125.64,S);add('traveller',-3.01,125.51,S);
  walk('porter',-6.89,111.04,-6.89,124.68);
  walk('traveller',6.58,110.35,6.58,124.89);
  walk('guide',-5.7,122.75,5.35,122.75);
  walk('porter',-3.61,110.91,-3.61,115.73);
  // Wearied patients, an attendant reading rounds, bakery customers,
  // supplies en route to the east road and the old Mercy newsstand.
  add('patient',-27,87.3,W);add('patient',-23.65,78.7,W);
  add('medic',-26.36,78.36,E);add('patient',-26.35,71.6,E,12);
  walk('medic',-23.79,70,-23.79,80,12);
  add('vendor',-77.7,86.94,E);add('visitor',-76.28,87.07,W);
  walk('porter',-72,96.5,-28,96.5);walk('traveller',-68,102.52,-20,102.52);
  walk('traveller',-52.29,89,-52.29,55);walk('guide',-47.52,39,-47.52,6);
  walk('porter',52.8,87,52.8,60);walk('traveller',18,52.41,46,52.41);
  walk('traveller',102.58,68,102.58,95);walk('reader',-103.2,66,-103.2,94);
  add('reader',-13.21,54.31,S);add('vendor',-14.52,57.34,N);
  walk('traveller',-41,47.62,-17,47.62);walk('porter',17,-2.67,43,-2.67);
  // Commuters stay behind the platform edge. The train is on the east.
  add('traveller',9.76,8.17,E,3);add('reader',9.76,9.63,E,3);
  add('porter',9.49,17.82,E,3);walk('guide',8.41,7,8.41,18,3);
  walk('traveller',-8.58,19,-8.58,6,3);

  district='hollow';
  // Six street market counters, alternating customers and vendors. Each
  // side of the avenue has its own lane of passing shoppers.
  for(const [x,z] of [[45,-136],[45,-128],[45,-117],[55,-134],[55,-125],[55,-116]]){
    const west=x<50,sign=west?1:-1;
    add(z===-128||z===-116?'cook':'vendor',x-sign*1.45,z+.31,west?E:W);
    if(z!==-128)add(z%2?'reader':'visitor',x+sign*1.55,z-.44,west?W:E);
    if(z%3!==0)add('traveller',x+sign*1.59,z+1.23,west?W:E);
  }
  walk('porter',47.57,-139,47.57,-114);walk('traveller',52.46,-112,52.46,-139);
  walk('visitor',41.32,-115,41.32,-136);walk('traveller',58.68,-115,58.68,-137);
  add('guide',42.23,-111.28,W);add('reader',40.95,-111.37,E);
  add('patient',-76.34,-160.21,W);add('medic',-76.33,-171.74,E);
  add('patient',-73.59,-171.45,W);walk('visitor',-73.78,-177,-73.78,-182);
  walk('porter',-92,-152.35,-63,-152.35);walk('traveller',-61,-147.71,-33,-147.71);
  add('visitor',-97.5,-170.3,E);add('reader',96.4,-255.47,S);
  walk('guide',-102.5,-193,-102.5,-211);walk('traveller',97.28,-242.91,97.28,-217);
  walk('porter',79,-252.38,107,-252.38);walk('traveller',131,-247.4,105,-247.4);
  add('reader',85.47,-261.05,N);add('porter',87.62,-260.96,N);
  add('visitor',9.68,-168.66,E,3);add('traveller',9.72,-167.07,E,3);
  add('reader',9.7,-159.53,E,3);walk('guide',8.43,-171,8.43,-158,3);
  walk('porter',-8.56,-171,-8.56,-158,3);

  district='mile';
  // Porters shuttle between the department store, arcade and service
  // ramp. Memorial visitors remain outside the old rotunda's plinth.
  add('traveller',-202.36,70.05,W);add('reader',-224.15,89.18,E);
  add('visitor',-219.64,89.2,W);add('vendor',-219.4,41.21,E);
  add('traveller',-217.86,41.29,W);add('porter',-239.59,9.05,W);
  add('reader',-241.54,-27.14,E);add('visitor',-257.49,-78.37,W);
  add('visitor',-267.84,-67.92,N);add('reader',-266.56,-67.54,N);
  add('guide',-267.09,27.78,S,3);add('porter',-266.87,30.31,N,3);
  walk('porter',-205.15,58,-205.15,92);walk('traveller',-197.39,89,-197.39,54);
  walk('traveller',-202.49,42,-202.49,9);walk('reader',-197.35,5,-197.35,41);
  walk('porter',-220,52.57,-249,52.57);walk('guide',-215,47.29,-193,47.29);
  walk('traveller',-241.37,42,-241.37,4);walk('porter',-246.74,59,-246.74,92);
  walk('porter',-246.39,-4,-246.39,-41);walk('traveller',-241.69,-7,-241.69,-25);
  walk('traveller',-202.54,-9,-202.54,-45);walk('guide',-197.29,-72,-197.29,-51);
  walk('traveller',-246.49,-58,-246.49,-94);
  walk('porter',-212,-47.42,-241,-47.42);walk('visitor',-271,-52.44,-252,-52.44);
  walk('porter',-262.62,56,-262.62,17,3);
  district='hollow';
  // Pilgrims carry lamps along the south approach to Bellflower. Two
  // groups queue for the market rather than cutting across the counters.
  add('guide',-87.21,-153.95,E);add('patient',-85.93,-154.09,W);
  add('visitor',-69.19,-154.86,E);add('medic',-67.84,-154.73,W);
  walk('guide',-97,-145.7,-71,-145.7);
  walk('traveller',-96,-155.7,-83,-155.7);
  walk('guide',48.64,-113.1,48.64,-139);
  walk('traveller',51.36,-141,51.36,-111.56);
  // The indoor cast is appended to keep street schedules stable. These
  // figures use the same address for their dialogue, task and animation.
  for(const survivor of frostSurvivors){
    const {job,x,y,z,id,district,stance}=survivor;
    const key=Array.from(id).reduce((v,c)=>(v*37+c.charCodeAt(0))>>>0,0);
    const phase=(key%929)/929;
    const yaw=survivor.yaw+(phase-.5)*.73;
    const species=furs[(key>>>3)%8];
    const coat=job==='medic'?0xcbc2a1:job==='radio'?0x2c6063:dyes[(key>>>1)%8];
    people.push({job,x,y,z,yaw,survivor,district,species,phase,coat,id,
      size:(stance==='crouch'?.88:.938)+phase*.15});
  }
  return people;
}
export const frostCitizens:readonly FrostCitizen[]=population();

export type CrowdEvent=Pick<FrostEvent,'kind'|'x'|'y'|'z'>;
export type CrowdPose=Position & {yaw:number;distance:number;pace:number;attention:number;
  huddle:number;lookUp:number;breakTime:boolean;alarm:number;flight?:'running'|'hiding'|'returning'};

/** Five-minute shifts match the guard rotation. Trips end in time to take a
 * break at the original stop, then restart without a position discontinuity.
 * Everything derives from saved city time, with no timers or mutable RNG. */
export function crowdPose(who:FrostCitizen,clock:number,event?:CrowdEvent,player?:Position,alarm=0):CrowdPose{
  let {x,y,z,yaw}=who;
  const {phase,to}=who,shift=(clock+phase*49)%300,end=238+phase*34;
  let distance=0,pace=0;
  if(to&&shift<end){
    const dx=to.x-x,dz=to.z-z,length=Math.hypot(dx,dz);
    // Hurry across exposed ground, then listen under cover before moving.
    const travel=length/(1.43+.29*phase)+.45;
    const laps=Math.max(1,Math.floor(end/(travel+6.2)/2)),leg=end/(2*laps);
    const trip=Math.floor(shift/leg),u=shift-trip*leg;
    const edge=Math.max(0,Math.min(u,travel-u)),speed=length/(travel-.45);
    const start=edge<.45?.5*speed*edge*edge/.45:speed*(edge-.225);
    const arc=u<travel/2?start:length-start;
    const k=(trip%2?length-arc:arc)/length;
    x+=dx*k;z+=dz*k;distance=length*trip+arc;
    pace=Math.min(1,edge/.45);
    yaw+=Math.PI*(trip%2+smoothstep(travel,travel+.88,u));
  }
  const nearby=player&&Math.abs(player.y-y)<1.35?Math.hypot(x-player.x,z-player.z):Infinity;
  // Give a stationary player room in a footpath without diverting the
  // whole route. Offset across the path and merge back over two metres.
  if(player&&to&&pace>0&&nearby<2.35){
    const dx=to.x-who.x,dz=to.z-who.z,len=Math.hypot(dx,dz);
    const nx=dz/len,nz=-dx/len;
    const gap=(x-player.x)*nx+(z-player.z)*nz;
    const aside=(gap<0?-1:1)*Math.max(0,.79-Math.abs(gap))*(1-smoothstep(.52,2.35,nearby))*pace;
    x+=nx*aside;z+=nz*aside;
  }
  const attention=(1-smoothstep(1.55,who.contact?4.8:who.survivor?4:3,nearby))*(1-pace);
  if(player&&attention)yaw+=angleDiff(yaw,yawTo(player.x-x,player.z-z))*attention;
  const outdoor=y>=8&&!who.survivor;
  const storm=outdoor&&(event?.kind==='rain'||event?.kind==='blizzard');
  const danger=event&&(event.kind==='fire'||event.kind==='turf')&&Math.abs(event.y-y)<2&&Math.hypot(event.x-x,event.z-z)<32;
  if(danger&&event)yaw+=angleDiff(yaw,yawTo(x-event.x,z-event.z))*(1-pace)*(1-attention);
  const train=event?.kind==='train'&&y<6;
  const vigil=event?.kind==='vigil'&&who.district==='hollow'&&x<0&&Math.abs(z+150)<25;
  const lookUp=outdoor&&event?.kind==='aurora'?(1-pace)*(.7+.3*Math.sin(clock*.86+phase*8)):vigil?-.65:0;
  const urgent=event&&(event.kind==='kitchen'||event.kind==='clinic'||event.kind==='dispatch'||
    event.kind==='salvage'||event.kind==='pumps')&&Math.hypot(x-event.x,z-event.z)<40&&Math.abs(y-event.y)<2;
  if(event&&(train||urgent||vigil)&&!who.survivor){
    const direction=train?W:yawTo(event.x-x,event.z-z);
    yaw+=angleDiff(yaw,direction)*(1-pace)*(1-attention);
  }
  const huddle=danger?1:storm?.79:event?.kind==='blackout'?.38:who.job==='patient'?.51:0;
  return {x,y,z,yaw,distance,pace,huddle,attention,lookUp,breakTime:shift>=end,alarm:danger?1:alarm};
}
