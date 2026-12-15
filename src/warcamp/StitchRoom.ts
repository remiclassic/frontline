import type { Game } from '../Game';
import type { ClassId } from '../config';
import { hunterLook, saveHunter, type Hunter } from '../core/Hunts';
import { craftStitch, stitchRequirements } from '../core/StitchCraft';
import { GOODS, GOODS_IDS } from '../core/FrontierGoods';
import { stitches, stitchGroups, stitchLook, stitchMarks, stitchSetCount, stitchById,
  emptyFit, tryStitch, type Stitch } from '../core/Stitches';
import { fitStitches, pinStitch, rumours, stitchNotice, syncStitches, toggleStitch } from '../core/StitchWardrobe';
import { dyeKey, dyePalette } from '../core/Stitches';
import { DyeStudio, dyeDots, dyeMark, dyeTotal } from './DyeStudio';
import { hero } from './Guide';
import { warIcon } from '../ui/WarTableIcons';
import './stitchRoom.css';

const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
const levels=['All levels','I · First steps','II · Easy','III · Moderate','IV · Hard','V · Prestige'];
const filters=['All','Owned','Craft','Earn','Mastery','Laurels','Solo'];
const pageSize=6;
const btn=(cmd:string,label:string,pressed?:boolean,primary=false)=>
  `<button data-camp="fit:thread-${cmd}"${pressed===undefined?'':' aria-pressed="'+pressed+'"'}${primary?' class="gold"':''}>${label}</button>`;
function crest(s:Stitch){
  const [body,shade,rim,enamel]=s.colors.map(hex),glyph=s.style[4];
  return `<svg class="st-crest" viewBox="-18 -20 36 42" aria-hidden="true">
    <path fill="${body}" stroke="${rim}" d="M0-18L16-12 14 7 0 19-14 7-16-12Z"/>
    <path fill="${shade}" d="M0-15L13-10 11 6 0 15-11 6-13-10Z"/>
    <path stroke="${enamel}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"
      fill="${['globe','needle','chair','ring'].includes(glyph)?'none':rim}" fill-rule="evenodd" d="${stitchMarks[glyph]}"/>
  </svg>`;
}
function destination(s:Stitch,cls:ClassId){
  const r=rumours[s.id];
  if(r)return ['rumour:'+s.id,'Visit '+r.name];
  if(['06','07','08','11','39'].includes(s.id))return ['hunts:contracts','Beast Hunts'];
  if(['17','18','19','26'].includes(s.id))return ['works:journey','Expeditions'];
  if(s.id==='S01'||s.id==='S02')return ['bench:'+(s.id==='S01'?'tailor':'smith')+':'+cls,'Visit table'];
  if(s.source==='Wild Frontiers')return ['modal:frontier','Wild Frontiers'];
  if(s.route==='Craft')return ['works:gather','Gather materials'];
  if(s.route==='Laurels'||s.source==='Career')return ['board','Missions'];
  if(s.id==='13')return ['workshop','Engineers’ Yard'];
  if(s.id==='03')return ['board','Crown Courier'];
  const links:Record<string,string>={
    'Training':'modal:training','The Ninth Bell':'modal:story','Copper Acorn':'tavern',
    'Hollow Night':'modal:zombies','Sword Arena':'arena','Frostfall':'modal:frostfall',
    'Company':'hearth','Field Locker':'locker:records:legendary',
  };
  return links[s.source]?[links[s.source],s.source]:undefined;
}

function price(h:Hunter,s:Stitch) {
  return Object.entries(s.cost).map(([k,n])=>{
    const good=s.source==='Wild Frontiers'?GOODS_IDS.find(id=>GOODS[id].name===k):undefined;
    const have=(good?h.frontier?.stock[good]:h.inventory[k])??0;
    return `<span data-ready="${have>=n}">${k} <b>${have}/${n}</b></span>`;
  }).join('');
}

