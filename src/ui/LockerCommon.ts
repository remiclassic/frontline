import { countedMaterial, MATERIALS, type Action, type Cost, type Item, type Kind, type Profile, type Slot } from '../loot/Types';
import { RARITIES, STAT_LABELS, type Stat } from '../loot/Catalog';
import { costOf, affordable } from '../loot/Economy';

export const pages = {
  inventory: ['Inventory','inventory'], build: ['Loadout','shield'], stash: ['Stash','library'],
  skills: ['Skills','training'], forge: ['Workshop','settings'], vendor: ['Merchant','shop'],
  garage: ['Garage','iron'], records: ['Records','campaign'],
};
export type LockerPage = keyof typeof pages;

export const slots:Record<Item['slot'],string> = {
  primary:'Primary', secondary:'Sidearm', melee:'Melee', head:'Headgear', chest:'Chest', gloves:'Gloves',
  legs:'Legs', boots:'Boots', belt:'Belt', mask:'Mask', pack:'Pack', tech1:'Tech I', tech2:'Tech II',
  skill1:'Power I', skill2:'Power II', vehicleArmor:'Vehicle armor', vehicleEngine:'Vehicle engine',
  vehicleSystem:'Vehicle system', mechArmor:'Mech armor', mechEngine:'Mech engine', mechSystem:'Mech system',
  mod:'Attachment',
};
export const kinds:Record<Kind,string> = {
  weapon:'Weapons', armor:'Armor', skill:'Skills', mod:'Attachments', vehicle:'Vehicles', mech:'Mechs',
};

export const materialNames = {credits:'Credits', ...MATERIALS};
export type Command =
  | {type:'page'; page:LockerPage; item?:string; filter?:string; section?:string; slot?:Slot}
  | {type:'choose'; id:string}
  | {type:'section'; id:string}
  | {type:'compare'; slot:Slot}
  | {type:'clear'|'back'|'close'|'confirm'|'cancel'|'saveAs'|'expand'|'weekly'|'legendary'}
  | {type:'commit'; action:Action; warning?:string};

export const escapeText=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
export const count=(n:number)=>n.toLocaleString('en-US');
export const percent=(n:number)=>(n>0?'+':'')+Number(n.toFixed(2))+'%';
export const statValue=(k:Stat,n:number)=>k==='shield'?'+'+n:k==='carry'?'+'+n+' kg':percent(n);
export const statKeys=(s:Partial<Record<Stat,number>>)=>Object.keys(s) as Stat[];
export const itemOf=(p:Profile,id?:string)=>p.items.find(i=>i.id===id);
export const tone=(i:Item)=>`style="--tier:${RARITIES[i.rarity].color}"`;
export const tier=(i:Item)=>`<span class="lk-tier"><span aria-hidden="true">${RARITIES[i.rarity].icon}</span> ${RARITIES[i.rarity].name}</span>`;
export const rule=(label:string,end='')=>`<div class="lk-rule">${label}<span>${end}</span></div>`;
export const meter=(ratio:number,label:string)=>`<progress aria-label="${escapeText(label)}" value="${Math.min(1,Math.max(0,ratio))}" max="1"></progress>`;

type Button = {cls?:string; pressed?:boolean; disabled?:boolean; title?:string};
export function button(cmd:Command,html:string,opt:Button={}) {
  return `<button class="${opt.cls??''}" data-op="${escapeText(JSON.stringify(cmd))}"
    ${opt.pressed===undefined?'':'aria-pressed="'+opt.pressed+'"'} ${opt.disabled?'disabled':''}
    ${opt.title?'title="'+escapeText(opt.title)+'"':''}>${html}</button>`;
}
export const link=(page:LockerPage,label:string,filter?:string,item?:string)=>
  button({type:'page',page,filter,item},label,{cls:'lk-link'});
export const commit=(action:Action,label:string,opt:Button={},warning?:string)=>
  button({type:'commit',action,warning},label,opt);
export const select=(key:string,label:string,choices:Record<string,string>,value:string)=>
  `<select data-filter="${key}" aria-label="${label}" title="${label}">${Object.entries(choices).map(([k,v])=>
    `<option value="${escapeText(k)}" ${value===k?'selected':''}>${escapeText(v)}</option>`).join('')}</select>`;
export const search=(query:string)=>`<input data-search type="search" value="${escapeText(query)}" placeholder="Search…" aria-label="Search" maxlength="60" autocomplete="off" spellcheck="false">`;

export function bonuses(stats:Partial<Record<Stat,number>>) {
  return statKeys(stats).filter(k=>stats[k]).map(k=>
    `<span class="${stats[k]!>0?'lk-up':'lk-down'}">${statValue(k,stats[k]!)}</span> ${STAT_LABELS[k]}`).join(' · ');
}
export const costKeys=(cost:Cost)=>Object.keys(cost) as (keyof Cost)[];
export function price(cost:Cost){
  return costKeys(cost).filter(k=>cost[k]).map(k=>count(cost[k]!)+' '+(k==='credits'?'cr':countedMaterial(k,cost[k]!))).join(' · ');
}
export function charge(p:Profile,action:Action,label:string,blocked=false,warning?:string){
  const cost=costOf(p,action), canPay=affordable(p,cost);
  return commit(action,label+(price(cost)?'<small>'+price(cost)+'</small>':''),
    {disabled:blocked||!canPay,title:canPay?'':'Insufficient materials or credits'},warning);
}

export const sections=(options:Record<string,string>,current:string)=>
  `<div class="lk-sections">${Object.entries(options).map(([id,label])=>
    button({type:'section',id},label,{pressed:current===id})).join('')}</div>`;
export function blank(title:string,explanation:string,action=''){
  return `<div class="lk-blank"><h2>${title}</h2><p>${explanation}</p>${action}</div>`;
}
export const layout=(left:string,right:string)=>`<div class="lk-left" data-pane>${left}</div><div class="lk-right" data-pane>${right}</div>`;
export const scroll=(content:string,id='list')=>`<div class="lk-scroll" data-scroll="${id}">${content}</div>`;

export function freshView(page:LockerPage) {
  return {
    page, selected:'', section:'', filter:'', query:'', sort:'recent', status:'', rarity:'',
    compare:undefined as Slot|undefined, detail:false, expanded:false, name:'',
  };
}
export type View=ReturnType<typeof freshView>;
