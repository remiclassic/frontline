import { gameDialog, dismissOverlay } from './ScreenExit';
import { progressKey } from '../core/CaptainStorage';
import { moduleElement } from '../loot/Finish';
import { BAG_CAP, STASH_CAP, levelOf, space } from '../loot/Economy';
import { commit, LOCKER_KEY, readLocker, transact, withLockerLock } from '../loot/Store';
import type { Action, Profile } from '../loot/Types';
import { EMBLEM } from './Icons';
import { button, count, escapeText as esc, freshView, itemOf, link, meter, pages, type Command, type LockerPage, type View } from './LockerCommon';
import { gearScore, panels, points } from './LockerPages';
import { warIcon } from './WarTableIcons';
import './locker.css';

export type { LockerPage } from './LockerCommon';
const pageIds=Object.keys(pages) as LockerPage[];

export function lockerView(p:Profile,v:View){
  const rank=levelOf(p.xp),stored=STASH_CAP-space(p,true),carried=BAG_CAP-space(p);
  const nav=pageIds.map(page=>{
    const [name,graphic]=pages[page];
    const n=page==='skills'?points(p):page==='records'?p.pending.length:0;
    return button({type:'page',page},warIcon(graphic)+name+(n?' <strong>'+n+'</strong>':''),{pressed:v.page===page});
  }).join('');
  return `<header>
      ${EMBLEM}<h1>Field locker</h1>
      <div class="lk-level"><b>Level ${rank.level}</b> ${rank.level===50?'Mastery '+rank.mastery:count(p.xp)+' XP'}
        ${meter(rank.progress,'Level progress')}</div>
      <div class="lk-resources">
        <span title="Average gear score of equipped items">GS <b>${gearScore(p)}</b></span>
        <span title="Inventory capacity">Pack <b>${carried}/${BAG_CAP}</b></span>
        <span title="Stash capacity">Stash <b>${stored}/${STASH_CAP}</b></span>
        <span title="Credits" class="lk-credits">${count(p.credits)} cr</span>
      </div>
      ${button({type:'close'},warIcon('close')+'<span>Close</span>',{cls:'lk-close',title:'Close locker (Esc)'})}
    </header>
    <div class="lk-tabs" role="group" aria-label="Locker sections">${nav}</div>
    <div class="lk-body" data-page="${v.page}" data-detail="${v.detail}" data-expanded="${v.expanded}">${panels(p,v)}</div>`;
}

const keyboardHint='L opens your locker in Warcamp · PgUp / PgDn switch tabs · Esc closes';
const touchHint='Tap gear to inspect · Swipe each panel to scroll';
const gamepadHint='D-pad ↑ ↓ move · ← → pane / option · A select · B back · LB / RB tabs · Right stick scroll';
const isPortrait=()=>window.matchMedia('(max-width: 559px)').matches;
const focusables='button:enabled,select:enabled,input:enabled';

/** A native modal owns focus and blocks the game underneath it. Only actions
 * validated against the revision the player saw can commit to the save. */
export class Locker {
  constructor(private startWeekly?:(legendary:boolean)=>void){}
  private root?:HTMLDialogElement;
  private p!:Profile;
  private storageWarning='';
  private v!:View;
  private done?:()=>void;
  private warning?:Action;
  private returnTo?:HTMLElement;
  private animation=0;
  private buttons=new Set<number>();
  private pad=false;
  private lastStick=0;
  private seen=new Set<string>();
  private stand?:import('../render/LockerStand').LockerStand;

  get active(){return !!this.root;}

