import { saveHunter, type Hunter } from '../core/Hunts';
import { craftPattern, equipPattern, equippedPattern, hasPattern, patternById, patternDyes,
  patternProgress, patternRequirements, patterns, resolvePaint, type Paint, type Pattern } from '../core/Lacquer';
import { craftDye, dyeById, dyeProgress, dyeRequirements, dyes, hasDye, type Dye } from '../core/StitchDyes';
import { canWearDyes, originalDye, type PieceDye } from '../core/Stitches';
import { syncStitches, type StitchProgress } from '../core/StitchWardrobe';
import { patternIcon } from './PatternIcon';
import './lacquerStudio.css';

const channels=['Main','Trim','Accent'];
const filters=['All','Owned','Craft','Earn'];
const tier=['','I','II','III','IV','V'];
const pageSize=6;
const hex=(color:number)=>'#'+color.toString(16).padStart(6,'0');
const command=(key:string)=>'data-camp="fit:lac-'+key+'"';
const button=(key:string,text:string,style='',pressed?:boolean)=>
  `<button ${command(key)} class="${style}"${pressed===undefined?'':' aria-pressed="'+pressed+'"'}>${text}</button>`;
const lock='<svg class="lac-lock" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.7" fill="none"/><rect x="2.5" y="6" width="11" height="8.5" rx="2" fill="currentColor"/></svg>';
const dot=(color:number)=>`<span class="lac-dot" style="--pigment:${hex(color)}"></span>`;
const tally=(n:number,total:number)=>`<b>${n}</b> / ${total}`;
const strip=(colors:number[])=>`<span class="lac-strip" aria-hidden="true">${colors.map(dot).join('')}</span>`;
const rating=(p:Pattern)=>'Tier '+(tier[p.tier]||p.tier);

/** The studio holds only a preview. Changing items, browsing and comparing
 * never change the saved finish. Confirmed purchases use the same hunter
 * snapshot that supplied the displayed inventory. */
export class LacquerStudio {
  private state!:ReturnType<typeof syncStitches>;
  private item='';
  private selected=patterns[0];
  private filter='All';
  private editing=false;
  private channel=0;
  private draft:PieceDye=originalDye();
  private comparing=false;
  private confirmation:''|'craft'|'mix'|'reset'='';
  private notice='';

  get selectedId(){return this.selected.id;}
  refreshInventory(){
    this.state=syncStitches();
    this.confirmation=this.notice='';
  }
  enter(item:string,patternId?:string) {
    this.item=item;
    this.state=syncStitches();
    this.filter='All';
    this.notice='';
    this.select(patternById(patternId??'')??this.worn??patterns[0]);
  }
  private get worn(){return patternById(equippedPattern(this.state.h,this.item)??'');}
  private get saved(){return patternDyes(this.state.h,this.item,this.selected.id);}
  private get swatch(){return dyeById(this.draft[this.channel]??'');}
  private get list(){
    return patterns.filter(p=>this.filter==='All'||this.filter===p.route||
      this.filter==='Owned'&&hasPattern(this.state.h,p.id));
  }
  private select(pattern:Pattern){
    this.selected=pattern;
    this.draft=[...this.saved];
    this.editing=this.comparing=false;
    this.channel=0;
    this.confirmation='';
  }
  private save(next:Hunter|null,message:string){
    const ok=!!next&&saveHunter(next,this.state.h);
    this.state=syncStitches();
    this.notice=ok?message:'Could not save. Check your supplies and storage, then try again.';
    return ok;
  }
  act(arg:string){
    const cut=arg.indexOf('-'),op=cut<0?arg:arg.slice(0,cut),value=cut<0?'':arg.slice(cut+1);
    const pending=this.confirmation,p=this.selected,{h,w}=this.state;
    this.confirmation=this.notice='';
    if(op==='compare'){this.comparing=!this.comparing;return;}
    this.comparing=false;
    if(op==='confirm'){
      if(pending==='craft')this.save(craftPattern(h,p.id),p.name+' unlocked for every item.');
      else if(pending==='mix'&&this.swatch)this.save(craftDye(h,this.swatch.id),this.swatch.name+' unlocked for the whole squad.');
      else if(pending==='reset'&&this.save(equipPattern(h,this.item,null),'Default finish restored.')){
        this.select(p);
        this.comparing=true;
      }
      return;
    }
    if(op==='dismiss')return;
    if(this.editing){
      const i=Number(value);
      if(op==='cancel')this.select(p);
      else if(op==='channel'&&value&&Number.isInteger(i)&&channels[i])this.channel=i;
      else if(op==='pick'&&dyeById(value))this.draft[this.channel]=value;
      else if(op==='original')this.draft[this.channel]=null;
      else if(op==='mix'&&this.swatch?.route==='Craft'&&!dyeRequirements(h,this.swatch.id))this.confirmation='mix';
      else if(op==='apply'&&hasPattern(h,p.id)&&canWearDyes(w,this.draft)){
        if(this.save(equipPattern(h,this.item,p.id,this.draft),p.name+' colours applied.'))this.select(p);
      }
      return;
    }
    if(op==='filter'&&filters.includes(value)){
      this.filter=value;
      const list=this.list;
      if(list.length&&!list.includes(p))this.select(list[0]);
    }else if(op==='prev'||op==='next'){
      const list=this.list,pages=Math.ceil(list.length/pageSize),page=Math.floor(list.indexOf(p)/pageSize);
      if(pages)this.select(list[((page+pages+(op==='next'?1:-1))%pages)*pageSize]);
    }else if(op==='select'){
      const pattern=patternById(value);
      if(pattern&&this.list.includes(pattern))this.select(pattern);
    }else if(op==='current'&&this.worn){
      this.filter='All';
      this.select(this.worn);
    }else if(op==='reset'&&this.worn)this.confirmation='reset';
    else if(op==='dye')this.editing=true;
    else if(op==='craft'&&p.route==='Craft'&&!patternRequirements(h,p.id))this.confirmation='craft';
    else if(op==='equip'&&hasPattern(h,p.id)){
      if(this.save(equipPattern(h,this.item,p.id,this.saved),p.name+' equipped.'))this.select(p);
    }
  }

