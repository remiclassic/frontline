import { arsenalItem, families } from '../core/Arsenal';
import { STAT_DETAILS } from '../loot/Catalog';
import { buildStats, itemStats, weaponStats } from '../loot/Build';
import { MAKERS, MAX_UPGRADE, MODS, RARITIES, SETS, SKILL_VARIANTS, STAT_LABELS, TALENTS, UPGRADED_DEVICES, canRoll, compatible, statCap } from '../loot/Catalog';
import { BAG_CAP, STASH_CAP, equippedSlot, fits, isProtected, platforms, salvage } from '../loot/Economy';
import { isWeaponSlot, type Item, type Profile, type Slot } from '../loot/Types';
import { POWERS, type PowerId } from '../sim/Powers';
import { art } from './LockerArt';
import { blank, bonuses, button, charge, commit, count, escapeText as esc, itemOf, kinds, layout, link,
  meter, price, rule, scroll, search, sections, select, slots, statKeys, statValue, tier, tone, type View } from './LockerCommon';

function host(p:Profile,item:Item){
  return item.kind==='mod'?itemOf(p,Object.keys(p.mods).find(k=>p.mods[k].includes(item.id))):undefined;
}
const mounted=(p:Profile,item:Item)=>!!equippedSlot(p,item)||!!host(p,item);
const duplicates=(p:Profile,i:Item)=>p.items.filter(j=>j.baseId===i.baseId&&j.kind===i.kind&&j.named===i.named).length;
function family(i:Item) {
  const w=i.kind==='weapon'?arsenalItem(i.baseId):undefined;
  return w?families[w.family]:i.kind==='mod'?MODS[i.baseId].socket:i.kind==='skill'?'Active power':slots[i.slot];
}
export function matches(item:Item,query:string){
  const q=query.trim().toLowerCase();
  if(!q)return true;
  const terms=[item.name,item.description,item.source,MAKERS[item.maker].name,
    item.set&&SETS[item.set].name,item.talent&&TALENTS[item.talent].name,
    family(item),slots[item.slot],RARITIES[item.rarity].name,...item.affixes.map(a=>STAT_LABELS[a.stat])];
  return terms.join(' ').toLowerCase().includes(q);
}

const sorts:Record<string,(a:Item,b:Item)=>number>={
  score:(a,b)=>b.score-a.score, level:(a,b)=>b.level-a.level,
  rarity:(a,b)=>b.rarity-a.rarity||b.score-a.score, name:(a,b)=>a.name.localeCompare(b.name),
  value:(a,b)=>b.value-a.value,
};
export function inventoryItems(p:Profile,v:View){
  const rows=p.items.filter(i=>{
    if(!!i.stash!==(v.page==='stash')||v.filter&&i.kind!==v.filter||
        v.rarity&&i.rarity!==Number(v.rarity.slice(1))||!matches(i,v.query))return false;
    switch(v.status){
      case 'worn':return mounted(p,i);
      case 'fresh':return i.fresh||v.selected===i.id;
      case 'junk':return i.junk;
      case 'favorite':return i.favorite;
      case 'locked':return i.locked;
      case 'duplicate':return duplicates(p,i)>1;
      default:return !v.status.startsWith('slot-')||fits(i,v.status.slice(5) as Slot);
    }
  }).reverse();
  return sorts[v.sort]?rows.sort(sorts[v.sort]):rows;
}

export function tile(i:Item,selected:boolean,badge='',id=i.id){
  return button({type:'choose',id},
    `<span class="lk-thumb">${art(i)}</span>
    <span class="lk-id"><b>${esc(i.name)}</b><small>${tier(i)} · ${esc(family(i))}</small>
    ${badge?'<small class="lk-mark">'+badge+'</small>':''}</span>
    <span class="lk-score" title="Gear score">${i.score}<small>Lv ${i.level}</small></span>`,
    {cls:'lk-tile',pressed:selected}).replace('<button','<button '+tone(i));
}