// Selection and previews are transient. Reopening a station reads the latest
// committed hunter snapshot, including unlocks from other modes.
export class StitchRoom {
  private state!:ReturnType<typeof syncStitches>;
  private selected=stitches[0];
  private filter='All';
  private level=0;
  private mode:'current'|'set'|number='set';
  private pending:'copy'|'buy'|'craft'|''='';
  private note='';
  private target='';
  private studio=new DyeStudio();
  constructor(private g:Game) {}
  get selectedId(){return this.selected.id;}
  request(id?:string){this.target=id??'';}
  reload(){
    this.state=syncStitches();
    if(!this.state.saved)this.note='Storage unavailable. Reload to recover any pending unlocks.';
  }
  enter(cls:ClassId) {
    this.note=this.pending='';
    this.filter='All';
    this.level=0;
    this.reload();
    const {w,granted}=this.state;
    const current=w.fits[cls]?.find(Boolean);
    const dyeLink=this.target.split('.')[0]==='dyes';
    const id=dyeLink?current||w.owned.find(id=>!id.startsWith('S'))||w.owned[0]||'01':this.target||w.pin||granted[0]||current||'01';
    this.selected=stitchById(id)??stitches[0];
    this.mode=!this.target&&current===id?'current':'set';
    this.studio.active=false;
    if(dyeLink)this.studio.enter(this.selected,!!current,this.target.split('.')[1]);
    this.target='';
    this.note=stitchNotice(this.state)||this.note;
  }
  private get visible(){
    const w=this.state.w;
    return stitches.filter(s=>(!this.level||s.tier===this.level)&&
      (this.filter==='All'||this.filter==='Owned'&&w.owned.includes(s.id)||
      this.filter==='Solo'&&s.slot!==undefined||this.filter===s.route));
  }
  private get current(){return this.mode==='current';}
  private save(next:Hunter|null,msg:string,wearing=false){
    const collector=this.state.w.owned.includes('40');
    const success=!!next&&saveHunter(next,this.state.h);
    this.note=success?msg:'Could not save. Check storage or reload and try again.';
    if(success&&wearing)this.mode='current';
    this.reload();
    if(success&&!collector&&this.state.w.owned.includes('40'))this.note+=' The Forty Stitches unlocked!';
    return success;
  }
  changeCharacter(){this.note=this.pending='';this.studio.resetSelection();}
  act(arg:string,cls:ClassId){
    const [op,val]=arg.split('-'),{w,h}=this.state,s=this.selected;
    const fit=w.fits[cls]??emptyFit(),owned=w.owned.includes(s.id),i=Number(val);
    const pending=this.pending;
    this.pending=this.note='';
    if(op==='dye'){
      if(val==='enter'||val==='worn')this.studio.enter(s,val==='worn'||this.current,undefined,typeof this.mode==='number'?this.mode:s.slot);
      else if(this.studio.active){
        this.studio.act(arg.slice(4),cls,s,this.state,(draft,message)=>this.save(draft,message));
        if(val==='leave')this.mode=this.studio.showingEquipped&&fit.some(Boolean)?'current':'set';
      }
      return;
    }
    if(op==='filter'||op==='level'||op==='reset'){
      if(op==='filter'&&filters.includes(val))this.filter=val;
      if(op==='level')this.level=(this.level+1)%levels.length;
      if(op==='reset'){this.level=0;this.filter='All';}
      if(!this.visible.includes(s)&&this.visible.length)this.selected=this.visible[0];
      this.mode='set';
    }else if(op==='select'||op==='pinned'){
      const target=stitchById(op==='pinned'?w.pin??'':val);
      if(!target)return;
      if(!this.visible.includes(target)){this.filter='All';this.level=0;}
      this.selected=target;this.mode='set';
    }else if(op==='prev'||op==='next'){
      const list=this.visible;
      if(!list.length)return;
      const count=Math.ceil(list.length/pageSize),page=Math.floor(list.indexOf(s)/pageSize);
      this.selected=list[((page+(op==='prev'?-1:1)+count)%count)*pageSize];
      this.mode='set';
    }else if(op==='compare')this.mode=this.current?'set':'current';
    else if(op==='pin')this.save(pinStitch(h,s.id),w.pin===s.id?'Goal unpinned.':'Pinned · '+s.name);
    else if(op==='piece'&&s.parts[i]){
      if(!owned)this.mode=this.mode===i?'set':i;
      else this.save(toggleStitch(h,cls,s.id,i),s.parts[i]+(fit[i]===s.id?' removed.':' equipped.'),true);
    }else if(op==='equip'&&owned)this.save(toggleStitch(h,cls,s.id),s.name+' equipped on '+hero(cls).name+'.',true);
    else if(op==='remove'&&fit[i]){
      const next=fit.slice() as typeof fit; next[i]=null;
      this.save(fitStitches(h,cls,next),stitchGroups[i]+' restored.',true);
    }else if(op==='clear')this.save(fitStitches(h,cls,emptyFit()),'Base outfit restored.',true);
    else if(op==='copy'&&fit.some(Boolean))this.pending='copy';
    else if(op==='craft'&&!owned&&s.route==='Craft'&&!stitchRequirements(h,s.id))this.pending='craft';
    else if(op==='buy'&&!owned&&s.route==='Laurels'&&this.g.career.laurels>=s.cost.Laurels)this.pending='buy';
    else if(op==='confirm'){
      if(pending==='copy')this.save(fitStitches(h,cls,fit,true),'Armour copied to the squad.',true);
      if(pending==='craft')this.save(craftStitch(h,s.id),s.name+' crafted. All four pieces unlocked.');
      if(pending==='buy'){
        const ok=this.g.career.buyStitch(s.id);
        this.note=ok?s.name+' unlocked.':'No purchase saved. Check your balance or reload.';
        this.reload();
        if(this.state.granted.includes('40'))this.note+=' The Forty Stitches unlocked!';
      }
    }
  }

