import type { Game } from '../Game';
import { CLASS_IDS, type Weather } from '../config';
import { fieldBattle } from '../core/Battlefields';
import { Alpine } from './Alpine';
import { keyName } from '../core/Bindings';
import { Walker, type Emote } from './Walker';
import { Residents } from './Residents';
import { Conversations,type Person } from './Conversations';
import { COMPANY,Hearth,projects,unlocked,works,type Project } from '../core/Hearth';
import { BEAST_IDS, hunterLook, loadHunter } from '../core/Hunts';
import { loyalty } from '../core/Loyalty';
import { fillPortraits } from '../ui/Portraits';
import { archive,household,profile,projectsPage } from './Household';
import { Homecoming } from './Homecoming';
import { RiverClub } from './RiverClub';
import { Practice } from './Practice';
import { Fitting } from './Fitting';
import { MotorPool } from './MotorPool';
import { FoundryView } from './FoundryView';
import { Gathering } from './Gathering';
import { gatheringAt, gatherSite } from './GatherSites';
import { WorksView } from './WorksView';
import { site } from './Places';
import { hud, campHeader, characterCard, quick, lodgePanel, button, grid, nearest, campMap, marker } from './Guide';
import { campSection, warTable } from './WarTable';
import { inventory, missionBoard } from './CampSections';
import './warcamp.css';
import './warTable.css';
import './campSections.css';
import './shop.css';

const roleKey='frontline.warcamp.class.v1';
const $ = (id:string) => document.getElementById('wc-'+id)!;
const text = (el:HTMLElement,value:string)=>{if(el.textContent!==value)el.textContent=value;};
const shortcuts:Record<string,string> = {
  KeyQ:'quick', KeyM:'map', KeyB:'barracks', KeyJ:'hearth', KeyI:'armory', KeyT:'social', KeyP:'command',
};

export class Warcamp {
  readonly walker:Walker;
  readonly practice:Practice;
  readonly motor:MotorPool;
  private foundry:FoundryView;
  private fitting:Fitting;
  readonly alpine:Alpine;
  private hidden=false;
  private root = document.createElement('div');
  private listeners = new AbortController();
  private residents:Residents;
  readonly conversations=new Conversations();
  readonly hearth=new Hearth();
  readonly river:RiverClub;
  private homecoming:Homecoming;
  private resources:Gathering;
  private works:WorksView;
  private member=0;
  private feedback='';
  npcMs=0;
  private elapsed=0;
  private sprint=false;
  private jump=false;
  private brakeHeld=false;
  private pin='command';
  private tracking='';
  private avatar='';
  private page='';
  private tablePage=0;
  private tableFrame?:HTMLElement;
  private arriving=true;
  private history:{page:string,tablePage:number,scroll:number,focus?:string}[]=[];
  private wasModal=false;
  private modalSource='';
  private mx=0;
  private my=0;
  private dx=0;
  private dy=0;
  private needsCapture=false;
  private toastTime=0;
  constructor(private g:Game) {
    g.choice.team=0;
    try {
      const cls=JSON.parse(localStorage.getItem(roleKey)??'null');
      g.choice.cls=CLASS_IDS.includes(cls)?cls:'leader';
    } catch { g.choice.cls='leader'; }
    this.walker=new Walker(g);
    this.alpine=new Alpine(g);
    this.residents=new Residents(g);
    this.river=new RiverClub(g,this.walker,this.hearth);
    this.homecoming=new Homecoming(g);
    this.resources=new Gathering(g);
    this.works=new WorksView(g.gr.scene,g.terrain);
    this.works.refresh();
    this.practice=new Practice(g,this.walker);
    this.motor=new MotorPool(g,this.walker);
    this.foundry=new FoundryView(g);
    this.fitting=new Fitting(g);
    this.root.id='warcamp';
    this.root.innerHTML=hud(!!g.touch);
    document.getElementById('ui')!.before(this.root);
    this.refresh();
    this.tracking=this.conversations.target;
    this.setupControls();
    this.tick(0);
    if(this.hearth.data.wins>this.hearth.data.feasts)this.message('Victory supper waiting · My company');
    else if(this.hearth.warning)this.message(this.hearth.warning);
  }