function list(p:Profile,v:View,items:Item[]){
  const stash=v.page==='stash';
  const statuses:Record<string,string>={'':'All tags',fresh:'New',worn:'In use',favorite:'Favorite',locked:'Locked',junk:'Junk',duplicate:'Duplicates'};
  if(v.status.startsWith('slot-'))statuses[v.status]=slots[v.status.slice(5) as Slot];
  const rarities={'':'All tiers',...Object.fromEntries(RARITIES.map((r,n)=>['r'+n,r.icon+' '+r.name]))};
  const filters=`<div class="lk-filters">
    ${search(v.query)}${select('filter','Category',{'':'All gear',...kinds},v.filter)}
    ${select('sort','Sort by',{recent:'Newest',rarity:'Rarity',score:'Score',level:'Level',name:'Name',value:'Value'},v.sort)}
    ${select('rarity','Rarity',rarities,v.rarity)}${select('status','Item tags',statuses,v.status)}
    ${button({type:'clear'},'Reset')}</div>`;
  const junk=p.items.filter(i=>i.junk&&!i.stash&&!isProtected(p,i));
  const bulk=(action:'bulkSell'|'bulkSalvage',label:string)=>commit({type:action},label,{disabled:!junk.length},
    `${action==='bulkSell'?'Sell':'Dismantle'} all ${junk.length} junk items in your inventory, including items hidden by filters? This cannot be undone.`);
  const tools=stash?link('inventory','Move gear here from Inventory'):
    `<div class="lk-bulk" data-count="${junk.length}"><b>Junk · ${junk.length}</b>${bulk('bulkSell','Sell all')}${bulk('bulkSalvage','Dismantle all')}</div>`;
  const rows=items.map(i=>{
    const badges=[
      i.fresh&&'New',equippedSlot(p,i)&&'Equipped',host(p,i)&&'Installed',
      i.favorite&&'★ Favorite',i.locked&&'Locked',i.junk&&'Junk',duplicates(p,i)>1&&'Duplicate',
    ].filter(Boolean);
    return tile(i,i.id===v.selected,badges.join(' · '));
  }).join('');
  return `${filters}${rule(stash?'Personal stash':'Field pack',items.length+' shown')}
    ${scroll(rows||blank('No matches','Try another category or clear your search.',button({type:'clear'},'Clear filters')))}
    ${tools}`;
}

export function hero(i:Item){
  const maker=MAKERS[i.maker];
  return `<div class="lk-hero" ${tone(i)}>
    <div class="lk-art">${art(i,true)}</div>
    <div class="lk-title"><div class="lk-kicker">${tier(i)} · ${esc(family(i))}</div><h2>${esc(i.name)}</h2>
    <span title="${esc(maker.description)}"><b style="color:${maker.color}">${maker.icon}</b> ${maker.name}</span>
    <p>Level ${i.level} · <b>${i.score} GS</b> · Upgrade ${i.upgrade}/${MAX_UPGRADE}</p></div></div>`;
}

function setBonus(p:Profile,i:Item,slot:Slot|undefined) {
  if(!i.set)return '';
  const set=SETS[i.set];
  const current=Object.values(p.equipped).filter(id=>itemOf(p,id)?.set===i.set).length;
  const added=slot&&itemOf(p,p.equipped[slot])?.set!==i.set?1:0;
  return `${rule(set.name,current+' worn'+(added?' → '+(current+added):''))}
    ${set.bonuses.map((b,k)=>`<div class="lk-node ${current>=k+2?'met':''}"><b>${k+2}</b>
      <span>${bonuses(b)}</span>${current>=k+2?'✓':current+added>=k+2?'New':''}</div>`).join('')}`;
}

function trait(i:Item){
  const t=i.talent?TALENTS[i.talent]:undefined;
  const skill=i.kind==='skill'?POWERS[i.baseId as PowerId]:undefined;
  const hunt=i.kind==='weapon'&&arsenalItem(i.baseId)?.family==='hunt';
  return `<p ${i.named?'class="lk-special"':''}>${esc(i.description)}</p>
    ${t?`<p class="lk-special"><b>${t.name}</b> · ${t.description}</p>`:''}
    ${hunt?'<p class="lk-special">Only active in Beast Hunts and Wild Frontiers.</p>':''}
    ${skill?`<p>${skill.name} · Base duration ${skill.duration}s · Cooldown ${skill.cooldown}s</p>
      <p class="lk-special">${i.upgrade>=3?'✓ Active':'Unlock at +3'} · ${SKILL_VARIANTS[i.baseId as PowerId]}</p>
      <p class="lk-special">${i.upgrade>=5?'✓ Active':'Unlock at +5'} · ${UPGRADED_DEVICES[i.baseId as PowerId]}</p>`:''}`;
}

function statsRow(label:string,value:number,ref?:number,unit='',invert=false){
  const delta=ref===undefined?0:Number((value-ref).toFixed(2));
  const sign=delta>0?'+':'';
  const diff=delta?`<span class="${delta>0!==invert?'lk-up':'lk-down'}">${sign}${delta}${unit}</span>`:'<span>—</span>';
  const fmt=(v:number)=>Number(v.toFixed(2))+unit;
  return `<div class="lk-stat"><span>${label}</span><span>${ref===undefined?'':fmt(ref)}</span><b>${fmt(value)}</b>${diff}</div>`;
}

