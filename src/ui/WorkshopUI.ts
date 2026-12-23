import type { Game } from '../Game';
import type { ClassId } from '../config';
import { BEAST_IDS, BEASTS, loadHunter, saveHunter, type Hunter } from '../core/Hunts';
import { buildingBenefit, capacity, claim, cooldown, craft, describe, dispatch, donateOverflow, equip, equipped, expeditionMeal, extraDrops, gathers, ownsRecipe, rankOf,
  requirements, routes, saveError, skill, tiers, worksOf, affords, type Route, type Source } from '../core/Economy';
import { COMPANY } from '../core/Hearth';
import { materials, professions, recipes, gearSlots, type Recipe, type Cost } from '../core/Recipes';
import { stitchById } from '../core/Stitches';
import { goods, kingdom } from '../core/Kingdom';
import { readRealm, fate, type Realm } from '../core/Realm';
import { deliver, shipments } from '../core/Deliveries';
import { GATHER_SITES } from '../warcamp/GatherSites';
import { forgeSeal, emblem, icon, rarity } from './WorkshopArt';
import './workshop.css';
export { forgeSeal };

const tabs={craft:'Crafting',gather:'Gather',pack:'Warehouse',build:'Buildings',skills:'Professions',journey:'Expeditions'};
const types={armor:'Armor',stitch:'Armour skins',refine:'Refining',tool:'Tools',meal:'Food & medicine',gear:'Clothing',vehicle:'Vehicles'};
const sources=Object.keys(gathers) as Source[];
const title=(id:string|null)=>recipes.find(r=>r.id===id)?.name??'None';
const button=(a:string,v:string,content:string,css='',disabled=false,selected?:boolean)=>
  `<button data-act="work-${a}" data-v="${v}" class="${css}" ${disabled?'disabled':''} ${selected===undefined?'':'aria-pressed="'+selected+'"'}>${content}</button>`;
