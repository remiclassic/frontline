import { kitFor } from './Kits';
import { notifyStitchFeat } from './StitchFeats';
import { freshQuay, nextBank, nextQuay, QUAY_CROWNS, validQuay, type BankEvent, type QuayData, type QuayEvent } from './Quay';
import { grantPilotLamp } from '../warcamp/housing/HomePlan';
import type { ClassId } from '../config';

/** The order is the persistent roster index. Do not reorder existing members. */
export const COMPANY = [
  { name:'Clover', cls:'medic', trait:'cautious', role:'Field diarist', place:'infirmary',
    bio:'Keeps a journal of every forest crossing.', friend:1, relation:'Bramble always brings a spare pencil.',
    greeting:'I’ve been saving a page for our first trip together.', question:'What’s in the journal?',
    story:'Names. My aunt taught me to count everyone out and everyone back. The little stars are for the ones who walked home on their own.',
    keepsake:'A pressed marsh star', ending:'I left our last page blank for a flower from the ford. Here, let’s press it together.' },
  { name:'Bramble', cls:'rifleman', trait:'steady', role:'Orchard keeper', place:'market',
    bio:'Grew up tending the orchard near the old bridge.', friend:0, relation:'Clover makes the best pie from our windfalls.',
    greeting:'There’s room for one more in the orchard cart.', question:'Why carry apple seeds?',
    story:'The old orchard fed three villages. Every time a family had a kit, my mum planted another tree. Mine flowers pink in the spring.',
    keepsake:'A carved apple pip', ending:'I planted the first sapling by the fence. When it bears fruit, you get the first bite.' },
  { name:'Rivet', cls:'engineer', trait:'bold', role:'Ferry builder', place:'workshop',
    bio:'Raced river ferries before joining the patrol.', rival:6, relation:'I can cross any river faster than Timber.',
    greeting:'Can you tie a bowline? We’ll get along.', question:'Did you ever lose a race?',
    story:'Once. I heard a little owl in the reeds and turned back. Best second place I ever took. She still writes from the high pass.',
    keepsake:'A brass ferry token', ending:'I found my ferry bell under the pier. Tomorrow the first boat across is free.' },
  { name:'Oak', cls:'support', trait:'steady', role:'Winter steward', place:'tavern',
    bio:'Stocks the high shelters before the first snowfall.', friend:6, relation:'Timber built my first sledge.',
    greeting:'Take a blanket. Even sunny peaks get cold.', question:'Where did you spend last winter?',
    story:'On the ridge with twelve strangers and one pot of barley. We took turns adding things. By thaw we’d written a cookbook.',
    keepsake:'A recipe in blue ink', ending:'Someone left a new page in the shelter. Pine syrup dumplings. I know what we’re having tonight.' },
  { name:'Wisp', cls:'marksman', trait:'cautious', role:'Star reader', place:'hall',
    bio:'Draws the night sky above every town.', rival:5, relation:'Acorn thinks the fastest route is always best.',
    greeting:'Listen. That bell tells me exactly where we are.', question:'Why do you map the stars?',
    story:'Town lights used to hide them. When the lamps went out, I showed the youngest owls how to find the North Needle from our roof.',
    keepsake:'A pinprick star chart', ending:'We lit the square again. Just one little skylight left dark, so the owlets can still see north.' },
  { name:'Acorn', cls:'scout', trait:'bold', role:'Hill courier', place:'board',
    bio:'Runs the old temple steps before breakfast.', rival:4, relation:'I bet I can beat Wisp to the summit.',
    greeting:'Last one to the top owes the other a pastry!', question:'What’s in your satchel?',
    story:'Letters to an old friend on the hill. I saved them for the day the road opened. I hope she still likes terrible jokes.',
    keepsake:'A red wax seal', ending:'She laughed so hard I heard her all the way down the hill. She wrote a worse joke on the back.' },
  { name:'Timber', cls:'crewman', trait:'steady', role:'Wheelwright', place:'motor',
    bio:'Built the first cart to clear the ice road.', rival:2, relation:'Rivet has never beaten my bridge across the ice.',
    greeting:'Ever hear a cart wheel sing? I can tune one.', question:'Who taught you that tune?',
    story:'Grandad sang when he worked. He said a wheel with an even rhythm never leaves you behind. I’ve been listening ever since.',
    keepsake:'A tiny wooden wheel', ending:'The road’s open. Hear that? All those wheels, singing the same song.' },
] as const satisfies readonly {
  name:string; cls:ClassId; trait:'steady'|'cautious'|'bold'; role:string; place:string; bio:string;
  friend?:number; rival?:number; relation:string; greeting:string; question:string; story:string; keepsake:string; ending:string;
}[];

