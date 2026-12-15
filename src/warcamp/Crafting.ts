import type { Game } from '../Game';
import { CLASS_IDS, type ClassId } from '../config';
import { COMPANY } from '../core/Hearth';
import { hunterLook, loadHunter, saveHunter, type Hunter } from '../core/Hunts';
import { gearSlots, materials, recipes, benchRecipes, type Recipe } from '../core/Recipes';
import { stitchById } from '../core/Stitches';
import { buildingBenefit, clearOutfit, copyOutfit, craft, describe, equipped, equipFor, requirements, saveError, skill, worksOf } from '../core/Economy';
import { classPortrait } from '../ui/Portraits';
import { warIcon } from '../ui/WarTableIcons';
import { hero } from './Guide';
import { Turntable } from './Turntable';
import { Handcraft, benchName, type Trade } from './Handcraft';
import { book, card, collectionLink, filtered, project, wearable, workSurface } from './BenchBook';
import type { CraftTables } from './CraftTables';

type Destination=keyof typeof benchName;
const rosterOrder=['armor','head','chest','shoulders','hands','legs','feet','back','accessories'];
const order=(r:Recipe)=>rosterOrder.indexOf(gearSlots[r.id]??r.kind);

export class Crafting {
  private h=loadHunter();
  private cls:ClassId='leader';
  private station:Trade='smith';
  private wardrobe=false;
  private filter='All';
  private project=benchRecipes('smith')[0];
  private slot='all';
  private job?:Handcraft;
  private note='';
  private stage?:Turntable;
  private preview=false;
  private spin=false;
  private signature='';
  private pending:'copy'|'clear'|''='';
  private focus='';
  private scroll=0;
  private listScroll=0;
  private result='';
  constructor(private g:Game,private tables:CraftTables){}

  get title(){return benchName[this.wardrobe?'wardrobe':this.station];}
  get kicker(){return this.wardrobe?'Company fittings':this.station==='smith'?'Burr’s forge':'Needle’s atelier';}
  get nested(){return !!(this.job||this.result||this.preview||this.pending);}
  get character(){return this.cls;}
  private get list(){return benchRecipes(this.station);}
  private get showModel(){return this.wardrobe||this.preview;}