  private refresh() {
    const {choice,career}=this.g;
    const hunt=loadHunter(), look=hunterLook(career.data.look,hunt,career.data.regalia?.equipped);
    const sig=JSON.stringify([choice.cls,look]);
    if(sig!==this.avatar) {
      if(this.avatar) this.walker.appearance(choice.cls,look);
      this.avatar=sig;
      try { localStorage.setItem(roleKey,JSON.stringify(choice.cls)); } catch { /* session only */ }
    }
    $('me').innerHTML=characterCard(this.g);
    const d=this.hearth.data;
    text($('home-name'),d.wins>d.feasts?'Victory supper':'My company');
    $('home').classList.toggle('gold',d.wins>d.feasts);
    this.homecoming.sync(d,BEAST_IDS.filter(id=>hunt.records[id].wins>0),hunt.frontier?.trophy);
    this.residents.syncCompany(d);
  }
  private setupControls() {
    const g=this.g, input=g.input, canvas=document.getElementById('game')!;
    const signal=this.listeners.signal;
    const activate=(e:MouseEvent)=>{
      const el=(e.target as HTMLElement).closest<HTMLElement>('[data-camp]');
      if(!el || el===$('shade') && el!==e.target)return;
      // Movement starts on finger-down. Keep keyboard and assistive clicks
      // working without repeating the action when a held finger lifts.
      const instant=el.dataset.camp==='jump'||el.dataset.camp==='dodge';
      if(e.type==='pointerdown'){
        if(!instant||e.button!==0)return;
        e.preventDefault();
      }else if(instant&&e.detail)return;
      g.audio.uiClick();
      this.act(el.dataset.camp!);
    };
    this.root.addEventListener('click',activate);
    window.addEventListener('resize',()=>this.frameTable(),{signal});
    $('rail').addEventListener('keydown',e=>{
      const buttons=Array.from($('rail').querySelectorAll('button'));
      const i=buttons.indexOf(e.target as HTMLButtonElement);
      const step=e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:e.key==='ArrowDown'||e.key==='ArrowRight'?1:0;
      if(!step||i<0)return;
      e.preventDefault();
      buttons[(i+step+buttons.length)%buttons.length].focus({preventScroll:true});
    },{signal});
    $('panel').addEventListener('keydown',e=>{
      if(this.page!=='command'||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
      e.preventDefault();
      const arrows=$('panel').querySelectorAll<HTMLButtonElement>('.wt-arrow');
      arrows[e.key==='ArrowLeft'?0:1].click();
    },{signal});
    this.root.addEventListener('mousedown',e=>{
      if(this.practice.aiming)e.stopPropagation();
    },{signal});
    this.root.addEventListener('change',e=>{
      const el=e.target;
      if(el instanceof HTMLSelectElement && el.hasAttribute('data-rack-family')){
        this.act('fit:rack-family-'+el.value);
        $('panel').querySelector<HTMLSelectElement>('[data-rack-family]')?.focus({preventScroll:true});
      }
    },{signal});
    if(g.touch){
      this.root.addEventListener('pointerdown',activate);
      // On the course, keep braking until the finger lifts or the touch is cancelled.
      const brake=this.root.querySelector<HTMLElement>('[data-camp=jump]')!;
      brake.addEventListener('pointerdown',e=>{
        if(!this.motor.active||e.button!==0)return;
        brake.setPointerCapture(e.pointerId);
        this.brakeHeld=true;
      },{signal});
      brake.addEventListener('lostpointercapture',()=>{this.brakeHeld=false;},{signal});
      const trigger=this.root.querySelector<HTMLElement>('[data-camp=action]')!;
      trigger.addEventListener('pointerdown',e=>{
        if(!this.practice.aiming)return;
        trigger.setPointerCapture(e.pointerId);
        this.practice.touchHeld=true;
        g.input.btnPressed[0]=true;
      },{signal});
      trigger.addEventListener('lostpointercapture',()=>{this.practice.touchHeld=false;},{signal});
      trigger.addEventListener('click',e=>{
        if(this.practice.aiming&&e.detail)e.stopPropagation();
      },{signal});
    }
    canvas.addEventListener('pointerdown',e=>{
      if(this.page||g.ui.modalOpen)return;
      this.arriving=false;
      if(this.hidden&&g.touch){this.hidden=false;return}
      this.walker.skip();
      if(!input.active&&!this.hidden&&!this.practice.active&&!this.motor.active&&!this.river.active){
        const person=this.residents.nearby(this.walker,e);
        if(person){this.talk(person);return}
      }
      if(e.pointerType==='mouse') {
        if(!input.active)input.lock();
        return;
      }
      canvas.setPointerCapture(e.pointerId);
    },{signal});
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse' && canvas.hasPointerCapture(e.pointerId)) {
        this.dx+=e.movementX*g.settings.data.touchSens*1.7;
        this.dy+=e.movementY*g.settings.data.touchSens*1.7;
      }
    },{signal});
    if(!g.touch)return;
    const stick=$('stick');
    const move=(e:PointerEvent)=>{
      if(!stick.hasPointerCapture(e.pointerId))return;
      const r=stick.getBoundingClientRect(), x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
      const d=Math.max(36,Math.hypot(x,y));
      this.mx=x/d;this.my=-y/d;
      stick.firstElementChild!.setAttribute('style',`transform:translate(${this.mx*31}px,${-this.my*31}px)`);
    };
    stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)};
    stick.onpointermove=move;
    stick.onlostpointercapture=()=>{this.mx=this.my=0;stick.firstElementChild!.removeAttribute('style')};
  }
  private frameTable() {
    if(this.page==='mechs'&&!this.root.hidden)return this.foundry.frame($('panel'),this.walker);
    if(!this.tableFrame||this.root.hidden)return;
    this.walker.tableView(true,0,this.tableFrame.getBoundingClientRect().right/innerWidth);
  }
  get browsing() { return !!this.page&&!this.hidden; }
  get atWarTable() { return this.page==='command'&&!this.hidden; }
  get canBrowse() { return !this.walker.intro&&!this.practice.active&&!this.motor.active&&!this.river.active; }
  private close() {
    this.foundry.close(this.walker);
    this.residents.frame(this.walker,false);
    this.tableFrame=undefined;
    this.walker.tableView(false);
    this.residents.engage();
    this.fitting.close();
    this.motor.restorePaint();
    this.history=[];
    this.page='';
    $('shade').hidden=true;
    $('hud').hidden=false;
    $('panel').replaceChildren();
    this.refresh();
    if(this.needsCapture) this.g.input.lock();
    this.needsCapture=false;
  }
  private back() {
    const previous=this.history.pop();
    if(!previous)return this.close();
    this.tablePage=previous.tablePage;
    this.open(previous.page,true);
    const panel=$('panel');
    panel.scrollTop=previous.scroll;
    if(previous.focus){
      const control=previous.focus.startsWith('nav:')
        ? $('rail').querySelector<HTMLElement>('[aria-current]')
        : Array.from(panel.querySelectorAll<HTMLElement>('[data-camp]')).find(el=>el.dataset.camp===previous.focus);
      control?.focus({preventScroll:true});
    }
  }
  private navigate(section:string) {
    const table=section==='hub'||section==='play';
    const page=table?'command':section, index=section==='play'?1:0;
    if(this.page===page&&(!table||this.tablePage===index))return;

    // Sibling destinations share a Back target. Keep the original table
    // (including its carousel page) and any conversation that opened it.
    if(this.page!=='command'){
      const tableIndex=this.history.map(item=>item.page).lastIndexOf('command');
      if(tableIndex>=0)this.history.length=tableIndex+(table?0:1);
      else {
        while(this.history.length){
          const parent=this.history.at(-1)!;
          if(parent.page==='quick'||!campSection(parent.page,parent.tablePage))break;
          this.history.pop();
        }
      }
    }
    if(table)this.tablePage=index;
    this.open(page,table||this.page!=='command');
    $('rail').querySelector<HTMLButtonElement>('[aria-current]')?.focus({preventScroll:true});
  }
  private message(value:string) {
    this.toastTime=3.2;
    text($('status'),value);
  }
  private go(id:string) {
    const p=site(id);
    this.walker.teleport(p.x,p.z,p.yaw);
    if(id==='mechs')this.walker.pitch=this.walker.first?.235:.182;
    this.tracking='';
    this.close();
  }
  visitLodge(){
    this.modalSource='';
    this.go('lodge');
  }
  visitGather(key:string) {
    const p=gatherSite(key);
    if(!p)return;
    this.modalSource=this.tracking='';
    // Frame the node beside the avatar. In first person look straight at it.
    const w=this.walker;
    w.teleport(p.x,p.z,p.yaw+(w.first?0:.58),p.deck);
    w.pitch=p.source==='herb'?-.58:p.source==='wood'?-.16:p.source==='ore'?-.27:-.385;
    this.close();
    this.message(p.name+' · '+p.directions);
  }
  trackGather(key:string) {
    const p=gatherSite(key);
    if(!p)return;
    this.modalSource='';
    this.tracking=p.key;
    this.close();
    this.message(p.directions);
  }
  refreshWorks(){
    this.works.refresh();
    this.motor.restorePaint();
    this.refresh();
  }
  private talk(person:Person) {
    if(this.tracking===person.name)this.tracking='';
    this.conversations.begin(person);
    this.open('talk');
  }
  private contact() {
    const w=this.walker,p=nearest(w.x,w.z);
    // Keep the central table and drill line directly usable from their marks.
    if(p&&['command','training','mechs'].includes(p.id)&&Math.hypot(w.x-p.x,w.z-p.z)<1.1)return;
    return this.residents.nearby(w);
  }
  private act(action:string) {
    const [id,arg,kit]=action.split(':'),g=this.g,w=this.walker;
    const h=this.hearth,i=Number(arg);
    this.feedback='';
    switch(id) {
      case 'nav':this.navigate(arg);break;
      case 'table': {
        const direction=document.activeElement?.querySelector('.wt-arrow .wt-icon')?.getAttribute('data-icon');
        this.tablePage=i;
        this.open('command',true);
        const target=direction?`.wt-arrow:has([data-icon="${direction}"])`:'.wt-tab[aria-current]';
        $('panel').querySelector<HTMLButtonElement>(target)?.focus({preventScroll:true});
        break;
      }
      case 'member':
        if(COMPANY[i]){this.member=i;this.open('companion');}
        break;
      case 'recruit':case 'join':case 'rest':case 'first':case 'outfit':case 'badge':case 'story':case 'build':case 'delivery':{
        const panel=$('panel'),top=panel.scrollTop,p=arg as Project;
        const changed=id==='build'?h.build(p):id==='delivery'?this.conversations.complete&&h.delivery():
          id==='story'?h.chat(i):id==='outfit'?h.outfit(i,kit):id==='badge'?h.heraldry(i,kit):id==='recruit'?h.recruit(i):h.duty(i,id);
        if(changed){
          if(id==='build'||id==='recruit')g.audio.kingdom();
          this.feedback=id==='build'?works[p].name+' improved':id==='delivery'?'Crown Courier · 3 crowns received':
            id==='story'?'Bond strengthened · '+h.data.members[i].bond+'/100':id==='outfit'?'Personal kit saved':
            id==='badge'?'Personal clasp saved':id==='recruit'?COMPANY[i].name+' joined your company':'Company roll updated';
          this.refresh();
        }
        this.open(this.page,true);
        if(!h.warning&&id!=='recruit')panel.scrollTop=top;
        const next=Array.from(panel.querySelectorAll<HTMLElement>('[data-camp]')).find(el=>el.dataset.camp===action);
        next?.focus({preventScroll:true});
        break;
      }
      case 'loyalty':
        if(g.settings.data.companions&&h.data.active.includes(i)&&unlocked(h.data.members[i]))g.startScenario(loyalty[i]);
        break;
      case 'feast':
        if(h.celebrate()){
          this.go('fire');
          w.emote(g.career.data.look.celebration as Emote);this.residents.celebrate();this.homecoming.salute();g.audio.kingdom();
          this.message('Victory supper · +'+(h.data.levels.fire>=2?5:2)+' bond for all recruits');
        }else this.open(this.page,true);
        break;
      case 'river':if(h.data.levels.workshop){this.close();w.cancelActions();this.river.start();}break;
      case 'fish':this.river.act();break;
      case 'lens':this.foundry.choose(i,$('panel'),w);break;
      case 'modal':
        this.modalSource=action;
        if(arg==='iron')g.ui.iron.open(g);
        else if(arg==='mech')g.ui.mech.open(g);
        else if(arg==='mechBattles')g.ui.mechBattles.open(g);
        else g.ui.openModal(arg);
        break;
      case 'works':case 'hunts':
        this.modalSource=action;
        w.skip();
        g.input.unlock();
        g.input.exploring=false;
        this.mx=this.my=this.dx=this.dy=0;
        if(id==='works')g.openWorkshop(arg);
        else if(arg==='contracts'||arg==='forge'||arg==='bestiary'||arg==='tonic')g.openHunts(arg);
        break;
      case 'back':this.back();break;
      case 'reply':
        this.conversations.respond(arg);
        if(arg==='post'){
          this.tracking=this.conversations.target;
          g.audio.kingdom();
        }
        this.open('talk',true);break;
      case 'greet':
        this.residents.engage(this.conversations.person);
        this.close();w.emote('wave');break;
      case 'close':this.close();break;
      case 'view':w.toggle();break;
      case 'jump':this.jump=true;break;
      case 'dodge':g.input.queueDodge(this.mx,this.my);break;
      case 'action': if(this.practice.aiming)g.input.btnPressed[0]=true;else this.key('KeyE');break;
      case 'interact':this.key('KeyE');break;
      case 'go':this.go(arg);break;
      case 'track':this.tracking=arg;this.close();break;
      case 'pin':{
        const panel=$('panel'),top=panel.scrollTop;
        const group=document.activeElement?.closest('.wc-index')?'.wc-index':'.wc-paper';
        this.pin=arg;
        this.open('map',true);
        panel.scrollTop=top;
        panel.querySelector<HTMLElement>(`${group} [data-camp="pin:${arg}"]`)?.focus({preventScroll:true});
        break;
      }
      case 'play':g.quickPlay();break;
      case 'mode':
        const field=arg==='skyfall'?'ravenspike':arg==='siege'?'kingsfall':'ironwood';
        g.startMatch(false,false,fieldBattle(field,arg==='skyfall'?'skyfall':undefined,g.settings.data.quality==='low'));
        break;
      case 'editor':void g.openEditor();break;
      case 'drill':g.startTraining(arg);break;
      case 'practice':this.close();w.cancelActions();this.practice.start(arg,kit);break;
      case 'rangebook':
        this.practice.browse();
        this.open('rangebook');break;
      case 'rangefamily':
        this.practice.group(arg);this.open('rangebook',true);
        $('panel').querySelector<HTMLElement>('.range-tabs .sel')?.focus({preventScroll:true});break;
      case 'borrow':
        this.practice.borrow(arg);
        if(this.practice.aiming)this.close();else this.back();
        break;
      case 'pose':this.practice.key(arg);break;
      case 'trials':this.practice.stop();this.open('training');break;
      case 'stop': this.motor.stop();this.practice.stop();this.river.stop();break;
      case 'cycle': if(this.motor.active)this.motor.reset();else this.practice.key('KeyR');break;
      case 'drive':this.close();w.cancelActions();this.motor.start();break;
      case 'fit':case 'car':case 'paint':case 'paintSave':{
        const panel=$('panel'),top=panel.scrollTop;
        if(id==='fit')this.fitting.act(arg);
        else this.motor.select(id,arg);
        this.refresh();
        this.open(this.page,true);
        const next=Array.from(panel.querySelectorAll<HTMLElement>('[data-camp]')).find(el=>el.dataset.camp===action)
          ??panel.querySelector<HTMLElement>('.wc-styles [aria-pressed=true],.shop-checkout button')
          ??panel.querySelector<HTMLElement>('.collection[aria-pressed=true]');
        next?.focus({preventScroll:true});
        panel.scrollTop=top;
        if(this.page==='shop'&&arg==='shop-buy')panel.querySelector('.shop-checkout')?.scrollIntoView({block:'nearest'});
        // A short screen can show the swatches while hiding Equip and Revert.
        if(this.page==='tailor'&&arg.startsWith('look-')){
          panel.querySelector('.wc-wardrobe .wc-fitinfo:has(button)')?.scrollIntoView({block:'nearest'});
        }
        break;
      }
      case 'emote':w.emote((arg==='cheer'?g.career.data.look.celebration:arg) as Emote);this.close();break;
      case 'exit':location.href='./index.html';break;
      case 'skip':w.skip();break;
      case 'clean':this.close();this.hidden=true;break;
      case 'time':this.alpine.set(arg==='auto'?17.65:Number(arg),'clear',arg!=='auto');this.close();break;
      case 'sky':this.alpine.set(g.gr.hour,arg as Weather);this.close();break;
      case 'dice':{
        const roll=()=>1+Math.floor(Math.random()*6);
        const you=roll()+roll(),pip=roll()+roll();
        text($('dice'),`You rolled ${you} · Pip rolled ${pip} · ${you===pip?'Draw':you>pip?'You win!':'Pip wins'}`);
        if(you>pip)w.emote('cheer');
        break;
      }
      default:this.open(id);
    }
  }
  open(id:string,replace=false) {
    const g=this.g,w=this.walker,p=site(id);
    const arrival=this.arriving&&id==='command';
    this.arriving=false;
    this.practice.touchHeld=false;
    if(!this.page)this.needsCapture=g.input.locked||g.input.windowed;
    if(!replace && this.page && this.page!==id)this.history.push({
      page:this.page, tablePage:this.tablePage, scroll:$('panel').scrollTop,
      focus:document.activeElement instanceof HTMLElement?document.activeElement.dataset.camp:undefined,
    });
    if(id==='command'&&!replace)this.tablePage=0;
    if(this.page!==id){
      this.foundry.close(w);
      this.fitting.close();
      this.motor.restorePaint();
      this.residents.frame(w,false);
      this.residents.engage(id==='talk'?this.conversations.person:undefined);
    }
    this.page=id;
    this.hidden=false;
    g.input.unlock();
    g.input.exploring=false;
    this.mx=this.my=0;
    w.skip();
    let body='',title=p?.name??'The Warcamp';
    const b=button;
    const d=this.hearth.data;
    switch(id) {
      case 'hearth':title='My Company';body=household(d,g.settings.data.companions);break;
      case 'companion':title=COMPANY[this.member].name;body=profile(d,this.member,g.settings.data.companions);break;
      case 'projects':title='Camp improvements';body=projectsPage(d,this.conversations.complete);break;
      case 'archive':title='Hall of keepsakes';body=archive(d,g,this.conversations.complete);break;
      case 'quick':title='Quick access';body=quick(g);break;
      case 'talk':{
        title=this.conversations.person!.name;
        const index=COMPANY.findIndex(c=>c.name===title);
        body=this.conversations.panel();
        if(index>=0)body+=b('member:'+index,d.members[index].recruited?'Company record':'Recruit '+title,'Bond & personal mission','record',true);
        if(this.conversations.complete&&!d.courier)body+=b('delivery','Claim 3 crowns','Crown Courier','record',true);
        break;
      }
      case 'photo':
        title='Photo mode';
        body='<p>Choose a light or weather preset to hold the scene. Hide the HUD to explore. F2 or a tap restores it.</p>'+
          grid(b('time:5.7','Dawn'),b('time:8','Morning'),b('time:12','Midday'),b('time:17.65','Golden hour'),b('time:18.85','Sunset'),b('time:19.65','Twilight'),b('time:23','Night'),b('time:auto','Resume cycle'),b('sky:rain','Rain'),b('sky:fog','Valley fog'),b('sky:clear','Clear skies'),b('clean','Hide HUD','F2','play',true));break;
      case 'map':title='Headquarters map';body=campMap(w.x,w.z,w.yaw,this.pin);break;
      case 'command':body=warTable(g.recommended(),this.tablePage,!!this.history.length,g.career.laurels,g.ui.story.label);break;
      case 'lodge':body=lodgePanel(loadHunter(),nearest(w.x,w.z)?.id==='lodge');break;
      case 'shop':title='Armour Shop';body=this.fitting.panel(id);break;
      case 'tailor':title='Customize';body=this.fitting.panel(id);break;
      case 'armory':case 'barracks':body=this.fitting.panel(id);break;
      case 'rangebook':title='Borrow a weapon';body=this.practice.picker();break;
      case 'training':body=this.practice.panel()+grid(b('modal:training','All guided drills'),b('armory','Change loadout'));break;
      case 'market':title='Inventory';body=inventory(loadHunter(),g.career.laurels);break;
      case 'motor':body=this.fitting.panel(id,this.motor.panel());break;
      case 'mechs':body=this.foundry.panel();break;
      case 'board':body=missionBoard(this.conversations.dispatch,d.courier,g.career.dailies());break;
      case 'hall':body=b('modal:stats','Challenges & service record')+
        (this.conversations.complete?'<h3>◆ Crown Courier</h3><p>You helped Reed get the supply cart back on the road.</p>':
        b('track:'+(this.conversations.target||'gate'),'Crown courier','Talk to '+site(this.conversations.target||'gate').host,'record'));break;
      case 'infirmary':body=grid(b('drill:medic','Medic lesson'),b('drill:firstaid','First aid'),b('hunts:tonic','Apothecary','Trade spare materials for trail tonic','training'));break;
      case 'workshop':body=grid(b('drill:engineer','Engineer lesson'),b('drill:logistics','Logistics'));break;
      case 'tavern':case 'fire':body=grid(b('emote:wave','Wave'),b('emote:cheer','Celebrate'),b('emote:point','Point'),b('emote:sit','Sit'),b('social','Camp residents'),b('dice','Roll against Pip'))+'<p id="wc-dice" role="status">Two dice each. High roll wins.</p>';break;
      case 'social':{
        title='Camp residents';
        const people=this.residents.people;
        const atPost=(p:Person)=>site(p.place).host===p.name;
        const find=(p:Person)=>b('track:'+p.name,p.name,atPost(p)?site(p.place).name:p.role,'scenario');
        const use=g.touch?'tap a nearby character':g.input.padActive?'face them and press Y':'click a nearby character or face them and press '+keyName(g.settings.data.binds.KeyE??'KeyE');
        body='<p>Choose a name to follow their marker. To talk, '+use+'.</p>'+
          (this.tracking?b('track:','Clear marker'):'')+
          (!this.conversations.complete?b('track:'+site(this.conversations.target||'gate').host,'Crown courier','Speak to '+site(this.conversations.target||'gate').host,'record',true):'')+
          '<h3>Station hosts</h3>'+grid(...people.filter(atPost).map(find))+
          '<h3>Around camp</h3>'+grid(...people.filter(p=>!atPost(p)).map(find))+
          '<h3>Gestures</h3>'+grid(b('emote:wave','Wave'),b('emote:cheer','Celebrate'));
        break;
      }
      case 'gate':body='<p>Move with WASD, hold Shift to run. Click the scene to look around or use the arrow keys. V changes perspective. Press E to talk or use a station, T to find a resident, M for the map and Q for shortcuts.</p>'+grid(b('track:barracks','Find the barracks'),b('social','Camp residents'),b('modal:howto','Field manual'),b('modal:settings','Settings'),b('map','Camp map'));break;
    }
    if(id==='hall')body=grid(b('archive','Hall of keepsakes','Stories & campaign honours','record'),b('hearth','My company','Recruit & build','campaign'),
      b('hunts:bestiary','Bestiary','Field research','howto'),b('go:lodge','Trophy gallery','Visit Huntsmaster’s Lodge','scenario'))+body;
    if(['armory','motor','infirmary','tavern','fire','lodge','workshop'].includes(id))
      body=b('works:craft','Crafting','Recipes & materials','custom')+body;
    if(id==='workshop')body=b('works:build','Construction','Upgrade camp buildings','campaign')+body;
    if(id==='barracks'||id==='social')body=b('hearth','My company','Recruit & assign companions','record')+body;
    if(projects.includes(id as Project))body+=b('projects','Improve camp',d.crowns+' crowns · '+works[id as Project].name+' level '+d.levels[id as Project],'custom');
    if(id==='workshop'&&d.levels.workshop)body+=b('river','Fish at East Bridge','Travel to the fishing club','play');
    if(id==='fire'||id==='tavern')body+=d.wins>d.feasts?b('feast','Join victory supper','Celebrate at the hearth','campaign',true):b('hearth','Share a meal','Choose a companion','record');
    if(this.conversations.complete&&!d.courier&&id==='hall')body+=b('delivery','Claim 3 crowns','Crown Courier','record',true);
    if(id!=='command'){
      const stationHeader=id==='market'||id==='board'||id==='tailor';
      if(p&&!stationHeader)body=`<p class="wc-speech"><strong>${p.host}</strong> · ${p.line}</p>`+body;
      if(this.hearth.warning||this.feedback)body='<p class="wc-fitinfo" role="status">'+(this.hearth.warning||this.feedback)+'</p>'+body;
      const kicker=id==='shop'?'Royal Outfitters':stationHeader?p.host+(id==='board'?'':' · '+p.name):
        p?'Golden Crown · '+(id==='fire'?'Gathering place':'Station'):'The Warcamp';
      body=campHeader(id,title,kicker,!!this.history.length)+body;
    }
    this.feedback='';
    $('hud').hidden=true;
    $('shade').hidden=false;
    const panel=$('panel'),rail=$('rail'),section=campSection(id,this.tablePage);
    rail.hidden=!section;
    for(const link of rail.querySelectorAll('button')){
      if(link.dataset.camp==='nav:'+section)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    panel.dataset.page=id;
    panel.innerHTML=body;
    // Keep the avatar beside the menu when browsing from the table. A
    // fitting-room preview or a standalone station has its own camera.
    const fromTable=section&&this.history.some(entry=>entry.page==='command');
    this.tableFrame=id==='mechs'?undefined:panel.querySelector<HTMLElement>('.wt-layout')??
      (fromTable&&!panel.querySelector('.wc-fitting')?panel:undefined);
    if(this.tableFrame)this.frameTable();
    else w.tableView(false);
    if(id==='mechs')this.foundry.frame(panel,w);
    // Pressing Enter to skip arrival should never also start a match.
    if(arrival&&!g.input.padActive){
      panel.tabIndex=-1;
      panel.focus({preventScroll:true});
    } else panel.querySelector<HTMLButtonElement>(id==='command'?'.wt-quick':'button')?.focus({preventScroll:true});
    fillPortraits(panel);
    panel.scrollTop=0;
  }
  key(code:string):boolean {
    const {g,walker:w}=this;
    if(code==='F3')return false;
    if(code!=='Enter')this.arriving=false;
    if(!g.ui.modalOpen&&this.page==='command'&&!g.input.padActive) {
      // Walking and the usual camp shortcuts also work at the arrival menu.
      if(['KeyW','KeyA','KeyS','KeyD','KeyV','KeyE','F2'].includes(code))this.close();
      else if(shortcuts[code]){
        this.open(shortcuts[code]);
        return true;
      }
    }
    if(this.river.active){
      if(code==='Escape'||code==='KeyQ')this.river.stop();
      else if(code==='KeyE'||code==='Space')this.river.act();
      return true;
    }
    if(code==='F2'&&!g.ui.modalOpen&&!this.page&&!this.motor.active&&!this.practice.active){
      this.hidden=!this.hidden;return true;
    }
    if(this.hidden&&code==='Escape'){this.hidden=false;return true}
    if(g.ui.modalOpen || this.page) {
      if(code==='Escape' || code==='KeyC') {
        if(g.ui.modalOpen)g.ui.closeModal();else this.back();
      } else if(!g.ui.modalOpen && (code==='KeyQ' || code==='KeyM'))this.close();
      else if(g.input.padActive) {
        const scope=g.ui.modalOpen?document.getElementById('modalBox')!:$('shade');
        const list=Array.from(scope.querySelectorAll<HTMLElement>('button:enabled,input,select')).filter(el=>el.offsetWidth);
        const i=list.findIndex(el=>el===document.activeElement);
        if(code==='Space'||code==='KeyE')list[i]?.click();
        if(['KeyW','KeyA','KeyS','KeyD'].includes(code))list[(i+list.length+(['KeyW','KeyA'].includes(code)?-1:1))%list.length]?.focus();
      }
      return true;
    }
    if(this.motor.active){
      if(code==='Escape'||code==='KeyE')this.motor.stop();
      if(code==='KeyR')this.motor.reset();
      return true;
    }
    if(this.practice.active) {
      if(this.practice.aiming&&(code==='KeyI'||code==='KeyE'))this.act('rangebook');
      else if(this.practice.aiming&&code==='KeyQ')this.act('trials');
      else this.practice.key(code);
      return true;
    }
    const resource=code==='KeyE'?gatheringAt(w.x,w.z):undefined;
    if(resource){
      w.skip();
      this.message(this.resources.use(resource,()=>{
        if(!w.first)w.emote(resource.source==='herb'?'bow':'tinker');
      }));
      this.toastTime=4.3;
      return true;
    }
    const p=nearest(w.x,w.z);
    const person=code==='KeyE'?this.contact():undefined;
    if(person)this.talk(person);
    else if(code==='KeyE'&&p)this.open(p.id);
    else if(code==='KeyE' || code==='Escape')this.open('quick');
    else if(shortcuts[code])this.open(shortcuts[code]);
    else if(code==='KeyV'||code==='BracketLeft'||code==='KeyC')w.toggle();
    else if(code==='KeyH'){
      w.emote('wave');
      const who=this.residents.wave(w);
      if(who)this.message(who+' waves back');
    }
    else if(code==='Enter')w.skip();
    return true;
  }
  private navigation() {
    const {walker:w,g}=this, inp=g.input;
    const near=nearest(w.x,w.z), use=$('use'), way=$('way');
    const node=gatheringAt(w.x,w.z),person=node?undefined:this.contact();
    use.classList.toggle('wc-collect',!!node);
    use.hidden=(!node&&!near&&!person)||w.intro;
    const label=(code:string)=>keyName(g.settings.data.binds[code]??code);
    if(node||near||person)text(use,`${g.touch?'':inp.padActive?'Y   ':label('KeyE')+'   '}${node?this.resources.label(node):person?'Talk to '+person.name:near!.name}`);
    const station=site(this.tracking);
    const source=gatherSite(this.tracking);
    const p=station??source??this.residents.locate(this.tracking);
    way.hidden=!p;
    if(p) {
      const {angle,metres}=marker(w.x,w.z,w.yaw,p);
      const name=station?.name??source?.name??this.tracking;
      way.dataset.camp=source?'works:gather':station?'map':'social';
      if(!way.firstElementChild)way.innerHTML='<i>↑</i><span></span>';
      (way.firstElementChild as HTMLElement).style.transform=`rotate(${angle}rad)`;
      text(way.lastElementChild as HTMLElement,`${name} · ${metres} m`);
      if(station&&near===station||source&&node===source)this.tracking='';
    }
    const tips=$('tips');
    if(w.intro) {
      if(!tips.firstElementChild)tips.innerHTML=button('skip','Skip arrival');
    } else {
      const hint=g.touch?'Stick to walk · Drag to look · Tap Jump twice to double jump':inp.padActive?'Left stick to walk · Flick twice to dodge · A jump ×2 · Y use · B view · Start menu':
        `${['KeyW','KeyA','KeyS','KeyD'].map(label).join('')} move · Double-tap to dodge · ${label('Space')} jump ×2 · ${inp.active?'Esc release':'Click to look'} · ${label('KeyV')} view · ${label('KeyE')} talk / use`;
      text(tips,g.settings.data.hints&&!g.settings.data.hudLean&&this.elapsed<9&&!node&&!near&&!person?hint:'');
    }
  }
  tick(dt:number) {
    const g=this.g,inp=g.input,w=this.walker,opts=g.settings.data;
    this.elapsed+=dt;
    const modal=g.ui.modalOpen;
    this.root.hidden=modal||this.hidden;
    if(this.wasModal&&!modal){
      this.hearth.reload();this.refresh();
      this.frameTable();
      if(['board','market','hearth','companion','archive','projects','lodge','tailor','armory','barracks','motor','mechs'].includes(this.page)){
        const top=$('panel').scrollTop;
        this.open(this.page,true);
        $('panel').scrollTop=top;
      }
      if(this.modalSource){
        // A focused HUD button would consume jump and camera keys on return.
        if(this.page)$('panel').querySelector<HTMLElement>(`[data-camp="${this.modalSource}"]`)?.focus({preventScroll:true});
        this.modalSource='';
      }
    }
    this.wasModal=modal;
    this.practice.showReticle(!this.page&&!modal);
    inp.exploring=!this.page&&!modal;
    if(this.page&&!modal)this.fitting.tick(dt);
    if(this.tableFrame&&!modal)w.tableView(true,dt);
    if(inp.exploring) {
      const axis=(a:string,b:string)=>Number(inp.down(a))-Number(inp.down(b));
      const x=axis('KeyD','KeyA')+this.mx,z=axis('KeyW','KeyS')+this.my;
      if(opts.toggleSprint&&inp.hit('ShiftLeft'))this.sprint=!this.sprint;
      if(z<=.5)this.sprint=false;
      const sprint=(opts.toggleSprint?this.sprint:inp.down('ShiftLeft'))||this.my>.91;
      const sens=opts.sens*.0021;
      const lx=(inp.mouseDX+this.dx)*sens+(inp.windowed?0:axis('ArrowRight','ArrowLeft')*2.2*dt);
      const ly=(inp.mouseDY+this.dy)*sens+(inp.windowed?0:axis('ArrowDown','ArrowUp')*1.5*dt);
      const aim=this.practice.aiming;
      if(aim&&inp.wheel)this.practice.key(inp.wheel>0?'Digit2':'Digit1');
      const driving=this.motor.active;
      const fishing=this.river.active;
      if(fishing)w.tick(dt,0,0,0,0,false,false);
      else if (!driving) w.tick(dt,aim?0:x,aim?0:z,lx/w.rangeZoom,ly/w.rangeZoom,sprint,
        !aim&&(this.jump||inp.hit('Space')), !aim&&inp.hit('Backslash'), inp.dodgeDir);
      const ride=driving?this.motor.tick(dt,x,z,this.brakeHeld||this.jump||inp.down('Space')):'';
      this.jump=false;
      this.dx=this.dy=0;
      if(g.touch){
        if(!driving)this.brakeHeld=false;
        text(this.root.querySelector<HTMLElement>('[data-camp=action] span')!,aim?this.practice.melee?'Swing':'Fire':'Use');
        text(this.root.querySelector<HTMLElement>('[data-camp=jump] span')!,driving?'Brake':'Jump');
      }
      const active=this.practice.active||driving||fishing;
      $('activity').hidden=!active;
      $('hud').classList.toggle('busy',active);
      if(active){
        const info=fishing?this.river.tick(dt):driving?ride:this.practice.tick(dt);
        // A menu can open before the next frame clears the previous activity.
        const bar=$('activity'),mode=fishing?'fish':driving?'drive':aim?'range':'race';
        if(!bar.firstElementChild||bar.dataset.mode!==mode){
          bar.dataset.mode=mode;
          bar.innerHTML=aim&&!driving&&!fishing?this.practice.controls():'<span></span>'+(fishing?button('fish',this.river.action):aim||driving?button('cycle',driving?'Reset':'Kit'):'')+button('stop','End');
        }
        if(aim)this.practice.updateControls(bar);
        if(fishing)text(bar.querySelector('[data-camp=fish] span')!,this.river.action+(g.touch?'':inp.padActive?' · Y':' · '+keyName(opts.binds.KeyE??'KeyE')));
        text(bar.firstElementChild as HTMLElement,info);
      } else {
        if($('activity').firstElementChild)$('activity').replaceChildren();
        this.navigation();
      }
      // Let the first fly-in finish. Never interrupt a player who has already started exploring.
      if(x||z||lx||ly||inp.active)this.arriving=false;
      if(this.arriving&&!w.intro)this.open('command');
    }
    if(this.toastTime>0 && (this.toastTime-=dt)<=0)text($('status'),'');
    this.alpine.tick(dt);
    this.foundry.tick(dt);
    this.resources.tick(dt);
    this.homecoming.tick(dt);
    const start=performance.now();
    this.residents.tick(dt,w);
    this.residents.frame(w,this.page==='talk');
    this.npcMs=performance.now()-start;
  }
  dispose() {
    this.foundry.close(this.walker);
    this.foundry.dispose();
    this.residents.frame(this.walker,false);
    this.g.input.exploring=false;
    this.g.input.unlock();
    this.listeners.abort();
    this.alpine.dispose();
    this.river.stop();
    this.homecoming.dispose();
    this.resources.dispose();
    this.works.dispose();
    this.fitting.dispose();
    this.motor.dispose();
    this.practice.dispose();
    this.walker.dispose();
    this.residents.dispose();
    this.root.remove();
  }
}
