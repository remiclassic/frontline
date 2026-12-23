import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import { CLASS_IDS, CLASSES, TEAMS } from '../config';
import { MAPS } from '../world/maps';
import { GOODS, type Cargo, type Good } from '../core/FrontierGoods';
import { frontierBonus } from '../core/FrontierSave';
import { defaultFrontier, OPERATIONS, THREATS, regionsFor, type FrontierMode } from '../sim/FrontierRules';
import { keyName } from '../core/Bindings';
import './frontier.css';

const select=(label:string,key:string,value:string|number,items:(string|number)[],text:(k:string)=>string)=>`
  <label><small>${label}</small><select data-wild="${key}">${items.map(k=>
    `<option value="${k}" ${String(value)===String(k)?'selected':''}>${text(String(k))}</option>`).join('')}</select></label>`;

function art(map:string){
  return `<img class="wfArt" alt="" src="./fields/${MAPS[map].id}.jpg" style="object-fit:cover">`;
}

export function manifest(c:Cargo){
  return Object.entries(c).map(([key,n])=>{
    const g=GOODS[key as Good];
    return `<span style="--ink:#${g.color.toString(16).padStart(6,'0')}">${g.name} ×${n}</span>`;
  }).join('');
}

export class FrontierPanel {
  order={...defaultFrontier,map:regionsFor(defaultFrontier.mode)[0]};
  private selected?:Game['choice']['cls'];
  action(g:Game,a:string,v:string){
    const o=this.order;
    if(a==='frontier-start'){
      g.startFrontier(o,this.selected);
      return;
    }
    if(a==='frontier-threat')o.difficulty=Number(v);
    if(g.state==='results')g.quit();
    if(g.state!=='menu')return;
    g.ui.openModal('frontier');
    if(a==='frontier-threat')document.querySelector<HTMLElement>('.wfThreat [aria-pressed=true]')?.focus({preventScroll:true});
  }

  open(g:Game,box:HTMLElement){
    const o=this.order,op=OPERATIONS[o.mode],bonus=frontierBonus(),cls=this.selected??g.choice.cls;
    const regions=regionsFor(o.mode);
    if(!regions.includes(o.map))o.map=regions[0];
    if(o.mode==='royal'&&o.minutes<30)o.minutes=30;
    const use=g.touch?'Use':g.input.padActive?'Y':keyName(g.settings.data.binds.KeyE||'KeyE');
    box.innerHTML=`<div class="wfBook">
      <header>${art(o.map)}<div><small>Wild Frontiers &nbsp; / &nbsp; Offline expedition</small>
        <h2>${op.name}</h2><p>${op.brief}</p></div><button class="wfClose" data-act="close" aria-label="Close">×</button></header>
      <section class="wfPlan">
        <div class="wfOptions">
          ${select('Expedition','mode',o.mode,Object.keys(OPERATIONS),k=>OPERATIONS[k as FrontierMode].name)}
          ${select(o.map===regions[0]?'Battlefield · Suggested':'Battlefield','map',o.map,regions,k=>MAPS[k].name)}
          ${select('Army','team',o.team,[0,1],k=>Number(k)?'Meridian Pact':'Northwind Coalition')}
          ${select('Role','cls',cls,CLASS_IDS,k=>CLASSES[k as typeof cls].name)}
          ${select('Army size','teamSize',o.teamSize,[6,12,20,50],k=>k+' v '+k+(k==='50'?' · Experimental':''))}
          ${select('Time limit','minutes',o.minutes,o.mode==='royal'?[30,60]:[5,15,30,60],k=>k+' minutes')}
          <div class="wfThreat"><small>${MAPS[o.map].biome} &nbsp; / &nbsp; ${MAPS[o.map].size??600} m</small>
            <p>${fieldNotes[o.map]??MAPS[o.map].description}</p></div>
          <div class="wfThreat"><small>Threat &nbsp; / &nbsp; ${THREATS[o.difficulty]}</small>
            <div role="group" aria-label="Threat level">${THREATS.map((name,i)=>`<button title="${name}" data-act="frontier-threat" aria-label="${name}" aria-pressed="${o.difficulty===i}" data-v="${i}">${['I','II','III','IV','V','VI','VII'][i]}</button>`).join('')}</div>
            <p>${['Sparse packs and generous reserves.','Small packs roam beyond the trail.','Heavy beasts join the migration.','Large swarms and fewer reserves.','More ambushes. Supplies recover slowly.','Short breaks between attacks.','Overlapping packs and scarce reinforcements.'][o.difficulty]}</p>
          </div>
        </div>
        <aside><small>Orders &nbsp; / &nbsp; ${(cls==='support'?40:20)+bonus.pack} kg pack</small>
          <p><b>◆ &nbsp; Gather</b>Press ${use} beside a cache or fallen beast. Board a vehicle to stow the haul.</p>
          <p><b>↑ &nbsp; Secure</b>Stop inside a green ring to bank cargo. Your army keeps every delivery, even in defeat.</p>
          <p><b>⚑ &nbsp; Extract</b>After a delivery, press ${use} on foot at the pad to call the last ride. Defend it for 15 seconds or lose what you still carry.</p>
          ${select('Swarm limit','population',o.population??0,[0,50,100,200,300,500],k=>k==='0'?'Automatic':k+' · Experimental')}
        </aside>
      </section>
      <footer><button data-act="lodge-open" data-v="craft">Crafting</button>
        <button data-act="lodge-open" data-v="vault">Warehouse</button>
        <button data-act="lodge-open" data-v="bestiary">Bestiary</button>
        <button class="wfGo" data-act="frontier-start">Deploy &nbsp; →</button>
      </footer></div>`;
    box.querySelectorAll<HTMLSelectElement>('[data-wild]').forEach(el=>el.onchange=()=>{
      const v=el.value,key=el.dataset.wild!;
      if(key==='mode'){
        o.mode=v as FrontierMode;
        o.map=regionsFor(o.mode)[0];
      }
      if(key==='map')o.map=v;
      if(key==='population')o.population=v==='0'?undefined:Number(v) as typeof o.population;
      if(key==='team'||key==='teamSize'||key==='minutes')o[key]=Number(v);
      if(key==='cls')this.selected=v as typeof cls;
      this.open(g,box);
      box.querySelector<HTMLSelectElement>('[data-wild="'+key+'"]')?.focus({preventScroll:true});
    });
  }

