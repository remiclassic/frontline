import type { ClassId } from '../config';
import type { Hunter } from '../core/Hunts';
import type { ArtisanOutfit } from '../core/ArtisanLook';
import { craftDye, dyeById, dyeProgress, dyeRequirements, dyes, hasDye } from '../core/StitchDyes';
import { dyeKey, dyePalette, emptyFit, originalDye, stitchById, stitchGroups, stitchLook, tryStitch,
  type PieceDye, type Stitch, type StitchWardrobe } from '../core/Stitches';
import { tintPiece, toggleStitch, type syncStitches } from '../core/StitchWardrobe';
import './dyeStudio.css';

type Collection=ReturnType<typeof syncStitches>;
const channels=['Main','Trim','Accent'];
const filters=['All','Owned','Craft','Earn'];
const hex=(color:number)=>'#'+color.toString(16).padStart(6,'0');
const command=(id:string)=>'data-camp="fit:thread-dye-'+id+'"';
const action=(id:string,label:string,primary=false)=>
  `<button ${command(id)}${primary?' class="gold"':''}>${label}</button>`;
const lock='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="8" width="14" height="10" rx="2" fill="currentColor"/></svg>';
export const dyeMark='<svg class="dy-mark" viewBox="0 0 32 32" aria-hidden="true"><path fill="#eda35c" d="M8 8Q2 15 2 19a6 6 0 0 0 12 0Q14 15 8 8"/><path fill="#87dfcc" d="M20 1Q12 11 12 16a8 8 0 0 0 16 0Q28 11 20 1"/><path fill="#f5de9d" d="M20 19q-4 5-4 8a4 4 0 0 0 8 0q0-3-4-8"/></svg>';
export const dyeTotal=(w:StitchWardrobe)=>dyes.filter(d=>hasDye(w,d.id)).length+' / '+dyes.length;
export const dyeDots=(colors:number[])=>`<span class="dy-dots" aria-hidden="true">${[0,2,3].map(i=>`<i style="--d:${hex(colors[i])}"></i>`).join('')}</span>`;

/** A swatch is a single transient preview. Only an explicit apply or confirmed
 * purchase creates a new hunter draft. Selection never modifies a saved dye. */
export class DyeStudio {
  active=false;
  private worn=false;
  get showingEquipped(){return this.worn;}
  private slot=0;
  private channel=0;
  private filter='All';
  private picked:string|null|undefined;
  private confirm:'craft'|'reset'|undefined;
  private comparing=false;

