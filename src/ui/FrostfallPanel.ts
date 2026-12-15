import type { Game } from '../Game';
import { CLASSES, CLASS_IDS, type ClassId } from '../config';
import { Frostfall, FROST_CAPACITY, FROST_MISSIONS, type FrostItem, type FrostPos } from '../core/Frostfall';
import { frostBridges, frostWalks, frostBuildings, frostEntries, frostExits, frostSites } from '../world/Frostfall';
import { flatDistance, hollowSide, frostRoutes, frostTarget, frostWeather, levelName, points, type FrostPoint } from '../sim/FrostRoute';
import { keyName } from '../core/Bindings';
import { savedKit } from '../core/Kits';
import { RARITIES } from '../loot/Catalog';
import { classPortrait, fillPortraits } from './Portraits';
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
import './frostfall.css';

const mission=(id:string)=>FROST_MISSIONS.find(m=>m.id===id)??FROST_MISSIONS[0];
const total=(items:FrostItem[])=>items.reduce((n,i)=>n+i.value,0);
const duration=(seconds:number)=>Math.floor(seconds/60)+'m '+Math.floor(seconds%60)+'s';
const northMission=(id:string)=>mission(id).sites[0].startsWith('hs-');
const allGoal=(l:Frostfall,id:string|undefined,north:boolean,rail:boolean)=>
  points(l.state).find(p=>p.id===(id??l.target())&&hollowSide(p)===north&&(p.y<6)===rail)?.id;