export const hearthKey='frontline.warcamp.hearth.v1';
export const courierKey='frontline.warcamp.post.v1';
export const courierSteps=[
  ['gate','Take a dispatch','Fern needs the order for a new cartwheel. Can you take it to her at the quartermaster’s stall?'],
  ['market','Give Fern the order','Reed’s seal! Here, take this brass hub to Cog in the motor pool.'],
  ['motor','Deliver the brass hub','Perfect fit. Tell Lieutenant Reed the supply cart can roll out at dawn.'],
  ['gate','Report back to Reed','The patrol can leave on time. You’ve earned the Crown Courier badge.'],
];
type Store = Pick<Storage,'getItem'> & Partial<Pick<Storage,'setItem'>>;
const battleBonus=[0,1,3],storyGains=[2,4,5],supperGains=[2,2,6];
export const marketBonus=(d:HearthData)=>battleBonus[d.levels.market];
export const storyBond=(d:HearthData)=>storyGains[d.levels.fire];
export const supperBond=(d:HearthData)=>supperGains[d.levels.fire];
export const works = {
  barracks: { name:'Barracks', costs:[4,8], gains:['Up to 3 companions on duty','Up to 5 companions on duty'] },
  market: { name:'Quartermaster', costs:[5,9], gains:[`+${battleBonus[1]} crown per battle`,`+${battleBonus[2]} crowns per battle`] },
  fire: { name:'Hearth Plaza', costs:[4,8], gains:[`+${storyGains[1]} bond per shared story`,`+${storyGains[2]} bond per story and +${supperGains[2]} per victory supper`] },
  workshop: { name:'Engineers’ Yard', costs:[5,8], gains:['Open East Bridge fishing · 1 crown per catch','Longer bite window · 2 crowns per catch'] }
};
export type Project = keyof typeof works;
export const projects = Object.keys(works) as Project[];
export type JournalEntry = { turn:number; map:string; win:boolean; party:number[]; crowns:number; story:number };
export type Member = {
  recruited:boolean; bond:number; missions:number; wins:number; rescues:number; banners:number;
  kit:string; badge?:string; chats:number; lastChat:number; completed:boolean; history:number[];
};
export const pins=[
  {id:'standard',name:'Class clasp'},
  {id:'star',name:'North Star'},
  {id:'oak',name:'Old Oak',need:'Reach 10 bond'},
  {id:'clover',name:'Wild clover',need:'Complete this personal mission'}
];
export function canWear(s:Member,id:string){
  return id==='standard'||id==='star'||(id==='oak'&&s.bond>=10)||(id==='clover'&&s.completed);
}
export interface HearthData {
  keep?:string[];
  housing?:import('../warcamp/housing/HomePlan').Housing;
  quay?:QuayData;
  crowns:number; battles:number; wins:number; feasts:number; catches:number; courier:boolean;
  levels:Record<Project,number>; active:number[]; members:Member[]; journal:JournalEntry[];
}
export function firstCamp():HearthData {
  return {crowns:6,battles:0,wins:0,feasts:0,catches:0,courier:false,
    levels:{barracks:0,market:0,fire:0,workshop:0},active:[],journal:[],
    members:COMPANY.map(()=>({recruited:false,bond:0,missions:0,wins:0,rescues:0,banners:0,kit:'standard',chats:0,lastChat:-1,completed:false,history:[]}))};
}
export const capacity=(d:HearthData)=>[2,3,5][d.levels.barracks];
export const grade=(s:Member)=>s.bond>=75?'Kindred':s.bond>=40?'Confidant':s.bond>=10?'Friend':'Recruit';
export const unlocked=(s:Member)=>s.recruited && s.missions>0 && s.bond>=10;
const amount=(n:unknown,max=1e9):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=max;
const slot=(i:number)=>amount(i,COMPANY.length-1);
const validList=(v:number[],size:number)=>Array.isArray(v)&&v.length<=size&&new Set(v).size===v.length&&v.every(slot);
export function validHearth(value:unknown):value is HearthData {
  const d=value as HearthData;
  if(d?.keep!==undefined&&(!Array.isArray(d.keep)||d.keep.length>80||!d.keep.every(k=>typeof k==='string'&&k.length<50)))return false;
  if(!d || !amount(d.crowns)||!amount(d.battles)||!amount(d.wins,d.battles)||!amount(d.feasts,d.wins)
    || !amount(d.catches)||typeof d.courier!=='boolean'||!d.levels||!projects.every(p=>amount(d.levels[p],2)))return false;
  if(d.quay!==undefined&&!validQuay(d.quay))return false;
  if(!Array.isArray(d.members)||d.members.length!==COMPANY.length||!d.members.every((s,i)=>s
    &&typeof s.recruited==='boolean'&&amount(s.bond,100)&&amount(s.missions,d.battles)&&amount(s.wins,s.missions)
    &&amount(s.rescues)&&amount(s.banners)&&kitFor(COMPANY[i].cls,s.kit).id===s.kit
    &&amount(s.chats,d.battles+1)&&(s.lastChat===-1||amount(s.lastChat,d.battles))
    &&typeof s.completed==='boolean'&&(s.badge===undefined||canWear(s,s.badge))
    &&Array.isArray(s.history)&&s.history.length<=20&&s.history.every(n=>amount(n,d.battles))))return false;
  return validList(d.active,capacity(d))&&d.active.every(i=>d.members[i].recruited)
    &&Array.isArray(d.journal)&&d.journal.length<=20&&d.journal.every(j=>j&&amount(j.turn,d.battles)
      &&typeof j.map==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(j.map)&&typeof j.win==='boolean'
      &&validList(j.party,5)&&amount(j.crowns)&&(j.story===-1||slot(j.story)));
}

