import { progressStore } from '../core/CaptainStorage';
import { WOODLAND, CULTURE } from '../render/creatures/Culture';
import { FACTIONS, FACTION_IDS, insigniaSvg, type FactionId } from '../sim/Factions';
import { BATTLEGROUPS, battlegroupsFor } from '../sim/Battlegroups';
import { MAPS } from '../world/maps';
import { fieldOrder, trailFor, trailStep } from '../core/TideAtlas';
import { targets, regions, found, archiveDamaged, realmKey, readRealm, saveRealm, plan, resolveTurn, odds, bonus, fate, keeps, battlefield, recruit, rivalGroup, rivalTickets, neighbours, roll, type Realm } from '../core/Realm';
import { DIFFICULTY, DIFFICULTY_IDS, type Difficulty } from '../config';
import { damageSummary } from '../core/Aftermath';
import { activeRoads, canVisit, goods, industry, kingdom, production, publicWorks, report, roadExists, season, specialty, workCost, type Work } from '../core/Kingdom';
import { SettlementVisit } from './SettlementVisit';
import { chronicle, contractPanel, pages } from './Chronicle';
import { drawAtlas, pins } from './Atlas';
import { migration } from '../core/Migration';
import { reliefOrder, reliefTarget } from '../core/FrontierCommission';
import { OPERATIONS, THREATS } from '../sim/FrontierRules';
import { BEASTS } from '../core/Hunts';
import './kingdom.css';
import { panelHeading } from './PanelHeading';
import type { Game } from '../Game';

