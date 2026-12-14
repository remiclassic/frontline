import { type Game } from '../Game';
import { ACHIEVEMENTS, MEDALS } from '../core/Career';
import { COMPANY, capacity, grade, pins, canWear, projects, storyBond, supperBond, unlocked, works, type HearthData } from '../core/Hearth';
import { classKits } from '../core/Kits';
import { loyalty } from '../core/Loyalty';
import { goalText } from '../sim/Scenario';
import { classPortrait } from '../ui/Portraits';
import { MAPS } from '../world/maps';
import { button as b, grid } from './Guide';

const names=(indices:number[])=>indices.map(i=>COMPANY[i].name).join(' · ');
const money=(n:number)=>n+' crown'+(n===1?'':'s');
const number=(label:string,n:number|string)=>`<span><b>${n}</b><small>${label}</small></span>`;
const stats=(d:HearthData)=>`<div class="wc-ledger">${number('Crowns',d.crowns)}${number('On duty',d.active.length+' / '+capacity(d))}${number('Outings',d.battles)}${number('Wins',d.wins)}</div>`;
const feast=(d:HearthData)=>d.wins>d.feasts?b('feast','Victory supper · '+(d.wins-d.feasts)+' waiting','Celebrate at the hearth · +'+supperBond(d)+' bond for all recruits','campaign',true):'';
const settings=()=>b('modal:settings','Enable your squad in Settings','Warcamp squad & recurring companions','settings');

export function household(d:HearthData,enabled:boolean){
  const last=d.journal[0];
  const recruited=d.members.filter(s=>s.recruited).length;
  const card=(i:number)=>{
    const s=d.members[i],c=COMPANY[i],priority=d.active.indexOf(i);
    const where=priority>=0?'On duty '+(priority+1):s.recruited?'Resting':'Recruit';
    const status=s.completed?'◆ Keepsake':unlocked(s)?'✦ Mission':s.recruited?grade(s)+' · '+s.bond:c.trait;
    return `<button data-camp="member:${i}" class="wc-friend${priority>=0?' wc-duty':''}">${classPortrait(c.cls)}<span>${c.name}<small>${where} · ${status}</small>${s.recruited?`<span class="wc-bond" aria-label="Bond ${s.bond} of 100"><i style="width:${s.bond}%"></i></span>`:''}</span></button>`;
  };
  const rest=COMPANY.map((_,i)=>i).filter(i=>!d.active.includes(i));
  return stats(d)+
    (!enabled?settings():'')+
    feast(d)+
    `<h3>Companions <small>${recruited} / ${COMPANY.length} recruited</small></h3>`+
    grid(...[...d.active,...rest].map(card),b('command','Deploy','Choose your battle','play',true))+
    (last?`<p>Last outing · ${last.win?'Victory':'Returned'} · +${money(last.crowns)}${last.party.length?' with '+names(last.party):''}</p>`:
      '<p>Choose a portrait to recruit for free. Share stories after battle to unlock companion missions.</p>')+
    grid(b('projects','Improve camp',money(d.crowns)+' in store','custom'),b('archive','Hall of keepsakes','History & honours','record'))+
    (d.levels.workshop?b('river','Fish at East Bridge',d.catches+' landed · travel now','scenario'):'')+
    '<small>After your first recruit, companions on duty take open squad slots in order. Fixed scenarios keep their assigned roles.</small>';
}