  results(g:Game,m:Match,saved:boolean,campaign?:string){
    const f=m.frontier!,pt=m.player.team,bank=f.banks[pt],el=document.getElementById('results')!;
    const title=f.keeps.every(v=>!v)?'Mutual defeat':m.winner<0?'Draw':m.winner===pt?'Victory':'Defeat';
    el.className='screen show wfReport';
    el.innerHTML=`<div class="wfBook">
      <header>${art(f.order.map)}<div><small>${OPERATIONS[f.order.mode].name} &nbsp; / &nbsp; ${MAPS[f.order.map].name}</small>
        <h2>${m.endReason}</h2><p>${title} · ${TEAMS[pt].short} ${f.scores[pt]} &nbsp; / &nbsp; ${TEAMS[1-pt].short} ${f.scores[1-pt]} extracted</p></div></header>
      <section class="wfPlan">
        <div><small>Your army’s cargo</small>
          <div class="wfLoot">${manifest(bank)||'No cargo recovered'}</div>
          <p>Personal deliveries earned ${f.personal} value.${!f.extracted?' Unsecured cargo was lost.':''}</p>
          ${g.ui.lootReport()}
          <p>${saved?'Saved locally · +'+f.xp+' Hunter Mastery XP':'Save failed. Check available storage before leaving.'}</p>
          ${campaign?'<p><b>Grand Campaign</b> · '+campaign+'</p>':''}
        </div><aside><small>Mission board</small>
          ${f.contracts.map(q=>`<div class="wfRow"><b>${q.title}</b> ${q.amount(bank)>=q.target?'✓':q.amount(bank)+' / '+q.target}</div>`).join('')}
          <p>${f.personal?'':'Deliver cargo yourself to earn contract XP.'}</p>
        </aside>
      </section>
      <footer><button data-act="menu">${g.returnsToCamp?'Warcamp':'Main menu'}</button><button data-act="frontier-open">Change mission</button>
        ${campaign?'<button data-act="realm-relief-return">Grand Campaign</button>':'<button data-act="again">Play again</button>'}
        <button class="wfGo" data-act="lodge-open" data-v="craft">Crafting &nbsp; →</button>
      </footer></div>`;
    el.querySelector<HTMLButtonElement>('.wfGo')?.focus({preventScroll:true});
  }
}

const fieldNotes:Record<string,string>={
  hollowlands:'Search the nests between the pools. The migration exposes relics at Hollow Lodge and draws Stonemaw to the clearing.',
  dreadmarsh:'Mark the northern ford before the mist lifts. Tidebreaker prowls the estuary, where the ebb reveals moon pearls.',
  emberfall:'When the mountain erupts, the ramparts crumble. Watch for fire, then recover amber beneath the arches.',
};