const timer=(at:number)=>`<span data-until="${at}"></span>`;
const byKind=(kind:string)=>recipes.filter(r=>r.kind===kind);
function amounts(h:Hunter,cost:Cost){
  return Object.entries(cost).map(([key,n])=>{
    const have=h.inventory[key]??0;
    return button('find',key,`${icon(key)}<span>${key}<small>${materials[key].hint}</small></span>
      <b class="${have>=n?'met':'short'}">${have} / ${n}</b><i>›</i>`,'wsMat');
  }).join('');
}
const sourceName=(k:string)=>GATHER_SITES.find(p=>p.source===k)?.name;
function entry(r:Recipe,h:Hunter,active:boolean,cls?:ClassId){
  const w=worksOf(h),level=w.buildings[r.id]??0;
  const flag=equipped(w,r.id,cls)?'Equipped':ownsRecipe(h,r)?'Owned':
    r.kind==='build'&&level?'Level '+level:!requirements(h,r).reason?'Ready':'';
  return button('select',r.id,`${emblem(r,level)}<span>${r.name}<small style="color:${rarity[r.rarity]}">${r.rarity}</small></span>${flag?'<em>'+flag+'</em>':''}`,'wsEntry',false,active);
}
function details(r:Recipe,h:Hunter,inCamp:boolean,cls?:ClassId){
  const w=worksOf(h),owned=ownsRecipe(h,r),active=equipped(w,r.id,cls),meal=r.kind==='meal';
  const {cost,level,reason,output}=requirements(h,r);
  const facility=r.building&&w.buildings[r.building]<(r.level??1);
  const tag=gearSlots[r.id]??(r.kind==='build'?'Level '+level+' / 2':meal?'In stock · '+(w.meals[r.id]??0):r.profession);
  const desc=Object.keys(output).length?describe(output)+' per batch':r.desc;
  const done=owned||level===2;
  const building=r.kind==='build';
  const benefits=building?`<div class="wsBenefits">${[1,2].map(i=>
    `<div class="${i===level?'wsActive':i===level+1?'wsNext':''}"><b>Level ${i}</b><span>${buildingBenefit(r.id,i)}</span><small>${i===level?'Active':i===level+1?'Next':''}</small></div>`
  ).join('')}</div>`:'';
  const gains=skill(h,r.profession);
  const primary=r.stitchId?'Craft full skin':level===2?'Fully upgraded':r.kind==='build'?level?'Upgrade to level 2':'Construct':
    r.kind==='refine'?'Refine materials':meal?'Make one':'Craft equipment';
  return `<article class="wsDetail" style="--gem:${rarity[r.rarity]}">
    <div class="wsHero" data-recipe="${r.id}"><div class="wsMedal">${emblem(r,level)}</div><div>
    <small>${r.rarity} &nbsp; ◆ &nbsp; ${tag}</small><h3>${r.name}</h3><p>${desc}</p></div></div>
    ${benefits}
    <div class="wsLabel">${level===2?'Construction complete':owned?'Workshop record':'Required materials'}<span>${r.profession} · ${gains} XP</span></div>
    ${level===2?'':owned&&r.stitchId?'<p>Fit these four pieces in Warcamp → Armour collection.</p>':owned?`<p>${active?'Equipped.':r.kind==='tool'?'Used automatically at the matching site.':'Crafted and stored in your warehouse.'} ${r.desc}</p>`:
    r.supplied?'<p>Materials provided for this project.</p>':`<div class="wsMats">${amounts(h,cost)}</div>`}
    <div class="wsBottom">
    ${building&&inCamp?button('preview',r.id,'Preview in camp','wsLink wsPreview'):''}
    ${reason&&!done?(r.lodge&&!h.records[r.lodge].crafted?button('lodge',r.lodge,reason+' ↗','wsLink'):
      facility?button('select',r.building!,reason+' ↗','wsLink'):`<span>${reason}</span>`):''}
    ${r.stitchId&&inCamp?button('stitches',r.stitchId,owned?'Armour collection ↗':'Try on ↗',owned?'wsGold':'wsLink'):''}
    ${owned&&r.lessonReward&&inCamp?button('stitches',r.lessonReward,stitchById(r.lessonReward)!.name+' ↗','wsLink'):''}
    ${!owned?button('make',r.id,primary,'wsGold',!!reason):''}
    ${(owned&&!r.stitchId&&r.kind!=='tool')||meal&&w.meals[r.id]?button('equip',r.id,active?meal?'Unpack':'Unequip':meal?'Pack for '+(expeditionMeal(r.id)?'expedition':'hunt'):'Equip',owned?'wsGold':'wsLink'):''}
    </div></article>`;
}
export class WorkshopUI {
  private cls?:ClassId;
  private h=loadHunter();
  private tab='craft';
  private kind='armor';
  private id='thornback';
  private note='';
  private source='';
  private pack='materials';
  private leader=0;
  private realms:(Realm|null)[]=[];
  private slot=0;
  open(g:Game,tab:string){
    this.tab=Object.hasOwn(tabs,tab)?tab:'craft';
    if(Object.hasOwn(types,tab))this.choose(byKind(tab)[0].id);
    if(this.tab==='build')this.id='smith';
    if(this.tab==='craft'&&recipes.find(r=>r.id===this.id)?.kind==='build')this.id=byKind(this.kind)[0].id;
    this.source=this.note='';
    this.h=loadHunter();
    this.leader=g.camp?.hearth.data.active[0]??0;
    this.show(g);
  }
  private choose(id:string){
    const r=recipes.find(r=>r.id===id);
    if(!r)return;
    this.id=r.id;
    if(r.kind==='build')this.tab='build';
    else {this.tab='craft';this.kind=r.kind;}
  }
  private show(g:Game){
    this.cls=g.choice.cls;
    this.h=loadHunter();
    this.realms=[0,1,2].map(slot=>{try{return readRealm(slot);}catch{return null;}});
    if(!this.realms[this.slot])this.slot=Math.max(0,this.realms.findIndex(Boolean));
    g.ui.openModal('workshop');
  }
  returnFromPreview(g:Game){
    this.show(g);
    document.querySelector<HTMLButtonElement>('#modalBox .wsPreview')?.focus();
  }
  private commit(g:Game,next:Hunter|null,msg:string){
    if(next&&saveHunter(next,this.h)){
      this.note=msg;
      g.audio.award();
      g.camp?.refreshWorks();
    }else{
      this.note=next?saveError:'Check your supplies, facilities and available space.';
      g.audio.deny();
    }
  }
  action(g:Game,a:string,v:string){
    const h=this.h,w=worksOf(h),route=v as Route;
    this.note='';
    if(a==='work-open')return g.openWorkshop(v||'craft');
    if(a==='work-preview'&&g.camp){g.camp.previewBuilding(v,'guild');return;}
    if(a==='work-bench'&&g.camp){g.ui.closeModal();g.camp.visitBench(v);return;}
    if(a==='work-stitches'&&g.camp){g.ui.closeModal();g.camp.visitStitches(v,this.cls);return;}
    if(a==='work-lodge')return g.openHunts('forge',undefined,BEAST_IDS.find(id=>id===v));
    if(a==='work-tab'){
      this.tab=v;
      if(v==='craft')this.choose(byKind(this.kind).find(r=>r.id===this.id)?.id??byKind(this.kind)[0].id);
      if(v==='build')this.id='smith';
      if(v==='gather')this.source='';
    }
    if(a==='work-kind')this.choose(byKind(v)[0].id);
    if(a==='work-select')this.choose(v);
    if(a==='work-pack')this.pack=v;
    if(a==='work-make'){
      const r=recipes.find(q=>q.id===v)!;
      const next=craft(h,v,{cls:this.cls});
      const level=next?.works.buildings[v];
      this.commit(g,next,r.name+(r.stitchId?' added to the Armour collection.':r.lessonReward?' crafted. '+stitchById(r.lessonReward)!.name+' unlocked in the Armour collection.':r.kind==='build'&&level?' · Level '+level+' · '+buildingBenefit(v,level):
        r.kind==='refine'?' · '+describe(requirements(h,r).output):r.kind==='meal'?' prepared. Pack it below.':
        r.kind==='tool'?' ready to use.':' crafted and equipped.'));
    }
    if(a==='work-equip')this.commit(g,equip(h,v,this.cls),title(v)+(equipped(w,v,this.cls)?' stored.':w.meals[v]?' packed.':' equipped.'));
    if(a==='work-find'){
      const src=materials[v].source;
      if(src==='refine')this.choose(recipes.find(q=>q.output?.[v])!.id);
      else if(src==='journey')this.tab='journey';
      else if(src==='hunt'){
        const id=BEAST_IDS.find(k=>(BEASTS[k].materials as readonly string[]).includes(v)||extraDrops[k][v]);
        return g.openHunts('contracts',undefined,id);
      }else{this.source=src;this.tab='gather';}
      this.note=v+' · '+materials[v].hint;
    }
    if(a==='work-visit'&&g.camp){g.ui.closeModal();g.camp.visitGather(v);return;}
    if(a==='work-track'&&g.camp){g.ui.closeModal();g.camp.trackGather(v);return;}
    if(a==='work-hunts')return g.openHunts();
    if(a==='work-send')this.commit(g,dispatch(h,route,this.leader),COMPANY[this.leader].name+' departed for '+routes[route].place+'.');
    if(a==='work-claim'){
      const reward=claim(h,route);
      this.commit(g,reward?.next??null,reward?describe(reward.loot):'');
    }
    if(a==='work-donate')this.commit(g,donateOverflow(h,route),'The scout donated the remaining cargo to '+routes[route].place+'.');
    if(a==='work-deliver'){
      const r=this.realms[this.slot];
      if(r)this.note=deliver(h,this.slot,r,v as typeof goods[number]);
    }
    if(a==='work-kingdom'){g.ui.openModal('realm');return;}
    const box=document.getElementById('modalBox')!;
    const scroll=box.querySelector('.wsList')?.scrollTop??0;
    this.show(g);
    const list=box.querySelector('.wsList');
    if(list&&['work-select','work-make','work-equip'].includes(a))list.scrollTop=scroll;
    const button=Array.from(box.querySelectorAll<HTMLElement>('[data-act]')).find(b=>b.dataset.act===a&&b.dataset.v===v);
    button?.focus({preventScroll:true});
    if(['work-tab','work-find','work-kind','work-pack'].includes(a))box.scrollTop=0;
  }
  bind(g:Game,box:HTMLElement){
    box.querySelector<HTMLSelectElement>('#wsLeader')?.addEventListener('change',e=>{this.leader=Number((e.target as HTMLSelectElement).value);});
    box.querySelector<HTMLSelectElement>('#wsRealm')?.addEventListener('change',e=>{
      this.slot=Number((e.target as HTMLSelectElement).value);this.show(g);
    });
    const timers=box.querySelectorAll<HTMLElement>('[data-until]');
    const tick=()=>{
      let more=false;
      for(const el of timers){
        if(!el.isConnected||!g.ui.modalOpen)continue;
        const n=Math.max(0,Math.ceil((Number(el.dataset.until)-Date.now())/1000));
        el.textContent=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Ready';
        if(n)more=true;
        else el.closest('button')?.removeAttribute('disabled');
      }
      if(more)window.setTimeout(tick,500);
    };
    tick();
    const selected=box.querySelector<HTMLButtonElement>('.wsEntry[aria-pressed=true]');
    if(selected){
      const parent=selected.parentElement!;
      parent.scrollTop=Math.max(0,selected.offsetTop-80);
      parent.scrollLeft=Math.max(0,selected.offsetLeft-10);
    }
  }
  private book(inCamp:boolean){
    const builds=this.tab==='build',list=byKind(builds?'build':this.kind),r=list.find(q=>q.id===this.id)??list[0];
    return (builds?'<p>Each building has two improvements. The second costs twice the materials.</p>':
      `<div class="wsFilters">${Object.entries(types).map(([k,v])=>button('kind',k,v,'',false,k===this.kind)).join('')}</div>`)+
      `<div class="wsBook"><div class="wsList">${list.map(q=>entry(q,this.h,q.id===r.id,this.cls)).join('')}</div>${details(r,this.h,inCamp,this.cls)}</div>`;
  }
  private sites(g:Game){
    const h=this.h,w=worksOf(h);
    const choices=[...sources].sort((a,b)=>Number(b===this.source)-Number(a===this.source));
    return `<p>Select a site name to track it or Visit to travel. Rare finds start at 15 XP, epic finds at 40 XP. You can also salvage wrecks in battle.</p>
    <div class="wsSites">${choices.map(s=>{
      const spots=GATHER_SITES.filter(q=>q.source===s),site=spots[0],prof=gathers[s].profession;
      return `<div class="wsPlace ${s===this.source?'marked':''}">${icon(s)}
        <div>${g.camp?button('track',site.key,site.name+' ↗','wsTrack'):site.name}<small>${prof} · ${skill(h,prof)} XP</small></div>
        <div class="wsGoods">${Object.keys(materials).filter(k=>materials[k].source===s).join(', ')}
        <small>${site.directions}</small></div>
        ${g.camp?spots.map((q,i)=>button('visit',q.key,'Visit '+(i+1)+'<small>'+timer(w.timers[q.key]??0)+'</small>','wsTravel',cooldown(q.key,Date.now(),w)>0)).join(''):''}</div>`;
    }).join('')}</div>
    <div class="wsBottom">${button('hunts','','Beast Hunts ↗','wsLink')}${button('tab','journey','Send an expedition ↗','wsLink')}</div>`;
  }
  private inventory(){
    const h=this.h,w=worksOf(h);
    return `<div class="wsFilters">${Object.entries({materials:'Stock',all:'Material guide',owned:'Equipment & provisions'}).map(([k,v])=>button('pack',k,v,'',false,this.pack===k)).join('')}</div>
    <p>${this.pack==='owned'?'Choose an item to equip it or pack a provision.':'Select a material to find its source. Warehouse capacity is '+capacity(w)+' per stack. Beast Hunt rewards can exceed this limit.'}</p>
    <div class="wsStock">${(this.pack==='owned'?recipes.filter(r=>w.owned.includes(r.id)||w.meals[r.id]>0).map(r=>entry(r,h,equipped(w,r.id,this.cls),this.cls)):
    Object.entries(materials).filter(([k])=>this.pack==='all'||h.inventory[k]).map(([k,m])=>
      button('find',k,`${icon(k)}<span>${k}<small style="color:${rarity[m.rarity]}">${m.rarity} · ${sourceName(m.source)??m.source}</small></span><b>${h.inventory[k]??0}</b>`,'wsEntry'))).join('')||
      '<p>Nothing stored here yet.</p>'+button('tab','gather','Find gathering sites →','wsGold')}</div>`;
  }
  private skills(){
    return `<p>Earn XP by gathering, making items and upgrading buildings. These skills are separate from military rank.</p>
      <div class="wsStock">${professions.map(p=>{
        const value=skill(this.h,p),rank=rankOf(value),next=tiers[rank];
        const source=sources.find(k=>gathers[k].profession===p);
        const unlock=recipes.filter(r=>r.profession===p&&(r.requires??0)>value).sort((a,b)=>a.requires!-b.requires!)[0];
        const hint=source?sourceName(source):p==='Hunter'?'Visit the Huntsmaster’s Lodge':
          unlock?unlock.name+' · '+unlock.requires+' XP':recipes.find(q=>q.profession===p)?.name;
        return button(source?'tab':p==='Hunter'?'hunts':'select',source?'gather':unlock?.id??recipes.find(r=>r.profession===p)?.id??'',
          `<strong>${p}</strong> <small>${value}${next?' / '+next:''} XP</small><progress max="${next??150}" value="${value}"></progress>${hint}`,'wsSkill');
      }).join('')}</div>`;
  }
  private journeys(){
    const h=this.h,w=worksOf(h),leaders=COMPANY.map((q,i)=>({name:q.name,i})).filter(c=>!w.journeys.some(j=>j.leader===c.i));
    if(!leaders.some(q=>q.i===this.leader))this.leader=leaders[0].i;
    const r=this.realms[this.slot];
    return `<div class="wsRow"><p>Scouts return in two minutes, even while you play. ${w.journeys.length} / ${w.buildings.barracks+1} parties away.</p>
      <label>Scout <select id="wsLeader">${leaders.map(q=>`<option value="${q.i}" ${q.i===this.leader?'selected':''}>${q.name}</option>`).join('')}</select></label></div>
    <section class="wsTrips">${(Object.keys(routes) as Route[]).map(id=>{
      const route=routes[id],j=w.journeys.find(t=>t.route===id);
      const full=j&&Object.keys(j.loot).every(k=>(h.inventory[k]??0)>=capacity(w));
      return `<div>${emblem(recipes.find(r=>r.id===id)!)}<small>${route.place}</small><strong>${route.name}</strong>
      <p>${route.parts.join(' · ')}</p>
      ${j?`<p>${COMPANY[j.leader].name} · ${describe(j.loot)}</p>${full?
        '<p>Stacks full. Free space or donate the remaining cargo.</p>'+button('donate',id,'Donate · '+timer(j.returnAt),'wsLink',true):
        button('claim',id,'Collect · '+timer(j.returnAt),'wsGold',true)}`:
        amounts(h,route.cost)+button('send',id,'Send scout','wsGold',!affords(h,route.cost)||w.journeys.length>=1+w.buildings.barracks)}</div>`;
    }).join('')}</section>
    <div class="wsRow"><strong>Kingdom deliveries</strong>
      ${r?`<label>Kingdom <select id="wsRealm">${this.realms.map((q,i)=>q?`<option value="${i}" ${i===this.slot?'selected':''}>Slot ${i+1} · ${q.faction.toUpperCase()}</option>`:'').join('')}</select></label>`:''}
      ${button('kingdom','','Grand Campaign ↗','wsLink')}</div>
    ${r?`<p>Send supplies to add one unit of stock without advancing the turn.</p><div class="wsShip">${goods.map(k=>{
      const count=kingdom(r).stock[k],cost=shipments[k];
      return button('deliver',k,`Send ${k} · ${count}/12<small>${Object.entries(cost).map(([n,q])=>q+' '+n).join(' + ')}</small>`,'wsTravel',!!fate(r)||count>=12||!affords(h,cost));
    }).join('')}</div>`:'<p>Start a kingdom in Grand Campaign to send your supplies.</p>'}`;
  }
  render(g:Game){
    const w=worksOf(this.h);
    return `<section class="ws">
      <header>${forgeSeal}<div><small>Warcamp</small><h2>Artisans’ Guild</h2></div>
      <div class="wsStatus"><small>Packed</small>${title(w.packed)}</div>
      <div class="wsStatus"><small>Vehicle</small>${title(w.vehicle)}</div>
      <button class="wsClose" data-act="close" aria-label="Close workshop">×</button></header>
      <nav aria-label="Workshop">${Object.entries(tabs).map(([k,v])=>button('tab',k,v,'',false,this.tab===k)).join('')}</nav>
      ${g.camp&&this.tab==='craft'?`<div class="wsTables">
        ${button('bench','smith','Blacksmith<small>Work the forge</small>')}
        ${button('bench','tailor','Tailor<small>Stitch clothing</small>')}
        ${button('bench','wardrobe','Squad wardrobe<small>Mix crafted pieces</small>')}</div>`:''}
      <div class="wsBody">${this.tab==='gather'?this.sites(g):this.tab==='pack'?this.inventory():this.tab==='skills'?this.skills():this.tab==='journey'?this.journeys():this.book(!!g.camp)}</div>
      <footer role="status">${this.note||'Crafting is optional. Armor and food never change standard battle stats.'}</footer>
    </section>`;
  }
}