export function profile(d:HearthData,i:number,enabled:boolean){
  const c=COMPANY[i],s=d.members[i],rank=d.active.indexOf(i),mission=loyalty[i];
  const status=rank>=0?'On duty · '+(rank+1):s.recruited?'Resting':'Available';
  const face=`<div class="wc-profile">${classPortrait(c.cls)}<span><strong>${c.role}</strong> · ${c.trait}<small>${status} · ${c.bio}</small></span></div>`;
  const track=b('track:'+c.name,'Visit '+c.name,'Follow the marker','scenario');
  if(!s.recruited)return face+`<blockquote>“${c.greeting}”</blockquote>`+
    grid(b('recruit:'+i,'Recruit '+c.name,d.active.length<capacity(d)?'Join your squad':'Join the reserves','record',true),track)+
    `<p>${c.relation}</p><small>Recruitment is free. You can rotate your active squad between battles.</small>`;
  const join=rank>=0?b('rest:'+i,'Stand down','Keep your bond'):d.active.length<capacity(d)?
    b('join:'+i,'Call to duty','Join the next outing','play',true):b('hearth','Roll full','Stand down a companion first');
  const priority=rank>0?b('first:'+i,'Put first','Priority for small squads'):track;
  const story=s.completed?c.ending:s.chats>0?c.story:c.greeting;
  const linked='friend' in c?'Friendship · +2 bond when deployed together':'Friendly rivalry · +2 bond for winning together';
  const hint=s.completed?'Replay for the usual battle rewards.':'First victory earns '+c.keepsake.toLowerCase()+', 5 crowns and 20 bond.';
  return face+`<div class="wc-ledger">${number(grade(s),s.bond+'/100')}${number('Outings',s.missions)}${number('Rescues',s.rescues)}${number('Captures',s.banners)}</div>`+
    grid(join,priority)+
    `<blockquote>“${story}”</blockquote>`+
    (s.lastChat!==d.battles?b('story:'+i,s.chats?'Share a meal':c.question,'+'+storyBond(d)+' bond · once per outing','catalog',true):
      '<small>Come back after the next outing to share another meal.</small>')+
    `<p>${c.relation}<small>${linked}</small></p>`+
    `<h3>${s.completed?'◆ ':''}${mission.name}</h3>`+
    (unlocked(s)?`<p>${mission.briefing}<small>${mission.goals.filter(g=>!g.optional).map(goalText).join(' · ')}</small></p>`+
      (!enabled?settings():rank>=0?b('loyalty:'+i,s.completed?'Replay mission':'Set out with '+c.name,mission.minutes+' min · '+hint,'play',true):
        '<small>Call this companion to duty before setting out.</small>'):
      '<p>Unlock with 10 bond and one shared outing. Each outing together gives at least 8 bond.</p>')+
    '<h3>Personal heraldry</h3>'+grid(...pins.map(p=>{
      const equipped=(s.badge??'standard')===p.id;
      return canWear(s,p.id)?b('badge:'+i+':'+p.id,(equipped?'✓ ':'')+p.name,equipped?'Equipped':'Equip clasp',undefined,equipped):
        `<button disabled><span>${p.name}<small>${p.need}</small></span></button>`;
    }))+
    '<h3>Personal field kit</h3>'+
    grid(...classKits(c.cls).map(k=>b('outfit:'+i+':'+k.id,(k.id===s.kit?'✓ ':'')+k.title,k.description,undefined,k.id===s.kit)),rank>0?track:b('archive','Field journal','Stories & honours','record'));
}

export function projectsPage(d:HearthData,post:boolean){
  return stats(d)+
    '<p>Complete a battle for 3 crowns, plus 2 for a victory. Training and editor tests earn no crowns.</p>'+
    (!d.courier?(post?b('delivery','Collect 3 crowns','Crown Courier completed','record',true):b('hall','Earn 3 crowns','Complete Crown Courier','scenario')):'')+
    projects.map(id=>{
      const w=works[id],level=d.levels[id],price=w.costs[level];
      const next=price?(price<=d.crowns?b('build:'+id,(level?'Upgrade':'Build')+' · '+money(price),w.gains[level],'custom',true):
        `<p>${w.gains[level]}<small>${money(price)} · Need ${price-d.crowns} more</small></p>`):'';
      return `<section class="wc-works"><div class="wc-project"><span><strong>${w.name}</strong> · Level ${level} / 2</span>
        <button data-camp="preview:${id}" aria-label="Preview ${w.name} in camp">Preview</button></div>
        ${level?'<small>'+w.gains[level-1]+'</small>':''}${next}</section>`;
    }).join('')+(d.levels.workshop?b('river','Fish at East Bridge','Travel to the fishing club','scenario'):'');
}

export function archive(d:HearthData,g:Game,post:boolean){
  const career=g.career.data;
  const awards=[
    ...(post?['Crown Courier']:[]),
    ...(d.catches?['River keeper · '+d.catches+' fish']:[]),
    ...Object.keys(MEDALS).filter(k=>career.medals[k]).map(k=>MEDALS[k].name+' × '+career.medals[k]),
    ...Object.keys(ACHIEVEMENTS).filter(k=>career.achievements[k]).map(k=>ACHIEVEMENTS[k].name)
  ];
  const letters=COMPANY.flatMap((c,i)=>{
    const s=d.members[i];
    if(!s.chats&&!s.completed)return [];
    return [`<details><summary>${c.name} · ${s.completed?c.keepsake:c.question}</summary><p>${c.story}</p>${s.completed?'<p>“'+c.ending+'”</p>':''}</details>`];
  });
  const entries=d.journal.map(j=>{
    const title=j.story>=0?loyalty[j.story].name:Object.hasOwn(MAPS,j.map)?MAPS[j.map].name:'Custom battlefield';
    return `<div class="wc-entry"><strong>${j.turn} · ${title}</strong> · ${j.win?'Victory':'Returned'} · +${money(j.crowns)}<small>${names(j.party)||'No company members'}</small></div>`;
  });
  return stats(d)+feast(d)+
    `<h3>Companion stories · ${letters.length} / ${COMPANY.length}</h3>`+(letters.join('')||'<p>Share a meal with a recruit to collect their story.</p>')+
    '<h3>Honours</h3><p>'+(awards.join('  ◆  ')||'Your first honours will appear here.')+'</p>'+
    b('modal:stats','Service record','Career & daily challenges','record')+
    '<h3>Field journal · last 20 outings</h3>'+(entries.join('')||'<p>Deploy together to begin your journal.</p>');
}
