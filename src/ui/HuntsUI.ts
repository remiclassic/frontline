import type { Game } from '../Game';
import { armorFor, extraDrops, expeditionMeal, huntTrainingBonus } from '../core/Economy';
import { recipes } from '../core/Recipes';
import { BEASTS, BEAST_IDS, loadHunter, saveHunter, available, forge, wear, research, recipe, mastery, surplus, brew,
  type BeastId, type Hunter, type HuntReport } from '../core/Hunts';
import type { Commission } from '../core/Migration';
import { kitSlots, savedKit } from '../core/Kits';
import { WEAPONS, type ClassId } from '../config';
import { signatureFor } from '../sim/Signatures';
import { readRealm, regions } from '../core/Realm';
import { MAPS } from '../world/maps';
import './hunts.css';

const tabs={contracts:'Contracts',forge:'Blacksmith',tonic:'Apothecary',bestiary:'Bestiary'};
export type HuntTab=keyof typeof tabs;
const time=(s:number)=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const gold='#f2cb83';
const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
const paw=`<path d="M14 36q-2-4 5-12q5-6 10 0q7 8 5 12q-2 3-10 0q-8 3-10 0"/><ellipse cx="12" cy="22" rx="3" ry="5" transform="rotate(-18 12 22)"/><ellipse cx="20" cy="15" rx="3" ry="5"/><ellipse cx="28" cy="15" rx="3" ry="5"/><ellipse cx="36" cy="22" rx="3" ry="5" transform="rotate(18 36 22)"/>`;
export const huntSeal=`<svg aria-hidden="true" viewBox="0 0 48 52" fill="${gold}" width="40" height="44"><path fill="#762f24" stroke="${gold}" stroke-width="2" d="M3 4L24 2L45 4V32L24 50L3 32Z"/>${paw}</svg>`;
// Windows onto the supplied illustration, kept at its native aspect ratio.
function portrait(id:BeastId) {
  const [x,y]={thornback:[189,141],frostfang:[1062,141],stonemaw:[206,557]}[id];
  return `<svg class="huntArt" aria-hidden="true" viewBox="${x} ${y} 540 307" preserveAspectRatio="xMidYMid slice"><image href="./hunts.png" width="1672" height="941"/></svg>`;
}
function regalia(id:BeastId){
  const [cloth,shade,trim]=BEASTS[id].colors.map(hex);
  const clasp=id==='frostfang'?'M48 10L54 18L48 31L42 18Z':id==='thornback'?'M37 12Q40 34 48 25Q56 34 59 12L51 21L48 20L45 21Z':'M39 18L48 11L57 18L53 28H43Z';
  return `<svg aria-hidden="true" viewBox="0 0 96 90" width="96" height="90" class="huntCloth" fill="${cloth}">
    <path d="M11 72L27 13L39 7L48 13L57 7L69 13L85 72L48 86Z" stroke="${trim}" stroke-width="2"/>
    <path fill="${shade}" d="M11 72L35 24L27 76L38 80L48 21L58 80L69 76L61 24L85 72L48 86Z"/>
    <path d="M22 14L39 6L48 15L57 6L74 14L84 32L67 37L48 24L29 37L12 32Z" fill="${shade}" stroke="${trim}" stroke-width="2"/>
    <path d="M12 31L22 14L34 13L23 29ZM84 31L74 14L62 13L73 29Z" fill="${trim}"/>
    <path d="${clasp}" fill="${trim}"/><g transform="translate(31 34) scale(.7)" fill="${trim}">${paw}</g>
  </svg>`;
}
function item(name:string,value:string|number=''){
  const path=/crystals/.test(name)?'M4 10L10 1L16 10L10 19ZM4 10H16M10 1V19':
    /Fangs|Tusks/.test(name)?'M3 3L10 2Q9 13 18 17Q4 17 3 3ZM4 7L10 6':
    /stone|Ironwood/.test(name)?'M1 10L8 3L14 5L18 13L11 17L4 16ZM1 10L10 11L14 5M10 11L11 17':
    'M4 2Q10 6 16 2L18 6Q13 10 18 14L15 18Q10 14 5 18L2 14Q7 10 2 6Z';
  return `<span><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="${path}" fill="#b1874933" stroke="${gold}" stroke-width="1.5"/></svg>${name} <b>${value}</b></span>`;
}
function rank(h:Hunter) {
  const {min,name,next}=mastery(h.xp);
  return `<div class="huntRank"><small>Hunter Mastery</small><div>${name} <span>${h.xp}${next?' / '+next:''} XP</span></div>
    <div class="huntLine"><i style="width:${next?100*(h.xp-min)/(next-min):100}%"></i></div></div>`;
}
function contract(id:BeastId,h:Hunter,weapon:string,armored:boolean,cls:ClassId,c?:Commission){
  const b=BEASTS[id],unlocked=available(h,id);
  const packed=h.works?.packed;
  const bonus=[armored?'Guild armor':h.equipped?signatureFor(cls,h.equipped).name:null,
    packed&&!expeditionMeal(packed)&&(packed!=='tea'||id==='frostfang')?recipes.find(r=>r.id===packed)?.name:null,
    h.tonic?'Trail tonic':null].filter(Boolean);
  return `<div><small>${c?.id===id?'Commission from '+MAPS[regions[c.town]].name+' · ':''}${b.kind} · ${b.habitat}</small>
    <strong>${b.ground} <span>${b.minutes} min · Squad of 4</span></strong>
    <p>${b.story}</p>
    <ol class="huntSteps ${id}">${b.steps.map(step=>'<li>'+step+'</li>').join('')}</ol>
    <button data-act="arsenal" class="huntWeapon">Hunt weapon · ${weapon} ↗</button></div>
    <div><small>Harvest · +${b.award+huntTrainingBonus(b.award,h.works?.buildings.training??0)} XP</small>
    <div class="huntItems">${[...b.materials,...Object.keys(extraDrops[id])].map(m=>item(m)).join('')}</div>
    <button data-act="hunt-start" class="huntLead" ${unlocked?'':'disabled'}>${unlocked?'Accept hunt &nbsp; →':'Requires '+b.mastery+' mastery XP'}</button>
    <p class="huntFine">${unlocked?(bonus.length?bonus.join(' · ')+'. ':'Break plates for extra drops. ')+'Approach the fallen beast to harvest.':'Complete earlier hunts to earn Hunter Mastery.'}</p></div>`;
}
function smith(id:BeastId,h:Hunter,armored:boolean,cls:ClassId){
  const b=BEASTS[id],owned=h.records[id].crafted,active=!armored&&h.equipped===id;
  const skill=signatureFor(cls,id);
  return `<div class="huntPreview">${regalia(id)}<div><small>${b.name} collection</small><strong>${b.set}</strong>
    <p><b>${skill.name}</b> · ${skill.description}</p>
    <p class="huntFine">Wear this set to replace your signature in Beast Hunts and Wild Frontiers. ${skill.cooldown}s cooldown.</p></div></div>
    <div><small>${owned?'Warehouse · On hand':'Warehouse · Held / required'}</small>
    <div class="huntItems">${recipe(id).map(({name,cost})=>item(name,owned?h.inventory[name]:h.inventory[name]+' / '+cost)).join('')}</div>
    <button class="huntLead" data-act="hunt-make" ${owned||forge(h,id)?'':'disabled'}>${active?'Remove set':owned?'Wear set':'Forge & wear'}</button>
    <p class="huntFine">${owned?(active?'Currently equipped':'Set already crafted'):'Harvest '+b.name+' to collect the materials.'}</p></div>`;
}
function infirmary(id:BeastId,h:Hunter){
  const goods=surplus(h,id);
  return `<div><small>Sage · Warcamp infirmary</small>
    <strong>Trail tonic <span>${h.tonic?'1 / 1 packed':'Flask empty'}</span></strong>
    <p>During a hunt, restore 30 health the first time you survive a hit with 50 health or less. Unused tonic stays in your pack.</p>
    <p class="huntAdvice">Sage keeps enough materials aside for your first outfit.</p></div>
    <div><small>${BEASTS[id].name} · Trade one spare material</small>
      <div class="huntItems">${BEASTS[id].materials.map(m=>item(m,h.inventory[m])).join('')}</div>
      ${h.tonic?'<p>One dose is ready for your next hunt.</p>':goods.length?goods.map(m=>
        `<button class="huntTrade" data-act="hunt-brew" data-v="${m.name}">Trade 1 ${m.name.toLowerCase()}</button>`
      ).join(''):'<p>Break armor or repeat this hunt for extra materials.</p>'}
    </div>`;
}
function bestiary(id:BeastId,h:Hunter){
  const b=BEASTS[id],r=h.records[id];
  return `<div><small>${b.habitat} · ${b.kind}</small>
    <strong>${r.wins?'Trophy · '+b.trophy:r.attempts?'Observed':'Undiscovered'}</strong>
    <p>${r.attempts?b.note:'Complete a field expedition to record this creature’s habits and armor.'}</p>
    <div class="huntItems">${b.materials.map(m=>item(m,h.inventory[m])).join('')}</div></div>
    <div><small>Field research · ${research(r)}%</small><div class="huntLine"><i style="width:${research(r)}%"></i></div>
    <p>${r.attempts} encounter${r.attempts===1?'':'s'} · ${r.wins} harvest${r.wins===1?'':'s'}${r.best?' · Best '+time(r.best):''}</p>
    <div class="huntParts">${b.parts.map((p,i)=>`<span class="${r.broken&(1<<i)?'done':''}">${r.broken&(1<<i)?'✓':'◇'} ${p}</span>`).join('')}</div>
    <p class="huntFine">Study each plate by breaking it on a hunt.</p></div>`;
}

