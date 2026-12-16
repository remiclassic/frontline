import type { Game } from '../Game';
import type { LockerPage } from '../ui/Locker';
import type { FieldId } from '../core/FrontierLedger';
import { readProfile } from '../loot/Store';
import { CLASS_IDS, type ClassId, type Weather } from '../config';
import { fieldBattle, suggestedSettings } from '../core/Battlefields';
import { skyfallFields } from '../core/Rotation';
import { Alpine } from './Alpine';
import { keyName } from '../core/Bindings';
import { Walker } from './Walker';
import { campLoadout } from './CampLoadout';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import { signature, type SignatureId } from '../core/Celebrations';
import { Residents } from './Residents';
import { Visitors } from './Visitors';
import { CampCelebrations } from './CampCelebrations';
import { ActorBatch, ActorLayer } from '../render/ActorBatch';
import { VisitorTags } from './VisitorTags';
import { isSocialEmote, type SocialEmote } from './Emotes';
import { currentEmotes, emoteButton, emoteWheel, flipEmotes } from './EmoteWheel';
import { Conversations,type Person } from './Conversations';
import { COMPANY,Hearth,projects,supperBond,unlocked,works,type Project } from '../core/Hearth';
import { BEAST_IDS, hunterLook, loadHunter, saveHunter } from '../core/Hunts';
import { stitchById, stitchesOf } from '../core/Stitches';
import { rumours, stitchNotice, syncStitches, visitRumour } from '../core/StitchWardrobe';
import { fillPatterns } from './PatternIcon';
import { loyalty } from '../core/Loyalty';
import { classPortrait, fillPortraits } from '../ui/Portraits';
import { archive,household,profile,projectsPage } from './Household';
import { Homecoming } from './Homecoming';
import { RiverClub } from './RiverClub';
import { OffDuty } from './OffDuty';
import { Practice } from './Practice';
import { CrownArena } from './CrownArena';
import { GoldenKeep } from './GoldenKeep';
import { QuaySession } from '../QuaySession';
import { BankSession } from '../BankSession';
import { BlackwakeSession } from '../BlackwakeSession';
import { BlackwakeBook } from '../core/BlackwakeSave';
import { QuayPost } from './QuayPost';
import { Fitting } from './Fitting';
import { MotorPool } from './MotorPool';
import { FoundryView } from './FoundryView';
import { Gathering } from './Gathering';
import { CraftTables, tableAt, tableSpot } from './CraftTables';
import { Crafting } from './Crafting';
import { benchName } from './Handcraft';
import { gatheringAt, gatherSite } from './GatherSites';
import { WorksView } from './WorksView';
import { BuildingPreview } from './BuildingPreview';
import { site } from './Places';
import { Box3, Raycaster, Vector2, Vector3 } from 'three/webgpu';
import { Residence,frontGate } from './housing/Residence';
import { hud, campHeader, characterCard, hero, quick, lodgePanel, button, grid, nearest, campMap, marker } from './Guide';
import { campSection, warTable } from './WarTable';
import { marchBrief, marchRole } from './MarchBrief';
import { inventory, missionBoard } from './CampSections';
import './warcamp.css';
import './warTable.css';
import './campSections.css';
import './shop.css';
import './social.css';
import './crafting.css';
import './offDuty.css';
import './tavernGames.css';

const roleKey='frontline.warcamp.class.v1';
const orbitHint='Look around to orbit · Move to stop';
const $ = (id:string) => document.getElementById('wc-'+id)!;
const text = (el:HTMLElement,value:string)=>{if(el.textContent!==value)el.textContent=value;};
const shortcuts:Record<string,string> = {
  KeyQ:'quick', KeyM:'map', KeyB:'barracks', KeyJ:'hearth', KeyI:'armory', KeyT:'social', KeyP:'command',
  KeyG:'emotes',
};