function comparison(p:Profile,i:Item,slot?:Slot){
  const old=slot?itemOf(p,p.equipped[slot]):undefined;
  const ref=old?.id!==i.id?old:undefined;
  const items=i.stash||i.junk?p.items.map(t=>t.id===i.id?{...t,stash:false,junk:false}:t):
    p.items.includes(i)?p.items:[...p.items,i];
  const candidate=slot?{...p,equipped:{...p.equipped,[slot]:i.id},items}:p;
  const weapon=slot&&isWeaponSlot(slot)?slot:null;
  const calc=(profile:Profile,item:Item)=>buildStats(profile,{weapon,power:item.kind==='skill'?item.baseId as PowerId:undefined});
  const after=slot?calc(candidate,i):itemStats(i);
  const before=ref?calc(p,ref):undefined;
  let numbers='';
  if(i.kind==='weapon'){
    const next=weaponStats(i,after),previous=ref&&before?weaponStats(ref,before):undefined;
    numbers=statsRow('Damage',next.dmg,previous?.dmg)+statsRow('Pace',next.rpm,previous?.rpm)+
      statsRow('Reach',next.range,previous?.range,' m');
    if(arsenalItem(i.baseId)?.family!=='melee'){
      numbers+=statsRow('Capacity',next.mag,previous?.mag)+statsRow('Reload',next.reload,previous?.reload,' s',true);
    }
  }else if(i.kind==='skill'){
    const skill=POWERS[i.baseId as PowerId],former=ref?POWERS[ref.baseId as PowerId]:undefined;
    numbers=statsRow('Duration',skill.duration*(1+after.duration/100),
      former&&before?former.duration*(1+before.duration/100):undefined,' s')+
      statsRow('Cooldown',skill.cooldown*(1-after.cooldown/100),
        former&&before?former.cooldown*(1-before.cooldown/100):undefined,' s',true);
  }
  const keys=statKeys(after).filter(k=>before?after[k]!==before[k]:after[k]);
  const stats=keys.map(k=>statsRow(STAT_LABELS[k],after[k],before?.[k],k==='shield'?'':k==='carry'?' kg':'%')).join('');
  return `${ref?'<div class="pc-comparison"><div><small>Equipped</small>'+esc(ref.name)+'</div><div><small>Inspecting</small>'+esc(i.name)+'</div></div>':''}${rule(ref?'Compared with '+esc(ref.name):slot?'Build with this item':'Item bonuses')}
    <div class="lk-stat lk-legend"><span>${ref?'Changes':'Attribute'}</span>
      <span>${ref?'Worn':''}</span><b>${ref?'New':'Value'}</b><span>${ref?'Gain':''}</span></div>
    ${numbers}${stats||(!numbers?'<p>Same bonuses as your current item.</p>':'')}`;
}

export function inspect(p:Profile,i:Item,slot?:Slot){
  return `${trait(i)}${comparison(p,i,slot)}
    ${i.kind!=='mod'?rule('Item bonuses')+'<p>'+bonuses(itemStats(i))+'</p>':''}
    ${i.affixes.map(({stat})=>STAT_DETAILS[stat]?'<p class="lk-special"><b>'+STAT_LABELS[stat]+'</b> · '+STAT_DETAILS[stat]+'</p>':'').join('')}
    ${setBonus(p,i,slot)}
    ${rule('Origin',count(i.value)+' cr')}<p>${esc(i.source)}${i.description===MAKERS[i.maker].description?'':' · '+MAKERS[i.maker].description}</p>`;
}

function modifications(p:Profile,i:Item){
  const parent=host(p,i), weapon=i.kind==='weapon';
  const mods=p.mods[i.id]??[];
  const choices=p.items.filter(other=>!other.stash&&(weapon?compatible(i,other):compatible(other,i)));
  const title=weapon?rule('Attachments',mods.length+' / 4 installed'):rule('Compatible gear',MODS[i.baseId].socket+' socket');
  if(parent)return title+`<p>Installed on ${esc(parent.name)}.</p>`+commit({type:'remove',id:i.id},'Remove attachment');
  const rows=choices.map(other=>{
    const target=weapon?i:other, mod=weapon?other:i;
    const installed=host(p,mod),here=installed?.id===target.id;
    const name=esc(other.name);
    const badge=here?'Installed':installed?'In use on '+esc(installed.name):equippedSlot(p,target)?'Equipped':'';
    const info=weapon?bonuses(itemStats(mod)):(p.mods[target.id]?.length??0)+' / 4 installed';
    const action=here?commit({type:'remove',id:mod.id},'Remove'):
      commit({type:'install',id:mod.id,weapon:target.id},'Install',{disabled:!!installed});
    return `<div class="lk-row" ${tone(other)}><span class="lk-thumb">${art(other)}</span>
      <span>${link('inventory',name,'',other.id)} <small>${tier(other)} · ${badge}</small>
      <small>${info}</small></span>${action}</div>`;
  }).join('');
  return title+'<p>One attachment per socket. Remove an installed attachment before switching it.</p>'+
    (rows||blank('Nothing compatible','Try the workshop to make matching gear.',link('forge','Workshop',weapon?'mod':'weapon')));
}