  visit(id:Destination,member?:string){
    this.reset();
    this.cls=CLASS_IDS.find(c=>c===member)??this.g.choice.cls;
    this.wardrobe=id==='wardrobe';
    this.filter='All';
    if(id!=='wardrobe'){
      this.station=id;
      this.project=this.list.find(q=>!requirements(this.h,q).reason)??this.list[0];
    }
  }
  private reset(){
    this.tables.display();
    this.h=loadHunter();
    this.job=undefined;
    this.note=this.pending=this.result=this.focus='';
    this.preview=this.spin=false;
    this.slot='all';
    this.scroll=this.listScroll=0;
  }
  private unmount(){
    this.stage?.dispose();
    this.stage=undefined;
    this.signature='';
  }
  close(keepProject=false){
    this.unmount();
    if(keepProject)this.tables.display();
    else this.reset();
  }
  cancel(){
    if(!this.nested)return false;
    this.reset();
    return true;
  }
  private save(next:Hunter|null,note:string){
    if(!next||!saveHunter(next,this.h)){
      this.note=next?saveError:'Check your supplies, space and recipe requirements.';
      this.g.audio.deny();
      this.h=loadHunter();
      return false;
    }
    this.h=next;
    this.note=note;
    this.g.camp?.refreshWorks();
    return true;
  }
  private hit(index?:number){
    const job=this.job;
    if(!job||job.done)return;
    const r=this.project,smith=job.station==='smith';
    const precise=job.work(index);
    this.tables.strike(this.station,precise,index,job);
    const a=this.g.audio;
    if(smith){
      a.play('clack','sfx',.62,.72+job.step*.06);
      a.play('thud','sfx',.31,.86);
    }else a.play('cloth','sfx',.5,1+job.step*.1);
    if(precise)a.play('token','ui',.32,.91+job.step*.12);
    else if(!smith)a.deny();
    if(!job.done)return;
    this.job=undefined;
    this.focus='';
    this.scroll=0;
    const old=skill(this.h,r.profession),output=describe(requirements(this.h,r).output);
    const next=craft(this.h,job.recipe,{autoEquip:false,bonusXp:job.bonus});
    if(this.save(next,'')){
      const xp=skill(this.h,r.profession)-old;
      const level=worksOf(this.h).buildings[r.id];
      const reward=output||(r.stitchId?'Four pieces added to the Armour collection.':wearable(r)?'Added to the squad wardrobe':r.kind==='build'?'Level '+level+' · '+buildingBenefit(r.id,level):
        r.kind==='tool'?'Ready to use':'Stored in the warehouse');
      this.result=`<h3>${job.bonus?'Perfect work':'Project complete'}</h3>${project(r,level)}
        <p role="status">${reward}${r.lessonReward?' · '+stitchById(r.lessonReward)!.name+' unlocked':''}</p><div class="cb-report">+${xp} ${r.profession} XP <span>${job.bonus?'Includes +5 bonus':job.marks+' / '+job.count+' perfect'}</span></div>
        <div class="cb-row"><button data-camp="artisan:cancel">More recipes</button>
        ${r.kind==='build'?'<button data-camp="preview:'+r.id+'" class="gold">Preview in camp</button>':''}
        ${r.stitchId?collectionLink(r.stitchId,this.cls):wearable(r)?'<button data-camp="artisan:dress" class="gold">Fit to squad</button>':''}</div>
        ${r.lessonReward?'<div class="cb-row">'+collectionLink(r.lessonReward,this.cls)+'</div>':''}`;
      this.g.audio.kingdom();
    }
  }
  key(code:string){
    if(!this.job||this.g.input.padActive)return false;
    if(this.job.station==='tailor'&&/^Digit[1-6]$/.test(code)){
      this.hit(this.job.pattern[Number(code.slice(-1))-1]);
      return true;
    }
    return false;
  }

  /** Return false if a native modal or the turntable now owns the controls. */
  act(op:string,arg:string|undefined,panel:HTMLElement){
    if(op==='spin'){
      this.spin=!this.spin;
      panel.querySelector('[data-camp="artisan:spin"]')?.setAttribute('aria-pressed',String(this.spin));
      return false;
    }
    if(op==='turn'&&this.stage){this.stage.yaw+=Number(arg)*.55;return false;}
    if(op==='find'&&arg&&Object.hasOwn(materials,arg)){
      const key=arg;
      const refined=this.list.find(q=>q.output?.[key]);
      if(!refined){
        this.g.ui.workshop.action(this.g,'work-find',arg);
        return false;
      }
      op='pick';arg=refined.id;
    }
    if(op==='building'){
      if(!this.list.some(q=>q.id===this.project.building)){this.g.openWorkshop('build');return false;}
      op='pick';arg=this.project.building;
    }
    this.note='';
    this.focus='artisan:'+op+(arg?':'+arg:'');
    this.scroll=panel.scrollTop;
    this.listScroll=panel.querySelector('.cb-list')?.scrollTop??0;
    const previous=this.pending;
    this.pending='';
    if(op==='cancel')this.reset();
    else if(op==='filter'&&arg){
      this.filter=arg;
      this.project=filtered(this.list,this.h,arg)[0]??this.list[0];
      this.preview=false;
      this.scroll=this.listScroll=0;
    }else if(op==='pick'){
      const r=this.list.find(q=>q.id===arg);
      if(!r)return false;
      if(!filtered(this.list,this.h,this.filter).includes(r)){
        this.filter='All';this.listScroll=0;
      }
      this.project=r;
      if(!wearable(r))this.preview=false;
      this.scroll=0;
    }else if(op==='preview')this.preview=!this.preview;
    else if(op==='slot'&&arg){
      this.slot=arg;
      this.listScroll=0;
    }else if(op==='start'||op==='steady'){
      const r=this.project;
      if(!requirements(this.h,r).reason){
        this.job=new Handcraft(this.station,r.id,op==='steady'||this.g.settings.data.reducedMotion);
        this.tables.display(this.job);
        this.preview=false;
        this.scroll=0;
      }
    }else if(op==='hit')this.hit(arg===undefined?undefined:Number(arg));
    else if(op==='dress'){
      this.reset();
      this.wardrobe=true;
      this.focus='artisan:equip:'+this.project.id;
      this.note='Select '+this.project.name+' to wear it.';
    }else if(op==='member'){
      const member=CLASS_IDS.find(id=>id===arg);
      if(member)this.cls=member;
    }else if(op==='equip'&&arg){
      const r=recipes.find(q=>q.id===arg);
      if(!r)return false;
      const on=equipped(worksOf(this.h),arg,this.cls);
      if(this.save(equipFor(this.h,this.cls,arg),hero(this.cls).name+(on?' removed ':' equipped ')+r.name)){
        if(gearSlots[arg]==='back'&&this.stage)this.stage.yaw=.25;
        this.g.audio.play('cloth','sfx',.43,1.23);
      }
    }else if(op==='copy'||op==='clear'){
      this.pending=op;
      this.focus='artisan:confirm';
    }else if(op==='confirm'&&previous){
      if(previous==='copy')this.save(copyOutfit(this.h,this.cls),'Outfit applied to all eight characters.');
      else this.save(clearOutfit(this.h,this.cls),'Removed crafted pieces from '+hero(this.cls).name+'.');
    }
    return true;
  }