export class HuntsUI {
  private tab:HuntTab='contracts';
  private id:BeastId='thornback';
  private h=loadHunter();
  private commission?:Commission;
  private note='';
  open(g:Game,tab:HuntTab,commission?:Commission,id?:BeastId) {
    this.h=loadHunter();this.tab=tab;this.commission=commission;this.note='';
    const focus=tab==='tonic'?BEAST_IDS.find(k=>surplus(this.h,k).length):
      tab==='forge'?BEAST_IDS.find(k=>forge(this.h,k))??this.h.equipped:
      tab==='bestiary'?BEAST_IDS.find(k=>this.h.records[k].attempts):null;
    this.id=commission?.id??id??focus??
      BEAST_IDS.find(k=>available(this.h,k)&&!this.h.records[k].wins)??'thornback';
    g.ui.openModal('hunts');
  }
  action(g:Game,a:string,v:string){
    const id=this.id,c=this.commission;
    this.note='';
    if(a==='hunt-open')return g.openHunts();
    if(a==='hunt-home'){
      g.quit();
      if(v==='realm')g.ui.openModal('realm');
      else g.openHunts(v as HuntTab,undefined,id);
      return;
    }
    if(a==='hunt-lodge'){g.ui.closeModal();g.camp?.visitLodge();return;}
    if(a==='hunt-back'){g.ui.openModal('realm');return;}
    if(a==='hunt-tab')this.tab=v as HuntTab;
    if(a==='hunt-pick')this.id=v as BeastId;
    if(a==='hunt-start'){
      if(c?.id===id){
        try{
          if(JSON.stringify(readRealm(c.slot))!==JSON.stringify(c.realm))throw Error();
        }catch{g.ui.openModal('realm');return;}
      }
      return g.startHunt(id,c?.id===id?c:undefined);
    }
    if(a==='hunt-make'||a==='hunt-brew'){
      const h=this.h;
      const cls=g.choice.cls,active=h.equipped===id&&!armorFor(h,cls);
      const next=a==='hunt-brew'?brew(h,id,v):h.records[id].crafted?wear(h,active?null:id,cls):forge(h,id,cls);
      if(next&&saveHunter(next,h)){
        this.note=a==='hunt-brew'?'Trail tonic packed.':next.equipped?BEASTS[id].set+' equipped.':'Regular outfit restored.';
        g.audio.award();
      }else{
        this.note='Could not save. Check materials, storage and other open tabs.';
        g.audio.deny();
      }
      this.h=loadHunter();
    }
    g.ui.openModal('hunts');
    const box=document.getElementById('modalBox')!;
    box.querySelector<HTMLElement>(`[data-act="${a}"]${v?'[data-v="'+v+'"]':''}`)?.focus({preventScroll:true});
  }
  render(g:Game){
    const {tab,id,h,commission:c}=this;
    const armored=!!armorFor(h,g.choice.cls);
    const cards=BEAST_IDS.map(k=>{
      const b=BEASTS[k],r=h.records[k];
      const tag=tab==='tonic'?(surplus(h,k).length?'Trade available':'No surplus'):
        tab==='bestiary'?(r.attempts?research(r)+'% researched':'Unknown'):tab==='forge'?
        (!armored&&h.equipped===k?'Equipped':r.crafted?'Owned':b.set):
        (available(h,k)?(c?.id===k?'Commission':r.wins?'Completed':b.habitat):b.mastery+' XP to unlock');
      return `<button data-act="hunt-pick" data-v="${k}" aria-pressed="${k===id}">
        ${portrait(k)}<span class="huntTier">${b.tier}</span><span class="huntCaption"><b>${b.name}</b><span>${tag}</span></span>
      </button>`;
    }).join('');
    return `<div class="huntBook">
      <header>${huntSeal}<div><small>Huntsmaster’s Lodge</small><h2>Beasts of the Wild</h2></div>${rank(h)}
        <button class="huntClose" data-act="${c?'hunt-back':'close'}" aria-label="${c?'Return to campaign':'Close'}">${c?'↩':'×'}</button></header>
      <nav aria-label="Beast Hunts">${Object.entries(tabs).map(([k,t])=>`<button data-act="hunt-tab" data-v="${k}" aria-pressed="${k===tab}">${t}</button>`).join('')}
        ${!c?'<button data-act="work-open" data-v="armor">Crafting ↗</button>':''}
        ${g.camp&&!c?'<button class="huntVisit" data-act="hunt-lodge">Visit Lodge ↗</button>':''}</nav>
      <div class="huntCards">${cards}</div>
      <section aria-live="polite">${tab==='bestiary'?bestiary(id,h):tab==='tonic'?infirmary(id,h):tab==='forge'?smith(id,h,armored,g.choice.cls):contract(id,h,WEAPONS[kitSlots(savedKit(g.choice.cls),true)[0]].name,armored,g.choice.cls,c)}</section>
      <div class="huntNotice" role="status">${this.note}</div></div>`;
  }
  results(g:Game,r:HuntReport){
    const tally=(n:number,label:string)=>n+' '+label+(n===1?'':'s');
    const b=BEASTS[r.id], el=document.getElementById('results')!;
    this.id=r.id;
    const unlocked=BEAST_IDS.filter(k=>BEASTS[k].mastery>r.next.xp-r.xp&&available(r.next,k));
    el.className='screen show huntResults';
    el.innerHTML=`<div class="huntBook">
      <header>${huntSeal}<div><small>${b.name} · ${time(r.elapsed)}</small><h2>${r.won?'Hunt complete':'Trail lost'}</h2></div>
      ${rank(r.saved?r.next:loadHunter())}</header>
      <section><div class="huntSummary">${portrait(r.id)}</div><div>
        <small>${r.breaks} / 3 plates broken · ${r.saved?'+'+r.xp+' XP':'Unsaved'}</small>
        <strong>${r.won?b.trophy:'Time expired'}</strong>
        ${g.ui.lootReport()}
        ${r.won?`<div class="huntItems">${Object.entries(r.loot).map(([name,n])=>item(name,'+'+n)).join('')}</div>`:`<p>${b.hint}</p>`}
        ${r.valley?`<p class="huntFine">Party tally · ${tally(r.valley.boars,'boar')} · ${r.valley.leaders}/3 leaders · ${r.valley.caves}/5 caves sealed<br>${tally(r.valley.stuns,'stun')} · ${tally(r.valley.allyHits,'companion hit')}</p>`:''}
        ${r.mountain?`<p class="huntFine">Party tally · ${r.id==='frostfang'?(r.mountain.foes===1?'1 wolf':r.mountain.foes+' wolves'):tally(r.mountain.foes,'stone foe')} · ${r.mountain.sites}/3 ${r.id==='frostfang'?'braziers lit':'pillars broken'}<br>${tally(r.mountain.openings,'stun')} · ${tally(r.mountain.allyHits,'companion hit')}</p>`:''}
        ${!r.saved?'<p role="alert">Hunter record unsaved. Check browser storage.</p>':unlocked.map(k=>'<p>'+BEASTS[k].name+' contract unlocked</p>').join('')}
        ${r.campaign?'<p>'+r.campaign+'</p>':''}
      </div></section>
      <footer>
        ${r.won?'<button class="huntLead" data-act="hunt-home" data-v="forge">Blacksmith</button>':'<button class="huntLead" data-act="again">Try again</button>'}
        <button data-act="hunt-home" data-v="contracts">Contracts</button>
        ${this.commission?'<button data-act="hunt-home" data-v="realm">Grand Campaign</button>':''}
        <button data-act="menu">${g.returnsToCamp?'Warcamp':'Main menu'}</button>
      </footer></div>`;
    el.querySelector('button')?.focus({preventScroll:true});
  }
}