function recalibration(p:Profile,i:Item,protectedItem:boolean){
  const id=i.id;
  const upgrade=i.upgrade<MAX_UPGRADE?charge(p,{type:'upgrade',id},'Upgrade to +'+(i.upgrade+1)):'Maximum upgrade';
  const affixes=i.affixes.map(({stat,value},index)=>{
    const cap=statCap(i,stat);
    const stored=p.library[stat]??0;
    const changes=statKeys(p.library).filter(k=>canRoll(i,k)&&!i.affixes.some((a,j)=>j!==index&&a.stat===k)&&
      (k!==stat||Math.min(p.library[k]!,statCap(i,k))>value));
    const replace=i.calibrated===undefined||i.calibrated===index?
      changes.map(k=>charge(p,{type:'calibrate',id,index,stat:k},
        'Replace with '+STAT_LABELS[k]+' '+statValue(k,Math.min(p.library[k]!,statCap(i,k))),false,
        `Recalibrate ${STAT_LABELS[stat]} on ${i.name}? Only this attribute can be recalibrated afterward.`)).join(''):
        '<p>Recalibration is bound to another attribute.</p>';
    return `<div class="lk-roll">
      ${rule(STAT_LABELS[stat]+(i.calibrated===index?' · Calibrated':''),statValue(stat,value)+' / '+statValue(stat,cap))}
      ${meter(value/cap,STAT_LABELS[stat])}
      <div class="lk-actions">
        ${value<cap?charge(p,{type:'optimize',id,index},'Optimize'):'<span>At maximum</span>'}
        ${stored<value?commit({type:'extract',id,index},'Extract & destroy',{disabled:protectedItem,cls:'lk-danger'},
          `Destroy ${i.name} to store ${statValue(stat,value)} ${STAT_LABELS[stat]} in your library? This cannot be undone.`):''}
        ${replace}</div></div>`;
  }).join('');
  return `<div class="lk-row"><span><b>Upgrade ${i.upgrade}/${MAX_UPGRADE}</b><small>Improve the item's base bonus.</small></span>${upgrade}</div>
    ${i.kind==='weapon'||i.kind==='mod'?modifications(p,i):''}
    ${rule('Recalibration',button({type:'page',page:'forge',section:'stock'},'Library',{cls:'lk-link'}))}
    <p>Optimize a roll or extract it into the library. Extracting destroys the entire item. Each item can replace one attribute with a compatible library roll.</p>
    ${protectedItem?'<p>Protected items cannot be extracted.</p>':''}
    ${affixes||'<p>No rolled attributes on this piece.</p>'}
    ${rule('Stored rolls')}<p>${bonuses(p.library)||'No rolls extracted yet.'}</p>`;
}

function manage(p:Profile,i:Item){
  const id=i.id,protectedItem=isProtected(p,i);
  const usedBy=Object.keys(p.fleet).filter(key=>Object.values(p.fleet[key]).includes(id)).map(key=>platforms[key]);
  const saved=Object.entries(p.loadouts).filter(([,l])=>Object.values(l.equipped).includes(id)||l.mods[id]?.length||
    Object.values(l.mods).some(mods=>mods.includes(id))).map(([name])=>esc(name));
  const destroy=(type:'sell'|'salvage',label:string,reward:string)=>
    commit({type,id},label+'<small>'+reward+'</small>',{disabled:protectedItem,cls:'lk-danger'},
      `${label} ${i.name} for ${reward}? This cannot be undone.${saved.length?' Saved loadouts use this item.':''}`);
  return `${rule('Tags',duplicates(p,i)+' owned')}
    <div class="lk-actions">
      ${commit({type:'favorite',id},i.favorite?'★ Favorite':'☆ Favorite',{pressed:!!i.favorite})}
      ${commit({type:'lock',id},i.locked?'Unlock':'Lock',{pressed:!!i.locked})}
      ${!i.stash?commit({type:'junk',id},i.junk?'Clear junk':'Mark as junk',{disabled:protectedItem,pressed:!!i.junk}):''}
    </div>
    ${saved.length?'<p>Saved in '+saved.join(', ')+'.</p>':''}
    ${usedBy.length?'<p>Assigned to '+usedBy.join(', ')+'. '+button({type:'page',page:'garage',section:'fleet'},'Open fleet',{cls:'lk-link'})+'</p>':''}
    ${rule('Storage')}
    ${commit({type:'stash',id},i.stash?'Return to inventory':'Move to stash',{disabled:mounted(p,i)||!!usedBy.length||!!saved.length})}
    ${mounted(p,i)?'<p>Remove from your loadout before storing.</p>':''}
    ${!i.stash?rule('Exchange')+
      (protectedItem?'<p>This item is protected. Remove it from use and clear favorites and locks before selling or dismantling.</p>':'')+
      '<div class="lk-actions">'+destroy('sell','Sell',i.value+' cr')+destroy('salvage','Dismantle',price(salvage(i)))+'</div>':''}`;
}