  private outfits(){
    const w=worksOf(this.h),person=hero(this.cls);
    const collection=recipes.filter(q=>wearable(q)&&w.owned.includes(q.id)).sort((a,b)=>order(a)-order(b));
    const slots=rosterOrder.filter(slot=>collection.some(q=>(gearSlots[q.id]??q.kind)===slot));
    const picker=collection.length<7?'':`<div class="cb-slots" role="group" aria-label="Filter by slot">
      ${['all','worn',...slots].map(slot=>`<button data-camp="artisan:slot:${slot}" aria-pressed="${slot===this.slot}">${slot}</button>`).join('')}</div>`;
    const members=CLASS_IDS.map(id=>`<button data-camp="artisan:member:${id}" aria-pressed="${id===this.cls}" title="${hero(id).species}">
      ${classPortrait(id)}<span>${hero(id).name}</span></button>`).join('');
    const items=collection.map(q=>{
      const on=equipped(w,q.id,this.cls);
      if(picker&&this.slot!=='all'&&(this.slot==='worn'?!on:this.slot!==(gearSlots[q.id]??q.kind)))return '';
      return card(q,'equip',on,on?' <em>· Worn</em>':'');
    }).join('');
    const wearing=collection.some(q=>equipped(w,q.id,this.cls));
    return `<div class="cb-members" role="group" aria-label="Choose a character">${members}</div>
      <h3>${person.name} · ${person.species}</h3>
      <p>Craft once for everyone. Choose a piece to wear or remove it on ${person.name}.</p>
      ${this.h.stitches?.fits[this.cls]?.some(Boolean)?'<p>Armour skins cover some pieces. Clear those slots in the Armour collection to reveal them.</p>':''}
      <div class="cb-row">${collectionLink('',this.cls)}</div>
      ${picker}${items?`<div class="cb-list" aria-label="Crafted wearables">${items}</div>`:collection.length?
        '<div class="cb-free">No crafted pieces worn.</div>':
        '<div class="cb-free">Start at the forge or tailor. Both have a project with materials provided.</div>'}
      ${this.pending?`<p>${this.pending==='copy'?'Replace the other seven outfits with '+person.name+'’s crafted pieces?':'Remove all crafted pieces from '+person.name+'?'}</p>
        <div class="cb-row"><button data-camp="artisan:keep">Cancel</button><button data-camp="artisan:confirm" class="gold">Confirm</button></div>`:
        wearing?'<div class="cb-row"><button data-camp="artisan:clear">Clear outfit</button><button data-camp="artisan:copy">Copy to squad</button></div>':''}`;
  }
  private lens(){
    const i=CLASS_IDS.indexOf(this.cls),n=CLASS_IDS.length;
    const cycle=(d:number)=>`<button data-camp="artisan:member:${CLASS_IDS[(i+d+n)%n]}" aria-label="${d>0?'Next':'Previous'} character">${warIcon(d>0?'right':'left')}</button>`;
    return `<aside class="cb-lens"><div class="wc-kicker">${this.preview?'Preview · '+this.project.name:this.cls===this.g.choice.cls?'Current main':'Squad wardrobe'}</div>
      <b>${this.preview?cycle(-1):''}${hero(this.cls).name}${this.preview?cycle(1):''}</b><div id="wc-turn" aria-label="Drag to turn the character"></div>
      <div class="cb-row"><button data-camp="artisan:turn:-1" aria-label="Rotate left">${warIcon('left')}</button>
      <button data-camp="artisan:spin" aria-pressed="${this.spin}">Rotate</button>
      <button data-camp="artisan:turn:1" aria-label="Rotate right">${warIcon('right')}</button></div></aside>`;
  }
  render(){
    if(!this.job)this.h=loadHunter();
    const tabs=this.job?'':`<nav class="cb-tabs" aria-label="Artisans">${(['smith','tailor','wardrobe'] as const).map(id=>
      `<button data-camp="bench:${id}" aria-pressed="${id===(this.wardrobe?'wardrobe':this.station)}">${id==='wardrobe'?'Wardrobe':benchName[id]}</button>`).join('')}</nav>`;
    if(!this.wardrobe&&!this.job&&!this.result&&this.filter==='Ready'&&requirements(this.h,this.project).reason){
      this.project=filtered(this.list,this.h,this.filter)[0]??this.project;
      this.preview=this.preview&&wearable(this.project);
    }
    if(!this.showModel)this.unmount();
    const content=this.wardrobe?this.outfits():this.result||(this.job?
      workSurface(this.job,this.project,!this.g.touch&&!this.g.input.padActive):
      book(this.station,this.h,this.list,this.filter,this.project,this.preview,this.cls));
    return tabs+`<div class="cb-body">${this.note?`<div class="cb-note" role="status">${this.note}</div>`:''}${content}</div>`+
      (this.showModel?this.lens():'');
  }
  mount(panel:HTMLElement){
    if(this.showModel)this.model();
    const list=panel.querySelector<HTMLElement>('.cb-list');
    if(list)list.scrollTop=this.listScroll;
    panel.scrollTop=this.scroll;
    const target=this.job?panel.querySelector<HTMLElement>('.cb-hit,[aria-current=step],.cb-rest .gold'):
      Array.from(panel.querySelectorAll<HTMLElement>('[data-camp]')).find(el=>el.dataset.camp===this.focus);
    if(target){
      target.focus({preventScroll:true});
      if(this.job||this.focus==='artisan:confirm'||this.focus.startsWith('artisan:equip:'))target.scrollIntoView({block:'nearest'});
    }
  }
  private model(){
    const {look,regalia}=this.g.career.data;
    const member=COMPANY.findIndex(c=>c.cls===this.cls);
    const base=member<0||this.g.choice.cls===this.cls?look:
      {...look,badge:this.g.camp?.hearth.data.members[member].badge??'standard'};
    const model=hunterLook(base,this.h,regalia?.equipped,this.cls,this.preview?this.project.id:undefined);
    const key=JSON.stringify([this.cls,model]);
    if(this.stage&&this.signature===key)return;
    const yaw=this.stage?.yaw;
    this.unmount();
    this.stage=new Turntable(this.g,{cls:this.cls,look:model});
    if(this.preview&&gearSlots[this.project.id]==='back')this.stage.yaw=.25;
    else if(yaw!==undefined)this.stage.yaw=yaw;
    this.signature=key;
  }
  tick(dt:number){
    if(this.stage){
      this.stage.spinning=this.spin;
      this.stage.tick(dt);
    }else{
      this.tables.frame(this.station);
      if(this.job&&!this.job.relaxed&&this.job.station==='smith'){
        this.job.tick(dt);
        const pointer=document.getElementById('cb-pointer');
        if(pointer)pointer.style.left=this.job.needle*100+'%';
      }
    }
  }
}
