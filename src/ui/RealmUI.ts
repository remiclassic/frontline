import { WOODLAND, CULTURE } from '../render/creatures/Culture';
import { FACTIONS, FACTION_IDS, insigniaSvg, type FactionId } from '../sim/Factions';
import { BATTLEGROUPS, battlegroupsFor } from '../sim/Battlegroups';
import { MAPS } from '../world/maps';
import { targets, regions, found, archiveDamaged, realmKey, readRealm, saveRealm, plan, resolveTurn, odds, bonus, fate, keeps, battlefield, recruit, rivalGroup, rivalBonus, type Realm } from '../core/Realm';
import type { Game } from '../Game';

const faction=(id:FactionId)=>WOODLAND?CULTURE[id].name:FACTIONS[id].name;
const name=(i:number)=>MAPS[regions[i]].name;
const atlas=`<svg viewBox="0 0 420 210" preserveAspectRatio="none" aria-hidden="true">
<path fill="#416363" d="M0 0H420V210H0Z"/>
<path fill="#687445" stroke="#cdaf73" stroke-width="3" d="M0 0H420V210H144L113 189 85 199 50 183 12 194 0 155Z"/>
<path fill="#a58455" d="M420 125L365 134 330 160 215 149 163 210H420Z"/>
<path fill="#849191" d="M130 0L192 78 264 55 344 98 420 75V0Z"/>
<path fill="#d7d8bf" d="M235 60l24-45 20 40-19-16Z M269 65l29-52 24 54-25-25Z M105 55l20-41 23 44-23-20Z"/>
<path stroke="#76b8c2" stroke-width="6" fill="none" d="M265 40Q340 90 238 86T127 143T52 186"/>
<path stroke="#203d2a" stroke-width="12" stroke-dasharray="6 4" d="M9 65l102 13M82 130l69-21M175 55l-32 16M302 113l83 19"/>
<path fill="none" stroke="#fce0a3" stroke-width="2" stroke-dasharray="6 4" d="M70 35H350V175H70ZM70 105H350M210 35V175"/>
</svg>`;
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
      return `<button class="${mine?'owned':''} ${j===i?'chosen':''}" data-act="realm-target" data-v="${j}" ${open.includes(j)?'':'disabled'}><small>${keeps.includes(j)?'♜ ':''}${mine?'Home':enemy.replace(/^The /,'')}${open.includes(j)?' •':''}</small>${name(j)}</button>`;
    }).join('');
    const detail=e?`<b>${e.team?'DEFEND':'ADVANCE'} · ${name(i)}</b>
      <div class="realmRow">${btn('go',0,'Play battle',true)}${btn('auto',0,this.confirm==='realm-auto'?'Confirm roll':'Auto · '+odds(e)+'%')}</div>
      ${this.confirm==='realm-auto'?'<small>Spend '+(e.group==='combined'?0:3)+' stores and advance one turn. No career XP.</small>':''}
      <label class="realmForce">Force <select id="realmGroup">${battlegroupsFor(r.faction).map(id=>`<option value="${id}" ${id===e.group?'selected':''} ${id!=='combined'&&r.stores<3?'disabled':''}>${BATTLEGROUPS[id].name} · ${id==='combined'?'Free':'3 stores'}</option>`).join('')}</select></label>
      <p>${e.team&&keeps.includes(i)?'Unlimited defense': '+'+bonus(e)+' tickets'} · ${BATTLEGROUPS[e.group].desc}</p>`:`<b>${fate(r)} · ${r.wins} battles won</b>`;
    return top+`<div class="realmRow"><b>${own}</b> Turn ${r.turn} · Army ${r.army} · Stores ${r.stores}/12 · Castles ${keeps.filter(j=>r.held.includes(j)).length}/3</div>
      <div class="realmGrid"><div class="atlas">${atlas}${map}</div><div>${detail}</div></div>
      <p role="status">${r.last>=0?name(r.last)+' · '+(r.result===1?'Won':r.result?'Lost':'Draw')+' · ':''}${r.threat>=0?enemy+' advances! Defend '+name(r.threat):fate(r)?'Campaign finished.':'Hold all three castles to win.'} ${fate(r)?'':'The coast and Iron District each earn one extra store per turn.'}</p>
      ${e?`<p>${enemy} · Army ${r.rivalArmy??70} · Stores ${r.rivalStores??3}/12 · ${BATTLEGROUPS[rivalGroup(r)].name} · ${!e.team&&keeps.includes(i)?'Unlimited defense':'+'+rivalBonus(r)+' tickets'}</p>`:''}
      <div class="realmRow">
        ${recruit(r)?btn('recruit',0,this.confirm==='realm-recruit'?'Confirm · 2 stores':'Recruit +'+Math.min(20,100-r.army)+' army · 2 stores'):''}
        ${btn('reset',0,this.confirm==='realm-reset'?'Confirm restart':'Restart kingdom')}
      </div>`;
  }
}
