import { applyAction, recipes } from '../loot/Economy';
import { expeditions, expeditionRank } from '../loot/ExpeditionRanks';
import { NAMED, RARITIES, SETS, STAT_LABELS, type Stat } from '../loot/Definitions';
import { commit, readLocker } from '../loot/Store';
import { MATERIALS, type Cost, type Profile } from '../loot/Types';
import { resolveWakeBuild, riptideChance, trainWake, wakeRelics, wakeTrack } from '../loot/BlackwakeLoot';
import './blackwakeKit.css';

type Tab='training'|'relics'|'forge';
type State={tab:Tab;note?:string};
const paths=expeditions.blackwake.paths;
type Store=Pick<Storage,'getItem'|'setItem'>;
const tabs={training:'Training',relics:'Equipment',forge:'Forge'};
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const button=(id:string,name:string)=>`<button type="button" data-wake="kit:${id}">${name}</button>`;
const pct=(x:number)=>Math.round(x*100)+'%';
const num=(s:string,n:number)=>`<span>${s} <b>+${n}</b></span>`;
const cost=(c:Cost)=>Object.entries(c).map(([k,v])=>v+' '+(k==='credits'?k:MATERIALS[k as keyof typeof MATERIALS].toLowerCase())).join(' · ');

function profileBar(p:Profile){
  const stats=resolveWakeBuild(p);
  return `<div class="wk-stats">
    ${num('Health',stats.health)}${num('Shield',stats.shield)}${num('Reserve',stats.supply)}
    <span>Power <b>+${pct(stats.power-1)}</b></span><span>Precision <b>+${pct(stats.crit)}</b></span>
    <span>Melee <b>+${pct(stats.melee)}</b></span><span>Pulse <b>+${pct(stats.pulse)}</b></span>
    <span>Cooldown <b>−${pct(stats.haste)}</b></span><span>Companion healing <b>+${pct(stats.aid)}</b></span>
    <span>Movement <b>+${pct(stats.speed)}</b></span>
    ${stats.echo?'<span>Echo <b>active</b></span>':''}</div>`;
}
function training(p:Profile){
  const t=wakeTrack(p),r=expeditionRank('blackwake',t);
  const options=Object.entries(paths).map(([key,path])=>{
    const n=t.training[key]??0;
    const action=n===path.steps.length?'<strong>Mastered</strong>':
      r.available?button('train:'+p.revision+':'+key,'Train '+path.name):'';
    return `<section>
      <div><b>${path.name} · ${n} / ${path.steps.length}</b>
        <div>${path.steps.map((step,i)=>`<span class="${i<n?'wk-trained':i===n?'wk-next':''}">${step}</span>`).join(' › ')}</div>
      </div>${action}</section>`;
  });
  return `<div class="wk-paths">${options.join('')}</div>
    <div class="wk-row"><span>${r.available} point${r.available===1?'':'s'} ready &nbsp; · &nbsp; Choose up to six skills.</span>
    ${r.spent?button('train:'+p.revision+':reset','Reset for free'):''}</div>
    <div class="wk-note">Bosses, treasure and trials grant mastery. Train here before entering a room. Reach rank six to earn one star alloy per 350 additional mastery.</div>`;
}
const relics=new Set<string>(wakeRelics);
function gear(p:Profile){
  const pieces=p.items.filter(i=>i.named&&relics.has(i.named)||i.set==='hunter'&&i.slot==='gloves');
  // Show each signature and the set piece with the best available roll.
  const rows=[...wakeRelics,'hunter-gloves'].map(id=>{
    const gloves=id==='hunter-gloves';
    const sig=NAMED[id];
    const variants=pieces.filter(i=>gloves?i.set==='hunter'&&i.slot==='gloves':i.named===id);
    const equipped=variants.find(i=>i.slot!=='mod'&&p.equipped[i.slot]===i.id);
    const item=equipped??variants.filter(i=>!i.junk&&!i.stash).sort((a,b)=>b.score-a.score)[0];
    let hint=gloves?'Recover the vault pattern and craft a fourth Hunter piece.':sig.source;
    if(id==='riptide'&&!p.blueprints.includes(id)){
      const n=wakeTrack(p).divers;
      hint='Bell Diver · Story '+riptideChance('story',n)+'% / Normal '+riptideChance('normal',n)+'% / Veteran '+riptideChance('veteran',n)+'% · guaranteed by win four.';
    }
    if(item)hint=(gloves?'Beast Hunter set.':sig.description)+' · Score '+item.score;
    else if(variants.length)hint='Stored or marked as junk. Move this item into the pack in the locker.';
    else if(p.pending.some(i=>i.named===id))hint='Claim your waiting drop in Locker → Records.';
    else if(p.blueprints.includes(id))hint='Pattern recovered · Craft a replacement in the Forge.';
    const rarity=RARITIES[item?.rarity??(gloves?3:sig.rarity)];
    return `<section><div><b style="color:${rarity.color}">${rarity.icon} ${gloves?'Hunter gloves':sig.name}</b>
      <span> · ${rarity.name}</span><div>${hint}</div></div>${item?
        button((equipped?'remove':'equip')+':'+p.revision+':'+item.id,equipped?'Unequip':'Equip'):''}</section>`;
  });
  const count=p.items.filter(i=>i.set==='hunter'&&i.slot!=='mod'&&p.equipped[i.slot]===i.id).length;
  const bonuses=SETS.hunter.bonuses.map((bonus,i)=>{
    const names=Object.entries(bonus).map(([k,n])=>'+'+n+'% '+STAT_LABELS[k as Stat].toLowerCase()).join(', ');
    return `<span class="${count>=i+2?'wk-trained':''}">${i+2} · ${names}</span>`;
  });
  return `<div class="wk-note">Beast Hunter · ${count} worn. One Exotic or Mythic per build.<br>${bonuses.join(' / ')}</div>${rows.join('')}`;
}
function forge(p:Profile){
  const list=recipes(p);
  const offers=[...wakeRelics,'hunter-gloves'].flatMap(id=>{
    const o=list.find(x=>x.id===id);
    if(!o)return [];
    return [`<section><div><b>${id==='hunter-gloves'?'Hunter gloves':o.name}</b>
      <div>${o.locked??cost(o.cost)}</div></div>
      ${o.locked?'':button('craft:'+p.revision+':'+id,'Craft')}</section>`];
  });
  return `<div class="wk-note">${p.credits} credits · ${p.materials.core} ancient cores · ${p.materials.alloy} star alloy
    · ${p.materials.hide} hides · ${p.materials.tech} research</div>${offers.join('')}
    <div class="wk-note">The vault, trial and hidden boss raise Tidewater reputation. Higher standing opens re-crafting at your current level, with fresh traits.</div>`;
}
export function wakeKit({tab,note}:State={tab:'training'},store?:Store){
  const {profile:p,warning}=readLocker(store),t=wakeTrack(p),r=expeditionRank('blackwake',t);
  const bar=`<div class="wk-row"><b>Rank ${r.rank}${r.medals?' · Prestige '+r.medals:''} · ${t.xp} / ${r.next} mastery</b>
    <span>Tidewater reputation ${p.rep.tidewater??0}</span></div>
    <progress aria-label="Expedition mastery" value="${t.xp-r.at}" max="${r.next-r.at}"></progress>`;
  const nav=Object.entries(tabs).map(([id,label])=>`<button type="button" aria-pressed="${id===tab}" data-wake="kit:${id}">${label}</button>`).join('');
  const panel=tab==='training'?training(p):tab==='relics'?gear(p):forge(p);
  return `<div class="wk">
    <div class="wk-nav">${nav}<button type="button" data-wake="kit-back" class="bw-main">Done</button></div>
    ${bar}${profileBar(p)}
    ${note||warning?`<div role="status">${esc(note||warning)}</div>`:''}
    ${panel}<div class="wk-note">Clears · Story ${t.clears.story} · Normal ${t.clears.normal} · Veteran ${t.clears.veteran}
    &nbsp; / &nbsp; Vaults ${t.vaults} · Trials ${t.trials}</div></div>`;
}
export function wakeKitAction(id:string,store?:Store):State{
  const [prefix,action,revision,key]=id.split(':');
  if(prefix!=='kit'||!action)return {tab:'training'};
  if(Object.hasOwn(tabs,action))return {tab:action as Tab};
  const tab=action==='train'?'training':action==='craft'?'forge':'relics';
  const result=commit(p=>{
    if(action==='train')return trainWake(p,key);
    if(action==='craft'&&(relics.has(key)||key==='hunter-gloves'))return applyAction(p,{type:'craft',id:key});
    const i=p.items.find(x=>x.id===key);
    if(i&&i.slot!=='mod'&&(i.named&&relics.has(i.named)||i.set==='hunter'&&i.slot==='gloves')){
      if(action==='equip')return applyAction(p,{type:'equip',id:key});
      if(action==='remove'&&p.equipped[i.slot]===key)return applyAction(p,{type:'unequip',slot:i.slot});
    }
    throw Error('Choose a current item.');
  },Number(revision),store);
  return {tab,note:result.message};
}
