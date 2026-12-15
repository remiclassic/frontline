import type { Game } from '../Game';
import type { ClassId } from '../config';
import { equip, equipped, worksOf, describe } from '../core/Economy';
import { GOODS, GOODS_IDS, cargoValue, type Good } from '../core/FrontierGoods';
import { benches, craftFrontier, frontierRecipes, frontierRequirement, type FrontierRecipe } from '../core/FrontierForge';
import { FIELD_IDS, freshFrontier, type FieldId, type FrontierRecord } from '../core/FrontierLedger';
import { frontierBonus } from '../core/FrontierSave';
import { loadHunter, mastery, saveHunter, type Hunter } from '../core/Hunts';
import { MAPS } from '../world/maps';
import { crest, fieldGuide } from './FrontierCrests';
import { frontierResearch as research } from '../core/FrontierGuide';
import { emblem, forgeSeal, icon, rarity, stitchEmblem } from './WorkshopArt';
import './workshop.css';
import './frontierLodge.css';

const tabs={craft:'Crafting',vault:'Warehouse',bestiary:'Bestiary'};
const btn=(action:string,id:string,content:string,style='',selected?:boolean,disabled=false)=>
  `<button data-act="lodge-${action}" data-v="${id}" class="${style}" ${selected===undefined?'':'aria-pressed="'+selected+'"'} ${disabled?'disabled':''}>${content}</button>`;
const goodsIcon=(id:Good)=>icon(({
  timber:'wood',iron:'ore',ore:'ore',bark:'wood',herbs:'herb',parts:'scrap',supplies:'build',
  chitin:'hunt',shell:'hunt',hide:'hunt',claw:'hunt',tusk:'hunt',silk:'refine',resin:'meal',
} as Partial<Record<Good,string>>)[id]??'journey');
const goodName=(id:Good)=>`<span>${GOODS[id].name}<small>${GOODS[id].source}</small></span>`;
const badge=(r:FrontierRecipe)=>r.stitchId?stitchEmblem(r.stitchId):r.artisan?emblem(r.artisan):r.output?icon(Object.keys(r.output)[0]):
  icon(r.upgrade==='vehicle'?'scrap':r.upgrade==='resist'?'hunt':r.upgrade==='pack'?'build':'tool');