export class Warcamp {
  readonly walker:Walker;
  readonly residence:Residence;
  readonly practice:Practice;
  arena?:CrownArena;
  quay?:QuaySession|BankSession|BlackwakeSession;
  private wake=new BlackwakeBook();
  private readonly post:QuayPost;
  readonly motor:MotorPool;
  private foundry:FoundryView;
  private fitting:Fitting;
  readonly alpine:Alpine;
  private hidden=false;
  private root = document.createElement('div');
  private listeners = new AbortController();
  private residents:Residents;
  private visitors:Visitors;
  private readonly campCelebrations:CampCelebrations;
  private readonly crowd = new ActorLayer();
  private crowdBatch?:ActorBatch;
  private tags:VisitorTags;
  readonly conversations=new Conversations();
  readonly hearth=new Hearth();
  readonly river:RiverClub;
  private offDuty:OffDuty;
  readonly keep:GoldenKeep;
  get interior(){return this.offDuty?.interior??this.keep?.interior;}
  private homecoming:Homecoming;
  private resources:Gathering;
  private tables:CraftTables;
  private crafting:Crafting;
  private works:WorksView;
  private buildings:BuildingPreview;
  private ledgerPreview=false;
  private member=0;
  private feedback='';
  private threadClass?:ClassId;
  private gatheringForSkin?:{item:string;pattern:string};
  private rumour='';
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
  private marchClass: ReturnType<typeof marchRole> | undefined;
  private tableFrame?:HTMLElement;
  private tableEdge=0;
  private arriving=true;
  private history:{page:string,tablePage:number,scroll:number,focus?:string,armour?:{id:string;cls:ClassId},skins?:{item:string;pattern:string}}[]=[];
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
    const collection=syncStitches();
    try {
      const cls=JSON.parse(localStorage.getItem(roleKey)??'null');
      g.choice.cls=CLASS_IDS.includes(cls)?cls:'leader';
    } catch { g.choice.cls='leader'; }
    this.walker=new Walker(g);
    this.keep=new GoldenKeep(g,this.walker,this.hearth,msg=>this.message(msg),page=>this.open(page));
    this.post=new QuayPost(g.gr.scene);
    this.offDuty=new OffDuty(g,this.walker);
    this.alpine=new Alpine(g);
    this.residents=new Residents(g);
    this.visitors=new Visitors(g,this.residents.positions);
    this.campCelebrations=new CampCelebrations(g,[this.visitors,this.residents]);
    if(!new URLSearchParams(location.search).has('nobatch')){
      this.crowd.add(...this.residents.batchRoots,...this.visitors.players.map(p=>p.actor.root));
      g.gr.scene.add(this.crowd);
      this.crowdBatch=new ActorBatch(g.gr.scene,this.crowd,this.crowd.children.length,'camp');
      this.crowdBatch.adopt(this.crowd);
    }
    this.river=new RiverClub(g,this.walker,this.hearth);
    this.homecoming=new Homecoming(g);
    this.resources=new Gathering(g);
    this.tables=new CraftTables(g);
    this.crafting=new Crafting(g,this.tables);
    this.works=new WorksView(g.gr.scene,g.terrain,g.effects.smokers);
    this.works.refresh();
    this.buildings=new BuildingPreview(g,this.works,this.homecoming);
    this.practice=new Practice(g,this.walker,()=>this.refresh());
    this.motor=new MotorPool(g,this.walker);
    this.foundry=new FoundryView(g);
    this.fitting=new Fitting(g);
    this.residence=new Residence(g,this.walker,this.hearth);
    this.root.id='warcamp';
    this.root.innerHTML=hud(!!g.touch);
    document.getElementById('ui')!.before(this.root);
    this.tags=new VisitorTags(g,this.visitors,$('visitors'));
    this.refresh();
    this.tracking=this.conversations.target;
    this.setupControls();
    this.tick(0);
    if(stitchNotice(collection))this.message(stitchNotice(collection));
    else if(this.hearth.data.wins>this.hearth.data.feasts)this.message('Victory supper waiting · My company');
    else if(this.hearth.warning)this.message(this.hearth.warning);
  }

  private refresh() {
    const {choice,career}=this.g;
    const hunt=loadHunter(), look=hunterLook(career.data.look,hunt,career.data.regalia?.equipped,choice.cls);
    const sig=JSON.stringify([choice.cls,look,this.g.hollow.skin]);
    if(sig!==this.avatar) {
      if(this.avatar) this.walker.appearance(choice.cls,look);
      this.avatar=sig;
      try { localStorage.setItem(roleKey,JSON.stringify(choice.cls)); } catch { /* session only */ }
    }
    $('me').innerHTML=characterCard(this.g);
    fillPortraits($('me'));
    const d=this.hearth.data;
    text($('home-name'),d.wins>d.feasts?'Victory supper':'My company');
    $('home').classList.toggle('gold',d.wins>d.feasts);
    const locker=readProfile();
    this.walker.actor.loadout=campLoadout(choice.cls,locker);
    this.fitting.refreshLoadout(locker);
    const trophy=locker.display as FieldId|'';
    this.wake.reload();
    this.post.sync(this.hearth.quay,this.wake.record?.ending);
    this.homecoming.sync(d,BEAST_IDS.filter(id=>hunt.records[id].wins>0),trophy||hunt.frontier?.trophy);
    this.residents.syncCompany(d,hunt);
  }
  private setupControls() {
    const g=this.g, input=g.input, canvas=document.getElementById('game')!;
    const signal=this.listeners.signal;
    const activate=(e:MouseEvent)=>{
      const el=(e.target as HTMLElement).closest<HTMLElement>('[data-camp]');
      if(!el || el===$('shade') && (el!==e.target||this.page==='decorate'))return;
      // Movement starts on finger-down. Keep keyboard and assistive clicks
      // working without repeating the action when a held finger lifts.
      const instant=el.dataset.camp==='jump'||el.dataset.camp==='dodge';
      if(e.type==='pointerdown'){
        if(!instant||e.button!==0)return;
        e.preventDefault();
      }else if(instant&&e.detail)return;
      if(!el.dataset.camp?.startsWith('artisan:hit')&&!el.dataset.camp?.startsWith('pub:note'))g.audio.uiClick();
      const action=el.dataset.camp!;
      // A second tab may be checking the same purse, item or recipe. Keep
      // the read, validation and synchronous write inside one browser lock.
      if(/^(life:(wake|water|page|finish|post|flip)|home:(buy|upgrade|use)|fox:(buy|cook|pack|guest|talk)|decor:(buy|craft|confirm|remove|wall|floor|undo|redo))($|:)/.test(action)&&navigator.locks){
        void navigator.locks.request('frontline.warcamp.housing',()=>{
          if(el.isConnected&&el.dataset.camp===action)this.act(action);
        });
      }else this.act(action);
    };
    this.root.addEventListener('click',activate);
    window.addEventListener('resize',()=>this.frameTable(),{signal});
    window.addEventListener('blur',()=>this.walker.stowBinoculars(),{signal});
    document.addEventListener('pointerlockchange',()=>{
      if(!document.pointerLockElement)this.walker.stowBinoculars();
    },{signal});
    $('rail').addEventListener('keydown',e=>{
      const buttons=Array.from($('rail').querySelectorAll('button'));
      const i=buttons.indexOf(e.target as HTMLButtonElement);
      const step=e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:e.key==='ArrowDown'||e.key==='ArrowRight'?1:0;
      if(!step||i<0)return;
      e.preventDefault();
      buttons[(i+step+buttons.length)%buttons.length].focus({preventScroll:true});
    },{signal});
    $('panel').addEventListener('keydown',e=>{
      if(this.page==='emotes' && ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.code)){
        e.preventDefault();
        const options=Array.from(currentEmotes());
        const i=options.indexOf(e.target as HTMLButtonElement);
        const step=e.code==='ArrowRight'||e.code==='ArrowDown'?1:-1;
        options[(i+step+options.length)%options.length].focus({preventScroll:true});
        return;
      }
      if(this.page!=='command'||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
      e.preventDefault();
      const arrows=$('panel').querySelectorAll<HTMLButtonElement>('.wt-arrow');
      arrows[e.key==='ArrowLeft'?0:1].click();
    },{signal});
    this.root.addEventListener('mousedown',e=>{
      if(this.practice.aiming||e.button===2)e.stopPropagation();
    },{signal});
    this.root.addEventListener('change',e=>{
      const el=e.target;
      if(el instanceof HTMLSelectElement && el.hasAttribute('data-rack-family')){
        this.act('fit:rack-family-'+el.value);
        $('panel').querySelector<HTMLSelectElement>('[data-rack-family]')?.focus({preventScroll:true});
      }
      if(el instanceof HTMLSelectElement&&el.hasAttribute('data-lac-item')){
        this.act('fit:surface-'+el.value);
        $('panel').querySelector<HTMLSelectElement>('[data-lac-item]')?.focus({preventScroll:true});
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
      if(this.page||g.ui.modalOpen||g.worldMap.active)return;
      if(!this.keep.active&&e.button===0&&!this.hidden&&this.canBrowse&&!this.walker.usingBinoculars&&this.tableHit(e)){
        e.preventDefault();
        g.worldMap.open(true);
        return;
      }
      this.arriving=false;
      if(this.hidden&&g.touch){this.hidden=false;return}
      this.walker.skip();
      if(!input.active&&this.canBrowse){
        // The first right press can precede pointer lock and its mousedown.
        if(e.pointerType==='mouse'&&e.button===2)input.setButton(2,true);
        if(!this.keep.active&&e.button===0&&!this.hidden&&!this.walker.usingBinoculars){
          const person=this.residents.nearby(this.walker,e);
          if(person){this.talk(person);return}
        }
      }
      if(e.pointerType==='mouse') {
        if(!input.active)input.lock();
        return;
      }
      canvas.setPointerCapture(e.pointerId);
    },{signal});
    canvas.addEventListener('wheel',e=>{
      // Keyboard and HUD users can inspect the view before mouse capture.
      if(!input.active&&this.walker.binoculars&&e.deltaY)this.walker.changeZoom(e.deltaY);
    },{signal,passive:true});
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
    if(this.page==='buildview')return this.buildings.frame();
    if(this.page==='mechs'&&!this.root.hidden)return this.foundry.frame($('panel'),this.walker);
    if(!this.tableFrame||this.root.hidden)return;
    this.tableEdge=this.tableFrame.getBoundingClientRect().right;
    this.walker.tableView(true,0,this.tableEdge/innerWidth);
  }
  get browsing() { return !!this.page&&!this.hidden; }
  get atWarTable() { return this.page==='command'&&!this.hidden; }
  get canBrowse() { return !this.walker.intro&&!this.practice.active&&!this.motor.active&&!this.river.active; }
  get roaming() {
    return this.g.input.exploring&&!this.page&&!this.g.ui.modalOpen&&!this.g.visit&&
      this.canBrowse&&!this.interior&&!this.walker.usingBinoculars;
  }
  private close() {
    this.residence.life.leave();
    this.residence.editor.leave();
    this.leavePreview();
    this.offDuty.leave();
    this.leaveBench();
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
    const ledger=this.page==='buildview'&&this.ledgerPreview;
    this.previousPage();
    if(ledger)this.g.ui.workshop.returnFromPreview(this.g);
  }
  private previousPage() {
    if(this.offDuty.goBack())return;
    if(this.page==='bench'&&this.crafting.cancel()){this.open('bench',true);return;}
    const previous=this.history.pop();
    if(!previous)return this.close();
    this.tablePage=previous.tablePage;
    if(previous.skins)this.fitting.requestSkins(previous.skins.pattern,previous.skins.item);
    if(previous.armour){
      this.threadClass=previous.armour.cls;
      this.fitting.stitches.request(previous.armour.id);
    }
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
  message(value:string) {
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
  visitSkins(pattern='',item=''){
    this.modalSource='';
    const prior=this.gatheringForSkin;
    this.gatheringForSkin=undefined;
    if(!pattern&&!item&&prior)this.fitting.requestSkins(prior.pattern,prior.item);
    else this.fitting.requestSkins(pattern,item);
    this.open('armory');
  }
  visitStitches(id?:string,cls?:ClassId) {
    this.modalSource='';
    if(this.page==='rumour'&&id&&this.history.at(-1)?.armour?.id===id){
      this.previousPage();
      return;
    }
    this.threadClass=cls&&CLASS_IDS.includes(cls)?cls:
      ['barracks','shop','tailor','stitches'].includes(this.page)?this.fitting.previewClass:this.g.choice.cls;
    if(this.page==='stitches')this.fitting.close();
    this.fitting.stitches.request(id);
    this.open('stitches');
  }
  private rumourPanel() {
    const id=this.rumour,r=rumours[id],s=stitchById(id)!;
    const {w,progress}=syncStitches();
    const complete=w.owned.includes(id),known=w.clues.includes(id),ready=w.evidence.includes(id);
    return `<h3>${s.name}</h3><p class="wc-speech">${complete?r.finish:r.start}</p>`+
      (complete?`<p>Added to your Armour collection.</p>`:
        !known?button('threadclue','Accept rumour','Keep this clue in your collection','campaign',true):
        `<p>${s.goal}</p>`+(ready?button('threadclue','Collect '+s.name,'Complete rumour','custom',true):
          `<p>${progress[id]?.detail??'Follow the clue and return here.'}</p>`))+
      button('stitches:'+id,'Armour collection','Preview '+s.name);
  }
  visitInn(){
    this.arriving=false;
    this.tracking='';
    this.close();
    if(new URLSearchParams(location.search).get('housing')==='201'){
      this.residence.act('go','201');
      this.open('apartment');
      return;
    }
    this.residence.visit();
    this.message('Golden Fox Inn · Dining downstairs · Your home is 201');
  }
  visitBench(id:string,member?:string){
    if(id!=='smith'&&id!=='tailor'&&id!=='wardrobe')return;
    this.modalSource='';
    if(id!=='wardrobe'){
      const spot=tableSpot(id);
      this.tracking='';
      this.walker.teleport(spot.x,spot.z,spot.yaw);
    }
    this.crafting.visit(id,member??(this.page==='bench'?this.crafting.character:undefined));
    this.open('bench');
  }
  private leaveBench(keepProject=false){
    if(this.page!=='bench')return;
    this.crafting.close(keepProject);
    this.g.gr.camera.clearViewOffset();
    this.walker.visible=true;
    this.walker.tick(0,0,0,0,0,false,false);
  }
  visitGather(key:string) {
    const p=gatherSite(key);
    if(!p)return;
    if(this.fitting.browsingSkins)this.gatheringForSkin=this.fitting.skinSelection;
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
  previewBuilding(id:string,source:'guild'|'company'|'bench'){
    if(!this.buildings.begin(id,source==='company'))return;
    this.ledgerPreview=source==='guild';
    if(this.ledgerPreview){
      this.g.ui.closeModal();
      this.wasModal=false;
      this.root.hidden=false; // Measure the preview controls in this frame.
    }
    this.open('buildview');
  }
  private leavePreview(){
    if(this.page!=='buildview')return;
    this.buildings.close();
    this.walker.visible=true;
    this.walker.tick(0,0,0,0,0,false,false);
  }
  private talk(person:Person) {
    if(this.tracking===person.name)this.tracking='';
    this.conversations.begin(person);
    this.open('talk');
  }
  private tableHit(e:PointerEvent){
    const w=this.walker;
    if(nearest(w.x,w.z)?.id!=='command')return false;
    const rect=(e.currentTarget as HTMLElement).getBoundingClientRect();
    const mouse=this.g.input.locked?new Vector2():new Vector2(
      2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    const ray=new Raycaster();
    ray.setFromCamera(mouse,this.g.gr.camera);
    const {x,z}=site('command');
    return ray.ray.intersectsBox(new Box3(
      new Vector3(x-1.96,7.81,z-4.5),new Vector3(x+1.96,8.88,z-2.2)));
  }
  private contact() {
    const w=this.walker,p=nearest(w.x,w.z);
    // Keep the central table and drill line directly usable from their marks.
    if(p&&['command','training','mechs','tavern'].includes(p.id)&&Math.hypot(w.x-p.x,w.z-p.z)<1.1)return;
    return this.residents.nearby(w);
  }
  private victoryMove() {
    const id=this.g.career.celebrationFor(CLASS_CHARACTER[this.walker.actor.soldier.cls]);
    return isSocialEmote(id)?id:signature(id)!.id;
  }
  private perform(name:SocialEmote|SignatureId|'idle') {
    if(this.page)this.close();
    const w=this.walker;
    w.perform(name);
    if(name==='idle')return;
    if(isSocialEmote(name))this.visitors.react(w,name,this.tracking);
    else this.campCelebrations.notice(w.actor,this.tracking);
    if(name==='wave'){
      const who=this.residents.wave(w);
      if(who)this.message(who+' waves back');
    }
    if((name==='dance'||name==='sit')&&this.g.settings.data.hints)this.message(orbitHint);
  }
  private act(action:string) {
    const [id,arg,kit]=action.split(':'),g=this.g,w=this.walker;
    const h=this.hearth,i=Number(arg);
    this.feedback='';
    switch(id) {
      case 'world-map':g.worldMap.open();break;
      case 'locker':{
        g.input.unlock();
        // The third segment is the station's specialty. Enter the appropriate
        // tab directly so players return to the same counter on close.
        const initial=!kit||kit==='operation'?undefined:
          arg==='records'?{selected:kit}:arg==='garage'?{section:'systems',selected:kit}:
          arg==='forge'&&kit==='stock'?{section:kit}:{filter:kit};
        g.locker.open((arg||'inventory') as LockerPage,()=>{
          this.refresh();
          this.residence.view.refreshRack();
        },kit==='operation',initial);
        break;
      }
      case 'life':{
        const home=this.residence;
        if(this.page==='life'){
          if(home.life.act(arg,kit))this.back();
          else home.life.mount($('panel'));
        }else if(this.page==='apartment'&&home.here===home.room&&home.life.begin(home.room,arg))this.open('life');
        break;
      }
      case 'fox':
        if(this.page==='fox'){
          if(this.residence.social.act(action.slice(4)))this.close();
          else this.open('fox',true);
        }
        break;
      case 'home': {
        const page=this.residence.act(arg,kit);
        if(page==='walk'||page==='track'){
          this.tracking=page==='track'?'mews':'';
          this.close();
          if(page==='track')this.message('Through the west gate, then south past the gym');
        }else this.open(page,page===this.page);
        break;
      }
      case 'decor':
        if(this.page==='decorate'&&this.residence.editor.act(arg,kit))this.back();
        break;
      case 'pub':case 'stakes':
        if(action==='pub:beer'&&this.page==='tavern'){
          this.go('tavern');
          w.yaw+=Math.PI;
          w.drink(true);
          this.message('Mind the Step · Who put the ground there?');
        }else this.offDuty.act(id,arg);
        break;
      case 'water':w.drink(false);this.message('Water · The ground has agreed to a truce.');break;
      case 'nav':this.navigate(arg);break;
      case 'stitches':this.visitStitches(arg,kit as ClassId);break;
      case 'skins':this.visitSkins(arg);break;
      case 'rumour':{
        if(!Object.hasOwn(rumours,arg))break;
        const r=rumours[arg],p=site(r.page==='smith'?'armory':r.page);
        this.rumour=arg;
        w.teleport(p.x,p.z,p.yaw);
        this.open('rumour');
        break;
      }
      case 'threadclue':{
        if(this.page!=='rumour')break;
        const {h}=syncStitches();
        const next=visitRumour(h,this.rumour,rumours[this.rumour].page);
        if(!next||!saveHunter(next,h))this.feedback='Could not save the rumour. Please retry.';
        else g.audio.kingdom();
        this.open('rumour',true);
        break;
      }
      case 'bench':this.visitBench(arg,kit);break;
      case 'artisan':
        if(this.page==='bench'&&this.crafting.act(arg,kit,$('panel')))this.open('bench',true);
        break;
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
          this.feedback=id==='build'?works[p].name+' · Level '+h.data.levels[p]+' · '+works[p].gains[h.data.levels[p]-1]:id==='delivery'?'Crown Courier · 3 crowns received':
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
          w.emote(this.victoryMove());this.residents.celebrate();this.homecoming.salute();g.audio.kingdom();
          this.message('Victory supper · +'+supperBond(h.data)+' bond for all recruits');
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
      case 'preview':this.previewBuilding(arg,this.page==='bench'?'bench':'company');break;
      case 'showtier':
        if(this.page!=='buildview')break;
        this.buildings.choose(i);
        this.open('buildview',true);
        $('panel').querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true});
        break;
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
      case 'binoculars':this.key('KeyF');break;
      case 'zoom':this.key('KeyR');break;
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
      case 'march-role':
        this.marchClass=marchRole(arg);
        for(const role of $('panel').querySelectorAll<HTMLButtonElement>('[data-camp^="march-role:"]'))
          role.setAttribute('aria-pressed',String(role.dataset.camp===action));
        break;
      case 'march-play':g.startMarch(this.marchClass??marchRole(g.choice.cls));break;
      case 'march-menu':this.open('march',true);break;
      case 'all-modes':this.tablePage=0;this.open('command',true);break;
      case 'mode':
        if (arg==='skyfall') {
          this.modalSource=action;
          const map=skyfallFields.includes(g.battle.map) ? g.battle.map : skyfallFields[0];
          Object.assign(g.battle,{map},suggestedSettings(map,'skyfall',g.settings.data.quality==='low'));
          g.ui.openModal('battle');
          break;
        }
        g.startMatch(false,false,fieldBattle(arg==='siege'?'kingsfall':'ironwood',undefined,g.settings.data.quality==='low'));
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
          ??panel.querySelector<HTMLElement>('.wc-move-action button')
          ??panel.querySelector<HTMLElement>('.wc-move-list [aria-pressed=true],.wc-move-classics [aria-pressed=true],.wc-styles [aria-pressed=true],.wc-roster [aria-pressed=true],.shop-checkout button')
          ??panel.querySelector<HTMLElement>('.collection[aria-pressed=true]');
        next?.focus({preventScroll:true});
        panel.scrollTop=top;
        if(this.page==='armory'&&id==='fit'){
          if(['skins','rack','kits','finish','abilities'].includes(arg)){
            if(this.fitting.browsingSkins)panel.scrollTop=0;
            else panel.querySelector('.wc-armory-tabs')?.scrollIntoView({block:'start'});
          }
          if(arg.startsWith('lac-')){
            const target=panel.querySelector('.lac-confirm,.lac-note')??
              panel.querySelector(arg==='lac-dye'?'.lac-channels':
                /^lac-(prev|next|filter|cancel)/.test(arg)?'.lac-grid':'.lac-detail');
            target?.scrollIntoView({block:'nearest'});
            if(!next)panel.querySelector<HTMLElement>('.lac-confirm button,.lac-actions button,.lac-card[aria-pressed=true]')?.focus({preventScroll:true});
          }
        }
        if(this.page==='shop'&&arg==='shop-buy')panel.querySelector('.shop-checkout')?.scrollIntoView({block:'nearest'});
        if(this.page==='stitches'){
          const studio=panel.querySelector('.dy-room');
          if(['thread-dye-enter','thread-dye-worn','thread-dye-leave'].includes(arg))panel.scrollTop=0;
          const target=panel.querySelector<HTMLElement>(studio&&/^thread-dye-(pick|original|craft|reset|apply|confirm|cancel)/.test(arg)?'.dy-detail':'.st-confirm,.st-alert');
          target?.scrollIntoView({block:'nearest'});
          if(!next)panel.querySelector<HTMLElement>('.st-card[aria-pressed=true],.dy-swatches [aria-pressed=true],.dy-channels [aria-pressed=true]')?.focus({preventScroll:true});
        }
        if(this.page==='celebrations'&&(arg.startsWith('move-')||arg==='unlock'||arg==='wear'))
          panel.querySelector('.wc-move-action')?.scrollIntoView({block:'nearest'});
        // A short screen can show the swatches while hiding Equip and Revert.
        if(this.page==='tailor'&&arg.startsWith('look-')){
          panel.querySelector('.wc-wardrobe .wc-fitinfo:has(button)')?.scrollIntoView({block:'nearest'});
        }
        break;
      }
      case 'emote-page':flipEmotes();break;
      case 'emote':if(arg==='idle'||isSocialEmote(arg))this.perform(arg);break;
      case 'celebrate':this.perform(this.victoryMove());break;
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
    const fittingClass=this.page==='barracks'?this.fitting.previewClass:g.choice.cls;
    w.stowBinoculars();
    const arrival=this.arriving&&id==='command';
    this.arriving=false;
    this.practice.touchHeld=false;
    if(!this.page)this.needsCapture=g.input.locked||g.input.windowed;
    if(!replace && this.page && this.page!==id)this.history.push({
      page:this.page, tablePage:this.tablePage, scroll:$('panel').scrollTop,
      armour:this.page==='stitches'?{id:this.fitting.stitches.selectedId,cls:this.fitting.previewClass}:undefined,
      skins:this.fitting.skinSelection,
      focus:document.activeElement instanceof HTMLElement?document.activeElement.dataset.camp:undefined,
    });
    if(id==='command'&&!replace)this.tablePage=0;
    if(this.page!==id){
      if(this.page==='life')this.residence.life.leave();
      this.residence.editor.leave();
      this.leavePreview();
      this.offDuty.leave();
      this.leaveBench(id==='buildview'&&!this.ledgerPreview);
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
    if(id==='blackwake'||id==='wake-atlas'||id==='quay'||id==='bank'||id==='quay-first'){
      this.tableFrame=undefined;
      w.tableView(false);
      this.root.hidden=true;
      const leave=(visit:boolean,chapter?:1|2|'locker')=>{
        this.quay?.dispose();
        this.quay=undefined;
        this.root.hidden=false;
        this.refresh();
        if(chapter==='locker'){this.page='';this.open('command',true);this.go('locker:inventory');return}
        if(chapter){this.open(chapter===2?'bank':'quay-first',true);return}
        if(visit){
          this.needsCapture=false;
          this.close();
          this.dx=this.dy=0;
          g.input.endFrame();
          w.teleport(118,-39,0,2.15);
          if(this.wake.record?.ending)w.pitch=-.065;
          this.message('East Bridge · '+this.post.prompt);
        }else if(this.history.length)this.previousPage();
        else this.open('command',true);
      };
      this.quay=id==='blackwake'||id==='wake-atlas'?new BlackwakeSession(g,this.hearth,w.outfit,leave):
        id==='bank'||id==='quay'&&this.hearth.quay.stage==='complete'?
        new BankSession(g,this.hearth,w.outfit,leave):new QuaySession(g,this.hearth,w.outfit,leave);
      if(id==='wake-atlas'&&this.quay instanceof BlackwakeSession)this.quay.openAtlas();
      return;
    }
    if(id==='arena'){
      this.tableFrame=undefined;
      w.tableView(false);
      this.root.hidden=true;
      this.arena=new CrownArena(g,()=>{
        this.arena?.dispose();
        this.arena=undefined;
        this.root.hidden=false;
        if(this.history.length)this.previousPage();
        else this.open('command',true);
      });
      return;
    }
    if(['homes','apartment','fox','decorate','stores','life'].includes(id)){
      this.tableFrame=undefined;
      w.tableView(false);
      $('hud').hidden=true;
      $('shade').hidden=false;
      $('rail').hidden=true;
      const panel=$('panel');
      panel.dataset.page=id;
      panel.replaceChildren();
      if(id==='decorate')this.residence.mount(panel);
      else if(id==='life')this.residence.life.mount(panel);
      else{
        panel.innerHTML=this.residence.panel(id,!!this.history.length);
        panel.querySelector('button')?.focus({preventScroll:true});
        fillPortraits(panel);
      }
      panel.scrollTop=0;
      return;
    }
    if(id==='tavern'||id==='gym'){
      this.tableFrame=undefined;
      w.tableView(false);
      $('hud').hidden=true;
      $('shade').hidden=false;
      $('rail').hidden=true;
      $('panel').dataset.page=id;
      this.offDuty.enter(id,$('panel'),!!this.history.length);
      return;
    }
    let body='',title=p?.name??'The Warcamp';
    const b=button;
    const q=this.hearth.quay;
    const quest=this.wake.current?.stage==='complete'?'Blackwake · Aftermath':this.wake.current?'Resume Blackwake':'Blackwake';
    const d=this.hearth.data;
    switch(id) {
      case 'bench':title=this.crafting.title;body=this.crafting.render();break;
      case 'hearth':title='My Company';body=household(d,g.settings.data.companions);break;
      case 'companion':title=COMPANY[this.member].name;body=b('bench:wardrobe:'+COMPANY[this.member].cls,'Dress '+title,'Squad wardrobe','custom')+profile(d,this.member,g.settings.data.companions);break;
      case 'projects':title='Camp improvements';body=projectsPage(d,this.conversations.complete);break;
      case 'buildview':body=this.buildings.panel();break;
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
      case 'command':body=warTable(g.recommended(),this.tablePage,!!this.history.length,g.career.laurels,g.ui.story.label,g.choice.cls,quest);break;
      case 'march':body=marchBrief(this.marchClass??marchRole(g.choice.cls));break;
      case 'emotes':
        body=emoteWheel(w.actor.emoteName,this.victoryMove(),g.settings.data.binds,
          g.input.padActive?'pad':g.touch?'touch':'keyboard',!!this.history.length);
        break;
      case 'lodge':body=lodgePanel(loadHunter(),nearest(w.x,w.z)?.id==='lodge');break;
      case 'shop':title='Armour Shop';body=this.fitting.panel(id);break;
      case 'stitches':title='Armour collection';body=this.fitting.panel(id,undefined,this.threadClass);break;
      case 'rumour':title=rumours[this.rumour].name;body=this.rumourPanel();break;
      case 'celebrations':title='Celebrations';body=this.fitting.panel(id,undefined,fittingClass);break;
      case 'tailor':title='Customize';body=this.fitting.panel(id);break;
      case 'armory':body=this.fitting.panel(id);if(this.fitting.browsingSkins)title='Weapon skins';break;
      case 'barracks':title='Characters';body=this.fitting.panel(id)+b('hearth','My company','Recruit & assign companions','record');break;
      case 'rangebook':title='Borrow a weapon';body=this.practice.picker();break;
      case 'training':body=grid(b('arena','Sword Arena','Fight 5 v 5 or watch from the stands'))+this.practice.panel()+grid(b('modal:training','All guided drills'),b('armory','Change loadout'));break;
      case 'market':title='Inventory';body=inventory(loadHunter(),g.career.laurels);break;
      case 'motor':body=this.fitting.panel(id,this.motor.panel());break;
      case 'mechs':body=this.foundry.panel();break;
      case 'board':body=missionBoard(this.conversations.dispatch,d.courier,g.career.dailies());break;
      case 'hall':body=b('modal:stats','Challenges & service record')+
        (this.conversations.complete?'<h3>◆ Crown Courier</h3><p>You helped Reed get the supply cart back on the road.</p>':
        b('track:'+(this.conversations.target||'gate'),'Crown courier','Talk to '+site(this.conversations.target||'gate').host,'record'));break;
      case 'infirmary':body=grid(b('drill:medic','Medic lesson'),b('drill:firstaid','First aid'),b('hunts:tonic','Apothecary','Trade spare materials for trail tonic','training'));break;
      case 'workshop':body=grid(b('drill:engineer','Engineer lesson'),b('drill:logistics','Logistics'));break;
      case 'fire':body=b('tavern','The Copper Acorn','Play cards or join the band')+grid(emoteButton(),b('celebrate','Victory pose'),b('emote:sit','Sit'),b('emote:wave','Wave'),b('social','Camp residents'),b('dice','Roll against Pip'))+'<p id="wc-dice" role="status">Two dice each. High roll wins.</p>';break;
      case 'social':{
        title='Camp residents';
        const people=this.residents.people;
        const atPost=(p:Person)=>site(p.place).host===p.name;
        const find=(p:Person)=>b('track:'+p.name,p.name,atPost(p)?site(p.place).name:p.role,'scenario');
        const use=g.touch?'tap a nearby character':g.input.padActive?'face them and press Y':'click a nearby character or face them and press '+keyName(g.settings.data.binds.KeyE??'KeyE');
        const visitors=this.visitors.players.map(({name,cls})=>
          `<button class="wc-friend" data-camp="track:${name}">${classPortrait(cls)}<span>${name}<small>${hero(cls).species}</small></span></button>`);
        body=grid(emoteButton(),b('hearth','My company','Recruit & assign companions','record'))+
          '<details'+(this.visitors.players.some(p=>p.name===this.tracking)?' open':'')+'><summary>Visiting players · '+visitors.length+'</summary>'+
          '<p>These visitors are simulated locally. Follow a name, then try an emote nearby to see how they respond.</p>'+grid(...visitors)+'</details>'+
          '<p>Choose a name to follow their marker. To talk to a resident, '+use+'.</p>'+
          (this.tracking?b('track:','Clear marker'):'')+
          (!this.conversations.complete?b('track:'+site(this.conversations.target||'gate').host,'Crown courier','Speak to '+site(this.conversations.target||'gate').host,'record',true):'')+
          '<h3>Station hosts</h3>'+grid(...people.filter(atPost).map(find),b('gym','Anaflow','Fitness coach · Gilded Gains Gym'))+
          '<h3>Around camp</h3>'+grid(...people.filter(p=>!atPost(p)).map(find));
        break;
      }
      case 'gate':{
        const label=(code:string)=>keyName(g.settings.data.binds[code]??code);
        const glasses=g.touch?'Tap the binoculars to look through them. Tap Zoom to change magnification and Lower to put them away.':
          g.input.padActive?'Use LT or toggle with RB for binoculars. Press X to zoom.':
          `Use the right mouse button or toggle binoculars with ${label('KeyF')}. Scroll or press ${label('KeyR')} to zoom.`;
        body='<p>Move with WASD, hold Shift to run. Click the scene to look around or use the arrow keys. V changes perspective. Press E to talk or use a station, T to find someone, M for the map and Q for shortcuts.</p><p>'+glasses+'</p><p>Press B to change your main. Open emotes with G or wave with H. Visitors with name tags can respond.</p>'+grid(b('barracks','Characters'),emoteButton(),b('track:barracks','Find the barracks'),b('social','Camp residents'),b('modal:journal','Field Journal'),b('modal:settings','Settings'),b('map','Camp map'));break;
      }
    }
    if(id==='hall')body=grid(b('archive','Hall of keepsakes','Stories & campaign honours','record'),b('hearth','My company','Recruit & build','campaign'),
      b('hunts:bestiary','Bestiary','Field research','howto'),b('go:lodge','Trophy gallery','Visit Huntsmaster’s Lodge','scenario'))+body;
    const skinRoom=id==='armory'&&this.fitting.browsingSkins;
    if(!skinRoom&&['armory','motor','infirmary','fire','lodge','workshop'].includes(id))
      body=b('works:craft','Crafting','Recipes & materials','custom')+body;
    if(id==='workshop')body=b('works:build','Construction','Upgrade camp buildings','campaign')+body;
    if(id==='workshop')body=grid(b('bench:smith','Blacksmith','Work the forge'),b('bench:tailor','Tailor','Stitch clothing'))+body;
    if(!skinRoom&&(id==='tailor'||id==='armory')){
      const bench=id==='armory'?b('bench:smith','Blacksmith','Work the forge'):b('bench:tailor','Sewing table','Stitch clothing');
      body=grid(bench,b('bench:wardrobe','Squad wardrobe','Mix crafted pieces'))+body;
    }
    if(id==='hearth'||id==='barracks')body=b('bench:wardrobe','Squad wardrobe','Mix crafted pieces across all eight characters')+body;
    if(projects.includes(id as Project))body+=b('projects','Improve camp',d.crowns+' crowns · '+works[id as Project].name+' level '+d.levels[id as Project],'custom');
    if(id==='workshop'&&d.levels.workshop)body+=b('river','Fish at East Bridge','Travel to the fishing club','play');
    if(id==='fire')body+=d.wins>d.feasts?b('feast','Join victory supper','Celebrate at the hearth','campaign',true):b('hearth','Share a meal','Choose a companion','record');
    if(this.conversations.complete&&!d.courier&&id==='hall')body+=b('delivery','Claim 3 crowns','Crown Courier','record',true);
    if(id==='market'||id==='quick')body=grid(b('locker:inventory','Field locker','Gear, stash & builds · L','catalog',true),
      b('locker:vendor','Quartermaster','Weekly faction offers','custom'))+body;
    if(!skinRoom&&(id==='armory'||id==='tailor'))body=grid(
      id==='armory'?b('locker:forge:weapon','Gunsmith','Weapon blueprints','settings'):
        b('locker:forge:armor','Armorer','Armor & set patterns','custom'),
      b('locker:build','Field loadout','Gear & saved builds','catalog'))+body;
    if(id==='workshop')body=grid(b('locker:forge','Gear workshop','All field blueprints','catalog'),
      b('locker:forge:skill','Technology lab','Craft skill modules','settings'))+body;
    if(id==='lodge')body=grid(b('locker:forge:hunt','Beast specialist','Craft with harvested parts','settings'),
      b('locker:records:hunts','Trophy display','Choose a lodge trophy','record'))+body;
    if(id==='training'||id==='infirmary'||id==='barracks'){
      const trainer=b('locker:skills','Skill trainer','Modules & specializations','training');
      body=(id==='barracks'?grid(trainer,b('locker:stash','Personal storage','Retrieve stashed gear','catalog')):
        id==='infirmary'?grid(trainer,b('locker:forge:supply','Field supplies','Craft consumables','settings')):trainer)+body;
    }
    if(id==='board'||id==='hall'){
      const records=b('locker:records','Field records','Weekly goals & targeted loot','record');
      body=(id==='hall'?grid(b('locker:records:rep','Faction headquarters','Reputation & merchant access','campaign'),records):
        grid(b('locker:records:operation','Weekly operation','Three battles · Earn a signature item','campaign',true),
          b('locker:records:legendary','Legendary mission','View objectives & rewards','scenario'))+records)+body;
    }
    if(id==='board'||id==='quick'||id==='workshop'||id==='talk'&&['Rivet','Ash'].includes(title)){
      if(q.stage==='complete')body=b('bank','The Unlit Bank',q.bank?.stage==='complete'?'Memories · Night crew':
        (q.route==='alongside'?'Pilot · Tidekeeper':'Signal leader · Dawnfire')+' cape + brass lamp','campaign',true)+body;
      body=b('quay-first','Last Boat at Six',q.stage==='intro'?'Iona’s story · Race & rescue':
        q.stage==='complete'?'Completed · Memories & time trial':'Continue · Gull Quay','campaign')+body;
      body=b('blackwake',quest,'Regional campaign · The Drowned Company','campaign',true)+
        b('wake-atlas','Frontier trails','Explore nine regions · Wild Frontiers','campaign')+body;
    }
    if(id==='shop')body+=b('locker:vendor','Quartermaster','Faction offers','custom');
    if(id==='barracks'||id==='tailor'||id==='fire')
      body=b('celebrations','Celebrations','Preview & equip signature VIP moves')+body;
    if(!skinRoom&&(id==='armory'||id==='tailor'))body=b('skins','Weapon skins','Craft designs · Earn patterns · Reuse dyes','custom')+body;
    if(['tailor','market','lodge','barracks','shop','board'].includes(id)){
      const pinned=stitchById(stitchesOf(loadHunter()).pin??'');
      const link=b('stitches','Armour collection',pinned?'Pinned · '+pinned.name:'40 sets · 12 single pieces · Mix & match');
      const studio=id==='tailor'?b('stitches:dyes','Dye studio','Craft pigments & colour individual armour pieces','custom'):'';
      body=id==='shop'?body+link:link+studio+body;
    }
    const clue=({lodge:'S09',armory:'S10',fire:'S11',board:'S12'} as Record<string,string>)[id];
    if(clue&&!skinRoom)body+=b('rumour:'+clue,rumours[clue].name+' · Rumour',stitchById(clue)!.name);
    if(id!=='command'&&id!=='march'&&id!=='emotes'&&id!=='buildview'){
      const stationHeader=skinRoom||id==='market'||id==='board'||id==='tailor'||id==='barracks';
      if(p&&!stationHeader)body=`<p class="wc-speech"><strong>${p.host}</strong> · ${p.line}</p>`+body;
      if(this.hearth.warning||this.feedback)body='<p class="wc-fitinfo" role="status">'+(this.hearth.warning||this.feedback)+'</p>'+body;
      const kicker=skinRoom?'Armory · Pattern collection':id==='bench'?this.crafting.kicker:id==='shop'?'Royal Outfitters':id==='stitches'?'The Forty Stitches':id==='rumour'?'Armour rumour':stationHeader?p.host+(id==='board'?'':' · '+p.name):
        p?'Golden Crown · '+(id==='fire'?'Gathering place':'Station'):'The Warcamp';
      body=campHeader(id,title,kicker,!!this.history.length||id==='bench'&&this.crafting.nested)+body;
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
    if(skinRoom)fillPatterns(panel);
    // Keep the avatar beside the menu when browsing from the table. A
    // fitting-room preview or a standalone station has its own camera.
    const fromTable=section&&this.history.some(entry=>entry.page==='command');
    this.tableFrame=id==='mechs'?undefined:panel.querySelector<HTMLElement>('.wt-layout')??
      (fromTable&&!panel.querySelector('.wc-fitting')?panel:undefined);
    if(this.tableFrame)this.frameTable();
    else w.tableView(false);
    if(id==='mechs')this.foundry.frame(panel,w);
    if((id==='bench'||id==='buildview')&&w.visible){
      w.visible=false;
      w.tick(0,0,0,0,0,false,false);
    }
    if(id==='buildview')this.buildings.frame();
    // Pressing Enter to skip arrival should never also start a match.
    if(arrival&&!g.input.padActive){
      panel.tabIndex=-1;
      panel.focus({preventScroll:true});
    } else panel.querySelector<HTMLButtonElement>(id==='command'?'.wt-quick':id==='march'?'.march-play':'button')?.focus({preventScroll:true});
    fillPortraits(panel);
    panel.scrollTop=0;
    if(id==='bench')this.crafting.mount(panel);
  }
  key(code:string):boolean {
    const {g,walker:w}=this;
    if(code==='KeyL'&&!g.ui.modalOpen&&(this.browsing||this.canBrowse)&&this.page!=='decorate'){
      this.act('locker:inventory');return true;
    }
    if(code==='F3')return false;
    if(this.page==='decorate'&&!g.ui.modalOpen&&this.residence.editor.key(code))return true;
    if(!g.ui.modalOpen&&this.offDuty.keypress(code))return true;
    if(this.page==='bench'&&!g.ui.modalOpen&&this.crafting.key(code)){
      this.open('bench',true);
      return true;
    }
    if(code!=='Enter')this.arriving=false;
    if(!g.ui.modalOpen && this.page==='emotes'){
      if(code==='KeyG'){this.back();return true;}
      if(code==='PageDown'||code==='PageUp'){flipEmotes();return true;}
      if(g.input.padActive&&code==='KeyR'){
        $('panel').querySelector<HTMLButtonElement>('.wc-wheel-signature')?.click();
        return true;
      }
      if(/^Digit[1-9]$/.test(code)&&!g.input.padActive){
        currentEmotes()[Number(code[5])-1]?.click();
        return true;
      }
    }
    if(!g.ui.modalOpen&&this.page==='command'&&(!g.input.padActive||['KeyG','KeyB','KeyH'].includes(code))) {
      // Walking and the usual camp shortcuts also work at the arrival menu.
      if(['KeyW','KeyA','KeyS','KeyD','KeyV','KeyE','KeyH','F2'].includes(code))this.close();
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
        const list=Array.from(scope.querySelectorAll<HTMLElement>('button:enabled,input,select,summary')).filter(el=>el.offsetWidth);
        const i=list.findIndex(el=>el===document.activeElement);
        if(code==='Space'||code==='KeyE'){
          // A menu selection must not also jump on the first frame back.
          if(code==='Space')g.input.pressed.delete(code);
          list[i]?.click();
        }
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
    if(code==='KeyF'&&this.keep.interior){this.message(this.keep.title);return true;}
    if(code==='KeyF'||(code==='Escape'&&w.binoculars)){w.toggleBinoculars();return true;}
    if(code==='KeyR'&&w.binoculars){w.changeZoom();return true;}
    if(w.tipsy&&code==='KeyR'){this.act('water');return true;}
    if(code==='KeyE'){
      if(this.keep.active||this.keep.door){this.keep.interact();return true;}
      if(this.post.near(w)){this.open(this.wake.record?.ending?'blackwake':'quay');return true;}
      const at=this.residence.interact();
      if(at){
        if(at!=='walk')this.open(at);
        return true;
      }
    }
    const bench=code==='KeyE'?tableAt(w.x,w.z,w.yaw):undefined;
    if(bench){this.visitBench(bench);return true;}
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
    else if(code==='KeyE'&&p?.id==='command')g.worldMap.open(true);
    else if(code==='KeyE'&&p)this.open(p.id);
    else if(code==='KeyE' || code==='Escape')this.open('quick');
    else if(shortcuts[code])this.open(shortcuts[code]);
    else if(code==='KeyV'||code==='BracketLeft'||code==='KeyC')w.toggle();
    else if(code==='KeyH')this.perform('wave');
    else if(code==='Enter')w.skip();
    return true;
  }
  private navigation() {
    const {walker:w,g}=this, inp=g.input;
    $('tips').classList.toggle('wc-keep',this.keep.active);
    const near=nearest(w.x,w.z), use=$('use'), way=$('way');

    const bench=tableAt(w.x,w.z,w.yaw),node=gatheringAt(w.x,w.z),person=node||bench?undefined:this.contact();
    use.classList.toggle('wc-collect',!!node||!!bench);
    const home=this.residence.contact();
    use.hidden=(!home&&!node&&!near&&!person&&!bench)||w.intro||w.performing&&!home;
    const label=(code:string)=>keyName(g.settings.data.binds[code]??code);
    if(!g.touch){
      text($('main-key'),inp.padActive?'↓':label('KeyB'));
      text($('emote-key'),inp.padActive?'LB':label('KeyG'));
      text($('binocular-key'),inp.padActive?'RB':label('KeyF'));
    }
    if(home||bench||node||near||person)text(use,`${g.touch?'':inp.padActive?'Y   ':label('KeyE')+'   '}${home?.title??(bench?benchName[bench]+' · Craft':node?this.resources.label(node):person?'Talk to '+person.name:near?.id==='command'?'World Map':near!.name)}`);
    if(this.post.near(w)){
      use.hidden=false;
      text(use,(g.touch?'':inp.padActive?'Y   ':label('KeyE')+'   ')+this.post.prompt);
    }
    const station=this.tracking==='mews'?this.residence.waypoint():site(this.tracking);
    if(this.keep.active||this.keep.door){
      const prompt=this.keep.prompt;
      use.hidden=!prompt;
      if(prompt)text(use,(g.touch?'':inp.padActive?'Y   ':label('KeyE')+'   ')+prompt);
      way.hidden=true;
      text($('tips'),this.keep.active?this.keep.title:'');
      return;
    }
    const source=gatherSite(this.tracking);
    const p=station??source??this.residents.locate(this.tracking)??this.visitors.players.find(v=>v.name===this.tracking);
    way.hidden=!p;
    if(p) {
      const {angle,metres}=marker(w.x,w.z,w.yaw,p);
      const name=station?.name??source?.name??this.tracking;
      way.dataset.camp=source?'works:gather':station?'map':'social';
      if(!way.firstElementChild)way.innerHTML='<i>↑</i><span></span>';
      (way.firstElementChild as HTMLElement).style.transform=`rotate(${angle}rad)`;
      text(way.lastElementChild as HTMLElement,`${name} · ${metres} m`);
      if(station&&near===station||source&&node===source||station===frontGate&&metres<4)this.tracking='';
    }
    const tips=$('tips');
    if(w.intro) {
      if(!tips.firstElementChild)tips.innerHTML=button('skip','Skip arrival');
    } else {
      const hint=g.touch?'Stick to walk · Drag to look · Tap Jump twice to double jump':inp.padActive?'Left stick to walk · Flick twice to dodge · A jump ×2 · Y use · B view · Start menu':
        `${['KeyW','KeyA','KeyS','KeyD'].map(label).join('')} move · Double-tap to dodge · ${label('Space')} jump ×2 · ${inp.active?'Esc release':'Click to look'} · ${label('KeyV')} view · ${label('KeyE')} talk / use`;
      text(tips,g.settings.data.hints&&!g.settings.data.hudLean&&this.elapsed<9&&!node&&!near&&!person&&!bench&&!w.performing?hint:'');
    }
  }
  tick(dt:number) {
    const g=this.g,inp=g.input,w=this.walker,opts=g.settings.data;
    this.elapsed+=dt;
    const modal=g.ui.modalOpen;
    if(modal)w.stowBinoculars();
    this.root.hidden=modal||this.hidden;
    if(this.wasModal&&!modal){
      this.hearth.reload();this.refresh();
      this.frameTable();
      if(this.page==='stitches')this.fitting.stitches.reload();
      if(this.page==='armory')this.fitting.refreshSkins();
      if(['board','market','hearth','companion','archive','projects','lodge','tailor','armory','barracks','motor','mechs','bench','stitches','rumour'].includes(this.page)){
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
      const active=this.practice.active||driving||fishing;
      if(!active){
        if(inp.btnPressed[2]&&!this.keep.active){
          this.arriving=false;
          w.toggleBinoculars(!opts.toggleAim);
        }
        if(w.binoculars==='held'&&!inp.buttons[2])w.toggleBinoculars();
        if(w.binoculars&&inp.wheel)w.changeZoom(inp.wheel);
      }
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
      const beer=$('beer');
      beer.hidden=!w.tipsy||active;
      if(!beer.hidden){
        beer.classList.toggle('still',opts.reducedMotion||!opts.motionIntensity);
        text(beer.querySelector('span')!,`Hic! · ${w.tipsy}s · Water${g.touch||inp.padActive?'':' ('+keyName(opts.binds.KeyR??'KeyR')+')'}`);
      }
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
        if(w.looking){
          text($('power'),w.opticZoom+'×');
          if(!g.touch){
            text($('zoom-key'),inp.padActive?'X':keyName(opts.binds.KeyR??'KeyR'));
            text($('lower-key'),inp.padActive?'RB':keyName(opts.binds.KeyF??'KeyF'));
          }
        }else this.navigation();
      }
      // Let the first fly-in finish. Never interrupt a player who has already started exploring.
      if(x||z||lx||ly||inp.active)this.arriving=false;
      if(this.arriving&&!w.intro)this.open('command');
    }
    $('hud').classList.toggle('binoculars',w.usingBinoculars);
    const glass=$('glass');
    if(glass.hidden===w.looking)glass.hidden=!w.looking;
    if(this.toastTime>0){
      if($('status').textContent===orbitHint && w.actor.emoteName!=='sit' && w.actor.emoteName!=='dance')this.toastTime=0;
      if((this.toastTime-=dt)<=0)text($('status'),'');
    }
    this.alpine.tick(dt);
    this.keep.tick(modal||this.page?0:dt);
    this.residence.tick(modal?0:dt);
    this.offDuty.tick(modal?0:dt);
    this.foundry.tick(dt);
    this.resources.tick(dt);
    this.tables.tick(dt);
    if(this.page==='bench'&&!modal)this.crafting.tick(dt);
    this.homecoming.tick(dt);
    this.post.tick(dt,this.g.settings.data.reducedMotion,w);
    if(!opts.reducedMotion)this.works.tick(dt);
    const start=performance.now();
    this.campCelebrations.tick(dt,this.roaming?w:undefined);
    this.residents.tick(dt,w,this.campCelebrations);
    this.visitors.tick(dt,w,this.campCelebrations);
    if(!this.interior)this.crowdBatch?.sync();
    this.residents.frame(w,this.page==='talk');
    const table=this.page==='command';
    this.tags.tick(w,this.tracking,!this.keep.active&&!this.root.hidden&&!w.usingBinoculars&&this.canBrowse&&(inp.exploring||table),table?this.tableEdge:0);
    this.npcMs=performance.now()-start;
  }
  dispose() {
    this.keep.dispose();
    this.quay?.dispose();
    this.post.dispose();
    this.arena?.dispose();
    this.residence.dispose();
    this.buildings.close();
    this.offDuty.dispose();
    this.crafting.close();
    this.tables.dispose();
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
    this.crowdBatch?.dispose();
    this.crowd.removeFromParent();
    this.visitors.dispose();
    this.residents.dispose();
    this.root.remove();
  }
}