function turntable(p:Profile,i:Item){
  const mods=(p.mods[i.id]??[]).map(id=>itemOf(p,id)?.name).filter(Boolean);
  const maker=MAKERS[i.maker];
  return `<div class="lk-stand" ${tone(i)}>
    <div class="lk-kicker">${tier(i)} · ${maker.icon} ${maker.name}</div>
    <h2>${esc(i.name)}</h2>
    <div data-stage><div class="lk-art">${art(i,true)}</div></div>
    <div class="lk-turn">${[['left','↶','Turn left'],['right','↷','Turn right'],['reset','Reset','Reset view'],['out','−','Zoom out'],['in','+','Zoom in']].map(([id,label,title])=>
      '<button data-turn="'+id+'" aria-label="'+title+'" title="'+title+'">'+label+'</button>').join('')}</div>
    <small>Drag to rotate · Finish ${i.seed.toString(16).padStart(8,'0').toUpperCase()}</small>
    ${mods.length?rule('Fitted attachments')+'<p>'+mods.map(n=>esc(n!)).join(' · ')+'</p>':''}
  </div>`;
}

function itemDetail(p:Profile,v:View,i:Item){
  const worn=equippedSlot(p,i), options:Slot[]=i.slot==='mod'?[]:i.kind==='skill'?['skill1','skill2']:
    i.slot==='tech1'||i.slot==='tech2'?['tech1','tech2']:[i.slot];
  const slot=worn??(v.compare&&options.includes(v.compare)?v.compare:options.find(s=>!p.equipped[s])??options[0]);
  const compare=!worn&&options.length>1?options.map(s=>button({type:'compare',slot:s},slots[s],{pressed:s===slot})).join(''):'';
  const id=i.id;
  const main={cls:'lk-gold'};
  const parent=host(p,i);
  const action=i.stash?commit({type:'stash',id},'Take from stash',main):
    worn?commit({type:'unequip',slot:worn},'Unequip · '+slots[worn],main):
    parent?commit({type:'remove',id},'Remove from '+esc(parent.name),main):
    slot?commit({type:'equip',id,slot},'Equip · '+slots[slot],main):button({type:'section',id:'modify'},'Install…',main);
  const sub=v.section||'inspect';
  const controls=sections(i.stash?{inspect:'Inspect',model:'3D',manage:'Manage'}:{inspect:'Inspect',model:'3D',modify:'Modify',manage:'Manage'},sub);
  const body=sub==='modify'&&!i.stash?recalibration(p,i,isProtected(p,i)):sub==='manage'?manage(p,i):inspect(p,i,slot);
  return `<div class="lk-toolbar">${compare}${action}</div>${controls}
    ${scroll(sub==='model'?turntable(p,i):hero(i)+body,'detail')}`;
}

export function inventory(p:Profile,v:View){
  const items=inventoryItems(p,v),chosen=items.find(i=>i.id===v.selected)??items[0];
  v.selected=chosen?.id??'';
  const full=p.items.filter(i=>!i.stash).length>=BAG_CAP;
  return layout(list(p,v,items),chosen?itemDetail(p,v,chosen):blank(v.page==='stash'?'Personal stash':'Field pack',
    v.page==='stash'?'Store up to '+STASH_CAP+' pieces. Select an item in Inventory and choose Manage.':
      full?'Clear the filters to manage gear.':'Find gear in the field or craft your first item.',
    v.page==='stash'?link('inventory','View inventory'):link('forge','Open workshop',v.filter)));
}
