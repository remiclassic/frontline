import { BEASTS, loadHunter, saveHunter, type Hunter, type concludeHunt } from './Hunts';
import { grantStitch } from './Stitches';
import { CLASS_IDS, type ClassId } from '../config';
import { gearSlots, materials, professions, recipes, type Cost, type Profession, type Recipe, type Source } from './Recipes';
export type { Source } from './Recipes';

export const routes = {
  tidebreaker:{name:'Tidebreaker',place:'Pearl Sound',cost:{Timber:3,Fish:2},cargo:'Fish',parts:['Ocean scales','Leviathan pearls','Aquatic crystals']},
  emberdrake:{name:'Emberdrake',place:'Cinder Ridge',cost:{Stone:3,Coal:2},cargo:'Coal',parts:['Ember scales','Volcanic crystals','Fire-resistant hide']},
  stormwing:{name:'Stormwing',place:'Cloudbreak',cost:{'Scrap metal':3,Berries:2},cargo:'Berries',parts:['Storm feathers','Sky crystals','Ancient talons']},
};
export type Route=keyof typeof routes;
export type Journey={route:Route,returnAt:number,leader:number,loot:Cost};
type CraftedOutfit={armor:string|null;gear:Record<string,string>};
export type Works={
  xp:Cost; buildings:Cost; owned:string[]; armor:string|null; vehicle:string|null;
  gear:Record<string,string>; meals:Cost; packed:string|null;
  /** Missing entries inherit the original guild outfit. Empty entries deliberately wear no crafted pieces. */
  outfits?:Partial<Record<ClassId,CraftedOutfit>>;
  timers:Cost; counts:Cost; journeys:Journey[];
};
export const gathers:Record<Source,{name:string,profession:Profession,tool:string}>={
  wood:{name:'Logging',profession:'Lumberjack',tool:'axe'},
  ore:{name:'Mining',profession:'Miner',tool:'pick'},
  herb:{name:'Foraging',profession:'Herbalist',tool:'sickle'},
  fish:{name:'Fishing',profession:'Fisherman',tool:'rod'},
  scrap:{name:'Salvaging',profession:'Salvager',tool:'salvage'},
};
const vehicleCargo:Record<string,string>={panels:'Stone',tracks:'Iron ore',rack:'Timber',ambulance:'Medicinal herbs',
  aviation:'Wildflowers',maritime:'Fish',banner:'Hardwood',recovery:'Scrap metal'};
const craftHalls:Partial<Record<Profession,string>>={Blacksmith:'smith',Tailor:'tailor',Engineer:'workshop',Alchemist:'alchemist'};
const expeditionFood=['bread','supply','repair','tonic'];
const byId=(id:string)=>recipes.find(r=>r.id===id);
export const freshWorks=():Works=>({
  xp:{},buildings:Object.fromEntries(recipes.filter(r=>r.kind==='build').map(r=>[r.id,0])),owned:[],
  armor:null,vehicle:null,gear:{},meals:{},packed:null,timers:{},counts:{},journeys:[],
});
export const worksOf=(h:Hunter)=>h.works??freshWorks();
export const loadWorks=()=>worksOf(loadHunter());
// Totals at levels 0, 1 and 2. The second improvement costs twice as much
// as the first. Its extra benefits apply to future jobs, including old saves.
const xpPercent=[0,20,50] as const;
const extraUnits=[0,1,3] as const;
const gatherSeconds=[30,25,15] as const;
const stackLimit=[50,75,100] as const;
export const medicineHealing=[30,35,45] as const;
export const capacity=(w:Works)=>stackLimit[w.buildings.warehouse];
export const huntTrainingBonus=(xp:number,level:number)=>Math.ceil(xp*xpPercent[level]/100);

