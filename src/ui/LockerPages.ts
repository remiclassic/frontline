import { arsenal, families, familyIds } from '../core/Arsenal';
import { FIELD_IDS } from '../core/FrontierLedger';
import { buildStats } from '../loot/Build';
import { NAMED, RARITIES, SETS, SPECS, STAT_CAPS, STAT_LABELS } from '../loot/Catalog';
import { affordable, currentWeek, emptyWeek, levelOf, PENDING_CAP, platformBuild, platformSlots, platforms, recipes, space, targets, vendor } from '../loot/Economy';
import { ARMOR_SLOTS, MATERIALS, MECH_SLOTS, SKILL_SLOTS, VEHICLE_SLOTS, WEAPON_SLOTS,
  type Kind, type Material, type Offer, type Profile, type Slot, type Supply } from '../loot/Types';
import { FACTIONS } from '../sim/Factions';
import { POWERS, type PowerId } from '../sim/Powers';
import { abilityIcon } from './AbilityIcons';
import { crest, fieldGuide } from './FrontierCrests';
import { art } from './LockerArt';
import { blank, bonuses, button, charge, commit, costKeys, count, escapeText as esc, itemOf, kinds, layout, link,
  materialNames, meter, percent, price, rule, scroll, search, sections, select, slots, statKeys, tier, tone, type View } from './LockerCommon';
import { hero, inspect, inventory, matches, tile } from './LockerGear';
import { warIcon } from './WarTableIcons';
import { lockerOperation } from './LockerOperation';
import { legendaryPanel } from './LockerLegendary';
import { garageSystems } from './LockerFleet';
import { frostfallRecords } from './LockerFrostfall';
import { weeklyOperation } from '../loot/Operations';
import { icon } from './WorkshopArt';

const supplies:Record<Supply,[string,string,string]>={
  ammo:['Supply pouch','Restores half your reserve.','supply'],
  medical:['Field dressing','Heals 40 HP and stops bleeding.','medkit'],
  repair:['Repair kit','Restores 25% hull or mends a damaged component.','repair'],
};
const materials:Partial<Record<Material,string>>={scrap:'scrap',tech:'journey',hide:'hunt',core:'ore',alloy:'refine',crystal:'journey'};
function stock(p:Profile){
  return `<div class="lk-stock">${(Object.keys(MATERIALS) as Material[]).map(k=>
    `<span>${icon(materials[k]??'hunt')}${MATERIALS[k]} <b>${count(p.materials[k])}</b></span>`).join('')}</div>`;
}
export function points(p:Profile){
  return levelOf(p.xp).points-Object.values(p.specs).reduce((a,b)=>a+b,0);
}
export function gearScore(p:Profile){
  const ids=Object.values(p.equipped);
  return ids.length?Math.round(ids.reduce((total,id)=>total+(itemOf(p,id)?.score??0),0)/ids.length):0;
}

function group(p:Profile,name:string,slotList:readonly Slot[],kind:Kind){
  return rule(name,link('inventory','Browse',kind))+`<div class="lk-kit">${slotList.map(slot=>{
    const item=itemOf(p,p.equipped[slot]);
    const contents=item?`<span class="lk-thumb" ${tone(item)}>${art(item)}</span>
      <span><small>${slots[slot]} · ${item.score} GS</small><b>${esc(item.name)}</b></span>`:
      `${warIcon(kind==='skill'?'training':kind==='weapon'?'play':kind==='armor'?'customize':'settings')}
      <span><small>${slots[slot]}</small>Choose…</span>`;
    return button({type:'page',page:'inventory',filter:kind,item:item?.id,slot},contents,{cls:'lk-equipped'});
  }).join('')}</div>`;
}

