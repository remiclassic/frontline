import type {Hearth,HearthData} from './Hearth';
import {rollFish,type RiverCatch} from '../world/RiverSpecies';

export const rods=[
  {name:'Bamboo',cost:0,power:0,color:0xc38b43,detail:'Standard odds'},
  {name:'Willow',cost:6,power:1,color:0x439784,detail:'Favors larger fish'},
  {name:'Kingfisher',cost:18,power:2,color:0x3566cb,detail:'Strongly favors larger fish'},
] as const;
export const baits=[
  {name:'Bare hook',cost:0,power:0,detail:'No bait used'},
  {name:'River grubs',cost:3,power:1,detail:'Favors rarer species'},
  {name:'Moonflies',cost:8,power:2,detail:'Strongly favors rarer species'},
] as const;
export interface Tackle {rod:number;owned:number[];bait:number;portions:number[]}
export const basicTackle=():Tackle=>({rod:0,owned:[0],bait:0,portions:[0,0,0]});
export function validTackle(t:Tackle){
  return !!t&&Array.isArray(t.owned)&&t.owned.includes(0)&&t.owned.includes(t.rod)&&
    t.owned.every(i=>Number.isInteger(i)&&!!rods[i])&&new Set(t.owned).size===t.owned.length&&
    Number.isInteger(t.bait)&&!!baits[t.bait]&&Array.isArray(t.portions)&&t.portions.length===baits.length&&
    t.portions[0]===0&&t.portions.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=9999)&&(!t.bait||t.portions[t.bait]>0);
}
export function selectTackle(camp:Hearth,action:string,index:number){
  if(!Number.isInteger(index))return false;
  return camp.change(d=>{
    const t=d.tackle??=basicTackle();
    if(!validTackle(t))return false;
    if(action==='rod'&&rods[index]){
      if(!t.owned.includes(index)){
        if(d.crowns<rods[index].cost)return false;
        d.crowns-=rods[index].cost;
        t.owned.push(index);
      }
      t.rod=index;
    }else if(action==='pack'&&index>0&&baits[index]){
      if(d.crowns<baits[index].cost||t.portions[index]>9994)return false;
      d.crowns-=baits[index].cost;
      t.portions[index]+=5;
      t.bait=index;
    }else if(action==='bait'&&baits[index]&&(!index||t.portions[index]))t.bait=index;
    else return false;
    return true;
  });
}

// Take the active loadout before spending the last portion. Misses and cancelled casts use bait too.
export function prepareCast(camp:Hearth){
  const t=camp.data.tackle??basicTackle();
  if(!validTackle(t))return;
  const {rod,bait}=t;
  if(bait&&!camp.change(d=>{
    const stock=d.tackle;
    if(!stock||stock.bait!==bait||!stock.portions[bait])return false;
    if(--stock.portions[bait]===0)stock.bait=0;
    return true;
  }))return;
  return {rod,bait};
}

export function chooseHook(gear:Pick<Tackle,'rod'|'bait'>,school?:RiverCatch[],random=Math.random,affinity?:(s:RiverCatch['species'])=>number){
  // A river cast can only hook a member of the school. East Bridge generates its own pool.
  const power=rods[gear.rod].power, lure=baits[gear.bait].power;
  const pool=school??Array.from({length:power||lure||affinity?8:1},()=>rollFish(random));
  const weights=pool.map(({cm,species:s})=>{
    const size=(cm-s.min)/(s.max-s.min)+cm/75;
    return (1+size)**(power*1.6)*(35/s.weight)**(lure*.55)*(affinity?.(s)??1);
  });
  let draw=random()*weights.reduce((sum,w)=>sum+w,0);
  const slot=Math.max(0,weights.findIndex(w=>(draw-=w)<0));
  return {slot,fish:pool[slot]};
}

export function tackleShop(data:HearthData){
  const t=data.tackle??basicTackle();
  if(!validTackle(t))return '';
  const button=(key:string,label:string,disabled=false)=>`<button data-camp="tackle:${key}" ${disabled?'disabled':''}>${label}</button>`;
  return `<style>
    #wc-panel .fish-stall .gear-shop{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,365px),1fr));border-top:1px solid #a37a42}
    #wc-panel .gear-shop .fish-row{flex-wrap:wrap;padding:7px 10px}
    #wc-panel .gear-shop .gear-name{font-weight:750}
    #wc-panel .gear-shop .gear-buttons{display:flex;gap:6px;align-items:center}
    #wc-panel .gear-shop button:disabled{opacity:.55;cursor:default}
    #wc-panel .gear-shop .fish-head{font-size:14px}
  </style><div class="gear-shop">
  <div><div class="fish-head">Rods · Permanent</div>${rods.map((r,i)=>`<div class="fish-row"><div><div class="gear-name">${r.name}</div>${r.detail}</div>
    ${t.rod===i?'<strong>Equipped</strong>':button('rod:'+i,t.owned.includes(i)?'Equip':'Buy · '+r.cost+' crowns',!t.owned.includes(i)&&data.crowns<r.cost)}</div>`).join('')}</div>
  <div><div class="fish-head">Bait · 1 per cast</div>${baits.map((b,i)=>`<div class="fish-row"><div><div class="gear-name">${b.name}${i?' · '+t.portions[i]+' left':''}</div>${b.detail}</div>
    <div class="gear-buttons">${t.bait===i?'<strong>In use</strong>':(!i||t.portions[i]?button('bait:'+i,'Use'):'')}
    ${i?button('pack:'+i,'Buy 5 · '+b.cost+' crowns',data.crowns<b.cost):''}</div></div>`).join('')}</div></div>
  <div class="fish-caption">Purchases equip automatically. Choose Bare hook to save bait. Your last portion switches you back to Bare hook.</div>`;
}