const tier=(r:FrontierRecipe)=>r.stitchId?r.mastery+' Hunter XP':r.tier?'Tier '+(r.tier===1?'I':'II'):r.artisan?.profession??'Warcamp';
const bonusText=(h:Hunter)=>{
  const b=frontierBonus(h);
  return [b.pack?'Pack +'+b.pack+' kg':'',b.vehicle?'Vehicle +'+b.vehicle+' kg':'',
    b.harvest<1?'Harvest time −'+Math.round(100*(1-b.harvest))+'%':'',
    b.resist<1?'Creature damage −'+Math.round(100*(1-b.resist))+'%':''].filter(Boolean).join(' · ');
};
function entry(h:Hunter,r:FrontierRecipe,selected:boolean,cls?:ClassId) {
  const reason=frontierRequirement(h,r),w=worksOf(h);
  const status=equipped(w,r.id,cls)?'Equipped':!reason?'Ready':reason==='Installed'||reason==='Owned'?reason:'';
  return btn('select',r.id,`${badge(r)}<span>${r.name}<small>${tier(r)}</small></span><em>${status}</em>`,'wsEntry',selected);
}
function details(h:Hunter,f:FrontierRecord,r:FrontierRecipe,inCamp:boolean,cls?:ClassId) {
  const w=worksOf(h),active=equipped(w,r.id,cls),meal=r.artisan?.kind==='meal';
  const reason=frontierRequirement(h,r),installed=reason==='Installed',owned=reason==='Owned';
  const make=r.stitchId?'Commission full skin':r.upgrade?'Install':r.output?'Send to Warcamp':meal?'Prepare':'Craft & equip';
  const color=r.artisan?rarity[r.artisan.rarity]:'#fed184';
  return `<article class="wsDetail" style="--gem:${color}">
    <div class="wsHero"><div class="wsMedal">${badge(r)}</div><div>
      <small>${r.artisan?.rarity??benches[r.bench]} · ${tier(r)}</small><h3>${r.name}</h3><p>${r.desc}</p>
      ${r.output?'<p>'+describe(r.output)+'</p>':''}</div></div>
    <div class="wsLabel">${installed?'Installed · Wild Frontiers only':owned?'In your wardrobe':r.stitchId?'Banked Frontier stock':'Extracted materials'}
      <span>${meal?'Prepared × '+(w.meals[r.id]??0):owned||installed?'':'Held / needed'}</span></div>
    ${owned||installed?'<p>'+(r.stitchId?'Fit these four pieces in Warcamp → Armour collection.':installed?'This bonus applies automatically on your next expedition.':active?'Equipped in the field and at the Warcamp.':'Ready to equip.')+'</p>':
      '<div>'+Object.entries(r.cost).map(([key,n])=>{
        const id=key as Good,have=f.stock[id]??0;
        return btn('good',id,`${goodsIcon(id)}${goodName(id)}<b class="${have>=n?'met':'short'}">${have} / ${n}</b><i>›</i>`,'wsMat');
      }).join('')+'</div>'}
    <div class="wsBottom">
      ${reason&&!owned&&!installed?'<span>'+reason+'</span>':''}
      ${r.output?'<button class="wsLink" data-act="work-open" data-v="'+(r.bench==='convoy'?'journey">Deliveries':'pack">Warcamp')+' ↗</button>':''}
      ${r.stitchId&&inCamp?btn('stitches',r.stitchId,owned?'Armour collection ↗':'Try on ↗',owned?'wsGold':'wsLink'):''}
      ${!owned&&!installed?btn('make',r.id,make,'wsGold',undefined,!!reason):''}
      ${(owned&&!r.stitchId)||(meal&&w.meals[r.id])?btn('equip',r.id,active?meal?'Unpack':'Unequip':meal?'Pack':'Equip',owned?'wsGold':'wsLink'):''}
    </div></article>`;
}
function bestiary(f:FrontierRecord,id:FieldId) {
  const animal=fieldGuide[id],s=f.studies[id],pinned=f.trophy===id;
  const pct=research(f,id);
  const places=s?.regions.map(key=>MAPS[key]?.name??'Wild lands').join(' · ');
  return `<div class="wsBook">
    <div class="wsList">${FIELD_IDS.map(k=>btn('study',k,`${crest(k)}<span>${fieldGuide[k].name}
      <small>${f.studies[k]?research(f,k)+'% researched':'Uncharted'}</small></span>
      ${f.trophy===k?'<em>On display</em>':''}`,'wsEntry',k===id)).join('')}</div>
    <article class="wsDetail">
      <div class="wsHero"><div class="wsMedal">${crest(id)}</div>
        <div><small>${animal.kind}</small><h3>${animal.name}</h3><p>${animal.tip}</p></div></div>
      <div class="wsLabel">Field research · ${pct}%<span>${s?.encounters??0} expeditions · ${s?.kills??0} defeated</span></div>
      <progress aria-label="Research" value="${pct}" max="100"></progress>
      <p>${places??'Encounter this creature to map its range.'}</p>
      <div class="wsLabel">Specimens<span>All expeditions</span></div>
      <div>${animal.drops.map(k=>btn('good',k,`${goodsIcon(k)}<span>${GOODS[k].name}</span><b class="${f.recovered[k]?'met':''}">${f.recovered[k]?'Recovered':'Missing'}</b><i>›</i>`,'wsMat')).join('')}</div>
      <div class="wsBottom">${s?.kills?animal.trophy+' '+btn('trophy',id,pinned?'Remove trophy':'Display trophy','wsGold'):
        'Defeat '+animal.name+' to earn the '+animal.trophy+' trophy.'}</div>
    </article></div>`;
}

function warehouse(h:Hunter,f:FrontierRecord,id:Good,cls?:ClassId){
  const good=GOODS[id];
  return `<div class="wsBook"><div class="wsList">${GOODS_IDS.map(k=>btn('good',k,
    `${goodsIcon(k)}<span>${GOODS[k].name}<small style="color:${rarity[GOODS[k].rarity]}">${GOODS[k].rarity}</small></span>
    <b>× ${f.stock[k]??0}</b>`,'wsEntry',id===k)).join('')}</div>
    <article class="wsDetail" style="--gem:${rarity[good.rarity]}">
      <div class="wsHero"><div class="wsMedal">${goodsIcon(id)}</div>
        <div><small>${good.rarity} · ${good.kg} kg · ${good.value} points</small><h3>${good.name}</h3><p>${good.source}</p></div></div>
      <div class="wsLabel">In stock · ${f.stock[id]??0}<span>Recovered · ${f.recovered[id]??0} &nbsp; Rival · ${f.rival[id]??0}</span></div>
      <p>Only cargo brought through extraction enters the warehouse. Each army keeps its own haul.</p>
      <div class="wsLabel">Recipes</div>
      <div class="flUses">${frontierRecipes.filter(r=>r.cost[id]).map(r=>entry(h,r,false,cls)).join('')}</div>
    </article></div>`;
}

/** Shares the Warcamp's modal, controls, workshop icons and saved wardrobe. */
export class FrontierLodge {
  private cls?:ClassId;
  private inCamp=false;
  private tab:keyof typeof tabs='craft';
  private recipe=frontierRecipes[0];
  private good:Good='supplies';
  private species:FieldId='razorbug';
  private h=loadHunter();
  private note='';