function loadouts(p:Profile,v:View){
  const names=Object.keys(p.loadouts);
  return `${rule('Saved loadouts',names.length+' / 6')}
    <p>Save equipped items, installed attachments and specializations together.</p>
    <div class="lk-save"><input data-name maxlength="24" aria-label="Loadout name" value="${esc(v.name)}" placeholder="Loadout name">
    ${button({type:'saveAs'},'Save',{cls:'lk-gold'})}</div>
    ${names.map(name=>{
      const n=Object.keys(p.loadouts[name].equipped).length;
      return `<div class="lk-row"><span><b>${esc(name)}</b><small>${n} pieces</small></span>
        ${commit({type:'load',name},'Load')}${commit({type:'save',name},'Replace',{},'Overwrite '+name+' with the current loadout?')}
        ${commit({type:'delete',name},'Delete',{cls:'lk-danger'},'Delete '+name+'? All items will stay in your inventory.')}</div>`;
    }).join('')}`;
}
function stats(p:Profile,garage:boolean,platform?:'vehicle'|'mech'){
  const active=buildStats(p,{weapon:garage?null:'primary'});
  const keys=statKeys(active).filter(k=>platform?k.startsWith(platform):garage===/^(vehicle|mech)/.test(k)&&(garage||active[k]));
  return rule(garage?'Pilot & crew bonuses':'PvE bonuses · Primary in hand')+
    (keys.map(k=>`<div class="lk-gauge"><span>${STAT_LABELS[k]}</span>
      ${meter(Math.abs(active[k])/STAT_CAPS[k],STAT_LABELS[k])}
      <b class="${active[k]<0?'lk-down':''}">${k==='shield'?'+'+active[k]:k==='carry'?'+'+active[k]+' kg':percent(active[k])}</b></div>`).join('')||
      '<p>Equip gear or invest in a specialization to build your bonuses.</p>');
}
function fleet(p:Profile,v:View){
  const labels=Object.fromEntries(Object.entries(platforms).map(([key,name])=>[key,name+(p.fleet[key]?' · Fitted':'')]));
  const id=v.selected||Object.keys(labels)[0];
  const keys=platformSlots(id), category=keys[0].startsWith('mech')?'mech':'vehicle';
  const current=platformBuild(p,id),hasFit=!!p.fleet[id];
  const ready=keys.some(k=>p.equipped[k])&&(!hasFit||keys.some(k=>p.equipped[k]!==current.equipped[k]));
  const rows=keys.map(key=>{
    const part=itemOf(current,current.equipped[key]);
    return `<div class="lk-row">${part?'<span class="lk-thumb" '+tone(part)+'>'+art(part)+'</span>':warIcon('settings')}
      <span><small>${slots[key]}</small>${part?link('inventory',esc(part.name),part.kind,part.id):'Empty'}</span>
      ${part?'<b>'+part.score+' GS</b>':''}</div>`;
  }).join('');
  return `${rule('Vehicle or mech',Object.keys(p.fleet).length+' fitted')}
    ${select('platform','Vehicle or mech',labels,id)}
    ${rule(hasFit?'Assigned parts':'Using defaults',platforms[id])}
    ${rows}
    <div class="lk-actions">
      ${commit({type:'assign',id},hasFit?'Replace fitting':'Assign current parts',{cls:'lk-gold',disabled:!ready},
        hasFit?'Replace the saved parts on '+platforms[id]+' with the current '+category+' slots?':undefined)}
      ${hasFit?commit({type:'unassign',id},'Use defaults',{},'Clear the fitting on '+platforms[id]+'? All parts stay in your pack.'):''}
    </div>
    <p>Equip ${category} parts, then assign those three slots here. This fitting replaces the defaults, including empty slots. Assigned parts stay protected until you clear the fitting.</p>
    ${stats(current,true,category)}`;
}
function overview(p:Profile,v:View){
  const garage=v.page==='garage';
  const left=garage?
    group(p,'Vehicle',VEHICLE_SLOTS,'vehicle')+group(p,'Mech',MECH_SLOTS,'mech')+
    '<p>Choose a slot to inspect or change equipment. Each platform has its own three slots.</p>':
    group(p,'Weapons',WEAPON_SLOTS,'weapon')+group(p,'Armor',ARMOR_SLOTS,'armor')+
    group(p,'Active powers',SKILL_SLOTS,'skill')+link('garage','Vehicle and mech equipment');
  const sets=Object.entries(SETS).map(([id,set])=>{
    const n=Object.values(p.equipped).filter(key=>itemOf(p,key)?.set===id).length;
    return n?rule(set.name,n+' equipped')+set.bonuses.map((b,i)=>
      `<div class="lk-node ${i+2<=n?'met':''}"><b>${i+2}</b><span>${bonuses(b)}</span>${i+2<=n?'✓':''}</div>`).join(''):'';
  }).join('');
  const guidance=garage?'The pilot uses speed and resistance. Weapon systems benefit the gunner.':
    'Gear takes effect on deployment. Class tools keep their slots. Hunt weapons apply in Beast Hunts and Wild Frontiers. Equip up to one Exotic or Mythic.';
  const tabs=sections(garage?{summary:'Overview',fleet:'Fleet',systems:'Systems',loadouts:'Saved'}:
    {summary:'Overview',loadouts:'Saved loadouts'},v.section||'summary');
  const right=v.section==='systems'?garageSystems(p,v.selected):v.section==='fleet'?fleet(p,v):v.section==='loadouts'?loadouts(p,v):
    `<div class="lk-banner ${garage?'lk-fleet':''}"><h2>${garage?'Motor pool':'Field loadout'}</h2>
    <p>${guidance}</p></div>${stats(p,garage)}
    <p>In PvE, bonuses apply to your next deployment. Skyfall, Mech Battles and symmetric Colossus matches disable stat bonuses, signature effects and workshop supplies. Story and training use their own kits.</p>
    ${garage?link('forge','Craft vehicle parts','vehicle')+link('forge','Craft mech parts','mech'):sets+rule('Specializations',link('skills',points(p)+(points(p)===1?' point free':' points free')))+
      (Object.entries(p.specs).map(([id,n])=>`<p>${SPECS[id].name} · ${n}/5</p>`).join('')||'<p>Choose a branch to unlock passive bonuses.</p>')}`;
  return layout(scroll(left),tabs+scroll(right,'detail'));
}