  private unlock(cls:ClassId) {
    const s=this.selected,{w,h,progress}=this.state,p=progress[s.id],to=destination(s,cls);
    const owned=w.owned.includes(s.id);
    if(this.pending){
      const label=this.pending==='copy'?'Replace the other seven armour fittings with '+hero(cls).name+'’s equipped pieces and colours?':
        this.pending==='buy'?'Buy '+s.name+' for '+s.cost.Laurels+' Laurels? You’ll have '+(this.g.career.laurels-s.cost.Laurels)+' left.':
        'Spend these materials to craft '+s.name+' for the squad?';
      return `<div class="st-confirm" role="status">${label}${this.pending==='craft'?'<div class="st-cost">'+price(h,s)+'</div>':''}
        <div class="st-row">${btn('cancel','Cancel')}${btn('confirm','Confirm',undefined,true)}</div></div>`;
    }
    if(owned)return '';
    let text=s.goal,action='',progressBar='';
    if(s.route==='Craft'){
      const reason=stitchRequirements(h,s.id);
      text+='<div class="st-cost">'+price(h,s)+'</div>';
      if(reason)text+='<strong>'+reason+'</strong>';
      else action=btn('craft','Craft set',undefined,true);
    }else if(s.route==='Laurels'){
      const left=s.cost.Laurels-this.g.career.laurels;
      if(left>0)text+=' Earn '+left+' more.';
      else action=btn('buy','Buy set',undefined,true);
    }else if(s.route==='Rumour'&&!w.clues.includes(s.id)){
      text='A new rumour · '+rumours[s.id].name+' has a clue.';
    }else if(p){
      const ready=w.evidence.includes(s.id);
      const have=ready?p.need:p.have;
      progressBar=`<div class="st-meter"><progress aria-label="Unlock progress" max="${p.need}" value="${have}"></progress>${have} / ${p.need}</div>`;
      if(p.detail&&!ready)text+=' <strong>'+p.detail+'</strong>';
      if(ready)text='Evidence complete. Return to '+rumours[s.id].name+' to collect your piece.';
    }
    const link=to?`<button data-camp="${to[0]}">${to[1]} ›</button>`:'';
    return `<div class="st-goal">${text}${progressBar}</div><div class="st-row">${action}${link}${btn('pin',w.pin===s.id?'Unpin':'Pin goal',w.pin===s.id)}</div>`;
  }