const toggle=(id:string,label:string,v:string,on:boolean)=>
  `<button data-act="frost-${id}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
const inventory=(items:FrostItem[],discard='')=>items.length?items.map(i=>{
  const r=RARITIES[i.rarity];
  return `<li style="--rarity:${r.color}"><span><b>${r.icon} ${esc(i.name)}</b><small>${r.name} · ${i.gear?'Gear':'Materials'} · ${i.value}</small></span>
    ${discard?`<button data-act="frost-discard" data-v="${i.id}">${discard===i.id?'Confirm loss':'Drop'}</button>`:''}</li>`;
}).join(''):'<li>Empty</li>';
const captions:Record<string,string>={yard:'Protected · Heal, resupply and send your best find home once.',
  ramp0:'South access · Follow the sloping tracks down.',ramp1:'North access · Transfer to Hollow Station at the crossing.',
  ramp2:'Market access · Cross North Gate for the Service Line.',ramp3:'Bell access · North end of the Hollow line.'};
const symbols:Record<string,string>={clinic:'✚',home:'⌂',shop:'▤',depot:'▥',relay:'ϟ',lab:'⬡',metro:'◇'};
const crest=`<svg class="ffCrest" viewBox="0 0 60 68" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
<path d="M30 2 56 15v35L30 66 4 50V15Z"/><path d="M30 9v49M12 23l36 22m-36 0 36-22M22 15l8 8 8-8M22 52l8-8 8 8M12 32l8-4-1-9m22 0-1 9 8 4M12 36l8 4-1 9m22 0-1-9 8-4"/>
<path d="m30 24 8 10-8 10-8-10Z" fill="#ecae62"/></svg>`;

/** The same chart is used for picking a contract and navigating on foot.
 * Route buttons are normal focusable controls, including on a gamepad. */
export class FrostfallPanel {
  private ledger!:Frostfall;
  private box!:HTMLElement;
  private cls:ClassId='medic';
  private objective='watch';
  private squad=true;
  private entry=0;
  private insured=false;
  private underground=false;
  private north=false;
  private showTarget(){
    const p=points(this.ledger.state).find(p=>p.id===this.selected);
    this.north=p?hollowSide(p):northMission(this.objective);
    this.underground=!!p&&p.y<6;
  }
  private selected='';
  private confirm='';
  private message='';
  private chart=false;
  open(g:Game,box:HTMLElement,chart:boolean){
    this.ledger=chart?g.frost!.ledger:new Frostfall();
    this.box=box;
    this.chart=chart;
    const {run}=this.ledger;
    this.cls=run?.cls??g.choice.cls;
    this.objective=run?.mission??this.objective;
    this.confirm='';
    this.message=this.ledger.warning;
    const c=run?.checkpoint,s=this.ledger.state;
    const grounded=g.settings.data.dynWeather&&frostWeather(c?.time??0,s.runs).name==='Whiteout';
    this.selected=chart?g.frost!.target.id:c?frostTarget(points(s),c,c.waypoint,this.ledger.target(),grounded).id:
      this.ledger.target()??mission(this.objective).sites[0];
    this.showTarget();
    this.render(g,chart?'frost-return':'frost-play');
  }
  key(g:Game,code:string,modal:string){
    const chart=modal==='frostChart',results=g.state==='results'&&!!g.frost&&!modal;
    if(!chart&&!results&&modal!=='frostfall')return false;
    if(code==='Escape'||code==='KeyC'&&g.input.padActive||chart&&code==='KeyM'){
      if(chart)g.resume();
      else if(results)g.quit();
      else g.ui.closeModal();
      return true;
    }
    if(g.input.padActive){
      const container=results?document.getElementById('results')!:this.box;
      const buttons=Array.from(container.querySelectorAll<HTMLButtonElement>('button:enabled')).filter(b=>b.offsetWidth);
      const i=buttons.findIndex(b=>b===document.activeElement);
      if(code==='Space'||code==='KeyE')buttons[i]?.click();
      else if(['KeyW','KeyA','KeyQ','Digit1','KeyD','KeyS','KeyB','Digit2'].includes(code)){
        const step=['KeyW','KeyA','KeyQ','Digit1'].includes(code)?-1:1;
        buttons[(i+step+buttons.length)%buttons.length]?.focus();
      }
    }
    return true;
  }
  act(g:Game,action:string,el:HTMLElement){
    const v=el.dataset.v??'',l=this.ledger;
    if(action==='frost-open'){
      if(g.state==='results')g.quit();
      if(g.state==='menu')g.ui.openModal('frostfall');
      return;
    }
    if(action==='frost-chart'){g.ui.openModal('frostChart');return;}
    if(action==='frost-return'){g.resume();return;}
    if(action==='frost-retry'){g.frost?.finish();g.ui.frostResults();return;}
    if(!el.isConnected||!l)return;
    const previous=this.confirm;
    this.confirm=this.message='';
    switch(action){
      case 'frost-play':{
        if(g.state!=='menu')return;
        if(!l.run){
          const result=l.start(this.objective,this.insured,frostEntries[this.entry].name,this.squad,this.cls);
          if(!result.ok){this.message=result.message;break;}
        }
        g.startFrostfall(l);
        return;
      }
      case 'frost-abandon':{
        if(!l.run||g.state!=='menu')return;
        if(previous!=='abandon'){this.confirm='abandon';break;}
        const c=l.run.checkpoint;
        const result=l.finish('abandoned',c??frostEntries[0],c??{time:0,kills:0,distance:0});
        this.message=result.message;
        break;
      }
      case 'frost-role':this.cls=CLASS_IDS[(CLASS_IDS.indexOf(this.cls)+1)%CLASS_IDS.length];break;
      case 'frost-team':this.squad=v==='team';break;
      case 'frost-insure':this.insured=!this.insured;break;
      case 'frost-entry':this.entry=Number(v);break;
      case 'frost-district':{
        this.north=v==='north';
        if(!l.run){
          this.objective=this.north?'bells':'watch';
          this.entry=this.north?2:0;
          this.selected=mission(this.objective).sites[0];
          this.showTarget();
        }else{
          const goal=g.frost?.target.id??l.target();
          const p=points(l.state).find(p=>p.id===goal);
          this.selected=p&&hollowSide(p)===this.north?p.id:this.north?'exit3':'yard';
          this.showTarget();
        }
        break;
      }
      case 'frost-mission':
        this.objective=v;
        this.selected=mission(v).sites[0];
        this.showTarget();
        break;
      case 'frost-layer':{
        this.underground=v==='rail';
        const fallback=this.north?(this.underground?'hs-platform':'exit3'):(this.underground?'exit2':'yard');
        this.selected=allGoal(this.ledger,g.frost?.target.id,this.north,this.underground)??fallback;
        break;
      }
      case 'frost-pin':
        this.selected=v;
        if(this.chart)g.frost!.waypoint=v;
        break;
      case 'frost-goal':
        if(this.chart)g.frost!.waypoint='';
        this.selected=g.frost!.target.id;
        this.showTarget();
        break;
      case 'frost-discard':
        if(previous===v)this.message=l.discard(v).message;
        else this.confirm=v;
        break;
    }
    this.render(g,action,v);
  }
  private map(g:Game){
    const {ledger:l,underground:rail,north}=this,run=l.run,all=points(l.state);
    const selected=all.find(p=>p.id===this.selected)??all[0];
    const pos=this.chart?g.match!.player.pos:run?.checkpoint??frostEntries.find(e=>e.name===run?.entry)??frostEntries[this.entry];
    const top=north?-282:-131;
    const coord=(p:FrostPos)=>'left:'+((p.x+173)/3.46)+'%;top:'+((p.z-top)/2.74)+'%';
    const exits=frostExits.map((_,i)=>'exit'+i);
    const pin=(p:FrostPoint)=>{
      const id=p.id,exit=exits.includes(id),ramp=id.startsWith('ramp'),death=id==='death',yard=id==='yard';
      if(hollowSide(p)!==north||!ramp&&!death&&rail!==(p.y<6))return '';
      const site=frostSites.find(s=>s.id===id);
      const searched=run?.opened.includes(id);
      const goal=mission(this.objective).sites.includes(id)&&!searched;
      const type=death?'lost':exit?'exit':yard||id==='hs-refuge'&&!goal?'protected':ramp?'ramp':goal?'goal':searched?'empty':'cache';
      const symbol=exit?'➜':yard?'✚':death?'!':ramp?(rail?'↑':'↓'):goal?'◆':searched?'✓':symbols[site!.kind];
      // The Flood Control and Service Line targets would overlap at phone sizes.
      const label=id==='substation'?{...p,x:-43}:p;
      return `<button data-act="frost-pin" data-v="${id}" title="${p.name} · ${levelName(p)}" aria-label="${p.name} · ${levelName(p)}" aria-pressed="${this.selected===id}" class="${type}" style="${coord(label)}">${symbol}</button>`;
    };
    const from=north?-250:-100,to=north?-100:100;
    const draw=`<svg viewBox="-173 ${top} 346 274" aria-hidden="true">
      <defs><pattern id="ffGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10V0H10" stroke="#acc5ce" stroke-opacity=".1" fill="none" stroke-width=".5"/></pattern></defs>
      <rect x="-173" y="${top}" width="346" height="274" fill="url(#ffGrid)"/>
      <g opacity="${rail?.15:1}">
        <path d="M-171 -280H171V-50H-171Z" fill="#8f4846" opacity=".27"/>
        <path d="M-171 50H171V142H-171Z" fill="#366b68" opacity=".3"/>
        <path d="${Array.from({length:(to-from)/50+1},(_,i)=>'M-150 '+(from+50*i)+'H150').join('')}${[-150,-100,-50,0,50,100,150].map(x=>'M'+x+' '+from+'V'+to).join('')}" fill="none" stroke-width="4" stroke="#587482" opacity=".46"/>
        ${frostBridges.map(b=>`<rect x="${b.x-b.w/2}" y="${b.z-b.d/2}" width="${b.w}" height="${b.d}" fill="#91bbcb"/>`).join('')}
        ${frostWalks.map(b=>`<path d="M${b.x} ${b.z-b.d/2}v${b.d}" stroke="#e7ba73" stroke-width="4" stroke-dasharray="4 2"/>`).join('')}
        ${frostBuildings.map(b=>`<rect x="${b.x-b.w/2}" y="${b.z-b.d/2}" width="${b.w}" height="${b.d}" fill="${b.id==='hs-refuge'?'#1e665c':hollowSide(b)?'#504353':'#2d4a5b'}" opacity="${hollowSide(b)===north?1:.25}" stroke="#718891" rx="1"/>`).join('')}
        <circle cx="${north?-75:0}" cy="${north?-175:115}" r="22" fill="#42f5b8" fill-opacity=".15" stroke="#83dfc3" stroke-dasharray="3 2"/>
      </g>
      <path d="M0-85V85M0-105V-235" stroke="#84cbef" stroke-width="${rail?8:2}" opacity=".5" stroke-dasharray="4 2"/>
      ${rail&&!north?'<path d="M0-47H-43" stroke="#a4d1e5" stroke-dasharray="2 2"/><text fill="#d5eaff" x="18" y="25" font-size="9">PLATFORM SEVEN</text>':''}
      <g fill="#cadde4" font-size="8" letter-spacing="1.2" text-anchor="middle">
        ${north?`<text x="100" y="-265">${rail?'':'LAST BELL'}</text>
         <text x="0" y="-255">${rail?'BELL RAMP':''}</text>
         <text x="0" y="-78">NORTH GATE</text>
         <text x="0" y="-37" fill="#ffc778">↓ OUTER BARRICADES</text>
         ${rail?'<text x="67" y="-150">HOLLOW STATION</text><text x="65" y="-199">ASHWATER PUMP</text>':'<text x="-75" y="-146" fill="#91f6d7">BELLFLOWER</text>'}`:
        `<text x="-100" y="-116">${rail?'':'NORTH BEACON'}</text>
        <text x="0" y="-114" fill="#ffc778">↑ HOLLOW STREETS</text>
        <text x="101" y="123">${rail?'':'EAST CONVOY'}</text>
        <text x="${rail?0:-100}" y="124">${rail?'SOUTH RAMP':'WEST CHECKPOINT'}</text>
        <text x="${rail?58:0}" y="${rail?-32:139}">${rail?'SERVICE LINE':'LANTERN YARD'}</text>`}
        <text x="158" y="${top+16}">N</text>
      </g>
      <path d="M157 ${top+19}l-4 11 4-2 4 2Z" fill="#d8eefa"/>
      <path d="M${pos.x} ${pos.z}L${selected.x} ${selected.z}" fill="none" stroke="#ffcf7a" stroke-width="1.5" stroke-dasharray="2.5 3"/>
    </svg>`;
    const e=exits.indexOf(selected.id),site=frostSites.find(s=>s.id===selected.id);
    const detail=e>=0?frostRoutes[e].delay+'s · '+frostRoutes[e].detail:
      selected.id==='death'?this.recovery():captions[selected.id]??(run?.opened.includes(selected.id)?'Already searched':
      ['','Low risk','Contested','High risk'][site!.tier]+' · '+levelName(selected)+' · '+site!.kind);
    return `<section class="ffMap"><div class="ffRow ffDistrict">
      <nav>${toggle('district','Outer Barricades','south',!north)}${toggle('district','Hollow Streets','north',north)}</nav>
      ${toggle('layer',rail?'↑ Streets':'↓ Transit',rail?'street':'rail',rail)}</div>
      <div class="ffAtlas">${draw}${all.map(pin).join('')}<i style="${coord(pos)}" title="Your position"></i></div>
      <div class="ffLegend"><span>◆ Contract</span><span>➜ Exit</span><span>↓ Ramp</span><span>● You</span></div>
      <div class="ffSelection"><b>${selected.name} · ${Math.round(flatDistance(pos,selected))} m</b><p>${selected.id==='hs-refuge'?'Protected · Heal and restock · ':''}${detail}</p></div>
    </section>`;
  }
  private recovery(){
    const d=this.ledger.state.death;
    if(!d)return '';
    return 'Lost pack · '+d.items.length+' left · '+Math.ceil((d.expires-Date.now())/60000)+' min before expiry. Ashborn can take items.';
  }
  private render(g:Game,focus:string,value?:string){
    const {ledger:l,box,chart}=this,r=l.run;
    const use=g.touch?'USE':g.input.padActive?'Y':keyName(g.settings.data.binds.KeyE??'KeyE');
    const map=g.touch?'MAP':g.input.padActive?'View':keyName(g.settings.data.binds.KeyM??'KeyM');
    const notes=l.state.records;
    const controls=r?`<div class="ffRow"><strong>${mission(r.mission).name}</strong>${chart?'<button data-act="frost-goal">Track contract</button>':''}</div>
      <p>${l.objective()}</p>
      ${chart?`<p>${g.frost!.climate.name} · ${Math.floor(g.frost!.exposure)}% cold · Select a marker to guide your compass.</p>`:
        `<p>Suspended at ${duration(r.checkpoint?.time??0)} · ${CLASSES[this.cls].name} · ${r.squad?'Escort':'Solo'}</p>`}
      <div class="ffRow"><strong>Unsecured · ${r.bag.length}/${FROST_CAPACITY}</strong><b>${total(r.bag)} value</b></div>
      <ul>${inventory(r.bag,chart?this.confirm||'ask':'')}</ul>
      <p>${r.secured.length?'Courier secured '+esc(r.secured[0].name):'The Yard courier can secure one find.'} ${r.insured?'Insurance protects your best remaining find on death.':'No insurance.'}</p>
      ${chart?'':`<button class="ffRisk" data-act="frost-abandon">${this.confirm==='abandon'?'Confirm · Lose unsecured items permanently':'Abandon expedition'}</button>`}`:
      `<div class="ffRow"><strong>Free Survivors</strong><span>${l.state.rep} reputation · ${l.credits} credits</span></div>
      <div class="ffMissions">${FROST_MISSIONS.filter(m=>northMission(m.id)===this.north).map(m=>toggle('mission',
        '<span><b>'+m.name+'</b><small>'+m.description+'</small></span><em>+'+m.credits+' cr</em>',m.id,m.id===this.objective)).join('')}</div>
      <div class="ffRow ffEntry"><strong>Entry</strong><nav>${frostEntries.map((e,i)=>toggle('entry',e.name,''+i,this.entry===i)).join('')}</nav></div>
      <div class="ffRow"><button data-act="frost-role" aria-label="Cycle class" class="ffRole">${classPortrait(this.cls)}<span>${CLASSES[this.cls].name} ↻<small>${esc(savedKit(this.cls).title)}</small></span></button>
        <nav>${toggle('team','Solo','solo',!this.squad)}${toggle('team','AI escort','team',this.squad)}</nav></div>
      ${toggle('insure','<span>Insure your best find · '+l.premium+' cr</span><b>'+(this.insured?'On':'Off')+'</b>','',this.insured)}
      <p>Death leaves unsecured items in a pack for up to 30 minutes. Your Warcamp gear stays safe.</p>`;
    const scroll=focus==='frost-district'?0:box.querySelector('.ffOrders')?.scrollTop??0;
    box.innerHTML=`<article class="ffBook">
      <header>${crest}<div><small>FRONTLINE &nbsp; / &nbsp; THE FORGOTTEN CITY</small><h2>Frostfall</h2></div>
        <button data-act="${chart?'frost-return':'close'}" aria-label="Close">×</button></header>
      <div class="ffBody">${this.map(g)}<section class="ffOrders">${controls}
        ${notes.length?`<details><summary>Recovered records · ${notes.length}</summary>${notes.map(n=>'<p>'+esc(n)+'</p>').join('')}</details>`:''}
      </section></div>
      <footer><p role="status">${esc(this.message||g.frost?.error||this.recovery()||
        (chart?'Take shelter inside to warm up. Leave through any green exit.':this.north?'North Gate connects both districts. Green markers lead to safety.':
          use+' to search or call extraction · '+map+' for routes and gear · Offline PvE'))}</p>
      <button class="ffGo" data-act="${chart?'frost-return':'frost-play'}">${chart?'Return to city':r?'Resume expedition':'Enter Frostfall'} &nbsp; ➜</button></footer>
    </article>`;
    fillPortraits(box);
    box.querySelector('.ffOrders')!.scrollTop=scroll;
    box.querySelector<HTMLButtonElement>('[data-act="'+focus+'"]'+(value?'[data-v="'+value+'"]':''))?.focus({preventScroll:true});
  }
  results(g:Game,el:HTMLElement){
    const f=g.frost!,r=f.error?undefined:f.ledger.state.report;
    const won=r?.result==='extracted';
    el.className='screen show ffReport';
    el.innerHTML=`<article class="ffBook"><header>${crest}<div><small>FROSTFALL &nbsp; / &nbsp; EXPEDITION REPORT</small>
      <h2>${f.error?'Save failed':won?'Extracted':'Lost in the city'}</h2></div></header>
      ${r?`<div class="ffSummary"><strong>${mission(r.mission).name} · ${r.completed?'Complete':'Unfinished'}</strong>
      <p>${duration(r.time)} in the city · ${Math.round(r.distance)} m travelled · ${r.kills} defeated</p>
      <p>${r.value} secured value · +${r.xp} locker XP · +${r.credits} credits · +${r.rep} survivor reputation</p></div>
      <div class="ffBody"><section><strong>Secured · ${r.secured.length}</strong><ul>${inventory(r.secured)}</ul></section>
      <section><strong>Lost · ${r.lost.length}</strong><ul>${inventory(r.lost)}</ul>${!won&&r.lost.length?'<p>'+this.recovery()+'</p>':''}</section></div>`:
      '<p class="ffSummary" role="alert">'+esc(f.error)+' No payout confirmed. Retry before leaving.</p>'}
      <footer><button data-act="quit">${g.returnsToCamp?'Warcamp':'Menu'}</button>
      ${r?'<button data-act="frost-open" class="ffGo">Plan next trip ➜</button>':
        '<button data-act="frost-retry" class="ffGo">Retry save</button>'}</footer></article>`;
    el.querySelector<HTMLButtonElement>('.ffGo')?.focus({preventScroll:true});
  }
}