const roles:Record<string,string>={assault:'rifleman',medic:'medic',engineer:'engineer',recon:'scout',
  heavy:'support',commander:'leader',driver:'crewman',hunter:'thornback',survivor:'bramble',support:'supply'};
function training(p:Profile,v:View){
  const id=v.selected||'assault',spec=SPECS[id],rank=p.specs[id]??0,free=points(p);
  const rows=Object.entries(SPECS).map(([key,s])=>{
    const n=p.specs[key]??0;
    return button({type:'choose',id:key},`${abilityIcon(roles[key])}<span><b>${s.name}</b>
      ${meter(n/s.bonuses.length,s.name)}</span><strong>${n}/${s.bonuses.length}</strong>`,
      {cls:'lk-choice',pressed:key===id});
  }).join('');
  const left=rule('Specializations',free+(free===1?' point free':' points free'))+scroll(rows);
  const nodes=spec.bonuses.map((b,index)=>
    `<div class="lk-node ${index<rank?'met':''}"><b>${index+1}</b>
      <span>${bonuses(b)}</span>${index<rank?'✓':index===rank?'Next':''}</div>`).join('');
  const right=`<div class="lk-banner"><h2>${spec.name}</h2><p>Combine branches freely. Gain a point every two levels, up to 25 points.</p></div>
    ${rule('Passive bonuses','Rank '+rank)}${nodes}
    <div class="lk-actions">${commit({type:'spec',id},rank>=spec.bonuses.length?'Max rank':'Spend 1 point',{cls:'lk-gold',disabled:free<=0||rank>=spec.bonuses.length})}
      ${charge(p,{type:'reset'},'Reset all branches',!Object.keys(p.specs).length,'Refund all specialization points? Your saved loadouts will keep their specializations.')}</div>
    ${group(p,'Active powers',['skill1','skill2'],'skill')}
    <p>Choose two different powers. A module replaces the matching slot on your class ability bar. Recover it once to unlock its workshop pattern.</p>
    ${link('forge','Craft a module','skill')}`;
  return layout(left,scroll(right,'detail'));
}

function recipeMatch(o:Offer,v:View){
  if(v.status==='ready'&&o.locked||v.status==='locked'&&!o.locked)return false;
  if(v.filter==='hunt'){if(!o.id.startsWith('hunt-'))return false;}
  else if(v.filter==='named'){if(!o.item?.named)return false;}
  else if(v.filter&&v.filter!==(o.item?.kind??'supply'))return false;
  return (o.item&&matches(o.item,v.query))||
    [o.description,o.name,o.locked,price(o.cost)].join(' ').toLowerCase().includes(v.query.toLowerCase());
}
function offerView(p:Profile,o:Offer,buy:boolean){
  const i=o.item;
  const intro=i?hero(i):`<div class="lk-banner"><h2>${esc(o.name)}</h2><p>${esc(o.description)}</p></div>`;
  const body=i?inspect(p,i,i.slot==='mod'?undefined:i.slot):
    `<p>${supplies[o.supply!][1]} In PvE, open your Field Pack and choose Workshop supplies.</p>`;
  const rows=costKeys(o.cost).map(k=>{
    const have=k==='credits'?p.credits:p.materials[k],need=o.cost[k]!;
    return `<div class="lk-row"><span>${materialNames[k]}</span>
      <b class="${have>=need?'lk-up':'lk-down'}">${count(have)} / ${count(need)}</b></div>`;
  }).join('');
  const reason=o.locked||(i&&!space(p)?'Make room in your pack.':o.supply&&p.supplies[o.supply]>=20?'Stack full.':
    !affordable(p,o.cost)?'Missing resources.':'');
  const action=commit({type:buy?'buy':'craft',id:o.id},buy?'Buy · '+price(o.cost):'Craft',{cls:'lk-gold',disabled:!!reason});
  const caption=reason?'<span class="lk-down">'+esc(reason)+'</span>':buy?esc(o.description.split(' · ').slice(0,2).join(' · ')):'Ready to craft';
  return `<div class="lk-toolbar">${caption}${action}</div>
    ${scroll(intro+rule('Cost','Held / required')+rows+body,'detail')}`;
}
function suppliesView(p:Profile) {
  return rule('Materials')+stock(p)+rule('Consumables')+
    (Object.keys(supplies) as Supply[]).map(k=>{
      const [label,desc,id]=supplies[k];
      return `<div class="lk-row">${abilityIcon(id)}<span><b>${label}</b><small>${desc}</small></span>
        <b>${p.supplies[k]} / 20</b></div>`;
    }).join('')+'<p>Open your Field Pack in PvE (Backspace by default) and choose Workshop supplies.</p>'+
    rule('Recalibration library')+'<p>In Inventory, choose Modify on an item. Extract a roll to add it here or use an existing roll to recalibrate another piece.</p>'+
    '<p>'+(bonuses(p.library)||'No rolls extracted.')+'</p>'+link('inventory','Modify gear');
}