  private recipe(cost:Record<string,number>){
    return '<div class="lac-cost">'+Object.entries(cost).map(([name,need])=>{
      const have=this.state.h.inventory[name]??0;
      return `<span data-ready="${have>=need}">${name} <b>${have}/${need}</b></span>`;
    }).join('')+'</div>';
  }
  private unlock(design:Pattern|Dye,progress:StitchProgress,reason:string){
    const p=progress[design.id];
    const craft=design.route==='Craft';
    const meter=!craft&&p?.need?`<div class="lac-progress">
      <progress aria-label="${design.name} progress" value="${p.have}" max="${p.need}"></progress>
      <span>${tally(p.have,p.need)}</span></div>${p.detail?'<small>'+p.detail+'</small>':''}`:'';
    return `<div class="lac-goal">${design.goal}</div>${craft?this.recipe(design.cost):meter}
      ${craft&&reason.startsWith('Need ')?'<button class="lac-craft" data-camp="works:gather">Gather materials ›</button>':''}
      ${craft&&!reason&&!this.confirmation?button(this.editing?'mix':'craft',this.editing?'Craft dye':'Craft design','gold lac-craft'):''}`;
  }
  private prompt(){
    const reset=this.confirmation==='reset',target=this.confirmation==='mix'?this.swatch:this.selected;
    return `<div class="lac-confirm" role="status">
      <b>${reset?'Restore the default finish on this item?':'Spend the listed materials to unlock '+target?.name+'?'}</b>
      <div class="lac-actions">${button('dismiss','Cancel')}${button('confirm',reset?'Restore default':'Confirm craft','gold')}</div></div>`;
  }
  private browser(){
    const {h,progress}=this.state,p=this.selected,worn=this.worn;
    const list=this.list,page=Math.max(0,Math.floor(list.indexOf(p)/pageSize)),pages=Math.ceil(list.length/pageSize);
    const count=patterns.filter(entry=>hasPattern(h,entry.id)).length;
    const tabs=filters.map(f=>button('filter-'+f,f,'',f===this.filter)).join('');
    const arrows=pages<2?'':`<div class="lac-pager">
      <button ${command('prev')} aria-label="Previous designs">‹</button>
      <span>${page+1} / ${pages}</span><button ${command('next')} aria-label="Next designs">›</button></div>`;
    const cards=list.slice(page*pageSize,(page+1)*pageSize).map(entry=>{
      const paint=resolvePaint(entry.id,patternDyes(h,this.item,entry.id));
      const equipped=entry.id===worn?.id,known=hasPattern(h,entry.id);
      const state=equipped?'✓ Equipped':known?'Owned':entry.route==='Craft'&&!patternRequirements(h,entry.id)?'Ready':entry.route;
      return `<button class="lac-card" ${command('select-'+entry.id)} aria-pressed="${p.id===entry.id}" style="--pigment:${hex(paint.colors[0])}">
        ${patternIcon(paint)}<span><b>${entry.name}</b><small data-equipped="${equipped}">
        ${rating(entry)} · ${known?'':lock}${state}</small></span></button>`;
    }).join('');
    const owned=hasPattern(h,p.id),active=worn?.id===p.id;
    const detail=`<div class="lac-detail">
      <div class="lac-heading"><b>${p.name}</b>${strip(resolvePaint(p.id,this.saved).colors)}
        ${button('compare',this.comparing?'Preview':'Compare','lac-link',this.comparing)}</div>
      ${owned?'':this.unlock(p,patternProgress(h,progress),patternRequirements(h,p.id))}
      ${this.confirmation?this.prompt():`<div class="lac-actions">
        ${button('dye',owned?'Edit colours':'Preview colours','lac-edit')}
        ${active?'<strong>✓ Equipped</strong>':owned?button('equip','Equip design','gold'):''}</div>`}
    </div>`;
    return `<div class="lac-top"><span>${tally(count,patterns.length)} designs</span>
      ${worn?button('current','✓ '+worn.name,'lac-link')+button('reset','Restore default','lac-link'):'<span>✓ Default finish</span>'}</div>
      <div class="lac-tools"><div class="lac-filters" role="group" aria-label="Filter designs">${tabs}</div>${arrows}</div>
      <div class="lac-grid">${cards}</div>${cards?detail:'<div class="lac-note">No designs here yet. '+button('filter-All','Show all')+'</div>'}`;
  }
  private palette(){
    const {h,w,progress}=this.state,p=this.selected,d=this.swatch;
    const colors=resolvePaint(p.id,this.draft).colors;
    const picks=channels.map((name,i)=>button('channel-'+i,dot(colors[i])+name,'',i===this.channel)).join('');
    const swatches=dyes.map(dye=>{
      const owned=hasDye(w,dye.id),label=dye.name+(owned?'':' · '+dye.route+' to unlock');
      return `<button ${command('pick-'+dye.id)} aria-pressed="${d?.id===dye.id}" aria-label="${label}" title="${label}"
        style="--pigment:${hex(dye.color)}">${owned?'':lock}</button>`;
    }).join('');
    const available=hasPattern(h,p.id);
    const missing=this.draft.map((id,i)=>id&&!hasDye(w,id)?channels[i]:'').filter(Boolean);
    const changed=this.draft.some((value,i)=>value!==this.saved[i]);
    const ready=available&&!missing.length&&(changed||this.worn?.id!==p.id);
    const unlocked=!d||hasDye(w,d.id);
    const count=dyes.filter(dye=>hasDye(w,dye.id)).length;
    return `<div class="lac-heading"><b>${p.name}</b><small>${tally(count,dyes.length)} dyes</small>
        ${button('compare',this.comparing?'Preview':'Compare','lac-link',this.comparing)}</div>
      <div class="lac-channels" role="group" aria-label="Colour channels">${picks}</div>
      <div class="lac-swatches" role="group" aria-label="Choose a dye">${swatches}</div>
      <div class="lac-detail">
        <div class="lac-heading">${dot(colors[this.channel])}<b>${d?.name??'Original '+channels[this.channel].toLowerCase()}</b>
        ${d?button('original','Use original','lac-link'):''}</div>
        ${d&&!unlocked?this.unlock(d,dyeProgress(h,progress),dyeRequirements(h,d.id)):''}
        ${this.confirmation?this.prompt():`
        ${!available?'<small>Unlock this design to apply colours.</small>':missing.length?'<small>Locked dyes in '+missing.join(', ')+'.</small>':''}
        <div class="lac-actions">${button('cancel','Cancel')}
          ${ready?button('apply',this.worn?.id===p.id?'Apply colours':'Apply & equip','gold'):
            '<button disabled>'+(available&&!missing.length?'Equipped':'Preview only')+'</button>'}
        </div>`}
      </div>`;
  }
  panel():{body:string,paint?:Paint,title:string}{
    const p=this.comparing&&!this.editing?this.worn:this.selected;
    const paint=p?resolvePaint(p.id,this.editing&&!this.comparing?this.draft:patternDyes(this.state.h,this.item,p.id)):undefined;
    const title=(this.comparing?(this.editing?'Saved colours · ':'Equipped · '):'')+(p?.name??'Default finish');
    const note=this.notice||(!this.state.saved?'Some unlocks could not be saved. Check storage.':'');
    const body=`<section class="lac-studio" aria-label="Finish studio">${this.editing?this.palette():this.browser()}
      ${note?'<div class="lac-note" role="status">'+note+'</div>':''}</section>`;
    return {body,paint,title};
  }
}