const faction=(id:FactionId)=>WOODLAND?CULTURE[id].name:FACTIONS[id].name;
const name=(i:number)=>MAPS[regions[i]].name;
const btn=(a:string,v:string|number,label:string,selected=false,disabled=false)=>`<button class="btn ${selected?'primary':''}" data-act="realm-${a}" data-v="${v}" ${disabled?'disabled':''}>${label}</button>`;
const conditions={Spring:'Morning rain · swollen rivers',Summer:'Clear skies · extra food',Autumn:'Afternoon fog · low visibility',Winter:'Snow at dusk · frozen rivers'};
const labels:Record<Work,string>={upgrade:'Upgrade',rebuild:'Rebuild',road:'Link',muster:'Muster',trade:'Barter'};
function province(r:Realm,i:number) {
  const k=kingdom(r),town=k.towns[i],summary=damageSummary(town.damage);
  const action=(work:Work,suffix='',j=-1)=>{
    const cost=Object.entries(workCost(work,town.level)).map(([good,n])=>n+' '+good).join(' + ');
    return btn('work',work+'/'+j,labels[work]+suffix+'<small>'+cost+'</small>',false,!publicWorks(r,i,work,j));
  };
  const roads=neighbours(i).filter(j=>r.held.includes(j)&&!roadExists(r,i,j));
  const visit=canVisit(r,i)?btn('visit',i,'Visit market<small>'+(town.helped?'Errand complete':'Local errand available')+'</small>',true):'';
  return `<div class="realmCall"><small>${keeps.includes(i)?'Castle':'Settlement'} · Level ${town.level+1} of 3</small><b>${name(i)}</b></div>
    <div class="townOutput">${industry[i]} · ${town.shortage?'Shortage for '+town.shortage+' turn'+(town.shortage===1?'':'s'):'+'+production(r,i)+' '+specialty[i]+' per turn'}</div>
    ${summary?'<div class="townDamage">'+summary+'</div>':''}
    ${r.threat===i?'<small>Market closed during the attack.</small>':''}
    <div class="townActions">${visit}
      ${!fate(r)&&town.level<2?action('upgrade'):''}
      ${summary||town.shortage?action('rebuild'):''}
      ${!fate(r)?roads.map(j=>action('road',' to '+name(j),j)).join(''):''}
    </div>
    <small>${town.shortage?'Rebuild to end shortages, reopen trade and clear all damage.':'Each upgrade adds 1 local good per turn and 4 nearby reinforcements.'}</small>`;
}
function granary(r:Realm,i:number) {
  const k=kingdom(r),links=activeRoads(r).length;
  return `<section class="realmLedger">
    <div><b>Royal stores</b> ${goods.map(g=>`<span>${g} <strong>${k.stock[g]}/12</strong></span>`).join('')}</div>
    <small>${links}/${k.roads.length} routes active · +${Math.min(2,links)} stores per turn. Active routes add 8 reinforcements nearby. Shortages interrupt trade.</small>
    <div class="realmRow">${!fate(r)&&!r.recruited&&r.army<100?btn('work','muster/-1','Muster +'+Math.min(20,100-r.army)+' · 2 food + 1 herbs',false,!publicWorks(r,i,'muster')):''}
    ${!fate(r)?goods.map((good,j)=>j?btn('work','trade/'+j,'2 food → 1 '+good,false,!publicWorks(r,i,'trade',j)):'').join(''):''}</div>
  </section>`;
}
export class RealmUI {
  slot=0;
  target=-1;
  group='combined';
  private damaged:string|null=null;
  private confirm='';
  private note='';
  private shown:Realm|null=null;
  private town=-1;
  private book=-1;
  action(g:Game,act:string,v:string){
    const r=this.shown;
    if(act==='realm-trail'&&r){
      const t=trailFor(regions[Number(v)]),level=kingdom(r).difficulty;
      if(t)g.startFrontier(fieldOrder(t,level==='casual'?'story':level));
      return;
    }
    if(act==='realm')g.audio.kingdom();
    if(act==='realm-relief-return'&&g.state==='results'&&g.match?.frontier?.order.commission){
      this.slot=g.match.frontier.order.commission.slot;
      this.confirm=this.note='';
      g.quit();
      g.ui.openModal('realm');
      return;
    }
    if(act==='realm-relief'&&r){
      this.confirm=this.note='';
      const order=reliefOrder(this.slot,r);
      try{
        if(!order||JSON.stringify(readRealm(this.slot))!==JSON.stringify(r))throw Error('stale');
      }catch{
        this.note='Review the latest campaign turn before taking a relief job.';
        g.ui.openModal('realm');return;
      }
      g.startFrontier(order);return;
    }
    if(act==='realm-hunt'&&r){
      const offer=migration(this.slot,r);
      if(offer){g.openHunts('contracts',offer);return;}
    }
    this.note='';
    if(['realm-slot','realm-return','realm-frontier','realm-manage','realm-new','realm-reset'].includes(act))this.book=-1;
    if(act==='realm-library'&&r)this.book=this.town>=0?this.town:Math.max(0,r.last);
    if(act==='realm-book'&&regions[Number(v)])this.book=Number(v);
    if(act==='realm-return'){this.slot=g.expedition!.slot;g.quit();this.target=this.town=-1;}
    if(act==='realm-slot'){this.slot=Number(v);this.target=this.town=-1;this.group='combined';}
    if(act==='realm-archive'&&this.confirm===act&&this.damaged!==null){
      this.note=archiveDamaged(this.slot,this.damaged)?'Original saved in local backups. Choose a kingdom.':'Slot changed or storage full. Check your saves.';
    }
    if(act==='realm-new'&&FACTION_IDS.includes(v as FactionId)){
      const input=document.querySelector<HTMLInputElement>('#realmSeed')!;
      const difficulty=document.querySelector<HTMLSelectElement>('#realmDifficulty')!.value as Difficulty;
      if(!input.reportValidity())return;
      const seed=input.value?input.valueAsNumber:undefined;
      if(!saveRealm(this.slot,found(v as FactionId,Date.now(),seed,difficulty),null))this.note='Could not create this save. Check browser storage.';
    }
    if(act==='realm-recruit'&&r&&this.confirm===act){
      const next=recruit(r);
      if(!next||!saveRealm(this.slot,next,r))this.note='Cannot recruit. Check stores and slot.';
      else this.note='Army reinforced.';
    }
    if(act==='realm-target')this.target=Number(v);
    if(act==='realm-manage'&&r)this.town=r.held.includes(r.last)?r.last:r.held[0]??-1;
    if(act==='realm-frontier')this.town=-1;
    if(act==='realm-town'&&r?.held.includes(Number(v)))this.town=Number(v);
    if(act==='realm-work'&&r&&(!fate(r)||v==='rebuild/-1')){
      const [kind,j]=v.split('/');
      const next=publicWorks(r,this.town,kind as Work,Number(j));
      if(next&&saveRealm(this.slot,next,r)) {
        this.note=({upgrade:'Workshop improved.',road:'Trade route established.',rebuild:'Reconstruction complete.',trade:'Trade complete.',muster:'Army reinforced.'})[kind]??'';
        g.audio.award();
      } else {this.note='Could not save this project. Check supplies and slot.';g.audio.deny();}
    }
    if(act==='realm-visit'&&r&&canVisit(r,this.town)){
      this.confirm='';
      try{
        if(JSON.stringify(readRealm(this.slot))!==JSON.stringify(r))throw Error('stale');
      }catch{
        this.note='Slot changed. Review the latest turn before visiting.';g.ui.openModal('realm');return;
      }
      void SettlementVisit.enter(g,this.slot,r,this.town);return;
    }
    if(act==='realm-group')this.group=v;
    if(act==='realm-reset'&&r&&this.confirm===act){
      const k=kingdom(r);
      if(!saveRealm(this.slot,found(r.faction,Date.now(),k.seed,k.difficulty),r))this.note='Slot changed or storage unavailable.';
      this.target=this.town=-1;
      this.group='combined';
    }
    if(r&&(act==='realm-go'||(act==='realm-auto'&&this.confirm===act))){
      const e=plan(this.slot,r,this.target,this.group);
      this.confirm='';
      if(act==='realm-go'){
        try{
          if(JSON.stringify(readRealm(this.slot))!==JSON.stringify(r))throw Error('stale');
        }catch{
          this.note='Slot changed or storage unavailable. Review the current turn.';
          g.ui.openModal('realm');return;
        }
        g.ui.closeModal();g.choice.team=e.team;
        g.startMatch(false,false,battlefield(e),null,e);return;
      }
      const next=resolveTurn(e,roll(e));
      if(!saveRealm(this.slot,next,r)){
        this.note='Result unsaved. Check storage or another open tab.';
        g.audio.deny();
      }else g.audio.realmTurn(next.result,!!fate(next));
      this.target=-1;
    }else this.confirm=this.confirm===act?'':act;
    g.ui.openModal('realm');
    // Each campaign action replaces the dialog contents. Restore the originating
    // control so keyboard users can continue through the available regions.
    const selector = act==='realm-group'?'#realmGroup':
      ['realm-library','realm-book'].includes(act)?'[data-act=realm-book][aria-pressed=true]':
      ['realm-target','realm-new','realm-manage','realm-town','realm-frontier'].includes(act)?'.atlas button.chosen':
      act==='realm-work'?`[data-act="realm-work"][data-v="${v}"]:enabled`:
      act==='realm-slot'?'[data-act="realm-slot"].primary':
      ['realm-recruit','realm-reset','realm-auto'].includes(act)?`[data-act="${act}"]`:'';
    if(selector) (document.querySelector<HTMLElement>('#modalBox '+selector)??document.querySelector<HTMLElement>('#modalBox .atlas button.chosen'))?.focus({preventScroll:true});
  }
  render(){
    if(typeof document!=='undefined'&&!document.querySelector('#modal.show'))this.confirm='';
    const previous=this.shown;
    const tabs=[0,1,2].map(i=>btn('slot',i,'Slot '+(i+1),this.slot===i)).join('');
    const top=panelHeading('realm','Grand Campaign',`<span class="realmSlots">${tabs}</span>`)
      +`<strong role="status">${this.note}</strong>`;
    try {this.shown=readRealm(this.slot);this.damaged=null;}catch{
      this.shown=null;
      let raw;
      try {raw=progressStore().getItem(realmKey(this.slot));}catch{return top+'Storage unavailable. Check your browser settings.';}
      if(raw!==this.damaged)this.confirm='';
      this.damaged=raw;
      return top+'<p>This slot is unreadable. Restore a backup or keep the damaged data in a separate local archive and free the slot.</p>'+
        btn('archive',0,this.confirm==='realm-archive'?'Confirm archive':'Archive and free slot');
    }
    const r=this.shown;
    // The same slot can hold a different kingdom after a backup import or a
    // restart in another tab. Never carry over that run's paid force or target.
    if(previous&&previous.id!==r?.id){
      this.target=this.town=this.book=-1;
      this.group='combined';this.confirm='';
    }
    if(!r)return top+`<p>Choose your kingdom. Hold all three castles to win. Each battle saves on this device.</p>
      <div class="founding"><label>Campaign seed <input id="realmSeed" type="number" inputmode="numeric" min="0" max="4294967295" step="1" placeholder="Random"></label>
      <label>Difficulty <select id="realmDifficulty">${DIFFICULTY_IDS.map(id=>`<option value="${id}" ${id==='normal'?'selected':''}>${DIFFICULTY[id].name}</option>`).join('')}</select></label></div>
      <small>Use the same seed to replay a rival, seasonal events and auto rolls. Difficulty affects enemy skill and reinforcements.</small>
      <div class="opgrid">${FACTION_IDS.map(id=>btn('new',id,insigniaSvg(FACTIONS[id],22)+' '+faction(id))).join('')}</div>`;
    if(r.stores<3)this.group='combined';
    const open=targets(r),own=faction(r.faction),enemy=faction(r.rival);
    if(!open.includes(this.target))this.target=open[0]??-1;
    const i=this.target,e=i>=0?plan(this.slot,r,i,this.group):null;
    if(!r.held.includes(this.town))this.town=-1;
    const managing=this.town>=0,chosen=managing?this.town:i,k=kingdom(r),news=report(r);
    const trail=trailFor(regions[chosen]);
    const sighting=migration(this.slot,r);
    const relief=reliefOrder(this.slot,r),town=relief?.commission?.town;
    const map=regions.map((_,j)=>{
      const mine=r.held.includes(j);
      const [x,y]=pins[j];
      const label=(mine?own:enemy)+' · '+name(j)+(r.threat===j?' · Contested':'')+(keeps.includes(j)?' · Castle':'')+(sighting?.town===j?' · '+BEASTS[sighting.id].name+' sighted':'');
      const shortage=k.towns[j].shortage>0;
      return `<button style="left:${x/6}%;top:${y/3.5}%" aria-label="${label}" title="${label}" aria-pressed="${j===chosen}" class="${r.threat===j?'contested':''} ${mine?'owned':''} ${j===chosen?'chosen':''}" data-act="realm-${managing?'town':'target'}" data-v="${j}" ${(managing?mine:open.includes(j))?'':'disabled'}><span aria-hidden="true">${r.threat===j?'⚑':keeps.includes(j)?'♜':mine?'◆':'●'}</span> ${name(j)}${sighting?.town===j?'<i class="huntBadge" aria-hidden="true"></i>':''}${managing&&mine?'<small>'+(shortage?'Shortage':specialty[j]+' · '+(1+k.towns[j].level))+'</small>':''}</button>`;
    }).join('');
    const detail=managing?province(r,chosen):e?`<div class="realmCall" aria-live="polite"><small>${e.team?'Defend':'Advance'}${r.threat===i?' · Contested':''}</small><b>${name(i)}</b></div>
      <small>${conditions[season(r)]}</small>
      <div class="townDamage">${damageSummary(k.towns[i].damage)}</div>
      <div class="realmRow">${btn('go',0,'Play battle',true)}${btn('auto',0,this.confirm==='realm-auto'?'Confirm roll':'Auto · '+odds(e)+'%')}</div>
      ${this.confirm==='realm-auto'?'<small>Spend '+(e.group==='combined'?0:3)+' stores and advance one turn. No career XP.</small>':''}
      <label class="realmForce">Force <select id="realmGroup">${battlegroupsFor(r.faction).map(id=>`<option value="${id}" ${id===e.group?'selected':''} ${id!=='combined'&&r.stores<3?'disabled':''}>${BATTLEGROUPS[id].name} · ${id==='combined'?'Free':'3 stores'}</option>`).join('')}</select></label>
      <p>${e.team&&keeps.includes(i)?'Unlimited defense': '+'+bonus(e)+' tickets'} · ${BATTLEGROUPS[e.group].desc}</p>`:`<b>${fate(r)} · ${r.wins} battles won</b>`;
    const summary=top+`<div class="realmStats">${insigniaSvg(FACTIONS[r.faction],22)} <b>${own}</b><span>${season(r)} · Turn <strong>${r.turn}</strong></span><span>Army <strong>${r.army}</strong></span><span>Stores <strong>${r.stores}/12</strong></span><span>Castles <strong>${keeps.filter(j=>r.held.includes(j)).length}/3</strong></span></div>
      <div class="realmRow realmSections">${btn('frontier',0,'Frontier',!managing&&this.book<0)}${r.held.length?btn('manage',0,'Settlements',managing&&this.book<0):''}${btn('library',0,'Journal · '+pages(k)+'/27',this.book>=0)}
      <small role="status">${managing&&this.book<0?goods.map(g=>g[0].toUpperCase()+g.slice(1)+' '+k.stock[g]).join(' · '):
        (r.last>=0?name(r.last)+' · '+(r.result===1?'Won':r.result?'Lost':'Draw')+' · ':'')+(r.threat>=0?enemy+' advances! Defend '+name(r.threat):fate(r)?'Campaign finished.':'Hold all three castles to win.')}</small></div>`;
    if(this.book>=0)return summary+chronicle(k,this.book);
    return summary+`<div class="realmGrid"><div class="atlas" role="group" aria-label="${managing?'Choose a settlement':'Choose a highlighted frontier'}">${drawAtlas(r.held,chosen,r.threat,activeRoads(r))}${map}</div><div>${detail}</div></div>
      <div class="realmKey"><span>◆ ${own}</span><span>● ${enemy}</span><span>♜ Castle</span><span>▣ Available</span></div>
      ${trail?`<div class="row">${btn('trail',chosen,'Explore · '+trail.name+' · '+trailStep(trail)+'/3')}<small>Wild Frontiers · No campaign turn spent</small></div>`:''}
      ${relief&&town!==undefined?`<div class="realmRow realmRelief">
        ${btn('relief',0,'Wild Frontiers · Deploy<small>'+OPERATIONS[relief.mode].name+' · '+relief.minutes+' min · '+THREATS[relief.difficulty]+'</small>')}
        <small><b>${name(town)} reports a migrating pack.</b> Deliver ${reliefTarget} value yourself and extract to
        ${k.towns[town].shortage?'restore production and ':''}earn up to 2 ${specialty[town]} and 1 store. No turn cost.</small></div>`:''}
      ${sighting?`<div class="realmRow realmHunt">${btn('hunt',0,'Beast Hunt · '+BEASTS[sighting.id].name)}
        <small>${name(sighting.town)} reported tracks. ${k.towns[sighting.town].shortage?'End the shortage and earn':'Earn'} up to 2 ${specialty[sighting.town]} and 1 store. No turn cost.</small></div>`:''}
      ${!managing&&e?contractPanel(r):''}
      ${managing?granary(r,chosen):e?`<p>${enemy} · Army ${r.rivalArmy??70} · Stores ${r.rivalStores??3}/12 · ${BATTLEGROUPS[rivalGroup(r)].name} · ${!e.team&&keeps.includes(i)?'Unlimited defense':'+'+rivalTickets(e)+' tickets'}</p>`:''}
      ${e?`<div class="realmDispatch"><strong>${news.title} · +2 ${news.good} after battle</strong> ${news.story}</div>`:''}
      <div class="realmRow">
        ${!managing&&recruit(r)?btn('recruit',0,this.confirm==='realm-recruit'?'Confirm · 2 stores':'Recruit +'+Math.min(20,100-r.army)+' army · 2 stores'):''}
        ${btn('reset',0,this.confirm==='realm-reset'?'Confirm restart':'Restart kingdom')}
        <small>Seed ${k.seed} · ${DIFFICULTY[k.difficulty].name}</small>
      </div>`;
  }
}