/** The full benefit of a single building, before other buildings or gear. */
export function buildingBenefit(id:string,level:number):string{
  if(level!==1&&level!==2)return '';
  const profession=professions.find(p=>craftHalls[p]===id);
  if(profession)return `+${xpPercent[level]}% ${profession} XP`;
  switch(id){
    case 'training':return `+${xpPercent[level]}% XP in all professions`;
    case 'mill':return `+${extraUnits[level]} ${level===1?'plank':'planks'} per batch`;
    case 'foundry':return `+${extraUnits[level]} per iron ingot or copper wire batch`;
    case 'warehouse':return `Store ${stackLimit[level]} of each material`;
    case 'barracks':return `${level+1} expeditions at once`;
    case 'clinic':return `Herbal medicine restores ${medicineHealing[level]} HP`;
    case 'lab':return `+${extraUnits[level]} of each special expedition material`;
    case 'hall':return `+${extraUnits[level]} of the main drop per successful hunt`;
    case 'keep':return `Gathering sites refill in ${gatherSeconds[level]}s`;
    default:return '';
  }
}
const quantity=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const object=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v);
const numbers=(obj:Cost,key:(s:string)=>boolean)=>object(obj)&&Object.entries(obj).every(([k,n])=>key(k)&&quantity(n));
const siteKey=(k:string)=>/^[a-z][a-z0-9-]{0,29}$/i.test(k)&&!(k in Object.prototype);
export function validWorks(w:Works) {
  if(!object(w)||!Array.isArray(w.owned)||!w.owned.every(id=>['tool','gear','vehicle','armor'].includes(byId(id)?.kind??''))||
     new Set(w.owned).size!==w.owned.length)return false;
  const worn=(id:string|null,kind:string)=>id===null||w.owned.includes(id)&&byId(id)?.kind===kind;
  const outfit=(o:CraftedOutfit)=>object(o)&&worn(o.armor,'armor')&&object(o.gear)&&
    Object.entries(o.gear).every(([slot,id])=>w.owned.includes(id)&&byId(id)?.kind==='gear'&&gearSlots[id]===slot);
  return numbers(w.xp,k=>professions.includes(k as Profession))&&numbers(w.counts,k=>Object.hasOwn(gathers,k))&&
    numbers(w.buildings,k=>byId(k)?.kind==='build')&&recipes.every(r=>r.kind!=='build'||w.buildings[r.id]<=2)&&
    numbers(w.meals,k=>byId(k)?.kind==='meal')&&(w.packed===null||w.meals[w.packed]>0)&&
    numbers(w.timers,siteKey)&&outfit(w)&&worn(w.vehicle,'vehicle')&&
    (w.outfits===undefined||object(w.outfits)&&Object.entries(w.outfits).every(([cls,o])=>
      CLASS_IDS.includes(cls as ClassId)&&outfit(o)&&Object.keys(o).every(k=>k==='armor'||k==='gear')))&&
    Array.isArray(w.journeys)&&w.journeys.length<=1+w.buildings.barracks&&
    new Set(w.journeys.map(j=>j?.route)).size===w.journeys.length&&
    new Set(w.journeys.map(j=>j?.leader)).size===w.journeys.length&&
    w.journeys.every(j=>j&&Object.hasOwn(routes,j.route)&&quantity(j.returnAt)&&quantity(j.leader)&&j.leader<=6&&
      numbers(j.loot,k=>Object.hasOwn(materials,k))&&Object.keys(j.loot).length>0&&Object.values(j.loot).every(n=>n>0&&n<=100));
}
export const skill=(h:Hunter,p:Profession)=>p==='Hunter'?h.xp:(worksOf(h).xp[p]??0);
export const tiers=[0,15,40,80,150] as const;
export const rankOf=(value:number)=>tiers.filter(t=>t<=value).length;
function earn(w:Works,p:Profession,xp:number){
  const hall=craftHalls[p];
  const bonus=xpPercent[w.buildings.training]+(hall?xpPercent[w.buildings[hall]]:0);
  w.xp[p]=(w.xp[p]??0)+xp+Math.ceil(xp*bonus/100);
}
export const affords=(h:Hunter,cost:Cost)=>Object.entries(cost).every(([k,n])=>(h.inventory[k]??0)>=n);
export function debit(h:Hunter,cost:Cost){
  if(!affords(h,cost))return false;
  for(const [k,n] of Object.entries(cost))h.inventory[k]-=n;
  return true;
}
function credit(h:Hunter,loot:Cost){
  for(const [k,n] of Object.entries(loot))h.inventory[k]=(h.inventory[k]??0)+n;
}
export function draft(h:Hunter){
  const next=structuredClone(h);
  return Object.assign(next,{works:worksOf(next)});
}
export const describe=(c:Cost)=>Object.entries(c).map(([k,n])=>'+'+n+' '+k).join(' · ');
export const saveError='Not saved. Check storage or reopen Crafting to refresh.';
export const cooldown=(key:string,now=Date.now(),w=loadWorks())=>Math.max(0,Math.ceil(((w.timers[key]??0)-now)/1000));
/** Each visit yields staples and a rotating find. A full stack never erases existing supplies. */
export function collect(h:Hunter,source:Source,key:string,now=Date.now()){
  const next=draft(h),w=next.works,meta=gathers[source];
  if(!siteKey(key)||!meta||cooldown(key,now,w))return null;
  const step=w.counts[source]??0,rank=rankOf(skill(h,meta.profession)),tool=w.owned.includes(meta.tool);
  const pool=Object.keys(materials).filter(k=>materials[k].source===source);
  const common=pool.filter(k=>materials[k].rarity==='Common');
  const extra=pool.filter(k=>materials[k].rarity==='Uncommon');
  const rare=pool.filter(k=>materials[k].rarity==='Rare');
  const epic=pool.filter(k=>materials[k].rarity==='Epic');
  const loot:Cost={};
  function add(k:string,n:number){
    if(!k)return;
    const amount=Math.min(n,capacity(w)-(next.inventory[k]??0)-(loot[k]??0));
    if(amount>0)loot[k]=(loot[k]??0)+amount;
  }
  common.forEach((k,i)=>add(k,(i===step%common.length?5:2)+Number(tool)*2+Number(rank>=4)));
  extra.forEach(k=>add(k,2+Number(tool)+Number(rank>=3)));
  function find(space:string[],n:number){
    for(let i=0;i<space.length;i++){
      const k=space[(step+i)%space.length];
      if((next.inventory[k]??0)<capacity(w)){add(k,n);break;}
    }
  }
  if(rank>=2||tool)find(rare,rank>=5?2:1);
  if(rank>=3&&(step%2===0||tool||!Object.keys(loot).length))find(epic,1);
  if(!Object.keys(loot).length)return null;
  credit(next,loot);
  w.counts[source]=step+1;
  earn(w,meta.profession,15);
  if(key!=='wreck')w.timers[key]=now+gatherSeconds[w.buildings.keep]*1000;
  return {next,loot};
}
export function gather(source:Source,key:string){
  const h=loadHunter(),remaining=cooldown(key,Date.now(),worksOf(h));
  if(remaining)return 'Returns in '+remaining+'s';
  const result=collect(h,source,key);
  if(!result)return 'Stacks full · Refine supplies or upgrade the warehouse';
  if(!saveHunter(result.next,h))return saveError;
  return describe(result.loot);
}

