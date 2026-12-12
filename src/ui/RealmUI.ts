import { WOODLAND, CULTURE } from '../render/creatures/Culture';
import { FACTIONS, FACTION_IDS, insigniaSvg, type FactionId } from '../sim/Factions';
import { BATTLEGROUPS, battlegroupsFor } from '../sim/Battlegroups';
import { MAPS } from '../world/maps';
import { targets, regions, found, archiveDamaged, realmKey, readRealm, saveRealm, plan, resolveTurn, odds, bonus, fate, keeps, battlefield, recruit, rivalGroup, rivalBonus, type Realm } from '../core/Realm';
import type { Game } from '../Game';

const faction=(id:FactionId)=>WOODLAND?CULTURE[id].name:FACTIONS[id].name;
const name=(i:number)=>MAPS[regions[i]].name;
import {drawAtlas,pins} from './Atlas';
export class RealmUI {
  slot=0;
  target=-1;
  group='combined';
  private damaged:string|null=null;
  private confirm='';
  private note='';
  private shown:Realm|null=null;
  action(g:Game,act:string,v:string){
    const r=this.shown;
    if(act==='realm')g.audio.kingdom();
    this.note='';
    if(act==='realm-return'){this.slot=g.expedition!.slot;g.quit();this.target=-1;}
    if(act==='realm-slot'){this.slot=Number(v);this.target=-1;this.group='combined';}
    if(act==='realm-archive'&&this.confirm===act&&this.damaged!==null){
      this.note=archiveDamaged(this.slot,this.damaged)?'Original saved in local backups. Choose a kingdom.':'Slot changed or storage full. Check your saves.';
    }
    if(act==='realm-new'&&FACTION_IDS.includes(v as FactionId)){
      if(!saveRealm(this.slot,found(v as FactionId),null))this.note='Could not create this save. Check browser storage.';
    }
    if(act==='realm-recruit'&&r&&this.confirm===act){
      const next=recruit(r);
      if(!next||!saveRealm(this.slot,next,r))this.note='Cannot recruit. Check stores and slot.';
      else this.note='Army reinforced.';
    }
    if(act==='realm-target')this.target=Number(v);
    if(act==='realm-group')this.group=v;
    if(act==='realm-reset'&&r&&this.confirm===act){
      if(!saveRealm(this.slot,found(r.faction),r))this.note='Slot changed or storage unavailable.';
      this.target=-1;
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
      const next=resolveTurn(e,Math.random()*100<odds(e)?1:-1);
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
      act==='realm-target'||act==='realm-new'?'.atlas button.chosen':
      act==='realm-slot'?'[data-act="realm-slot"].primary':
      ['realm-recruit','realm-reset','realm-auto'].includes(act)?`[data-act="${act}"]`:'';
    if(selector) document.querySelector<HTMLElement>('#modalBox '+selector)?.focus({preventScroll:true});
  }
  render(){
    const btn=(a:string,v:string|number,label:string,selected=false)=>`<button class="btn ${selected?'primary':''}" data-act="realm-${a}" data-v="${v}">${label}</button>`;
    const tabs=[0,1,2].map(i=>btn('slot',i,'Slot '+(i+1),this.slot===i)).join('');
    const top=`<h2>GRAND CAMPAIGN<span class="realmSlots">${tabs}</span><button class="ghost" data-act="close">CLOSE</button></h2><strong role="status">${this.note}</strong>`;
    try {this.shown=readRealm(this.slot);this.damaged=null;}catch{
      this.shown=null;
      let raw;
      try {raw=localStorage.getItem(realmKey(this.slot));}catch{return top+'Storage unavailable. Check your browser settings.';}
      if(raw!==this.damaged)this.confirm='';
      this.damaged=raw;
      return top+'<p>This slot is unreadable. Restore a backup or keep the damaged data in a separate local archive and free the slot.</p>'+
        btn('archive',0,this.confirm==='realm-archive'?'Confirm archive':'Archive and free slot');
    }
    const r=this.shown;
    if(!r)return top+`<p>Choose your kingdom. Hold all three castles to win. Each battle saves on this device.</p><div class="opgrid">${FACTION_IDS.map(id=>btn('new',id,insigniaSvg(FACTIONS[id],22)+' '+faction(id))).join('')}</div>`;
    if(r.stores<3)this.group='combined';
    const open=targets(r),own=faction(r.faction),enemy=faction(r.rival);
    if(!open.includes(this.target))this.target=open[0]??-1;
    const i=this.target,e=i>=0?plan(this.slot,r,i,this.group):null;
    const map=regions.map((_,j)=>{
      const mine=r.held.includes(j);
      const [x,y]=pins[j];
      const label=(mine?own:enemy)+' · '+name(j)+(r.threat===j?' · Contested':'')+(keeps.includes(j)?' · Castle':'');
      return `<button style="left:${x/6}%;top:${y/3.5}%" aria-label="${label}" title="${label}" aria-pressed="${j===i}" class="${r.threat===j?'contested':''} ${mine?'owned':''} ${j===i?'chosen':''}" data-act="realm-target" data-v="${j}" ${open.includes(j)?'':'disabled'}><span aria-hidden="true">${r.threat===j?'⚑':keeps.includes(j)?'♜':mine?'◆':'●'}</span> ${name(j)}</button>`;
    }).join('');
    const detail=e?`<div class="realmCall" aria-live="polite"><small>${e.team?'Defend':'Advance'}${r.threat===i?' · Contested':''}</small><b>${name(i)}</b></div>
      <div class="realmRow">${btn('go',0,'Play battle',true)}${btn('auto',0,this.confirm==='realm-auto'?'Confirm roll':'Auto · '+odds(e)+'%')}</div>
      ${this.confirm==='realm-auto'?'<small>Spend '+(e.group==='combined'?0:3)+' stores and advance one turn. No career XP.</small>':''}
      <label class="realmForce">Force <select id="realmGroup">${battlegroupsFor(r.faction).map(id=>`<option value="${id}" ${id===e.group?'selected':''} ${id!=='combined'&&r.stores<3?'disabled':''}>${BATTLEGROUPS[id].name} · ${id==='combined'?'Free':'3 stores'}</option>`).join('')}</select></label>
      <p>${e.team&&keeps.includes(i)?'Unlimited defense': '+'+bonus(e)+' tickets'} · ${BATTLEGROUPS[e.group].desc}</p>`:`<b>${fate(r)} · ${r.wins} battles won</b>`;
    return top+`<div class="realmStats">${insigniaSvg(FACTIONS[r.faction],22)} <b>${own}</b><span>Turn <strong>${r.turn}</strong></span><span>Army <strong>${r.army}</strong></span><span>Stores <strong>${r.stores}/12</strong></span><span>Castles <strong>${keeps.filter(j=>r.held.includes(j)).length}/3</strong></span></div>
      <div class="realmGrid"><div class="atlas" role="group" aria-label="Territories. Choose a highlighted frontier.">${drawAtlas(r.held,i,r.threat)}${map}</div><div>${detail}</div></div>
      <div class="realmKey"><span>◆ ${own}</span><span>● ${enemy}</span><span>♜ Castle</span><span>▣ Available</span></div>
      <p role="status">${r.last>=0?name(r.last)+' · '+(r.result===1?'Won':r.result?'Lost':'Draw')+' · ':''}${r.threat>=0?enemy+' advances! Defend '+name(r.threat):fate(r)?'Campaign finished.':'Hold all three castles to win.'} ${fate(r)?'':'The coast and Iron District each earn one extra store per turn.'}</p>
      ${e?`<p>${enemy} · Army ${r.rivalArmy??70} · Stores ${r.rivalStores??3}/12 · ${BATTLEGROUPS[rivalGroup(r)].name} · ${!e.team&&keeps.includes(i)?'Unlimited defense':'+'+rivalBonus(r)+' tickets'}</p>`:''}
      <div class="realmRow">
        ${recruit(r)?btn('recruit',0,this.confirm==='realm-recruit'?'Confirm · 2 stores':'Recruit +'+Math.min(20,100-r.army)+' army · 2 stores'):''}
        ${btn('reset',0,this.confirm==='realm-reset'?'Confirm restart':'Restart kingdom')}
      </div>`;
  }
}
