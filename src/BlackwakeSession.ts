import { sight, reaction } from './ui/Reticle';
import { campLoadout } from './warcamp/CampLoadout';
import { WEAPONS } from './config';
import type { Game } from './Game';
import { keyName } from './core/Bindings';
import type { Hearth } from './core/Hearth';
import type { Look } from './core/Career';
import { clamp } from './core/math';
import { BlackwakeBook, advanceWake, type Expedition, type Order, type WakeEvent, type WakeScene } from './core/BlackwakeSave';
import { applySupply, checkSupply } from './loot/Effects';
import { readProfile, transact, withLockerLock } from './loot/Store';
import { DungeonPlayer } from './player/DungeonPlayer';
import { deliverWakeLoot, resolveWakeBuild, wakeSummary } from './loot/BlackwakeLoot';
import { wakeKit, wakeKitAction } from './ui/BlackwakeKit';
import { fieldOrder, trails } from './core/TideAtlas';
import { fortMap, regionalAtlas } from './ui/BlackwakeAtlas';
import { returnTide } from './sim/ExpeditionHazards';
import { BlackwakeRun, type WakeInput } from './sim/Blackwake';
import { BlackwakePlay } from './render/BlackwakePlay';
import { BlackwakeFilm } from './ui/BlackwakeFilm';
import './ui/blackwake.css';

const titles={wake:'The fourth knock',gate:'Coffin ships',truth:'The dead watch',choice:'One tide',dawn:'Roll call'};
const places=['Coast & canal','Gatehouse','Works & chapel','Spire & well','East Bridge'];
const orders={evacuate:['Withdraw the company','Bring the survivors home. Flood the sea road behind them and lose the route for relief ships. East Bridge becomes a field hospital.'],
  hold:['Hold Blackwake','Keep the sea road open. The survivors stay on duty with reinforcements from your camp. East Bridge becomes a coastal garrison.']};
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const b=(id:string,label:string,css='')=>`<button type="button" class="${css}" data-wake="${id}">${label}</button>`;
const main=(id:string,label:string)=>b(id,label,'bw-main');
const links=(...buttons:string[])=>'<div class="bw-links">'+buttons.join('')+'</div>';
const camp=b('exit','Back to camp');
const atlas=b('atlas','Frontier trails'),kit=b('kit','Training & gear');
type Mode='pack'|'kit'|'map'|'atlas'|'book'|'film'|'brief'|'play'|'pause'|'dead'|'chest'|'order'|'confirm'|'error'|'complete';
type Destination=1|2|'locker';

/** A chapter freezes its Captain and prior leads at departure. Rehearsals
 * use an independent expedition and have no path to the locker writer. */
export class BlackwakeSession{
  readonly root=document.createElement('section');
  private book=new BlackwakeBook();
  private practice?:Expedition;
  private film?:BlackwakeFilm;
  private mode:Mode='book';
  private play?:BlackwakePlay;
  private run?:BlackwakeRun;
  private field?:DungeonPlayer;
  get canDive(){return this.mode==='play'&&!!this.field?.pc.canDive}
  private releaseField(){
    this.field?.dispose();this.field=undefined;
  }
  private detachControls(){
    const {touch,ui}=this.g;
    touch?.setExpedition(undefined);
    ui.expeditionAbilities();
    if(ui.radialOpen)ui.setRadial(false);
    if(this.field)this.field.pc.lookFrozen=false;
  }
  private draft?:Order;
  private retry?:()=>void;
  private difficulty:Expedition['difficulty']='normal';
  private assist=false;
  private kitBrief=false;
  private selected=6;
  private yaw=0;
  private pitch=0;
  private ads=false;
  private aiming=false;
  private sprint=false;
  private crouch=false;
  private right=true;
  private lookTouch?:{id:number,x:number,y:number};
  private get view(){
    const s=this.g.settings.data;
    const pc=this.mode==='play'||this.mode==='pause'?this.field?.pc:undefined;
    return {pc,settings:this.g.settings,yaw:this.yaw,pitch:this.pitch,third:s.thirdPerson,right:this.right,ads:this.ads,fov:s.fov,menu:this.mode!=='play'&&this.mode!=='pause'};
  }
  private pads=new Map<number,string>();
  private stick={x:0,z:0};
  private pending=new Set<string>();
  private hud:Record<string,HTMLElement>={};
  private controller=new AbortController();
  private ambience:Game['audio']['ambience'];
  private reduced:boolean;
  private get record(){return this.practice??this.book.current}
  get score(){return this.film?.score??(this.mode==='play'?'active':'atlas')}