/** One checked write covers the treasury, squad and every reward. Keep
 * unsaved changes across scene rebuilds when browser storage is blocked. */
let temporary:{raw:string|null;data:HearthData}|undefined;
export class Hearth {
  data=firstCamp();
  warning='';
  private raw:string|null=null;
  private blocked=false;
  constructor(private store?:Store) { this.reload(); }
  reload(){
    this.warning='';
    this.blocked=false;
    try{this.raw=(this.store??localStorage).getItem(hearthKey)}catch{this.raw=null;this.warning='Storage unavailable. Changes last until reload.'}
    if(!this.store&&temporary){
      if(this.raw===temporary.raw){this.data=structuredClone(temporary.data);this.warning='Changes last until reload. Storage is unavailable.';return;}
      temporary=undefined;
    }
    if(this.raw===null){this.data=firstCamp();return;}
    try{
      const value=JSON.parse(this.raw);
      if(validHearth(value)){this.data=value;return;}
    } catch {/* Keep a damaged record available for export. */}
    this.blocked=true;
    this.warning='Damaged Warcamp record. Restore a backup in About & saves before making changes.';
    this.data=firstCamp();
  }
  change(edit:(d:HearthData)=>boolean) {
    if(this.blocked)return false;
    const d=structuredClone(this.data);
    if(!edit(d)||!validHearth(d))return false;
    const raw=JSON.stringify(d);
    try{
      const store=this.store??localStorage;
      if(store.getItem(hearthKey)!==this.raw){
        this.reload();
        this.warning='The Warcamp changed in another tab. Check your roll and try again.';
        return false;
      }
      if(!store.setItem)throw Error('Read-only storage');
      store.setItem(hearthKey,raw);
      if(store.getItem(hearthKey)!==raw)throw Error();
      this.raw=raw;
      if(!this.store)temporary=undefined;
      this.warning='';
      if(d.catches===5&&this.data.catches<5)notifyStitchFeat(store);
    }catch{
      if(!this.store)temporary={raw:this.raw,data:d};
      this.warning='Changes last until reload. Storage is full or unavailable.';
    }
    this.data=d;
    return true;
  }
  get quay(){return this.data.quay??freshQuay()}
  /** Bring just a signed chapter across browser origins. The existing camp,
   * other modes and their inventories are never replaced by the backup. */
  importQuay(q:QuayData){
    if(!validQuay(q)||q.stage!=='complete')return false;
    return this.change(d=>{
      if(d.quay&&d.quay.stage!=='intro')return false;
      const {cls,look,route,time,assisted,best,won,gold}=q;
      d.quay={version:1,stage:'complete',cls,look:{...look!},route,time,assisted,best,won,gold};
      d.crowns+=QUAY_CROWNS;
      return true;
    });
  }
  advanceBank(event:BankEvent){return this.change(d=>{
    if(!d.quay)return false;
    const bank=nextBank(d.quay,event);
    if(!bank)return false;
    d.quay.bank=bank;
    // The receipt, cape entitlement and housing stock share one checked write.
    if(event.type==='sign')grantPilotLamp(d);
    return true;
  })}
  advanceQuay(event:QuayEvent){return this.change(d=>{
    const next=nextQuay(d.quay??freshQuay(),event);
    if(!next)return false;
    // Signing is the sole transition into complete. Keep the receipt, scarf
    // eligibility and treasury together, even when persistence is unavailable.
    if(event.type==='sign')d.crowns+=QUAY_CROWNS;
    d.quay=next;
    return true;
  })}
  recruit(i:number){return this.change(d=>{
    if(!slot(i)||d.members[i].recruited)return false;
    d.members[i].recruited=true;
    if(d.active.length<capacity(d))d.active.push(i);
    return true;
  })}
  duty(i:number,action:'join'|'rest'|'first'){return this.change(d=>{
    if(!slot(i)||!d.members[i].recruited)return false;
    const at=d.active.indexOf(i);
    if(action==='join'){
      if(at>=0||d.active.length>=capacity(d))return false;
      d.active.push(i);
    }else{
      if(at<0)return false;
      d.active.splice(at,1);
      if(action==='first')d.active.unshift(i);
    }
    return true;
  })}
  chat(i:number){return this.change(d=>{
    const s=d.members[i];
    if(!s?.recruited||s.lastChat===d.battles)return false;
    s.lastChat=d.battles;s.chats++;
    s.bond=Math.min(100,s.bond+storyBond(d));
    return true;
  })}
  outfit(i:number,kit:string){return this.change(d=>{
    if(!d.members[i]?.recruited||kitFor(COMPANY[i].cls,kit).id!==kit)return false;
    d.members[i].kit=kit;
    return true;
  })}
  heraldry(i:number,id:string){return this.change(d=>{
    if(!d.members[i]?.recruited||!canWear(d.members[i],id))return false;
    d.members[i].badge=id;
    return true;
  })}
  build(p:Project){return this.change(d=>{
    if(!projects.includes(p))return false;
    const price=works[p].costs[d.levels[p]];
    if(!price||d.crowns<price)return false;
    d.crowns-=price;d.levels[p]++;
    return true;
  })}
  delivery(){return this.change(d=>{
    if(d.courier)return false;
    d.courier=true;d.crowns+=3;return true;
  })}
  celebrate(){return this.change(d=>{
    if(d.feasts===d.wins)return false;
    d.feasts++;
    for(const s of d.members)if(s.recruited)s.bond=Math.min(100,s.bond+supperBond(d));
    return true;
  })}
  catchFish(){return this.change(d=>{
    if(!d.levels.workshop)return false;
    d.catches++;d.crowns+=d.levels.workshop;
    return true;
  })}
}
