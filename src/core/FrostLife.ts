import {frostBuildings,frostHaven,frostPower,frostResearch,frostGarage} from '../world/Frostfall';
import {frostMerchants,frostFixtures} from '../world/FrostfallAddresses';
import {validPolitics,type FrostPolitics} from '../sim/FrostCity';
import type {FrostItem,FrostPos,FrostRun,FrostState} from './FrostfallSave';

export const projects=[
  {id:'heat',name:'District heating',cost:4,text:'Hot pipes warm both neighborhoods. Slow outdoor cold by 20%.'},
  {id:'market',name:'Cloth exchange',cost:5,text:'Open the winter collection and reduce merchant prices.'},
  {id:'hall',name:'Community hall',cost:6,text:'A permanent place for evacuees. New arrivals bring extra supplies.'},
  {id:'power',name:'Emergency grid',cost:9,text:'Keep power on throughout Frostfall, even during outages.'},
];
export const furnishings=[
  {id:'rug',name:'Loomed rug',cost:1,text:'A strip of red carpet from the Matinee.'},
  {id:'lamp',name:'Reading lamp',cost:2,text:'Battery light for the long nights.'},
  {id:'bed',name:'Iron bed',cost:2,text:'Rest at home to fully recover and warm up.'},
  {id:'stove',name:'Tile stove',cost:4,text:'Make this room a protected shelter with supplies.'},
  {id:'gallery',name:'Curio cabinet',cost:3,text:'Display the collection found in drawers.'},
  {id:'cat',name:'Adopt Pip',cost:3,text:'The striped stray sleeping by the tailor’s fire.'},
  {id:'guest',name:'Invite a resident',cost:2,text:'A rescued neighbor can come to stay.'},
];
export const goods=[
  {id:'coat',vendor:'mara',price:38,name:'Quilted coat',text:'35% less cold outdoors.'},
  {id:'boots',vendor:'mara',price:62,name:'Shearling boots',text:'An extra 20% cold resistance. Requires the cloth exchange.'},
  {id:'frame',vendor:'kit',price:45,name:'Porter frame',text:'Carry 8 kg more at full pace.'},
  {id:'lamp',vendor:'kit',price:30,name:'Lamp reflector',text:'Double your lantern’s range.'},
  {id:'stock',vendor:'kit',price:18,name:'Building supplies',text:'Two supplies for a repair or a project.'},
  {id:'stew',vendor:'roe',price:8,name:'Mushroom stew',text:'A hot meal reduces cold for five minutes.'},
];
export const residents=['Wren','Clem','Morgan','Fern','Bram','Juniper','Flint','Penny','Otis','Hazel','Rowan','Sol'];
export const keepsakes=[
  'A blue glass songbird','A gilded tram ticket','A chipped teacup','A woolen fox','A brass observatory key',
  'An old town snow globe','A pressed bellflower','A hand-painted tea tin','A wind-up train','A tiny lighthouse',
  'A porcelain stag','A blue enamel house number',
];
export const names:Record<string,string>={
  mara:'Mara · Tailor',kit:'Kit · Mechanic',roe:'Roe · The Stove tavern',board:'Community noticeboard',
};
export const cases=[
  {id:'dispatch',name:'Missing persons',clue:'Search the police files at East Dispatch.',note:'Officer Linn kept an old class photograph in the evidence book. Every face is numbered except one.'},
  {id:'ward',name:'The empty desk',clue:'Check the school roll at Mercy Ward.',note:'Seat 14 belonged to the projectionist’s daughter. The children left a reel behind the screen.'},
  {id:'cinema',name:'A winter premiere',clue:'Search the projectionist’s desk at The Matinee.',note:'The newsreel shows the school bus turning into The Hartswell. A room key hangs in the projector booth.'},
  {id:'hs-hotel',name:'Room 801',clue:'Check the hotel register at The Hartswell.',note:'The desk clerk copied a safe deposit number in the margin. The bank requires the roll and the reel.'},
  {id:'vault',name:'The deposit box',clue:'Take the evidence to the bank inside Civic Archive.',note:'The children left by rail under Aurora Institute. A torn map marks a lab west of the service hall.'},
  {id:'aurora-vault',name:'Below the archive',clue:'Follow the service hall west or use the Institute lift. Read the buried transmitter.',note:'The children survived. Their first broadcast is still on the wire. The last voice is asking you to turn the lamps on at home.'},
];
export type Apartment={id:string;floor:number;decor:string[]};
export interface FrostLife{
  supplies:number;yard:string[];owned:string[];grid:string[];found:string[];
  residents:number;cases:number;rail:boolean;home?:Apartment;politics?:FrostPolitics;manifest?:boolean;
}
export interface FieldLife{
  drawers:string[];events:string[];lamp:boolean;meal:number;rested:string[];
  favor?:string;delivered?:boolean;camp?:{id:string;floor:number};
}
export const newLife=():FrostLife=>({supplies:3,yard:[],owned:[],grid:[],found:[],residents:0,cases:0,rail:false});
export const newField=():FieldLife=>({drawers:[],events:[],lamp:false,meal:0,rested:[]});
const validInt=(n:number,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const setOf=(a:string[],ids:string[])=>Array.isArray(a)&&a.length<=ids.length&&new Set(a).size===a.length&&a.every(x=>ids.includes(x));
const lots=frostBuildings.map(b=>b.id);
export function validLife(c:FrostLife){
  const b=frostBuildings.find(b=>b.id===c.home?.id);
  return validInt(c.supplies)&&validInt(c.residents,residents.length)&&validInt(c.cases,cases.length)&&typeof c.rail==='boolean'&&
    setOf(c.yard,projects.map(p=>p.id))&&setOf(c.owned,goods.filter(g=>!['stock','stew'].includes(g.id)).map(g=>g.id))&&
    setOf(c.grid,lots)&&setOf(c.found,lots)&&
    (c.home===undefined||!!b&&b.kind==='home'&&validInt(c.home.floor,b.levels-1)&&setOf(c.home.decor,furnishings.map(d=>d.id)))&&
    (c.manifest===undefined||typeof c.manifest==='boolean')&&(c.politics===undefined||validPolitics(c.politics));
}
export function validField(f:FieldLife){
  const lot=frostBuildings.find(b=>b.id===f.camp?.id);
  return setOf(f.drawers,lots)&&setOf(f.rested,lots)&&typeof f.lamp==='boolean'&&Number.isFinite(f.meal)&&f.meal>=0&&
    (f.camp===undefined||!!lot&&validInt(f.camp.floor,lot.levels-1))&&
    Array.isArray(f.events)&&f.events.length<=128&&new Set(f.events).size===f.events.length&&
    f.events.every(id=>typeof id==='string'&&/^ev-\d+-\d+$/.test(id))&&
    (f.favor===undefined||favors.some(o=>o.id===f.favor))&&(f.delivered===undefined||typeof f.delivered==='boolean');
}
export const favors=[
  {id:'free',site:'co-op',name:'Bread for the Yard',text:'Bring flour from Lantern Co-op.'},
  {id:'white',site:'clinic',name:'A cold night',text:'Find clean blankets at Keel Dispensary.'},
  {id:'rail',site:'repair',name:'First service',text:'Salvage a timing wheel at Tram Workshop.'},
  {id:'archive',site:'hs-archive',name:'Census of the missing',text:'Copy a page from Cold Archive.'},
  {id:'ashborn',site:'hs-pantry',name:'An uneasy truce',text:'Leave a parcel at Winter Pantry.'},
  {id:'hollow',site:'hs-bath',name:'Sounds in the pipes',text:'Record the echo at Mineral Baths.'},
] as const;
export const availableFavors=(c:FrostLife,run:number)=>favors.filter((o,i)=>
  ((run+i)%2===0||c.politics?.owners[1]===o.id)&&(c.politics?.standings[o.id]??0)>-12);
export const life=(s:FrostState)=>s.city??newLife();
export const atLot=(p:FrostPos)=>frostBuildings.find(b=>p.y>=7.8&&p.y<7.8+4*b.levels&&Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2);
export const atFloor=(p:FrostPos)=>Math.max(0,Math.floor((p.y-7.8)/4));
export const atYard=(p:FrostPos)=>Math.hypot(p.x-frostHaven.x,p.z-frostHaven.z)<frostHaven.r&&Math.abs(p.y-8)<1.6;
export const atHome=(p:FrostPos,h?:Apartment)=>!!h&&atLot(p)?.id===h.id&&atFloor(p)===h.floor;
export function homePoint(h?:Pick<Apartment,'id'|'floor'>){
  const b=h&&frostBuildings.find(b=>b.id===h.id);
  if(b&&h)return {id:'apartment',x:b.x,y:8+4*h.floor,z:b.z,name:'Home · '+b.name,r:Math.min(b.w,b.d)*.46};
}
export function keepsake(id:string){return keepsakes[lots.indexOf(id)%keepsakes.length];}
export function mass(i:FrostItem){return i.gear?i.gear.kind==='armor'?5:3:i.good==='spool'||i.good==='battery'?4:1;}
export const loadKg=(r:FrostRun)=>r.bag.reduce((a,i)=>a+mass(i),0);
export const comfortable=(c:FrostLife)=>c.owned.includes('frame')?23:15;
export const pace=(r:FrostRun,c:FrostLife)=>1-Math.min(.32,Math.max(0,loadKg(r)-comfortable(c))*.024);
export function insulation(c:FrostLife,meal=false){
  return (c.yard.includes('heat')?.8:1)*(c.owned.includes('coat')?.65:1)*(c.owned.includes('boots')?.8:1)*(meal?.55:1);
}
export function price(c:FrostLife,g:typeof goods[number]){
  const market=c.politics?.owners[1]==='white'&&g.vendor==='kit'?.15:0;
  const discount=market+(c.yard.includes('market')?.2:0)+Math.min(.15,Math.max(0,c.politics?.standings.free??0)*.015);
  return Math.ceil(g.price*(1-discount));
}
export type CityAction=
  |{kind:'lamp'|'claim'|'rest'|'rail'|'fuse'|'transmitter'|'manifest'}
  |{kind:'buy'|'project'|'furnish'|'drawer'|'favor';id:string};
export interface CityContact {pos:FrostPos;time:number;vendor?:string}
const requireThat:(ok:unknown,why:string)=>asserts ok=(ok,why)=>{if(!ok)throw Error(why);};
function spend(c:FrostLife,n:number){
  requireThat(c.supplies>=n,'Need '+n+' building supplies. Check drawers or visit Kit.');
  c.supplies-=n;
}
export const closeTo=(p:FrostPos,q:FrostPos,r=3.4)=>Math.abs(p.y-q.y)<1.6&&Math.hypot(p.x-q.x,p.z-q.z)<r;
/** All currency and location checks run inside the existing locker transaction. */
export function changeLife(s:FrostState,account:{credits:number},action:CityAction,contact:CityContact):string{
  const r=s.active!;
  const c=s.city??=newLife(),f=r.field??=newField(),{pos:p,time}=contact,b=atLot(p);
  const inside=!!b&&Math.abs(p.y-8-4*atFloor(p))<.4;
  switch(action.kind){
    case 'lamp':f.lamp=!f.lamp;return f.lamp?'Lantern lit':'Lantern off';
    case 'fuse':
      requireThat(inside,'Enter a building to repair its wiring.');
      requireThat(!c.grid.includes(b.id)&&!c.yard.includes('power'),'Backup power already available.');
      spend(c,1);c.grid.push(b.id);return b.name+' · Backup power connected';
    case 'claim':{
      requireThat(inside&&b.kind==='home','Stand inside a residential floor.');
      requireThat(!atHome(p,c.home),'You already live here.');
      const moving=!!c.home;
      if(moving)spend(c,2);
      c.home={id:b.id,floor:atFloor(p),decor:c.home?.decor??[]};
      return (moving?'Moved to ':'Claimed ')+b.name+' · Floor '+(c.home.floor+1);
    }
    case 'rest':
      requireThat(inside,'Find shelter inside.');
      requireThat(!f.rested.includes(b.id),'Already rested here this trip.');
      if(!atHome(p,c.home)||!c.home?.decor.includes('bed'))spend(c,1);
      f.camp={id:b.id,floor:atFloor(p)};
      f.rested.push(b.id);return 'Warmed up · Rested at '+b.name;
    case 'project':{
      const project=projects.find(a=>a.id===action.id);
      requireThat(project&&atYard(p),'Visit Lantern Yard to contribute.');
      requireThat(!c.yard.includes(project.id),'Already built.');
      spend(c,project.cost);c.yard.push(project.id);return project.name+' · Restored';
    }
    case 'furnish':{
      const d=furnishings.find(a=>a.id===action.id);
      requireThat(d&&c.home&&atHome(p,c.home),'Visit your apartment to furnish it.');
      requireThat(!c.home.decor.includes(d.id),'Already at home.');
      if(d.id==='guest')requireThat(c.residents>0,'First answer a distress call.');
      spend(c,d.cost);c.home.decor.push(d.id);
      return d.id==='guest'?residents[0]+' has moved in':d.name+' · Home improved';
    }
    case 'buy':{
      const g=goods.find(a=>a.id===action.id);
      requireThat(g&&atYard(p)&&g.vendor===contact.vendor&&frostMerchants.some(v=>v.id===g.vendor&&closeTo(p,v,2.7)),'Visit this merchant in Lantern Yard.');
      requireThat(!c.owned.includes(g.id),'Already equipped.');
      requireThat(g.id!=='boots'||c.yard.includes('market'),'Rebuild the cloth exchange first.');
      const cost=price(c,g);
      requireThat(account.credits>=cost,'Need '+cost+' credits.');
      account.credits-=cost;
      if(g.id==='stock')c.supplies+=2;
      else if(g.id==='stew')f.meal=Math.max(time,f.meal)+300;
      else c.owned.push(g.id);
      return g.name+' · −'+cost+' cr';
    }
    case 'rail':
      requireThat(closeTo(p,frostPower),'Find the station breaker.');
      requireThat(!c.rail,'Rail service is already running.');
      spend(c,2);c.rail=true;return 'Electric service restored · Platform Seven ↔ Hollow Station';
    case 'drawer':{
      requireThat(b&&b.id===action.id&&frostFixtures.some(d=>d.lot===b.id&&d.kind==='drawer'&&closeTo(p,d,2.15)),'Move closer to the cabinet.');
      const first=!c.found.includes(b.id);
      const clue=cases[c.cases];
      const job=favors.find(o=>!f.delivered&&o.id===f.favor&&o.site===b.id);
      const fresh=!f.drawers.includes(b.id);
      requireThat(fresh||clue?.id===b.id||job,'Drawer already searched.');
      if(first)c.found.push(b.id);
      if(fresh){f.drawers.push(b.id);c.supplies+=first?2:1;}
      if(job){
        f.delivered=true;c.supplies+=2;account.credits+=25;
        return job.name+' · +25 credits · +2 project supplies';
      }
      if(clue?.id===b.id){c.cases++;return clue.note;}
      return (first?keepsake(b.id)+' · +2 supplies':'+1 supply · '+b.name);
    }
    case 'manifest':
      requireThat(closeTo(p,frostGarage)&&!c.manifest,'Already investigated.');
      requireThat(c.found.includes('fm-trust')&&c.found.includes('fm-parcel'),'Find the shipping seals in Mile Freight and Gilt Trust drawers.');
      c.manifest=true;c.supplies+=5;account.credits+=80;return 'The night convoy · +5 supplies · +80 cr';
    case 'transmitter':
      requireThat(closeTo(p,frostResearch)&&cases[c.cases]?.id===frostResearch.id,'Trace the missing class before using the transmitter.');
      c.cases++;c.supplies+=8;account.credits+=150;return 'The missing class · Broadcast restored · +8 supplies · +150 cr';
    case 'favor':
      requireThat(!f.favor&&availableFavors(c,s.runs).some(o=>o.id===action.id),'This job is no longer available.');
      f.favor=action.id;return 'Job accepted · Check the marked drawer';
  }
}