  enter(s:Stitch,preferWorn:boolean,colour?:string,part?:number){
    this.active=true;
    this.worn=preferWorn;
    this.slot=part??s.slot??0;
    this.channel=0;
    this.filter='All';
    this.resetSelection();
    if(colour&&dyeById(colour))this.picked=colour;
  }
  resetSelection(){
    this.confirm=undefined;
    this.comparing=false;
    this.picked=undefined;
  }
  private piece(w:StitchWardrobe,cls:ClassId,s:Stitch){
    const fit=w.fits[cls]??emptyFit();
    const canWear=fit.some(Boolean);
    const worn=this.worn&&canWear;
    const outfit=worn?fit:tryStitch(s,fit);
    const i=outfit[this.slot]?this.slot:outfit.findIndex(Boolean);
    const item=stitchById(outfit[i]!)!,key=dyeKey(item.id,i);
    const saved=w.tints?.[cls]?.[key]??originalDye();
    const chosen=this.picked===undefined?saved[this.channel]:this.picked;
    const preview:PieceDye=[...saved];
    preview[this.channel]=chosen;
    return {i,fit,outfit,worn,canWear,item,key,saved,chosen,preview};
  }
  act(arg:string,cls:ClassId,s:Stitch,{h,w}:Collection,save:(draft:Hunter|null,message:string)=>boolean){
    const [op,value]=arg.split('-'),n=Number(value);
    const {i,item,outfit,fit,chosen,preview,saved}=this.piece(w,cls,s);
    const confirmed=this.confirm;
    this.confirm=undefined;
    if(op==='compare'){this.comparing=!this.comparing;return;}
    this.comparing=false;
    if(op==='leave'){this.active=false;return;}
    if(op==='source'){
      this.worn=value==='worn';
      this.slot=this.worn?i:s.slot??i;
      this.resetSelection();
    }else if(op==='piece'&&Number.isInteger(n)&&outfit[n]){
      this.slot=n;this.resetSelection();
    }else if(op==='channel'&&Number.isInteger(n)&&channels[n]){
      this.channel=n;this.resetSelection();
    }else if(op==='filter'&&filters.includes(value)){
      this.filter=value;
    }else if(op==='pick'&&dyeById(value))this.picked=value;
    else if(op==='original')this.picked=null;
    else if(op==='cancel')this.resetSelection();
    else if(op==='craft'&&chosen&&!dyeRequirements(h,chosen))this.confirm='craft';
    else if(op==='reset'&&saved.some(Boolean))this.confirm='reset';
    else if(op==='confirm'&&confirmed==='craft'&&chosen&&dyeById(chosen)?.route==='Craft'){
      save(craftDye(h,chosen),dyeById(chosen)!.name+' unlocked for the whole squad.');
    }else if(op==='confirm'&&confirmed==='reset'){
      if(save(tintPiece(h,cls,item.id,i,originalDye()),item.parts[i]+' restored to its original colours.'))this.resetSelection();
    }else if(op==='apply'&&w.owned.includes(item.id)&&(!chosen||hasDye(w,chosen))){
      const next=tintPiece(h,cls,item.id,i,preview);
      const wearing=fit[i]===item.id;
      const draft=next&&!wearing?toggleStitch(next,cls,item.id,i):next;
      if(save(draft,item.parts[i]+' · '+channels[this.channel]+' saved'+(wearing?'.':' and piece equipped.')))this.resetSelection();
    }
  }
  panel(cls:ClassId,s:Stitch,state:Collection,base:ArtisanOutfit,note:string){
    const {h,w,progress}=state;
    const {i,fit,outfit,worn,canWear,item,key,saved,chosen,preview}=this.piece(w,cls,s);
    const savedColors=dyePalette(item,saved);
    const colors=this.comparing?savedColors:dyePalette(item,preview);
    const book={...w.tints?.[cls],[key]:this.comparing?saved:preview};
    const look=stitchLook(base,outfit,w.owned,book);
    const dye=chosen?dyeById(chosen):undefined,known=!dye||hasDye(w,dye.id);
    const changed=chosen!==saved[this.channel],owned=w.owned.includes(item.id),on=fit[i]===item.id;
    const colorIndex=[0,2,3][this.channel];
    const color=dye?.color??item.colors[colorIndex];
    const pieces=outfit.map((id,j)=>{
      if(!id)return `<button disabled><span>${stitchGroups[j]}<small>Empty</small></span></button>`;
      const p=stitchById(id)!;
      const c=dyePalette(p,book[dyeKey(id,j)]??originalDye());
      return `<button ${command('piece-'+j)} aria-pressed="${i===j}"><span>${stitchGroups[j]}<small>${p.parts[j]}</small></span>${dyeDots(c)}</button>`;
    }).join('');
    const channelButtons=channels.map((name,j)=>`<button ${command('channel-'+j)} aria-pressed="${this.channel===j}">
      <i style="--d:${hex(colors[[0,2,3][j]])}"></i>${name}</button>`).join('');
    const visible=dyes.filter(d=>this.filter==='All'||this.filter==='Owned'&&hasDye(w,d.id)||d.route===this.filter);
    const swatches=visible.map(d=>{
      const unlocked=hasDye(w,d.id);
      const title=d.name+' · '+(unlocked?'Owned':d.route);
      return `<button ${command('pick-'+d.id)} aria-label="${title}" title="${title}" aria-pressed="${chosen===d.id}"
          style="--d:${hex(d.color)}">${!unlocked?lock:saved[this.channel]===d.id?'<b>✓</b>':''}</button>`;
    }).join('');
    let label=known?(dye?'Owned · Reusable':'Design default'):dye!.route==='Craft'?'Craftable dye':'Earned dye';
    let text='',buttons='';
    if(this.confirm){
      text=this.confirm==='craft'?'Spend these materials to unlock '+dye!.name+' permanently?':'Restore all three original colours on '+item.parts[i]+'?';
      buttons=action('cancel','Cancel')+action('confirm','Confirm',true);
    }else if(!known&&dye){
      text=dye.goal;
      if(dye.route==='Craft'){
        buttons=dyeRequirements(h,dye.id)?'<button data-camp="works:gather">Gather materials ›</button>':action('craft','Craft dye',true);
      }else{
        const p=dyeProgress(h,progress)[dye.id];
        text+=`<div class="st-meter"><progress aria-label="Dye progress" value="${p.have}" max="${p.need}"></progress>${p.have} / ${p.need}</div>`;
      }
    }else if(!owned){
      text='Preview only. Unlock '+item.name+' to colour this piece.';
      buttons=action('leave','See armour goal');
    }else if(changed){
      text='Only '+item.parts[i]+' will change.';
      buttons=action('apply',on?'Apply colour':'Apply & equip piece',true);
    }else{
      label='Saved · '+channels[this.channel];
      text='Pick a swatch to preview it. Unlocked colours can be reused freely.';
    }
    const cost=dye&&!known&&dye.route==='Craft'?`<div class="st-cost">${Object.entries(dye.cost).map(([mat,n])=>{
      const have=h.inventory[mat]??0;
      return `<span data-ready="${have>=n}">${mat} <b>${have}/${n}</b></span>`;
    }).join('')}</div>`:'';
    const body=`<section class="st-room dy-room">
      <div class="st-tools"><b>${dyeMark} Dye studio · ${dyeTotal(w)}</b>${action('leave','‹ Armour collection')}</div>
      <div class="dy-source">${canWear?`<button ${command('source-worn')} aria-pressed="${worn}">Equipped</button>`:''}
        <button ${command('source-set')} aria-pressed="${!worn}">${s.name} · ${w.owned.includes(s.id)?'Owned':'Preview'}</button></div>
      <div class="dy-pieces" role="group" aria-label="Armour piece">${pieces}</div>
      <div class="dy-channels" role="group" aria-label="Colour area">${channelButtons}</div>
      <div class="st-filters" role="group" aria-label="Dye filter">${filters.map(x=>`<button ${command('filter-'+x)} aria-pressed="${this.filter===x}">${x}</button>`).join('')}
        <button ${command('original')} aria-pressed="${chosen===null}">Original</button></div>
      <div class="dy-swatches" role="group" aria-label="Dye colours">${swatches}</div>
      <div class="st-detail dy-detail" style="--st-cloth:${hex(color)}">
        <div class="st-heading"><div class="dy-caption"><i style="--d:${hex(color)}"></i><div><small>${label}</small><b>${dye?.name??'Original colour'}</b></div></div>
          ${changed&&!this.confirm?action('compare',this.comparing?'Show preview':'View saved'):''}</div>
        ${note?`<div class="st-alert" role="status">${note}</div>`:''}
        <div class="st-goal${this.confirm?' st-confirm':''}" aria-live="polite">${text}${cost}</div>
        ${buttons||changed?`<div class="st-row">${changed&&!this.confirm?action('cancel','Cancel'):''}${buttons}</div>`:''}
      </div>
      <div class="st-tools"><small>${item.name} · ${item.parts[i]}${on?' · Worn':''}</small>${saved.some(Boolean)&&!this.confirm?action('reset','Reset piece'):''}</div>
    </section>`;
    const title=(this.comparing?'Saved · ':changed?'Preview · ':'')+item.parts[i];
    return {body,title,look,colors};
  }
}