export const ownsRecipe=(h:Hunter,r:Recipe)=>r.stitchId?!!h.stitches?.owned.includes(r.stitchId):!!h.works?.owned.includes(r.id);
export function requirements(h:Hunter,r:Recipe){
  const w=worksOf(h),level=r.kind==='build'?w.buildings[r.id]:0;
  const cost=r.supplied?{}:Object.fromEntries(Object.entries(r.cost).map(([k,n])=>[k,n*(1+level)]));
  const output={...r.output};
  const facility=r.id==='planks'?'mill':['ingot','copper'].includes(r.id)?'foundry':null;
  if(facility)for(const k in output)output[k]+=extraUnits[w.buildings[facility]];
  const reason=level>=2?'Fully upgraded':ownsRecipe(h,r)?'Already crafted':
    r.lodge&&!h.records[r.lodge].crafted?'Forge '+BEASTS[r.lodge].set+' at the Lodge first':
    r.building&&w.buildings[r.building]<(r.level??1)?byId(r.building)?.name+' level '+(r.level??1)+' needed':
    skill(h,r.profession)<(r.requires??0)?r.profession+' · '+r.requires+' XP needed':
    !affords(h,cost)?'Gather missing materials':
    Object.entries(output).some(([k,n])=>(h.inventory[k]??0)+n>capacity(w))?'No room in warehouse':'';
  return {cost,reason,level,output};
}
const outfitFor=(w:Works,cls?:ClassId):CraftedOutfit=>cls?w.outfits?.[cls]??w:w;
export const gearFor=(h:Hunter,cls:ClassId):Record<string,string>=>h.works?{...outfitFor(h.works,cls).gear}:{};
export const armorFor=(h:Hunter,cls:ClassId)=>h.works?outfitFor(h.works,cls).armor:null;
export function equipped(w:Works,id:string,cls?:ClassId){
  const outfit=outfitFor(w,cls);
  return outfit.armor===id||w.vehicle===id||Object.values(outfit.gear).includes(id)||w.packed===id;
}
function personal(w:Works,cls:ClassId){
  w.outfits??={};
  return w.outfits[cls]??={armor:w.armor,gear:{...w.gear}};
}
function toggle(h:Hunter & {works:Works},r:Recipe,cls?:ClassId){
  const w=h.works,id=r.id,remove=equipped(w,id,cls);
  if(r.kind==='meal'&&w.meals[id])w.packed=remove?null:id;
  else if(!w.owned.includes(id))return false;
  else if(r.kind==='vehicle')w.vehicle=remove?null:id;
  else if(r.kind==='gear'||r.kind==='armor'){
    const outfit=cls?personal(w,cls):w;
    if(r.kind==='armor'){
      outfit.armor=remove?null:id;
      if(!cls)h.equipped=null;
    }else if(remove)delete outfit.gear[gearSlots[id]];
    else outfit.gear[gearSlots[id]]=id;
  }else return false;
  return true;
}
/** The station edits one character. A shared unlock may be worn by any number of squad members. */
export function equipFor(h:Hunter,cls:ClassId,id:string){
  const r=byId(id);
  if(!CLASS_IDS.includes(cls)||!r||(r.kind!=='armor'&&r.kind!=='gear'))return null;
  const next=draft(h);
  return toggle(next,r,cls)?next:null;
}
export function clearOutfit(h:Hunter,cls:ClassId){
  if(!CLASS_IDS.includes(cls))return null;
  const next=draft(h);
  next.works.outfits={...next.works.outfits,[cls]:{armor:null,gear:{}}};
  return next;
}
export function copyOutfit(h:Hunter,cls:ClassId){
  if(!CLASS_IDS.includes(cls))return null;
  const next=draft(h),{armor,gear}=outfitFor(next.works,cls);
  next.works.outfits=Object.fromEntries(CLASS_IDS.map(id=>[id,{armor,gear:{...gear}}]));
  return next;
}
/** The original guild shares one outfit until the first personal fitting. */
export function equip(h:Hunter,id:string,cls?:ClassId){
  if(cls!==undefined&&!CLASS_IDS.includes(cls))return null;
  const r=byId(id),next=draft(h);
  return r&&toggle(next,r,next.works.outfits?cls:undefined)?next:null;
}
export function craft(h:Hunter,id:string,{autoEquip=true,bonusXp=0,cls}:{autoEquip?:boolean;bonusXp?:number;cls?:ClassId}={}){
  const r=byId(id);
  if(!r||!quantity(bonusXp)||r.stitchId&&bonusXp!==0&&bonusXp!==5||cls!==undefined&&!CLASS_IDS.includes(cls))return null;
  const {reason,cost,output}=requirements(h,r);
  if(reason)return null;
  const next=draft(h),w=next.works;
  debit(next,cost);
  if(r.kind==='build')w.buildings[id]++;
  else if(r.kind==='refine')credit(next,output);
  else if(r.kind==='meal')w.meals[id]=(w.meals[id]??0)+1;
  else if(!r.stitchId){w.owned.push(id);if(autoEquip)toggle(next,r,w.outfits?cls:undefined);}
  const reward=r.stitchId??r.lessonReward;
  if(reward)next.stitches=grantStitch(next,reward).stitches;
  earn(w,r.profession,r.xp);
  w.xp[r.profession]+=bonusXp;
  return next;
}
export function expeditionMeal(id:string){return expeditionFood.includes(id);}
export function consumeProvision(h:Hunter){
  const next=draft(h),w=next.works,id=w.packed;
  if(!id||!w.meals[id]||expeditionMeal(id))return null;
  w.meals[id]--; w.packed=null;
  return {next,id};
}
export function dispatch(h:Hunter,route:Route,leader:number,now=Date.now()){
  const next=draft(h),w=next.works,r=routes[route];
  if(!Object.hasOwn(routes,route)||w.journeys.length>=1+w.buildings.barracks||w.journeys.some(j=>j.route===route||j.leader===leader)||
    !quantity(leader)||leader>=7||!debit(next,r.cost))return null;
  let food=w.packed;
  if(food&&expeditionMeal(food)&&(food!=='tonic'||route==='emberdrake')){
    w.meals[food]--;w.packed=null;
  }else food=null;
  const duration=120*(w.vehicle ? .8 : 1)*(food==='repair'||food==='tonic' ? .5 : 1);
  const loot:Cost={[r.cargo]:food==='bread'?12:6};
  r.parts.forEach((part,i)=>loot[part]=(i===0?3:2)+extraUnits[w.buildings.lab]+Number(food==='supply'));
  if(w.owned.includes('hammer'))loot['Scrap metal']=(loot['Scrap metal']??0)+1;
  if(w.vehicle){const k=vehicleCargo[w.vehicle];loot[k]=(loot[k]??0)+2;}
  w.journeys.push({route,leader,returnAt:now+duration*1000,loot});
  return next;
}
export function claim(h:Hunter,route:Route,now=Date.now()){
  const next=draft(h),w=next.works;
  const j=w.journeys.find(j=>j.route===route);
  if(!j||j.returnAt>now)return null;
  // Hold overflow on the returning caravan until the player makes room.
  const loot:Cost={};
  for(const [k,n] of Object.entries(j.loot)){
    const add=Math.min(n,capacity(w)-(next.inventory[k]??0));
    if(add>0){loot[k]=add;j.loot[k]-=add;}
    if(!j.loot[k])delete j.loot[k];
  }
  if(!Object.keys(loot).length)return null;
  credit(next,loot);
  if(!Object.keys(j.loot).length)w.journeys=w.journeys.filter(q=>q!==j);
  return {next,loot};
}
/** Once every remaining stack is full, the scout can give the surplus to the local settlement. */
export function donateOverflow(h:Hunter,route:Route,now=Date.now()){
  const next=draft(h),w=next.works;
  const j=w.journeys.find(j=>j.route===route);
  if(!j||j.returnAt>now||Object.keys(j.loot).some(k=>(next.inventory[k]??0)<capacity(w)))return null;
  w.journeys=w.journeys.filter(q=>q!==j);
  return next;
}
export const extraDrops:Record<keyof Hunter['records'],Cost>={
  thornback:{'Living bark':2,'Forest resin':2},
  frostfang:{},
  stonemaw:{'Amber crystals':2,'Titan fragments':1},
};
/** Attach the extra drops to the same settlement, so a failed save can't duplicate the harvest. */
export function workshopHarvest(reward:ReturnType<typeof concludeHunt>){
  if(!reward.won)return reward;
  const next=draft(reward.next),w=next.works;
  const training=huntTrainingBonus(reward.xp,w.buildings.training);
  next.xp+=training;
  const loot:Cost={...reward.loot};
  const extra:Cost={...extraDrops[reward.id]};
  if(w.owned.includes('kit'))for(const k in loot)extra[k]=(extra[k]??0)+1;
  const first=Object.keys(loot)[0];
  if(w.buildings.hall)extra[first]=(extra[first]??0)+extraUnits[w.buildings.hall];
  credit(next,extra);
  for(const k in extra)loot[k]=(loot[k]??0)+extra[k];
  return {...reward,next,loot,xp:reward.xp+training};
}
