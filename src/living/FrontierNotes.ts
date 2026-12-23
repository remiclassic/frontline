import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import type {HearthData} from '../core/Hearth';
import {loadHunter} from '../core/Hunts';
import {debit,saveError} from '../core/Economy';
import {button,grid} from '../warcamp/Guide';
import {riverSpecies} from '../world/RiverSpecies';
import {blankBook,dishes,foods,keepsakes,type FieldBook} from './FieldBook';
import {trails,district,districts} from './Trails';
import {beatNames} from './Angling';

const pages=[['ways','Trail log'],['shore','River life'],['table','Foraging'],['relics','Finds']];
const birds=['Reed hare · Drinks north of the bridge. It follows berries when the bank is quiet.',
 'Copper kite · One low pass sends every hare racing into the reeds.',
 'Grove hare · The orchard scar above the marked roots is just the height of its ears.',
 'Dawn hare · The foresters leave the first watch to a pair of long ears.'];
const haunts=['Shallow bends','Fast water after rain','Among the reeds south of the bridge','Kingfisher bend at dawn and dusk','Still water after dark','Rain beneath the falls'];
export function bankBehaviour(alarm:number,distance:number,trust:boolean,food:boolean,hour:number,rain:boolean,phase:number){
 const hunt=hour>=7&&hour<17&&!rain&&phase<.35;
 if(alarm>.1||distance<(trust?.78:2.1)||hunt&&phase>.13)return 'flee';
 if(food)return 'feed';
 if(rain||hour<5||hour>=20)return 'rest';
 if(phase<.67)return 'drink';
 return 'forage';
}
export function pagesFor(book:FieldBook,d:HearthData,tab:string,stock:Record<string,number>,now=Date.now()){
 const found=book.observations??0,sites=book.sites??[];
 const rows:string[]=[];
 const line=(name:string,detail:string)=>rows.push('<p><strong>'+name+'</strong><br>'+detail+'</p>');
 if(tab==='shore'){
  birds.forEach((v,i)=>{if(found&(1<<i)){const [animal,note]=v.split(' · ');line(animal,note);}});
  if(!rows.length)line('Field watch','Approach the west bank north of East Bridge quietly. Stay long enough to see what comes down to drink.');
  for(const [i,s] of riverSpecies.entries()){
   const f=d.fishRecords?.[s.name];if(f)line(s.name+' · '+s.rarity,haunts[i]+' · '+f.count+' caught · Best '+f.best+' cm');
  }
  if(!d.catches)line('Casting','Face the water on dry ground. Use the action twice to ready the rod and cast. Reel when the float dips.');
  d.riverRest?.forEach((until,i)=>{if(until>now)line(beatNames[i],'Resting for '+Math.ceil((until-now)/1000)+' s');});
 }else if(tab==='table'){
  const notes=['Shade under timber','Edges of the garden','Soft earth beside the road','River schools','A little goes a long way','Ask Nell about the violet bubbles.'];
  foods.forEach((name,i)=>{if(stock[name]||book.recipes.some(r=>dishes[r][0]===i||dishes[r][1]===i))line(name+' · '+(stock[name]??0)+' stored',notes[i]);});
  if(!book.recipes.length)line('Pip’s soup pot','Try mushrooms and fish at the Copper Acorn or a trail fire.');
  for(const r of book.recipes){const [a,b,title,story]=dishes[r];line(title,foods[a]+' + '+foods[b]+' · '+story);}
 }else if(tab==='relics'){
  if(book.mount)line(book.mount.name,'Tinstride chassis · Repaired on the Crownpine road. Change tack in Keepsakes.');
  if(book.tow)line('The last tow',book.tow===3?'The winch finally turned. Twelve stretchers. Thirteen names.':'Repairs completed · '+book.tow+' / 3');
  for(const n of book.found)line(keepsakes[n][0],keepsakes[n][2]);
  if(!rows.length)line('An empty pocket','Look for small things people left behind, from a carved animal to a bell.');
 }else{
  if(book.frontierHunt)line('Thornback · Western ridge',['','Tracks near the Hare Stones','An expedition camp in the west','Return to Crown Gate with the news','Report delivered to the watch'][book.frontierHunt]);
  if(found&16)line('East Bridge Road','North of the bridge the current bends toward the falls.');
  if(found&256)line('Drowned supply arch','Three strokes behind the falls, east of the ledger. The last boat left a bell to guide the next.');
  if(found&512)line('The thirteenth fare','Behind the bell, the ferryman kept one place for a late return.');
  if(found&32)line('Quartz grotto','The far shelf is dry. Follow the stream south to return.');
  if(found&64)line('Windward cairn','The thirteenth notch faces the northern falls.');
  if(found&128)line('Foxglove Ridge','Beyond the hare stones the air rises above the western slope.');
  for(const i of sites)line(trails[i][3],districts[district(i)]+' · '+trails[i][4]);
  if(!rows.length)line('First watch','Take the south road through Crown Gate. The supper patch is just beyond the arch.');
 }
 return '<h3>'+sites.length+' trails · '+Object.keys(d.fishRecords??{}).length+' fish species · '+book.recipes.length+' recipes · '+book.found.length+' keepsakes</h3>'+
 grid(...pages.map(([id,title])=>button('fieldguide:'+id,title,'','record',id===tab)))+'<section class="iw-notes">'+rows.join('')+'</section>';
}