  action(g:Game,a:string,v:string){
    this.cls=g.choice.cls;
    this.inCamp=!!g.camp;
    if(a==='lodge-stitches'&&g.camp){g.ui.closeModal();g.camp.visitStitches(v,this.cls);return;}
    const h=this.h;
    this.note='';
    if(a==='lodge-open'){
      const latest=loadHunter();
      this.tab=Object.hasOwn(tabs,v)?v as keyof typeof tabs:'craft';
      this.recipe=frontierRecipes.find(r=>!frontierRequirement(latest,r))??frontierRecipes[0];
      this.good=GOODS_IDS.find(k=>latest.frontier?.stock[k])??'supplies';
      this.species=latest.frontier?.trophy??FIELD_IDS.find(k=>latest.frontier?.studies[k])??'razorbug';
    }
    if(a==='lodge-tab'&&Object.hasOwn(tabs,v))this.tab=v as keyof typeof tabs;
    if(a==='lodge-bench'&&Object.hasOwn(benches,v))this.recipe=frontierRecipes.find(r=>r.bench===v)!;
    if(a==='lodge-select'){
      this.recipe=frontierRecipes.find(r=>r.id===v)??this.recipe;
      this.tab='craft';
    }
    if(a==='lodge-good'&&Object.hasOwn(GOODS,v)){this.tab='vault';this.good=v as Good;}
    if(a==='lodge-study'&&FIELD_IDS.includes(v as FieldId))this.species=v as FieldId;
    if(a==='lodge-make'||a==='lodge-equip'||a==='lodge-trophy'){
      let next:Hunter|null=null;
      if(a==='lodge-trophy'&&v===this.species&&h.frontier?.studies[this.species]?.kills){
        next={...h,frontier:{...h.frontier,trophy:h.frontier.trophy===v?null:this.species}};
      }else if(v===this.recipe.id){
        if(a==='lodge-make')next=craftFrontier(h,v,this.cls);
        if(a==='lodge-equip'&&this.recipe.artisan)next=equip(h,v,this.cls);
      }
      if(next&&saveHunter(next,h)){
        this.note=a==='lodge-trophy'?(next.frontier?.trophy?'Trophy mounted inside the Huntsmaster’s Lodge.':'Trophy stored.'):
          a==='lodge-equip'?this.recipe.name+(equipped(worksOf(next),v,this.cls)?' equipped.':' stored.'):
          this.recipe.output?'Warcamp received '+describe(this.recipe.output)+'.':
          this.recipe.stitchId?this.recipe.name+' added to the Armour collection.':
          this.recipe.name+(this.recipe.upgrade?' installed.':' crafted.');
        g.audio.award();
        g.camp?.refreshWorks();
      }else{
        this.note='No changes saved. Check your stock, local storage and other open tabs.';
        g.audio.deny();
      }
    }
    const box=document.getElementById('modalBox')!;
    g.ui.openModal('frontierLodge');
    const active=box.querySelector<HTMLElement>('.wsList [aria-pressed=true]');
    if(active){
      const list=active.parentElement!;
      list.scrollTop=Math.max(0,active.offsetTop-list.clientHeight*.35);
      list.scrollLeft=Math.max(0,active.offsetLeft-list.clientWidth*.3);
    }
    const trigger=Array.from(box.querySelectorAll<HTMLButtonElement>('button:enabled')).find(b=>b.dataset.act===a&&b.dataset.v===v);
    (trigger??active)?.focus({preventScroll:true});
    if(['lodge-tab','lodge-open','lodge-bench'].includes(a))box.scrollTop=0;
  }

  render(){
    const h=this.h=loadHunter(),f=h.frontier??freshFrontier(),r=this.recipe;
    const {name,next}=mastery(h.xp);
    const text=this.tab==='bestiary'?'Find a creature, defeat it and recover its specimens to complete research.':
      this.tab==='vault'?GOODS_IDS.filter(k=>f.recovered[k]).length+' / '+GOODS_IDS.length+' materials discovered.':
      bonusText(h)||'Field kit upgrades apply only in Wild Frontiers. Other commissions go to your Warcamp.';
    return `<section class="ws flLodge">
      <header>${f.trophy?crest(f.trophy):forgeSeal}
        <div><small>Wild Frontiers · Warcamp</small><h2>Expedition Lodge</h2></div>
        <div class="wsStatus"><small>Total extracted</small>${cargoValue(f.recovered).toLocaleString()} pts</div>
        <div class="wsStatus"><small>${name} · Mastery</small>${h.xp}${next?' / '+next:''} XP</div>
        <button class="wsClose" data-act="close" aria-label="Close lodge">×</button></header>
      <nav aria-label="Expedition lodge">${Object.entries(tabs).map(([id,t])=>btn('tab',id,t,'',id===this.tab)).join('')}
        <button data-act="frontier-open">Expeditions ↗</button></nav>
      <div class="wsBody">${this.tab==='bestiary'?bestiary(f,this.species):this.tab==='vault'?warehouse(h,f,this.good,this.cls):
        `<div class="wsFilters">${Object.entries(benches).map(([id,t])=>btn('bench',id,t,'',r.bench===id)).join('')}</div>
        <div class="wsBook">
          <div class="wsList">${frontierRecipes.filter(q=>q.bench===r.bench).map(q=>entry(h,q,q.id===r.id,this.cls)).join('')}</div>
          ${details(h,f,r,this.inCamp,this.cls)}
        </div>`}</div>
      <footer role="status">${this.note||text}</footer></section>`;
  }
}