  open(page:LockerPage='inventory',onClose?:()=>void,operation=false,initial?:{filter?:string;section?:string;selected?:string}) {
    if(this.active)return;
    const {profile,warning}=readLocker();
    this.p=profile;
    this.storageWarning=warning;
    this.seen.clear();
    this.v=freshView(page);
    if(initial){
      this.v.filter=initial.filter??'';
      this.v.section=initial.section??'';
      this.v.selected=initial.selected??'';
      this.v.detail=!!initial.selected||!!initial.section;
    }
    if(operation&&page==='records'){this.v.selected='operation';this.v.detail=true;}
    this.done=onClose;
    this.pad=false;
    const el=this.root=gameDialog('locker');
    el.setAttribute('aria-label','Field locker');
    el.innerHTML='<div class="lk-main"></div><footer role="status" aria-live="polite"></footer>';
    el.addEventListener('cancel',e=>{e.preventDefault();this.back();});
    el.addEventListener('click',e=>{
      const btn=(e.target as Element).closest('button');
      if(btn?.dataset.op&&!btn.disabled)this.act(JSON.parse(btn.dataset.op) as Command);
    });
    el.addEventListener('keydown',e=>this.key(e));
    el.addEventListener('mousedown',e=>e.stopPropagation());
    el.addEventListener('wheel',e=>e.stopPropagation());
    el.addEventListener('input',e=>{
      const input=e.target as HTMLInputElement;
      if(input.hasAttribute('data-search')){
        this.v.query=input.value;
        this.v.selected='';
        this.v.section='';
        this.draw('query');
      } else if(input.hasAttribute('data-name'))this.v.name=input.value;
    });
    el.addEventListener('change',e=>{
      const sel=e.target as HTMLSelectElement;
      const key=sel.dataset.filter;
      if(key==='target')this.apply({type:'target',id:sel.value});
      if(key==='platform'){this.v.selected=sel.value;this.draw('section');}
      if(key==='filter'||key==='status'||key==='sort'||key==='rarity'){
        this.v[key]=sel.value;
        this.v.selected='';
        if(key==='filter'&&this.v.status.startsWith('slot-'))this.v.status='';
        if(!this.v.status.startsWith('slot-'))this.v.compare=undefined;
        this.v.section='';
        this.draw('filter');
      }
    });
    window.addEventListener('storage',this.refresh);
    document.body.append(el);
    this.draw('page');
    el.showModal();
    this.focusTab();
    this.buttons.clear();
    this.poll(true);
  }

  close(){
    const el=this.root;
    if(!el)return;
    this.stand?.dispose();
    this.stand=undefined;
    this.root=undefined;
    this.warning=undefined;
    this.returnTo=undefined;
    window.removeEventListener('storage',this.refresh);
    window.cancelAnimationFrame(this.animation);
    el.close();
    // Inspection never competes with an equip or purchase for a revision.
    // A read-only look at a recovered backup must leave the original intact.
    const ids=new Set(this.p.items.filter(i=>this.seen.has(i.id)).map(i=>i.id));
    const revision=this.p.revision;
    if(ids.size&&!this.storageWarning)void withLockerLock(()=>{
      if(!this.root)commit(draft=>{
        for(const item of draft.items)if(ids.has(item.id))item.fresh=false;
        return 'Inspected';
      },revision);
    }).catch(()=>{ /* Cosmetic badges can be left unread. */ });
    const callback=this.done;
    this.done=undefined;
    callback?.();
  }

  private refresh=(e:StorageEvent)=>{
    if(e.key!==progressKey(LOCKER_KEY)&&e.key!==null)return;
    this.dismiss();
    const {profile,warning}=readLocker();
    this.p=profile;
    this.storageWarning=warning;
    for(const item of this.p.items)if(this.seen.has(item.id))item.fresh=false;
    this.draw('update');
    if(!warning)this.status('Locker updated in another tab. Review your selection.');
  };

  private stacked(){
    return isPortrait()&&(this.v.page==='build'||this.v.page==='garage');
  }

  private revealSection(){
    if(this.stacked())this.root!.querySelector('.lk-right')?.scrollIntoView({block:'start'});
  }

  private focusTab(){
    const switcher=this.root!.querySelector<HTMLElement>('.lk-switcher');
    if(switcher?.offsetWidth){switcher.focus({preventScroll:true});return}
    const active=this.root!.querySelector<HTMLElement>('.lk-tabs [aria-pressed=true]')!;
    active.focus({preventScroll:true});
    active.scrollIntoView({block:'nearest',inline:'nearest'});
    if(this.v.detail)this.revealSection();
  }