export class FrontierNotes{
 tab='ways';
 private hare={x:105,z:-53,yaw:0,pace:0,mode:'forage',hawk:-1,visibleAt:-100};
 private food?:{x:number,z:number};
 private elapsed=0;
 private timer=0;
 private pending=0;
 private retry=0;
 private active=false;
 private trust=false;
 private observed=0;
 constructor(private g:Game,private w:Walker,private habitat:boolean){}
 private get notes(){return this.g.camp?.fieldLab?.notes;}
 private safe(){return this.active&&!!this.notes&&!this.g.camp?.livingOnline&&!this.g.camp?.fieldLab?.region?.gate;}
 private distance(){return Math.hypot(this.w.x-this.hare.x,this.w.z-this.hare.z);}
 private record(bits:number){
  const n=this.notes;if(!n||!this.safe())return;
  this.pending|=bits&~(n.book.observations??0);
  if(!this.pending||this.retry>0)return;
  const old=loadHunter(),next=structuredClone(old),book=next.fieldBook??=blankBook();
  book.observations=(book.observations??0)|this.pending;
  this.retry=3;
  if(n.commit(next,old))this.pending=0;
 }
 prompt(){
  if(this.w.ride||!this.safe()||this.g.cues.riverHare!==this.hare||this.g.cues.time-this.hare.visibleAt>.4||this.distance()>3.8||this.w.actor.soldier.swimming||this.hare.mode==='flee')return;
  const forward=(this.w.x-this.hare.x)*Math.sin(this.w.yaw)+(this.w.z-this.hare.z)*Math.cos(this.w.yaw);
  if(forward<.5*this.distance())return;
  return this.trust?'Watch the reed hare':this.food?'Watch the berry':'Offer the reed hare a berry';
 }
 use(){
  if(!this.prompt()||this.food)return '';
  if(this.trust)return 'A narrow trail leads to the water. Rosefin rise here at first light.';
  const old=loadHunter(),next=structuredClone(old);next.fieldBook??=blankBook();
  if(!debit(next,{Berries:1}))return 'Bring a berry from the garden. Leave room for the hare to approach.';
  if(!this.notes?.commit(next,old))return saveError;
  this.food={x:(this.w.x+this.hare.x)/2,z:(this.w.z+this.hare.z)/2};
  return 'A berry in the grass. Take a step back.';
 }
 tick(dt:number,on:boolean){
  this.active=on;
  const c=this.g.cues,w=this.w,h=this.hare;
  if(!this.safe()){c.riverHare=undefined;return;}
  this.retry-=dt;this.timer-=dt;
  const close=this.habitat&&Math.abs(w.z+52)<34&&Math.abs(w.x-106)<34;
  c.riverHare=close?h:undefined;
  if(this.timer>0)return;
  this.timer=close?.08:.48;
  let bits=0;
  if(Math.abs(w.x-102)<10&&Math.abs(w.z+41)<9)bits|=16;
  if(w.z< -158&&w.x>108)bits|=32;
  if(w.z>92&&w.z<96&&Math.abs(w.x+4)<2.3&&w.y>=22&&w.isGrounded)bits|=64;
  if(w.x< -109&&w.z>70&&w.z<92)bits|=128;
  if(c.groveHare&&c.time-c.groveHare.seen<.3&&Math.hypot(w.x-c.groveHare.x,w.z-c.groveHare.z)<6)bits|=4;
  const hour=this.g.camp?.alpine.hour??12;
  if(c.trailHare&&hour>=5&&hour<9&&Math.hypot(w.x-c.trailHare.x,w.z-c.trailHare.z)<6)bits|=8;
  if(close){
   const step=Math.min(.15,Math.max(0,c.time-this.elapsed));this.elapsed=c.time;
   const phase=((c.time+9)%26)/26,wet=this.g.wx==='rain',dist=this.distance();
   h.hawk=hour>=7&&hour<17&&!wet&&phase<.35?phase/.35:-1;
   h.mode=bankBehaviour(c.alarm(h.x,h.z),dist,this.trust,!!this.food,hour,wet,phase);
   const [x,z]=h.mode==='flee'?[105,-55]:h.mode==='rest'?[104,-57]:h.mode==='feed'?[this.food!.x,this.food!.z]:h.mode==='drink'?[110.9,-52]:[108+Math.sin(phase*25),-51];
   const dx=x-h.x,dz=z-h.z,len=Math.hypot(dx,dz);
   h.pace=len<.08?0:h.mode==='flee'?5.8:1.42;
   if(h.pace){
    h.yaw=Math.atan2(-dx,-dz);const scale=Math.min(1,h.pace*step/len);
    h.x+=dx*scale;h.z+=dz*scale;
   }else if(h.mode==='feed'){this.food=undefined;this.trust=true;}
   this.observed=dist<10&&c.time-h.visibleAt<.35?this.observed+step:0;
   if(this.observed>.75)bits|=h.hawk>=0?3:1;
  }
  this.record(bits);
 }
 panel(d:HearthData){return pagesFor(this.notes?.book??blankBook(),d,this.tab,loadHunter().inventory);}
 dispose(){this.g.cues.riverHare=undefined;this.active=false;}
}