function market(p:Profile,v:View){
  const buy=v.page==='vendor';
  const options={'':'All gear',...kinds,...(buy?{}:{supply:'Supplies',hunt:'Beast gear',named:'Named gear'})};
  const all=buy?vendor(p):recipes(p),items=all.filter(o=>recipeMatch(o,v));
  // An ordinary roll can share a word with a signature (e.g. Ironfang).
  // Prefer the exact blueprint to a partial name or description match.
  const query=v.query.trim().toLowerCase();
  if(query){
    const rank=(o:Offer)=>{
      const name=o.name.toLowerCase();
      return name===query||name==='the '+query?0:name.startsWith(query)?1:name.includes(query)?2:3;
    };
    items.sort((a,b)=>rank(a)-rank(b));
  }
  const current=items.find(o=>o.id===v.selected)??items[0];
  v.selected=current?.id??'';
  const list=items.map(o=>{
    const species=o.id.startsWith('hunt-')&&o.item?o.item.source.split(' · ')[0]+' · ':'';
    const badge=esc(species)+(o.locked?'Locked':price(o.cost));
    return o.item?tile(o.item,o===current,badge,o.id):
      button({type:'choose',id:o.id},`${abilityIcon(supplies[o.supply!][2])}
      <span><b>${esc(o.name)}</b><small>${badge}</small></span><strong>×${p.supplies[o.supply!]}</strong>`,
      {cls:'lk-choice',pressed:o===current});
  }).join('');
  const filters=`<div class="lk-filters">${search(v.query)}${select('filter','Category',options,v.filter)}
    ${select('status','Unlocks',{'':'All','ready':'Unlocked',locked:'Locked'},v.status)}</div>`;
  const left=filters+rule(buy?'Weekly stock':'Blueprints',items.length+' shown')+
    scroll(list||blank('No matches','Try a different search.',button({type:'clear'},'Clear filters')));
  const showStock=!buy&&v.section==='stock';
  const tabs=buy?'':sections({plan:'Blueprint',stock:'Materials & library'},showStock?'stock':'plan');
  const right=showStock?scroll(suppliesView(p),'detail'):current?offerView(p,current,buy):
    blank('No matches','Reset the filters to see all available options.');
  return layout(left,tabs+right);
}