  private inspectModel(root:HTMLElement){
    this.stand?.hide();
    const host=root.querySelector<HTMLElement>('.lk-stand');
    const item=itemOf(this.p,this.v.selected);
    if(!host||!item)return;
    const mods=(this.p.mods[item.id]??[]).flatMap(id=>itemOf(this.p,id)?.baseId??[]);
    void import('../render/LockerStand').then(({LockerStand})=>{
      if(!host.isConnected)return;
      this.stand??=new LockerStand();
      return this.stand.show(host,item,mods,moduleElement(this.p,item));
    }).catch(()=>{
      if(host.isConnected){
        host.querySelector('.lk-turn')?.remove();
        host.querySelector('small')!.textContent='3D unavailable on this device. Showing the item illustration.';
      }
    });
  }
  private draw(mode:'page'|'query'|'filter'|'item'|'section'|'update'){
    const root=this.root!,main=root.querySelector<HTMLElement>('.lk-main')!;
    const focused=document.activeElement as HTMLElement|null;
    const oldScroll=new Map(Array.from(main.querySelectorAll<HTMLElement>('[data-scroll]'),s=>[s.dataset.scroll,s.scrollTop]));
    // On narrow screens both equipment panes share the body's scrollbar.
    const bodyTop=this.stacked()?main.querySelector('.lk-body')?.scrollTop:0;
    const filtersOpen=mode!=='page'&&!!main.querySelector('.lk-filters.show-all');
    const navLeft=main.querySelector('.lk-tabs')?.scrollLeft??0;
    const html=lockerView(this.p,this.v);
    if(mode==='query'){
      // Keep the original search control in the tree. Moving focus on each
      // keystroke would dismiss a phone keyboard or interrupt IME composition.
      const temp=document.createElement('template');
      temp.innerHTML=html;
      const left=main.querySelector('.lk-left')!;
      const current=left.querySelector('.lk-filters')!;
      const next=temp.content.querySelector('.lk-left')!;
      next.querySelector('.lk-filters')!.remove();
      while(current.nextElementSibling)current.nextElementSibling.remove();
      left.append(...Array.from(next.children));
      main.querySelector('.lk-right')!.replaceWith(temp.content.querySelector('.lk-right')!);
      this.inspectModel(root);
      return;
    }
    main.innerHTML=html;
    if(document.body.classList.contains('touch')&&window.innerHeight<560){
      const header=main.querySelector('header')!;
      const switcher=document.createElement('select');
      switcher.className='lk-switcher';switcher.ariaLabel='Locker section';
      for(const id of pageIds){
        const count=id==='skills'?points(this.p):id==='records'?this.p.pending.length:0;
        switcher.add(new Option(pages[id][0]+(count?' ('+count+')':''),id,false,id===this.v.page));
      }
      switcher.onchange=()=>this.act({type:'page',page:switcher.value as LockerPage});
      header.prepend(switcher);
      const expand=document.createElement('button');
      expand.className='lk-wide';
      expand.textContent=this.v.expanded?'List':'Expand';
      expand.onclick=()=>this.act({type:'expand'});
      header.insertBefore(expand,header.lastElementChild);
      const filters=main.querySelector<HTMLElement>('.lk-filters');
      if(filters&&filters.children.length>2){
        const toggle=document.createElement('button');
        toggle.type='button';
        const set=(on:boolean)=>{
          filters.classList.toggle('show-all',on);
          toggle.ariaExpanded=String(on);toggle.textContent=on?'Done':'Filters';
        };
        toggle.onclick=()=>set(!filters.classList.contains('show-all'));
        filters.firstElementChild!.after(toggle);set(filtersOpen);
      }
    }
    this.inspectModel(root);
    this.status();
    if(mode!=='page'){
      main.querySelector('.lk-tabs')!.scrollLeft=navLeft;
      if(bodyTop)main.querySelector('.lk-body')!.scrollTop=bodyTop;
      for(const pane of main.querySelectorAll<HTMLElement>('[data-scroll]')){
        if(mode==='update'||(mode==='item'||mode==='section')&&pane.dataset.scroll==='list')
          pane.scrollTop=oldScroll.get(pane.dataset.scroll)??0;
      }
    }
    if(!root.open)return;
    if(mode==='page'){
      this.focusTab();
      main.querySelector('.lk-tile[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
      return;
    }
    const op=focused?.dataset.op,filter=focused?.dataset.filter;
    const matching=Array.from(main.querySelectorAll<HTMLElement>(focusables)).find(el=>
      el.offsetWidth&&(op&&el.dataset.op===op||filter&&el.dataset.filter===filter));
    const backup=main.querySelector<HTMLElement>(this.v.detail&&isPortrait()?'.lk-right button:enabled':
      '.lk-left [aria-pressed=true],.lk-tabs [aria-pressed=true]');
    (matching??backup)?.focus({preventScroll:true});
  }

  private status(message='',error=false,item?:string){
    if(!message&&this.storageWarning){message=this.storageWarning;error=true;}
    const footer=this.root!.querySelector('footer')!;
    footer.classList.toggle('lk-error',error);
    const help=this.pad?gamepadHint:window.matchMedia('(pointer:coarse)').matches?touchHint:keyboardHint;
    footer.innerHTML=(this.v.detail?button({type:'back'},'‹ Back',{cls:'lk-back'}):'')+
      button({type:'expand'},this.v.expanded?'‹ List':'Expand',{cls:'lk-expand',pressed:this.v.expanded})+
      (message?'<span>'+esc(message)+'</span>':'<span class="lk-hint">'+help+'</span>')+
      (item?link('inventory','Inspect ›','',item):'');
  }
  private back(){
    if(this.warning)this.dismiss();
    else if(this.v.expanded||this.v.detail&&isPortrait())this.act({type:'back'});
    else this.close();
  }
  private ask(action:Action,warning:string){
    this.warning=action;
    this.returnTo=document.activeElement as HTMLElement;
    const root=this.root!;
    root.querySelector<HTMLElement>('.lk-main')!.inert=true;
    root.querySelector('footer')!.inert=true;
    const box=document.createElement('div');
    box.className='lk-warning';
    box.innerHTML=`<div role="alertdialog" aria-modal="true" aria-label="Confirm action">
      <h2>Confirm action</h2><p>${esc(warning)}</p>
      <div class="lk-actions">${button({type:'cancel'},'Cancel')}
      ${button({type:'confirm'},'Confirm',{cls:'lk-gold'})}</div></div>`;
    root.append(box);
    box.querySelector('button')!.focus();
  }
  private dismiss(){
    const root=this.root!;
    if(!this.warning)return;
    const warning = root.querySelector<HTMLElement>('.lk-warning:not([inert])');
    if (warning) dismissOverlay(warning);
    root.querySelector<HTMLElement>('.lk-main')!.inert=false;
    root.querySelector('footer')!.inert=false;
    this.returnTo?.focus();
    this.returnTo=undefined;
    this.warning=undefined;
  }
  private async apply(action:Action){
    const el=this.root!,before=this.p.items.length,shownRevision=this.p.revision;
    if(el.hasAttribute('aria-busy'))return;
    el.setAttribute('aria-busy','true');
    let result;
    try{
      result=await withLockerLock(()=>this.root===el?transact(action,shownRevision):undefined);
    }catch{
      if(this.root===el)this.status('Couldn’t access the locker. Please retry.',true);
      return;
    }finally{el.removeAttribute('aria-busy');}
    if(!result||this.root!==el)return;
    this.p=result.profile;
    if(result.ok)this.storageWarning='';
    for(const item of this.p.items)if(this.seen.has(item.id))item.fresh=false;
    if(result.ok){
      if(action.type==='save')this.v.name='';
      if(this.p.items.length<before||action.type==='stash'){
        this.v.section='';
        this.v.expanded=false;
        this.v.detail=false;
      }
    }
    this.draw('update');
    this.status(result.message,!result.ok,result.ok&&this.p.items.length>before?this.p.items.at(-1)?.id:undefined);
  }

  private act(cmd:Command) {
    const v=this.v;
    if(this.warning&&cmd.type!=='cancel'&&cmd.type!=='confirm')return;
    switch(cmd.type){
      case 'weekly':case 'legendary':
        if(!this.startWeekly){this.status('Deploy from the Warcamp mission board.');return;}
        this.close();this.startWeekly(cmd.type==='legendary');return;
      case 'close':return this.close();
      case 'cancel':return this.dismiss();
      case 'confirm':{
        const action=this.warning;
        this.dismiss();
        if(action)this.apply(action);
        return;
      }
      case 'page':case 'clear':{
        this.v=freshView(cmd.type==='page'?cmd.page:v.page);
        if(cmd.type==='page'){
          this.v.filter=cmd.filter??'';
          if(cmd.slot){
            this.v.status='slot-'+cmd.slot;
            this.v.compare=cmd.slot;
          }
          this.v.selected=cmd.item??'';
          this.v.section=cmd.section??'';
          this.v.detail=!!cmd.item||!!cmd.section;
        }
        this.draw('page');
        return;
      }
      case 'choose':{
        const keepModel=v.section==='model';
        v.selected=cmd.id;
        v.compare=v.status.startsWith('slot-')?v.compare:undefined;
        v.detail=true;
        v.section=keepModel?'model':'';
        const item=itemOf(this.p,v.selected);
        if(item?.fresh){item.fresh=false;this.seen.add(item.id);}
        return this.draw('item');
      }
      case 'section':
        v.section=cmd.id;
        this.draw('section');
        return this.revealSection();
      case 'compare':v.compare=cmd.slot;return this.draw('update');
      case 'back':v.detail=v.expanded=false;return this.draw(this.stacked()?'page':'update');
      case 'expand':v.expanded=!v.expanded;return this.draw('update');
      case 'commit':return cmd.warning?this.ask(cmd.action,cmd.warning):this.apply(cmd.action);
      case 'saveAs':{
        const name=v.name.trim()||(this.pad?'Build '+(Object.keys(this.p.loadouts).length+1):'');
        const action={type:'save' as const,name};
        return Object.hasOwn(this.p.loadouts,name)?this.ask(action,'Overwrite '+name+'?'):this.apply(action);
      }
    }
  }

  private switchPage(delta:number){
    const index=(pageIds.indexOf(this.v.page)+pageIds.length+delta)%pageIds.length;
    this.act({type:'page',page:pageIds[index]});
  }
  private key(e:KeyboardEvent) {
    e.stopPropagation();
    this.pad=false;
    if(e.key==='Escape'){e.preventDefault();this.back();return;}
    const target=e.target as HTMLElement;
    if(e.key==='Enter'&&target.hasAttribute('data-name'))this.act({type:'saveAs'});
    if(target.matches('input,select'))return;
    if(e.key==='PageDown'||e.key==='PageUp'){
      e.preventDefault();this.switchPage(e.key==='PageDown'?1:-1);return;
    }
    if(e.key.startsWith('Arrow')){
      e.preventDefault();
      const horizontal=e.key==='ArrowLeft'||e.key==='ArrowRight';
      const direction=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
      if(horizontal&&target.closest('.lk-tabs'))this.switchPage(direction);
      else this.move(direction,horizontal);
    }
  }
  private move(direction:number,horizontal:boolean){
    const el=document.activeElement as HTMLElement;
    if(horizontal&&el instanceof HTMLSelectElement){
      const n=el.options.length;
      el.selectedIndex=(el.selectedIndex+n+direction)%n;
      el.dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    const all=Array.from(this.root!.querySelectorAll<HTMLElement>(focusables)).filter(b=>b.offsetWidth&&!b.closest('[inert]'));
    if(!all.length)return;
    const pane=horizontal?all.find(b=>b.closest(direction<0?'.lk-left':'.lk-right')):undefined;
    const next=pane??all[(all.indexOf(el)+direction+all.length)%all.length];
    next.focus({preventScroll:true});
    next.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  private poll(initial=false){
    const root=this.root;
    if(!root)return;
    let pad:Gamepad|null|undefined;
    try{pad=navigator.getGamepads?.().find(g=>g?.connected);}catch{return;}
    if(pad){
      const pressed=new Set<number>();
      pad.buttons.forEach((b,index)=>{if(b.pressed)pressed.add(index);});
      const fresh=[...pressed].find(key=>!this.buttons.has(key));
      this.buttons=pressed;
      if(fresh!==undefined&&!initial){
        if(!this.pad){this.pad=true;this.status();}
        const el=document.activeElement as HTMLElement;
        if(fresh===0)el instanceof HTMLSelectElement?this.move(1,true):el.click();
        else if(fresh===1)this.back();
        else if(fresh===4||fresh===5)this.switchPage(fresh===4?-1:1);
        else if(fresh>=12&&fresh<=15)this.move(fresh%2?1:-1,fresh>=14);
      }
      const now=performance.now(),dy=pad.axes[3]??0;
      if(!this.warning&&Math.abs(dy)>.25){
        const pane=document.activeElement?.closest('[data-pane]')??root.querySelector('.lk-right');
        const area=this.stacked()?root.querySelector('.lk-body'):pane?.querySelector('[data-scroll]');
        if(area)area.scrollTop+=dy*Math.min(40,now-this.lastStick)*.6;
      }
      this.lastStick=now;
    }
    if(this.root)this.animation=requestAnimationFrame(()=>this.poll());
  }
}