  constructor(private g:Game,private hearth:Hearth,private outfit:Look,private leave:(visit:boolean,destination?:Destination)=>void){
    const r=this.root,signal=this.controller.signal;
    this.ambience=g.audio.ambience;
    g.audio.ambience='harbour';
    this.reduced=g.settings.data.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.id='gull-quay';r.className='blackwake';r.dataset.chapter='blackwake';r.tabIndex=-1;
    r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-label','Blackwake');
    document.body.append(r);
    r.addEventListener('click',e=>{
      const el=(e.target as Element).closest<HTMLElement>('[data-wake]');
      if(el?.isConnected&&el.dataset.wake){g.audio.uiClick();this.action(el.dataset.wake)}
    });
    r.addEventListener('keydown',e=>{
      if(this.film&&(['ArrowLeft','ArrowRight'].includes(e.code)||document.activeElement===r&&['Enter','Space'].includes(e.code))){
        e.preventDefault();e.stopPropagation();if(!e.repeat)this.film.key(e.code);
      }
    });
    r.addEventListener('pointerdown',e=>{
      const el=(e.target as Element).closest<HTMLElement>('[data-pad]');
      if(!el?.dataset.pad){
        if(!this.field&&this.mode==='play'&&e.pointerType==='touch'&&!(e.target as Element).closest('button')&&!this.lookTouch){
          this.lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY};
          r.setPointerCapture(e.pointerId);
        }
        return;
      }
      e.preventDefault();el.setPointerCapture(e.pointerId);
      this.pads.set(e.pointerId,el.dataset.pad);
      this.pending.add(el.dataset.pad);el.classList.add('held');
      if(el.dataset.pad==='stick')this.steer(e);
      if(el.dataset.pad==='fire'&&!this.lookTouch)this.lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    r.addEventListener('pointermove',e=>{
      if(this.pads.get(e.pointerId)==='stick')this.steer(e);
      const p=this.lookTouch;
      if(p&&p.id===e.pointerId){
        const k=g.settings.data.touchSens*1.7;
        g.input.mouseDX+=(e.clientX-p.x)*k;g.input.mouseDY+=(e.clientY-p.y)*k;
        p.x=e.clientX;p.y=e.clientY;
      }
    });
    r.addEventListener('lostpointercapture',e=>{
      if(this.lookTouch?.id===e.pointerId)this.lookTouch=undefined;
      if(this.pads.get(e.pointerId)==='stick')this.center();
      this.pads.delete(e.pointerId);(e.target as Element).classList.remove('held');
    });
    window.addEventListener('blur',()=>this.pause(),{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()},{signal});
    this.menu();
  }
  private steer(e:PointerEvent){
    const h=this.hud,rect=h.stick.getBoundingClientRect(),r=rect.width/2;
    const x=e.clientX-rect.left-r,z=e.clientY-rect.top-r,len=Math.max(Math.hypot(x,z),r*.72);
    this.stick={x:x/len,z:z/len};
    h.knob.style.transform=`translate(${this.stick.x*r*.6}px,${this.stick.z*r*.6}px)`;
  }
  private center(){this.stick={x:0,z:0};if(this.hud.knob)this.hud.knob.style.transform=''}
  private show(mode:Mode,html=''){
    const r=this.root;
    if(this.mode==='play'&&this.field)this.detachControls();
    r.dataset.mode=this.mode=mode;
    this.pads.clear();this.pending.clear();this.center();this.hud={};
    this.lookTouch=undefined;this.ads=this.aiming=this.sprint=false;
    if(mode!=='play')this.g.input.unlock();
    this.g.input.exploring=mode==='play'&&!this.field;this.g.input.endFrame();
    r.classList.toggle('bw-touch',!!this.g.touch);
    r.innerHTML=html;
    r.focus({preventScroll:true});
    r.querySelector<HTMLElement>('.bw-main,[data-default]')?.focus({preventScroll:true});
  }
  private page(mode:Mode,kicker:string,title:string,content:string){
    this.show(mode,`<div class="bw-shade"><article class="bw-sheet">
      <small>${this.practice?'Practice  /  ':''}${kicker}</small><h1>${title}</h1>${content}</article></div>`);
  }
  private fail(message:string,retry?:()=>void){
    this.retry=retry;
    this.page('error','Expedition records','Save interrupted','<p role="alert">'+esc(message)+'</p>'+
      links(retry?main('retry','Retry save'):'',b('reload','Reload checkpoint'),camp));
  }
  private create():Expedition{
    const q=this.hearth.quay;
    return {version:1,cls:this.g.choice.cls,look:{...this.outfit},route:q.stage==='complete'?q.route:undefined,
      first:q.bank?.stage==='complete'?q.bank.first:undefined,stage:'wake',difficulty:this.difficulty,
      checkpoint:{room:0,secret:false,clues:0,shortcut:false}};
  }
  private prepare(){
    this.releaseField();
    const d=this.record??this.create();
    this.run=new BlackwakeRun({cls:d.cls,primary:campLoadout(d.cls)[0],medic:d.cls==='medic',first:d.first,route:d.route,difficulty:d.difficulty,
      cycle:d.cycle,post:d.cycle?this.book.record?.ending:undefined,build:resolveWakeBuild(readProfile(),true),assist:this.assist},d.checkpoint);
    this.resetLook();
    this.play??=new BlackwakePlay(d.cls,d.look,this.reduced);
  }
  private side(){
    const q=this.hearth.quay;
    return `<footer><span>Side stories</span>${b('first','Last Boat at Six')}${q.stage==='complete'?b('second','The Unlit Bank'):''}</footer>`;
  }
  private menu(){
    if(this.practice){this.practice=undefined;this.play?.dispose();this.play=undefined}
    if(this.book.warning){this.fail(this.book.warning);return}
    this.prepare();
    const d=this.record;
    if(d?.stage==='complete'){this.complete();return}
    const lead=d??this.create(),room=d?.checkpoint.room??0;
    const entry=lead.route==='alongside'?'Pilot · Smugglers’ Landing':lead.route==='beacon'?'Signal leader · Signal Steps':'South Mole';
    this.page('book','Shattered Coast &nbsp; / &nbsp; Regional campaign','Blackwake',
      `<h3>The Drowned Company</h3>
      <p>A funeral ship has run aground under a flag of truce. Someone inside the last coffin is knocking.</p>
      <div class="bw-path">${places.slice(0,4).map((label,i)=>`<span class="${i<room?'done':i===room?'now':''}"><i>${i<room?'✓':i+1}</i>${label}</span>`).join('')}</div>
      <div class="bw-tag">${d?(d.cycle?'Return '+d.cycle:'Checkpoint')+' · '+this.run!.location+' &nbsp; / &nbsp; '+d.difficulty:entry+' &nbsp; / &nbsp; '+this.run!.companion+' on duty'}</div>
      ${!d&&lead.first?'<p class="bw-byline">'+(lead.first==='baker'?'Mara knows a way across the cargo bridge.':'Penn left medical supplies in the east ward.')+'</p>':''}
      <div class="bw-relic"><b>Dead Reckoning</b> Exotic armour &amp; blueprint · ${wakeSummary()}</div>`+
      links(main('start',d?'Resume expedition':'Begin expedition'),d?'':b('level','Difficulty · '+this.difficulty),kit,atlas,camp)+this.side());
  }
  private save(event:WakeEvent,after=()=>this.resume()){
    if(this.practice){
      const next=advanceWake(this.practice,event);
      if(!next)throw Error('Invalid practice checkpoint');
      this.practice=next;
    }else if(!this.book.apply(event)){
      this.fail(this.book.warning||'The expedition has changed.',()=>this.save(event,after));return;
    }
    after();
  }
  private begin(){
    if(!this.record&&!this.book.begin(this.create())){this.fail(this.book.warning,()=>this.begin());return}
    this.resume();
  }
  private resume(){
    const d=this.record!;
    if(!this.practice){
      const reward=deliverWakeLoot(d);
      if(!reward.ok){this.fail('Locker pending. '+reward.error,()=>this.resume());return}
      if(reward.drops.length){
        this.g.audio.kingdom();
        this.page('chest','Blackwake  /  Checkpoint saved','Spoils of the watch',
          reward.drops.map(s=>'<p>'+esc(s)+'</p>').join('')+links(main('start','Continue'),camp));return;
      }
    }
    switch(d.stage){
      case 'claim':
        if(!this.book.settle()){this.fail(this.book.warning||'Return pending.',()=>this.resume());return}
        this.play?.dispose();this.play=undefined;this.menu();break;
      case 'fight':this.brief();break;
      case 'order':this.order();break;
      case 'complete':this.complete();break;
      default:this.scene(d.stage);
    }
  }
  private scene(scene:WakeScene,replay=false){
    const d=this.record!;
    this.show('film');
    this.film=new BlackwakeFilm(this.g,this.root,{scene,cls:d.cls,look:d.look,route:d.route,first:d.first,
      ending:d.ending,secret:d.checkpoint.secret},done=>{
      this.film?.dispose();this.film=undefined;
      if(!done||replay)this.menu();
      else this.save({type:'film',scene});
    });
  }
  private controls(){
    const label=(code:string)=>keyName(this.g.settings.data.binds[code]??code);
    if(this.run?.assisted)return 'Guided Story · Hold Fire to follow the route. Use opens doors. Pulse heals the squad.';
    if(this.g.touch)return 'Use your match controls. Tap a weapon to switch, hold Orders for the squad wheel and tap Use at doors or the skiff.';
    if(this.g.input.padActive)return 'RT fire · LT aim · X reload · LB frag · RB revive · Y use · Hold D-pad up for orders · View map';
    return ['Mouse aim & fire','1–6 or wheel for kit',label('KeyR')+' reload',label('KeyG')+' frag',label('KeyT')+' smoke',
      label('KeyK')+' bandage',label('KeyF')+' revive',label('KeyE')+' use',label('KeyQ')+' orders',
      ['Minus','Equal','Slash'].map(label).join(' ')+' powers',label('KeyV')+' view',label('Backspace')+' pack',label('KeyM')+' map'].join(' · ');
  }
  private brief(){
    const r=this.run!;
    this.page('brief','Blackwake  /  '+r.location,r.objective,
      '<p>'+r.detail+' '+r.hint+'</p>'+
      (r.tideCard?'<div class="bw-tag">'+r.tideCard.name+' · '+r.tideCard.hint+'</div>':'')+
      '<div class="bw-tag">'+this.controls()+'</div>'+
      '<p>Your match kit travels with you. Cast a power to trigger Tide Pulse when ready. Break guards with melee, grenades or a crest hit. Assist slows attacks and adds guided play on Story.</p>'+
      links(main('go',r.zone==='coast'?'Go ashore':'Enter the room'),b('assist','Play with assist'),this.practice?'':kit,camp));
  }
  private order(){
    this.draft=undefined;
    this.page('order','Blackwake  /  Standing order','One tide left',
      (['evacuate','hold'] as Order[]).map((o,i)=>`<button ${i?'':'data-default'} data-wake="${o}" class="bw-order">
        <b>${orders[o][0]}</b>${orders[o][1]}</button>`).join('')+
      '<p>'+(this.practice?'These orders stay in practice.':'Review your order before signing. The decision is permanent on this save.')+'</p>'+links(camp));
  }
  private complete(note=''){
    if(this.practice){this.menu();return}
    const d=this.record!,away=d.ending==='evacuate';
    const tide=returnTide((d.returning?.cycle??0)+1,this.difficulty);
    const p=readProfile(),item=p.items.find(i=>i.named==='blackwake'&&!i.stash&&!i.junk);
    this.page('complete','Blackwake  /  Campaign complete',away?'The homecoming':'The long watch',
      '<p>'+(away?'The company came home. A field hospital stands at East Bridge. The sea road is lost.':
        'Relief ships are moving. Your company holds Blackwake. East Bridge is now a garrison.')+
      (d.checkpoint.secret?' The families have the roll of names.':' The list of missing names is still buried in the fort.')+'</p>'+
      '<div class="bw-relic"><b>Dead Reckoning</b> +8% beast damage · +5% cooldown reduction</div>'+
      '<div class="bw-tag" role="status">'+esc(note||(item&&p.equipped.chest===item.id?'Armour equipped':'Pattern recovered · Field locker'))+'</div>'+
      links(main('visit','Visit East Bridge'),item&&p.equipped.chest!==item.id?b('equip','Equip armour'):'',b('locker','Locker'),camp)+
      '<footer><span>Films</span>'+Object.entries(titles).map(([k,v])=>b('watch-'+k,v)).join('')+'</footer>'+
      '<p class="bw-byline">'+wakeSummary()+' · '+(away?'Hospital · Companion +20 health':'Garrison · One extra reserve magazine')+'</p>'+
      '<p class="bw-byline">Return for new rewards. Your order stands. '+(tide?tide.name+' · '+tide.hint:'')+'</p>'+
      links(main('return','Return to the fort'),b('level','Difficulty · '+this.difficulty),kit,atlas,b('practice','Practice'))+this.side());
  }
  openAtlas(){
    if(this.book.warning)return;
    this.page('atlas','Warcamp  /  Wild Frontiers','Frontier trails',regionalAtlas(this.selected,this.book.record?.ending)+
      links(main('deploy','Deploy · '+trails[this.selected].name),b('world-map','World map'),b('threat','Difficulty · '+this.difficulty),b('menu','Blackwake'),camp));
  }
  private train(id:string){
    if(this.mode!=='kit')this.kitBrief=this.mode==='brief';
    this.page('kit','Field locker  /  Blackwake','Tidewater',wakeKit(wakeKitAction(id)));
  }
  private closeKit(){
    if(this.kitBrief){this.prepare();this.brief()}else this.menu();
  }
  private level(){
    this.difficulty=this.difficulty==='normal'?'veteran':this.difficulty==='veteran'?'story':'normal';
  }
  private action(id:string){
    if(id==='world-map'){this.g.worldMap.open();return}
    if(id==='pack'||id.startsWith('pack-')){this.pack(id);return}
    if(id==='kit'||id.startsWith('kit:')){this.train(id);return}
    if(id.startsWith('region-')){
      const n=Number(id.slice(7));
      if(trails[n]){this.selected=n;this.openAtlas()}
      return;
    }
    if(id.startsWith('watch-')){this.scene(id.slice(6) as WakeScene,true);return}
    switch(id){
      case 'reload':this.book.reload();this.play?.dispose();this.play=undefined;this.menu();break;
      case 'retry':this.retry?.();break;
      case 'first':this.leave(false,1);break;
      case 'second':this.leave(false,2);break;
      case 'locker':this.leave(false,'locker');break;
      case 'exit':case 'visit':this.leave(id==='visit');break;
      case 'menu':this.menu();break;
      case 'start':this.begin();break;
      case 'return':
        if(!this.book.returnToFort(this.create())){this.fail(this.book.warning||'Reload the last expedition.');return}
        this.play?.dispose();this.play=undefined;this.prepare();this.resume();break;
      case 'kit-back':this.closeKit();break;
      case 'atlas':this.openAtlas();break;
      case 'deploy':{
        const order=fieldOrder(trails[this.selected],this.difficulty);
        this.leave(false);this.g.startFrontier(order);break;
      }
      case 'threat':this.level();this.openAtlas();break;
      case 'map':this.openMap();break;
      case 'level':this.level();this.menu();
        this.root.querySelector<HTMLElement>('[data-wake=level]')?.focus();break;
      case 'practice':
        this.practice=this.create();this.play?.dispose();this.play=undefined;this.prepare();
        this.page('brief','Practice  /  No rewards or save changes','The Drowned Company',
          '<p>Play the whole expedition with your current gear. Try either order. Your signed decision stays in force.</p>'+
          links(main('start','Start practice'),b('menu','Cancel')));break;
      case 'go':case 'assist':
        this.run!.options.assist=this.assist=id==='assist';this.handsOn();break;
      case 'help':this.run!.options.assist=this.assist=!this.assist;this.handsOn();break;
      case 'view':this.toggleView();break;
      case 'pause':this.pause();break;
      case 'resume':this.handsOn();break;
      case 'restart':this.releaseField();this.run!.restart();this.resetLook();this.handsOn();break;
      case 'order':this.order();break;
      case 'evacuate':case 'hold':
        this.draft=id;
        this.page('confirm','East Bridge  /  Final order',orders[id][0],
          '<p>'+orders[id][1]+'</p><p>'+(this.practice?'Practice only.':'Once you sign, the camp changes permanently. This cannot be reversed in a replay.')+'</p>'+
          links(main('order','Review both orders'),b('sign',this.practice?'See this ending':'Sign permanent order','bw-sign')));break;
      case 'sign':if(this.mode==='confirm'&&this.draft)this.save({type:'sign',order:this.draft});break;
      case 'equip':{
        const p=readProfile(),item=p.items.find(i=>i.named==='blackwake'&&!i.stash&&!i.junk);
        this.complete(item?transact({type:'equip',id:item.id},p.revision).message:'Check your locker.');break;
      }
    }
  }
  key(code:string){
    const pad=this.g.input.padActive;
    if(this.film){
      if(code!=='Enter'||pad)this.film.key(pad&&code==='KeyC'?'Escape':pad&&code==='KeyE'?'Enter':code);
      return;
    }
    if(this.mode==='pack'){
      if(['Escape','Backspace'].includes(code)||pad&&code==='KeyC'){this.handsOn();return}
      if(code==='KeyV'||code==='BracketRight'){this.pack(code==='KeyV'?'pack-camera':'pack-shoulder');return}
    }
    if(code==='Backspace'&&this.field&&this.mode==='play'){this.pack();return}
    if(code==='KeyM'&&(this.mode==='play'||this.mode==='map')){
      if(this.mode==='map')this.handsOn();else this.openMap();
      return;
    }
    if(code==='Escape'||pad&&code==='KeyC'&&this.mode!=='play'){
      if(this.mode==='play')this.pause();
      else if(this.mode==='pause'||this.mode==='map')this.handsOn();
      else if(this.mode==='kit')this.closeKit();
      else if(this.mode==='confirm')this.order();
      else if(['book','complete','error'].includes(this.mode))this.leave(false);
      else this.menu();
      return;
    }
    if(this.mode==='play'){
      if(this.field)return;
      if(code==='KeyV')this.toggleView();
      if(code==='BracketRight')this.right=!this.right;
      if(code==='KeyC')this.crouch=!this.crouch;
      return;
    }
    if(!pad)return;
    const list=Array.from(this.root.querySelectorAll<HTMLButtonElement>('button'));
    const i=list.findIndex(el=>el===document.activeElement);
    if(code==='Space'||code==='KeyE')list[i]?.click();
    else if(['KeyW','KeyA','KeyS','KeyD'].includes(code))
      list[(i+list.length+(['KeyW','KeyA'].includes(code)?-1:1))%list.length]?.focus();
  }
  private toggleView(){
    const s=this.g.settings;
    if(this.field)this.field.pc.setPerspective(!s.data.thirdPerson);
    else s.set('thirdPerson',!s.data.thirdPerson);
  }
  captureLost(){this.pause()}
  private resetLook(){
    const r=this.run!;
    this.yaw=r.hero.z<0?Math.PI:0;this.pitch=r.zone==='spire'&&r.hero.z>0?.08:0;
    this.crouch=this.ads=this.sprint=false;
  }
  private pack(id='pack',note=''){
    const field=this.field;
    if(!field||!['play','pause','pack'].includes(this.mode))return;
    const {pc,match:m,run:r}=field,p=m.player,bag=readProfile();
    if(this.mode!=='pack')this.g.audio.pack();
    if(id==='pack-camera')this.toggleView();
    if(id==='pack-shoulder'){pc.setPerspective(true);pc.shoulder*=-1}
    if(id.startsWith('pack-slot-')){
      if(pc.equipFromPack(Number(id.slice(10)))){this.handsOn();return}
      note='Finish the movement before changing equipment.';
    }
    if((id==='pack-medical'||id==='pack-ammo')&&!this.practice&&this.mode==='pack'){
      const kind=id==='pack-medical'?'medical':'ammo';
      const button=this.root.querySelector<HTMLButtonElement>('[data-wake="'+id+'"]');
      if(!button||button.disabled)return;
      button.disabled=true;
      void withLockerLock(()=>{
        if(!button.isConnected||this.field!==field||this.mode!=='pack')return;
        const full=kind==='ammo'&&!p.slots.some((slot,i)=>slot.def.kind==='gun'&&slot.reserve<(i?slot.def.reserve:field.primaryLimit));
        const reason=full?'Reserves full':checkSupply(m,kind);
        if(reason){this.pack('pack',reason);return}
        const result=transact({type:'use',supply:kind},bag.revision);
        if(result.ok&&applySupply(m,kind)){field.syncPack();this.g.audio.resupply()}
        this.pack('pack',result.message);
      });
      return;
    }
    const loadout=p.slots.map((sl,i)=>b('pack-slot-'+i,(i===p.cur?'✓ ':'')+(i+1)+' · '+esc(sl.def.name)+
      (sl.def.kind==='gun'?' '+sl.ammo+'/'+sl.reserve:'')));
    const stats=r.allyStats;
    this.page('pack',r.location+'  /  Paused','Field pack',
      '<div class="bw-tag">'+esc(note||'Select an item to equip it and return to the fight.')+'</div>'+
      links(...loadout)+
      '<p>Health '+Math.ceil(r.hero.hp)+' / '+r.hero.max+' · Bandages '+p.bandages+' · Frags '+p.grenades+' · Smoke '+p.smokes+'</p>'+
      (this.practice?'<p>Workshop supplies stay in your locker during practice.</p>':
        links(b('pack-medical','Use dressing ×'+bag.supplies.medical),b('pack-ammo','Use ammo ×'+bag.supplies.ammo)))+
      '<p>'+r.companion+' · '+stats.hits+' hits · '+stats.kills+' kills · '+Math.round(stats.damage)+' damage · '+Math.round(stats.healing)+' healing this room</p>'+
      links(main('resume','Resume'),b('pack-camera',pc.thirdPerson?'First person':'Third person'),b('pack-shoulder','Swap shoulder')));
  }
  private openMap(){
    if(this.mode!=='play'&&this.mode!=='pause')return;
    const r=this.run!;
    this.page('map','Fort plan  /  Paused',r.location,fortMap(r,this.yaw)+links(main('resume','Resume'),b('menu','Expedition menu')));
  }
  private pause(){
    if(this.mode!=='play')return;
    this.page('pause',this.run!.location+'  /  Paused',this.run!.objective,
      '<p>'+this.controls()+'</p><p>'+this.run!.hint+'</p>'+
      links(main('resume','Resume'),b('map','Map'),this.field?b('pack','Field pack'):'',b('restart','Restart room'),b('view','Switch view'),b('help',this.assist?'Disable assist':'Enable assist'),b('menu','Expedition menu'),camp));
  }
  private handsOn(){
    const r=this.run!;
    const g=this.g;
    if(r.assisted)this.releaseField();
    else if(!this.field){
      const {camera}=this.play!;
      this.field=new DungeonPlayer(r,g.input,g.settings,camera,readProfile());
      g.bindAudio(this.field.match,camera.position);
    }
    const pad=(id:string,label:string)=>`<button data-pad="${id}" aria-label="${label}">${label}</button>`;
    this.show('play',`<div class="bw-field ${this.field?'bw-infantry':''}">
      <div class="bw-scope" data-ref="scope" hidden></div>
      <section class="bw-goal"><small>${this.practice?'Practice · ':''}<span data-ref="place"></span>${this.assist?' · Assist':''}</small>
      <strong data-ref="title"></strong><div data-ref="detail"></div>
        <span class="bw-alarm" data-ref="alarm"></span></section>
      <section data-ref="boss" class="bw-boss" hidden><strong data-ref="name"></strong><i><em data-ref="bossbar"></em></i></section>
      <div class="bw-corner">${b('map',this.g.touch?'Map':'M · Map')+b('pause',this.g.touch?'Ⅱ':'Esc · Pause')}</div>
      <div data-ref="marker" class="bw-mark" hidden>◇</div>
      <div data-ref="reticle" class="bw-reticle"></div><div data-ref="impact" class="bw-reticle"></div>
      <output data-ref="context"></output>
      <aside data-ref="event" role="status"></aside>
      <section class="bw-health"><div class="bw-stamina"><em data-ref="stamina"></em></div><b data-ref="health"></b><i><em data-ref="hp"></em></i><i><em data-ref="shield"></em></i>
        <span data-ref="companion"></span><i><em data-ref="ally"></em></i></section>
      <section class="bw-mag"><strong data-ref="ammo"></strong><span data-ref="item"></span><div data-ref="ability"></div></section>
      <div class="bw-keys" data-ref="keys"></div>
      ${this.field?'':`<div class="bw-mobile">
        <div data-pad="stick" data-ref="stick"><i data-ref="knob"></i></div>
        ${pad('melee','Strike')+pad('ads','Aim')+pad('fire','Fire')+pad('skill','Pulse')+pad('jump','Jump')+pad('reload','Reload')+pad('use','Use')+pad('roll','Roll')}
        ${b('view','View')}
      </div>`}</div>`);
    for(const el of this.root.querySelectorAll<HTMLElement>('[data-ref]'))this.hud[el.dataset.ref!]=el;
    if(this.field||!g.touch&&!g.input.padActive)g.input.lock();
    if(this.field)g.touch?.setExpedition(this.field.pc,()=>this.pause());
    this.updateHud();
  }
  private updateHud(){
    const h=this.hud,r=this.run!,boss=r.boss;
    const meter=(e:HTMLElement,n:number,max:number)=>e.style.transform='scaleX('+clamp(n/max,0,1)+')';
    h.place.textContent=r.location+' · '+r.options.difficulty;
    h.title.textContent=r.objective;h.detail.textContent=r.detail;
    h.boss.hidden=!boss;
    if(boss){
      h.name.textContent=boss.name+'  /  '+(boss.armor?boss.armor+' plates':'Phase '+boss.phase);
      meter(h.bossbar,boss.hp,boss.max);
    }
    const gearShield=this.field?.match.loot?.shield??0;
    h.health.textContent=(this.g.touch?'HP ':'Captain   ')+Math.ceil(r.hero.hp)+'  ◆ '+Math.ceil(r.shield+gearShield);
    meter(h.shield,r.shield+gearShield,r.shieldMax+Math.max(gearShield,this.field?.match.loot?.base.shield??0));
    h.companion.textContent=r.companion+' · '+r.allyStatus;
    meter(h.hp,r.hero.hp,r.hero.max);meter(h.ally,r.ally.hp,r.ally.max);
    const signal=r.signalTime;
    h.alarm.textContent=signal?'Enemy reinforcements · '+signal+'s':'';
    h.event.textContent=signal&&(!r.message||r.allyShotId<3)?'Seize a record or stop both sentries to cut the signal.':r.message||r.hint;
    const pc=this.field?.pc,p=pc?.m.player;
    h.scope.hidden=!pc?.scoped;
    if(pc&&p){
      this.g.ui.expeditionAbilities(pc,this.root);
      const treatment=pc.treatProg||pc.reviveTarget?.reviveProg||0;
      const prompt=pc.prompt.replace(/\[([A-Z])\]/g,(_,k:string)=>this.g.touch?'':'['+keyName(this.g.settings.data.binds['Key'+k]??'Key'+k)+']');
      h.context.textContent=prompt+(treatment?' '+Math.round(100*treatment)+'%':'');
      meter(h.stamina,p.stamina,1);
      const slot=p.slot,gun=slot.def.kind==='gun';
      h.ammo.textContent=p.holstered?'Holstered':p.reloadT>0?'Reloading':gun?slot.ammo+' / '+(r.options.difficulty==='story'&&p.cur===0?'∞':slot.reserve):slot.def.name;
      h.item.textContent=gun?slot.def.name+' · '+p.fireMode:'';
      h.ability.textContent='Frag '+p.grenades+' · Smoke '+p.smokes+' · Aid '+p.bandages+(this.g.touch?'':' · Pulse '+(r.skillCd>0?Math.ceil(r.skillCd)+'s':'ready'));
    }else{
      h.context.textContent=r.prompt?(this.g.touch?'Use':this.g.input.padActive?'Y':keyName(this.g.settings.data.binds.KeyE??'KeyE'))+'  ·  '+r.prompt:'';
      h.keys.textContent=this.controls();
      h.ammo.textContent=r.reloadCd>0?'Reloading':r.ammo+' / ∞';
      h.item.textContent=WEAPONS[r.options.primary!]?.name??'';
      h.ability.textContent='Pulse '+(r.skillCd>0?Math.ceil(r.skillCd)+'s':'ready');
    }
    h.reticle.hidden=!!pc?.scoped||!!p?.holstered;
    sight(h.reticle,p?.slot.def.id??r.options.primary??'rifle',11,this.ads?1:0);
    reaction(h.impact,r.critical?'head':'hit',r.hitMarker>0?r.hitMarker+(r.critical?.1:.02):0,this.g.settings.data.reducedMotion);
    const mark=this.play!.marker(r);
    h.marker.hidden=!mark||!r.anchor&&(!!boss&&!r.captive&&!(r.zone==='vault'&&boss.armor)||!!r.prompt);
    if(mark){
      h.marker.style.left=clamp(mark.behind?100-mark.x:mark.x,5,95)+'%';
      h.marker.style.top=clamp(mark.behind?72:mark.y,20,72)+'%';
      h.marker.textContent=mark.behind?'↶':mark.x<0?'‹':mark.x>100?'›':'◇';
    }
  }
  private guided(dt:number){
    const r=this.run!,inp=this.g.input,g=this.g,s=g.settings.data,touch=Array.from(this.pads.values());
    const held=(pad:string,key='')=>touch.includes(pad)||this.pending.has(pad)||inp.down(key)||inp.hit(key);
    const aiming=inp.buttons[2]||held('ads');
    if(s.toggleAim){if(aiming&&!this.aiming)this.ads=!this.ads}
    else this.ads=aiming;
    this.aiming=aiming;
    const factor=.0021*s.sens/(this.ads?1.55:1);
    this.yaw-=inp.mouseDX*factor;
    this.pitch=clamp(this.pitch-inp.mouseDY*factor*(s.invertY?-1:1),-1.32,1.32);
    const axis=(pos:string,neg:string)=>Number(inp.down(pos))-Number(inp.down(neg));
    const right=axis('KeyD','KeyA')+this.stick.x,forward=axis('KeyW','KeyS')-this.stick.z;
    if(s.toggleSprint&&inp.hit('ShiftLeft'))this.sprint=!this.sprint;
    if(!s.toggleSprint)this.sprint=inp.down('ShiftLeft');
    if(forward<=0&&s.toggleSprint)this.sprint=false;
    const c=Math.cos(this.yaw),sin=Math.sin(this.yaw);
    const input:WakeInput={x:c*right-sin*forward,z:-sin*right-c*forward,
      attack:inp.buttons[0]||inp.btnPressed[0]||held('fire'),dodge:inp.hit('Backslash')||held('roll'),
      melee:held('melee','KeyG'),skill:held('skill','KeyF'),use:held('use','KeyE'),reload:held('reload','KeyR'),
      sprint:this.sprint||Math.hypot(this.stick.x,this.stick.z)>.96,
      jump:held('jump','Space'),crouch:this.crouch||inp.down('ControlLeft'),ads:this.ads,yaw:this.yaw,pitch:this.pitch,
      origin:this.play!.origin(r,this.view)};
    this.pending.clear();
    const {revision}=r;
    for(let t=dt;t>0;t-=1/90){
      r.step(Math.min(t,1/90),input);
      if(r.dead||r.revision!==revision)break;
    }
    if(this.assist&&r.options.difficulty==='story'){this.yaw=r.aimYaw;this.pitch=r.aimPitch}
  }
  private advance(dt:number){
    const r=this.run!,g=this.g,{input,ui}=g;
    const {revision,room,zone,shotId,allyShotId,skillCd,hero}=r,health=hero.hp;
    if(this.field){
      const {pc}=this.field;
      const wheel=input.active&&input.down('KeyQ');
      if(wheel){
        if(!ui.radialOpen)ui.setRadial(true);
        ui.radialMove(input.mouseDX,input.mouseDY);
      }else if(ui.radialOpen){
        const order=(['follow','attack','defend','hold','regroup','medic','ammo'] as const)[ui.setRadial(false)];
        if(order)r.giveOrder(order);
      }
      pc.lookFrozen=ui.radialOpen;
      const ear=this.play!.camera.position;
      g.audio.setListener(ear.x,ear.y,ear.z,pc.yaw);
      this.field.step(dt);
      this.yaw=pc.yaw;this.pitch=pc.pitch;this.ads=pc.ads>.5;
      g.touch?.update();
    }else this.guided(dt);
    if(!this.field){
      g.audio.setListener(hero.x,r.eyeHeight,hero.z,this.yaw);
      if(shotId!==r.shotId)g.audio.shot(WEAPONS[r.options.primary!]?.snd??0,hero.x,r.eyeHeight,hero.z,true);
    }
    if(allyShotId!==r.allyShotId)g.audio.shot(this.field?.crew.slot.def.snd??0,r.ally.x,r.ally.y+1.4,r.ally.z,false);
    if(skillCd<=0&&r.skillCd>0)g.audio.storyNote('call');
    if(!this.field&&hero.hp<health)g.audio.play('thud','sfx',.55,.72);
    if(r.revision!==revision){
      g.audio.storyNote('roll',r.room);
      const prior=this.record?.checkpoint.depths,value=r.snapshot(),next=value.depths;
      const treasure=!!next&&(next.boss&&!prior?.boss||next.prize&&!prior?.prize||next.trial&&!prior?.trial);
      this.save({type:'checkpoint',value},()=>{
        if(zone!==r.zone)this.resetLook();
        if(this.mode==='error'||room!==r.room||treasure&&!this.practice)this.resume();
      });
    }else if(r.dead){
      this.page('dead',r.location+'  /  Squad lost','Regroup',
        '<p>'+r.detail+' '+r.hint+'</p><p>Restart at the entrance. Recovered evidence and boss chests stay with you.</p>'+
        links(main('restart','Retry room'),b('menu','Expedition menu'),camp));
    }
  }
  frame(dt:number){
    if(document.hidden)return;
    if(this.film){this.film.frame(dt);return}
    dt=Math.min(.1,dt);
    if(this.mode==='play')this.advance(dt);
    if(this.mode==='film'||!this.play||!this.run)return;
    this.play.render(this.g.gr.renderer,this.run,this.mode==='pause'?0:dt,this.view);
    if(this.mode==='play')this.updateHud();
  }
  dispose(){
    if(this.mode==='play'&&this.field)this.detachControls();
    this.releaseField();
    this.controller.abort();this.film?.dispose();this.play?.dispose();this.pads.clear();
    this.g.audio.ambience=this.ambience;this.g.input.exploring=false;
    this.mode='book';this.g.input.unlock();this.root.remove();
  }
}