function weekly(p:Profile){
  const week=p.weekly.week===currentWeek()?p.weekly:emptyWeek();
  const goal=(label:string,n:number,limit:number)=>
    `<div class="lk-gauge"><span>${label}</span>${meter(n/limit,label)}<b>${n>=limit?'✓ ':''}${n} / ${limit}</b></div>`;
  return `<div class="lk-banner"><h2>Weekly orders</h2>
    <p>Earn 100 credits and 1 star alloy per goal. A new week starts on Monday at 00:00 UTC.</p></div>
    ${goal('Missions',week.missions,3)}${goal('Support',week.support,10)}${goal('Bosses',week.bosses,2)}
    ${rule('Field rewards')}
    ${p.pending.length?commit({type:'claim'},'Claim '+esc(p.pending[0].name)+' · '+p.pending.length+'/'+PENDING_CAP+' waiting',{cls:'lk-gold'})+
      '<p>When full, overflow keeps each signature and your rarest finds. The lowest remaining roll converts to credits and materials.</p>':''}
    ${p.history.map(t=>'<p class="lk-receipt">'+esc(t)+'</p>').join('')||'<p>Complete a mission to record your rewards.</p>'}`;
}
function collections(p:Profile){
  const named=Object.keys(NAMED).filter(k=>p.collection.includes(k)).length;
  const signatures=Object.entries(NAMED).map(([id,n])=>{
    const r=RARITIES[n.rarity];
    return `<div class="lk-collection"><b style="color:${r.color}">${r.icon} ${n.name}</b> · ${p.collection.includes(id)?'Found':n.source}
      <small>${n.description}</small></div>`;
  }).join('');
  const progress=familyIds.map(id=>{
    const all=arsenal.filter(a=>a.family===id),n=all.filter(a=>p.collection.includes('weapon-'+a.id)).length;
    return `<div class="lk-gauge"><span>${families[id]}</span>${meter(n/all.length,families[id])}<b>${n} / ${all.length}</b></div>`;
  }).join('');
  const patterns=p.blueprints.map(k=>NAMED[k]?.name??SETS[k]?.name??POWERS[k as PowerId]?.name).join(' · ');
  return rule('Signature collection',named+' / '+Object.keys(NAMED).length)+
    '<p>Discover all '+Object.keys(NAMED).length+' pieces for 3 star alloy.</p>'+signatures+
    rule('Recovered patterns',link('forge','Workshop'))+'<p>'+(patterns||'No patterns found yet.')+'</p>'+
    rule('Arsenal discoveries')+progress;
}
function hunts(p:Profile){
  return rule('Lodge display',p.bosses+' bosses')+'<p>Defeat a beast to unlock its trophy and workshop pattern.</p>'+
    link('forge','Beast gear','hunt')+
    FIELD_IDS.map(id=>{
      const n=p.hunts[id]??0,display=p.display===id;
      return `<div class="lk-row">${crest(id)}<span><b>${fieldGuide[id].name}</b>
        <small>${fieldGuide[id].trophy} · ${n} defeated</small></span>
        ${commit({type:'display',id:display?'':id},display?'Remove':n?'Display':'Locked',{pressed:display,disabled:!n})}</div>`;
    }).join('');
}
function factions(p:Profile){
  return rule('Faction reputation',link('vendor','Merchant'))+
    '<p>Earn 5 reputation with a faction for access to its premium gear. More reputation lowers prices.</p>'+
    Object.values(FACTIONS).map(f=>`<div class="lk-row"><span><b>${f.name}</b>
      <small>${(p.rep[f.id]??0)>=5?'Premium stock unlocked':'Standard stock'}</small></span><b>${p.rep[f.id]??0}</b></div>`).join('');
}
function records(p:Profile,v:View){
  const sectionsById:Record<string,[string,(p:Profile)=>string]>={
    operation:['Weekly operation',p=>{
      const op=weeklyOperation(p);
      return (op.completed?'':button({type:'weekly'},'Deploy · Stage '+(op.stage+1),{cls:'lk-gold'}))+lockerOperation(p);
    }],
    weekly:['Mission rewards',weekly],legendary:['Legendary mission',legendaryPanel],collection:['Collections',collections],
    frostfall:['Frostfall',frostfallRecords],hunts:['Trophies',hunts],rep:['Reputation',factions],
  };
  const current=v.selected||'weekly';
  const menu=Object.entries(sectionsById).map(([key,[label]])=>
    button({type:'choose',id:key},label,{pressed:key===current})).join('');
  const left=`<div class="lk-menu">${menu}</div>${rule('Targeted loot')}
    ${select('target','Targeted loot',targets,p.target)}
    <p>Choose a family, set or resource to favor. Earn rewards for objectives, support and finishing missions.</p>
    ${commit({type:'autoCollect'},'Auto-collect materials · '+(p.autoCollect?'On':'Off'),{pressed:p.autoCollect})}
    <p>Look for beams near objectives, buildings and defeated enemies. Approach on foot and use the pickup prompt. Bosses yield cores and patterns.</p>
    ${rule('Career')}<p>${count(p.xp)} XP · ${p.collection.length} discoveries · ${p.bosses} bosses</p>${stock(p)}`;
  return layout(scroll(left),scroll(sectionsById[current][1](p),'detail'));
}
export function panels(p:Profile,v:View){
  switch(v.page){
    case 'inventory': case 'stash':return inventory(p,v);
    case 'build': case 'garage':return overview(p,v);
    case 'forge': case 'vendor':return market(p,v);
    case 'skills':return training(p,v);
    case 'records':return records(p,v);
  }
}