  panel(cls:ClassId) {
    const {h,w}=this.state,career=this.g.career,s=this.selected;
    const fit=w.fits[cls]??emptyFit(),owned=w.owned.includes(s.id);
    const sets=stitchSetCount(w.owned),list=this.visible;
    const currentFit=this.current||!list.length?fit:tryStitch(s,fit,typeof this.mode==='number'?this.mode:s.slot);
    const base=hunterLook(career.data.look,{...h,stitches:undefined},career.data.regalia.equipped,cls);
    const book=w.tints?.[cls];
    const look=stitchLook(base,currentFit,w.owned,book);
    const page=Math.max(0,Math.floor(list.indexOf(s)/pageSize)),pages=Math.ceil(list.length/pageSize);
    const cards=list.slice(page*pageSize,(page+1)*pageSize).map(item=>{
      const found=w.owned.includes(item.id),worn=fit.includes(item.id);
      const label=worn?'Worn':found?'Owned':item.route==='Laurels'?item.cost.Laurels+' Laurels':item.route;
      return `<button class="st-card" data-camp="fit:thread-select-${item.id}" aria-pressed="${s===item}">
        ${crest(item)}<span>${item.name}<small data-tier="${item.tier}">${levels[item.tier].split(' · ')[0]} · ${label}${item.slot!==undefined?' · '+stitchGroups[item.slot]:''}</small></span></button>`;
    }).join('');
    const parts=s.parts.map((name,i)=>{
      const colors=book?.[dyeKey(s.id,i)];
      return name?btn('piece-'+i,`<span><small>${stitchGroups[i]}${fit[i]===s.id?' · Worn':''}</small>${name}</span>${colors?dyeDots(dyePalette(s,colors)):''}`,fit[i]===s.id||this.mode===i):'';
    }).join('');
    const complete=s.parts.every((part,i)=>!part||fit[i]===s.id);
    const cycle=(op:string)=>`<button data-camp="fit:thread-${op}" aria-label="${op==='back'?'Previous':'Next'} character">${warIcon(op==='back'?'left':'right')}</button>`;
    const title=this.current||!list.length?'Equipped outfit':typeof this.mode==='number'?s.parts[this.mode]:s.name;
    const detail=`<div class="st-person">${cycle('back')}<span>${hero(cls).name} · ${hero(cls).species}</span>${cycle('forward')}</div>`;
    if(this.studio.active)return {...this.studio.panel(cls,s,this.state,base,this.note),detail};
    const pin=w.pin&&w.pin!==s.id?btn('pinned','Pinned · '+stitchById(w.pin)!.name):'';
    const wearing=fit.map((id,i)=>id?btn('remove-'+i,stitchById(id)!.parts[i]+' ×'):'').join('');
    const body=`<section class="st-room">
      <div class="st-tools"><b>${sets}/40 sets · ${w.owned.length-sets}/12 singles</b><span>${career.laurels.toLocaleString()} Laurels</span>
        ${btn('dye-enter',dyeMark+' Dye studio · '+dyeTotal(w))}</div>
      <div class="st-filters" role="group" aria-label="Filter armour">${filters.map(x=>btn('filter-'+x,x,this.filter===x)).join('')}</div>
      <div class="st-tools">${btn('level',levels[this.level]+' ↻')}${pin}
        ${pages>1?`<div class="st-pages">${btn('prev','‹')}${page+1} / ${pages}${btn('next','›')}</div>`:'<span>'+list.length+' designs</span>'}
      </div>
      ${list.length?`<div class="st-cards">${cards}</div>`:'<div class="st-row">No matches yet. '+btn('reset','Show all designs')+'</div>'}
      <div class="st-detail" ${list.length?'':'hidden'} style="--st-cloth:${hex(s.colors[0])}">
        <div class="st-heading"><div><small data-tier="${s.tier}">${levels[s.tier]} · ${s.source}</small><b>${s.name}</b></div>
        ${btn('compare',this.current?'Preview':'View worn')}</div>
        ${this.note?`<div class="st-alert" role="status">${this.note}</div>`:''}
        ${this.unlock(cls)}
        ${owned&&!this.pending&&!complete?`<div class="st-row">${btn('equip',s.slot===undefined?'Equip full set':'Equip piece',undefined,true)}</div>`:''}
        <div class="st-pieces">${parts}</div>
        <small>${owned?'Choose a piece to wear or remove it.':'Preview any piece over your outfit.'} Cosmetic only.</small>
        <details><summary>Design${s.notes?' & directions':''}</summary>${s.description} ${s.notes}</details>
      </div>
      ${wearing&&list.length?`<div class="st-equipped"><b>${hero(cls).name} · Equipped</b><div class="st-row">${wearing}</div>
        <div class="st-row">${btn('dye-worn','Dye equipped')}${btn('clear','Clear armour')}${btn('copy','Copy to squad')}</div></div>`:''}
      ${this.g.hollow?.equipped?'<div class="st-row">Hollow Night is covering this outfit.<button data-camp="tailor">Visit tailor</button></div>':''}
    </section>`;
    return {body,title,detail,look,colors:s.colors};
  }
}
