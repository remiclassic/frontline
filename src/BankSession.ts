import type { Game } from './Game';
import type { Look } from './core/Career';
import { keyName } from './core/Bindings';
import { hearthKey, type Hearth } from './core/Hearth';
import { validQuay, type QuayData } from './core/Quay';
import { hunterLook } from './core/Hunts';
import { clamp } from './core/math';
import { nextBank, quayRole, type BankData, type BankEvent, type BankWorker, type QuayRoute } from './core/Quay';
import { BankPlay } from './render/BankPlay';
import { BankRun, workerName } from './sim/BankRun';
import { BankFilm, type BankOptions } from './ui/BankFilm';
import { placePilotLamp } from './warcamp/housing/HomeStore';
import './ui/bank.css';

type Scene=BankOptions['scene'];
type Mode='book'|'film'|'brief'|'play'|'pause'|'talk'|'notice'|'claim'|'complete'|'error';
type Hud={title:HTMLElement,detail:HTMLElement,hint:HTMLElement,mark:HTMLElement,bar:HTMLElement,
  dial:HTMLElement,hand:HTMLElement,distance:HTMLElement,guide:HTMLElement,action:HTMLElement,flash:HTMLElement};
const chapters:Record<Scene,string>={summons:'The call',passage:'The crossing',letters:'The lamp',home:'Two names'};
const places:Record<BankData['stage'],string>={
  crossing:'At the water’s edge',midway:'Halfway across',passage:'The landing',meet:'Meet the crew',
  letters:'The pilot lamp',notice:'Sign the crew book',home:'Back at East Bridge',complete:'The night crew',
};
const button=(id:string,name:string,c='')=>`<button type="button" data-bank="${id}" data-quest="${id}" class="${c}">${name}</button>`;
const primary=(id:string,name:string)=>button(id,name,'qq-main');
const link=(id:string,name:string)=>button(id,name,'qq-link');
const row=(...items:string[])=>`<div class="qq-actions">${items.join('')}</div>`;
const text=(words:string)=>`<p class="qq-sub">${words}</p>`;
const camp=button('leave','Back to camp');
const crest=`<svg class="bn-light" viewBox="0 0 52 60" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
  <circle cx="26" cy="8" r="6"/><path d="M21 14h10l10 9H11zM15 23l2 24h18l2-24M17 47h18l5 7H12zM23 23l1 24m5 0 1-24"/>
  <path d="M26 27c-12 15-1 18 1 16s7-4-1-16" fill="#ffdc86" stroke="none"/><path d="M1 33h8m34 0h8M3 23l6 3m34 0 6-3M3 43l6-3m34 0 6 3"/></svg>`;
const talk={
  baker:{
    by:'Mara · Night baker',
    line:'“I finish at seven. If I make the connection, Kit gets the heel of the loaf while it’s still warm. And I get to read her the last page.”',
    ask:'What are you reading?',
    reply:'“Same book every night. She knows the ending. She just wants me there to do the voices.”',
    name:'Mara · Bakery · 7 PM',
  },
  porter:{
    by:'Penn · Infirmary porter',
    line:'“I can go when the next porter gets in. Could be seven. Could be ten. My dad sits up at the window until he sees me turn the corner.”',
    ask:'What if you’re very late?',
    reply:'“He pretends he fell asleep there. Always has a second cup of tea in his hand, though.”',
    name:'Penn · Infirmary · After relief',
  },
};

/** Chapter two always takes its live role from the first signed notice.
 * Practice substitutes an ephemeral chapter after the real rewards are safe. */
export class BankSession {
  readonly root=document.createElement('section');
  private play:BankPlay;
  private film?:BankFilm;
  private mode:Mode='book';
  private run:BankRun;
  private practice?:{route:QuayRoute,bank?:BankData};
  private speaker?:BankWorker;
  private transfer?:QuayData;
  private hud?:Hud;
  private pads=new Map<number,string>();
  private controller=new AbortController();
  private reduced:boolean;
  private ambience:Game['audio']['ambience'];
  private assist=false;
  private flash=0;
  private wave=0;
  private disposed=false;
  private get q(){return this.hearth.quay}
  private get b(){return this.practice?this.practice.bank:this.q.bank}
  private get route(){return this.practice?.route??this.q.route??'alongside'}
  private get pilot(){return this.route==='alongside'}
  private get cape(){return this.pilot?'Tidekeeper':'Dawnfire'}
  private get role(){return quayRole(this.route)}
  get score(){return this.film?.score??(this.mode==='play'&&this.run.phase!=='meet'?'active':'atlas')}

  constructor(private g:Game,private hearth:Hearth,private outfit:Look,private leave:(visit:boolean,chapter?:1|2)=>void){
    this.ambience=g.audio.ambience;
    g.audio.ambience='harbour';
    this.reduced=g.settings.data.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.run=new BankRun(this.route);
    const saved=this.b?.stage==='complete'?undefined:this.b;
    this.play=new BankPlay(saved?.cls??g.choice.cls,saved?.look??outfit,this.reduced);
    const root=this.root,signal=this.controller.signal;
    root.id='gull-quay';root.className='bn';root.dataset.chapter='2';
    root.setAttribute('role','dialog');root.setAttribute('aria-label','The Unlit Bank');
    root.setAttribute('aria-modal','true');root.tabIndex=-1;document.body.append(root);
    root.addEventListener('click',e=>{
      const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-bank]');
      if(!b?.dataset.bank||!b.isConnected)return;
      g.audio.uiClick();this.action(b.dataset.bank);
    });
    root.addEventListener('pointerdown',e=>{
      const el=(e.target as HTMLElement).closest<HTMLElement>('[data-helm]');
      if(!el?.dataset.helm)return;
      e.preventDefault();el.setPointerCapture(e.pointerId);
      this.pads.set(e.pointerId,el.dataset.helm);el.classList.add('pressed');
    });
    root.addEventListener('lostpointercapture',e=>{
      this.pads.delete(e.pointerId);(e.target as HTMLElement).classList.remove('pressed');
    });
    root.addEventListener('keydown',e=>{
      if(this.film&&(['ArrowLeft','ArrowRight'].includes(e.code)||
        (document.activeElement===root&&['Enter','Space'].includes(e.code)))){
        e.preventDefault();e.stopPropagation();if(!e.repeat)this.film.key(e.code);
      }
    });
    window.addEventListener('blur',()=>this.pause(),{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()},{signal});
    this.book();
  }

  private show(mode:Mode,content=''){
    const root=this.root;
    this.mode=mode;this.pads.clear();this.hud=undefined;
    this.g.input.exploring=mode==='play';this.g.input.endFrame();
    root.dataset.mode=mode;
    if(this.q.route)root.dataset.route=this.route;
    root.classList.toggle('qq-touch',!!this.g.touch);
    root.classList.remove('qq-landing');
    root.innerHTML=content;
    root.focus({preventScroll:true});
    root.querySelector<HTMLElement>('.qq-main')?.focus({preventScroll:true});
    if(this.hearth.warning&&mode!=='film'){
      const warn=document.createElement('aside');warn.className='qq-warning';warn.textContent=this.hearth.warning;
      warn.setAttribute('role','alert');root.append(warn);
    }
  }
  private page(mode:Mode,label:string,title:string,body:string){
    this.show(mode,`<div class="qq-panel"><article><small>${this.practice?'Practice · ':''}${label}</small><h1>${title}</h1>${body}</article></div>`);
  }
  private get prizes(){
    return `<div class="qq-prize">${crest}<div><small>${this.role} · Keepsakes</small><b>${this.cape} cape &amp; brass pilot lamp</b></div></div>`;
  }
  private get duty(){
    return this.pilot?'You took the passengers aboard. Tonight Iona trusts you at the wheel. Pilot the night crew through two flooded inlets while she keeps the light.':
      'You brought the harbour launch home by beacon. Tonight Iona takes the wheel. Bring the lantern crew to Signal Bluff and guide her through the fog.';
  }
  private book(){
    this.practice=undefined;this.speaker=undefined;
    this.run=new BankRun(this.route);
    if(this.q.stage!=='complete'){
      this.page('book','Second Place · Chapter II','The Unlit Bank',
        text('A ferry is drifting beyond the last buoy. How you help Iona in Chapter I decides your job on the first night crossing.')+
        `<div class="qq-role"><small>Chapter I · Last Boat at Six</small>Sign the night crossing notice at East Bridge to unlock this chapter.</div>`+
        row(primary('first',this.q.stage==='intro'?'Play Chapter I':'Resume Chapter I'),camp)+
        (this.q.stage==='intro'?row(link('transfer','Bring Chapter I from a backup')):''));
      return;
    }
    const b=this.b;
    if(b?.stage==='complete'){this.rewards();return}
    this.page('book','Second Place &nbsp; / &nbsp; Chapter II','The Unlit Bank',text(this.duty)+this.prizes+
      (b?`<div class="bn-stop"><small>Saved at</small>${b.first&&b.stage==='meet'?'Hear '+(b.first==='baker'?'Penn':'Mara')+' on the pier':places[b.stage]}</div>`:'')+
      row(primary('start',b?'Continue crossing  ›':'Answer Iona  ›'),camp)+
      row(link('first','Chapter I · Last Boat at Six'),b?link('watch-summons','Replay opening'):''));
  }
  private record(event:BankEvent){
    if(this.practice){
      const bank=nextBank({...this.q,route:this.route,bank:this.b},event);
      if(bank){this.practice.bank=bank;return true}
    }else if(this.hearth.advanceBank(event))return true;
    this.page('error','Gull Quay · Checkpoint','Check your save',
      text('The crew book changed. Reopen your last saved step before continuing.')+row(primary('reload','Review progress'),camp));
    return false;
  }
  private resume(){
    if(this.q.stage!=='complete'){this.book();return}
    switch(this.b?.stage){
      case undefined:this.scene('summons');break;
      case 'crossing':case 'midway':case 'meet':this.brief();break;
      case 'passage':this.scene('passage');break;
      case 'letters':this.scene('letters');break;
      case 'notice':this.notice();break;
      case 'home':this.scene('home');break;
      case 'complete':this.book();break;
    }
  }
  private scene(scene:Scene,replay=false){
    this.show('film');
    this.film=new BankFilm(this.g,this.root,{scene,cls:this.b?.cls??this.g.choice.cls,look:this.b?.look??this.outfit,
      route:this.route,first:this.b?.first},done=>{
      this.film?.dispose();this.film=undefined;
      if(!done||replay){this.book();return}
      if(scene==='home'){
        if(this.practice){this.book();return}
        this.page('claim','East Bridge · Night crew','A light to take home',
          text('Mara and Penn have signed. Iona’s mother wants you to keep the lamp that used to burn in her window.')+
          this.prizes+row(primary('claim','Accept keepsakes'),camp));return;
      }
      if(this.record(scene==='summons'?{type:'depart',cls:this.g.choice.cls,look:this.outfit}:{type:scene}))this.resume();
    });
  }
  private startAtCheckpoint(){
    const b=this.b!;
    this.run=new BankRun(this.route,b.stage==='meet'?2:b.stage==='midway'?1:0,b.first);
    this.run.guide=this.assist;
  }
  private controls(words:string){
    const g=this.g;
    const key=(code:string)=>keyName(g.settings.data.binds[code]??code);
    const names:Record<string,string>=g.touch?{W:'▲',A:'◀',D:'▶',Space:'■',E:'Use'}:
      g.input.padActive?{W:'Stick up',A:'Left',D:'Right',Space:'A',E:'Y'}:
      {W:key('KeyW'),A:key('KeyA'),D:key('KeyD'),Space:key('Space'),E:key('KeyE')};
    return words.replace(/\b(W|A|D|Space|E)\b/g,m=>names[m]);
  }
  private brief(){
    this.startAtCheckpoint();
    const r=this.run,shore=r.phase==='meet',signal=r.phase==='signal';
    const title=shore?'The last two ashore':signal?'Above the fog':this.pilot?r.opened?'The Narrows':'Two tide locks':'Signal Bluff';
    const directions=shore?'Walk to both workers. The person you hear first will speak for the other when you sign the notice.':
      signal?'Turn the beam towards the waiting boat. Hold it on each lock while the tide light is green.':
      this.pilot?'Fight the crosscurrent. Stop inside each amber ring and call Iona. Wait for the gates to open, then tie up by the steps.':
      'Lead two keepers uphill. Light both lanterns, then aim the signal lens to bring Iona through each tide lock.';
    const keys=shore?'A for Mara · D for Penn · W to walk · Hold E to talk':
      signal?'A / D aim · Hold E on green':this.pilot?'W forward · A / D steer · Space brake · Hold E to call or tie up':
      'W climb · A / D move · Hold E to light a lantern';
    this.page('brief','Night crossing · '+this.role,title,text(directions)+
      `<div class="qq-role"><small>Controls</small>${this.controls(keys)}</div>`+
      row(primary('go',shore?'Walk the pier':signal?'Take the lens':this.pilot?'Take the wheel':'Lead the crew'),button('help','Use guide'))+
      text(this.controls('With the guide, hold W to follow the route and use the equipment. Both keepsakes are yours either way.'))+row(link('leave','Back to camp')));
  }
  private conversation(worker:BankWorker,asked=false){
    this.speaker=worker;
    const t=talk[worker];
    this.show('talk',`<section class="bn-talk"><small>${t.by}</small><p>${asked?t.reply:t.line}</p>
      ${row(asked?'':button('ask',t.ask),primary('listen','Take '+workerName[worker]+'’s name  ›'))}</section>`);
  }
  private get names(){
    const first=this.b?.first==='baker'?'porter':'baker',second=first==='porter'?'baker':'porter';
    return `<div class="qq-paper"><b>Gull Quay · Night crew</b><em>Captain · ${this.role}</em>
      <div>${talk[first].name}</div><div>${talk[second].name}</div></div>`;
  }
  private notice(){
    this.page('notice','East Bridge · The crew book','Two names',this.names+
      text(workerName[this.b!.first!]+' asked that you write the other name first. There’s room for both, but only one launch.')+
      row(primary('post',this.practice?'See the ending':'Pin both names  ›'),camp));
  }
  private rewards(note=''){
    const equipped=this.g.career.data.look.cape===this.cape.toLowerCase();
    this.page('complete','Second Place · Chapter II complete','The Unlit Bank',this.prizes+
      text(this.pilot?'You steered the crew through Millrace and the Narrows. Mara and Penn signed at East Bridge.':
        'You led the keepers to Signal Bluff and guided Iona through both locks. Mara and Penn signed at East Bridge.')+
      row(equipped?'':primary('wear','Wear '+this.cape),button('place','Place lamp in 201',equipped?'qq-main':''),button('visit','Visit the post'))+
      `<div class="bn-status" role="status">${note||(equipped?'Cape equipped. ':'')+'Your lamp is in the Golden Fox Inn furniture collection.'}</div>`+
      `<div class="qq-memories"><small>Memories</small>${Object.entries(chapters).map(([key,label])=>link('watch-'+key,label)).join('')}</div>`+
      row(link('repeat','Replay as '+this.role),link('other','Try '+(this.pilot?'Signal leader':'Pilot')))+
      row(link('first','Chapter I'),link('leave','Back to camp')));
  }
  private transferPage(warning=''){
    this.page('book','Second Place · Transfer','Bring your notice',
      text('On your original game, open Quick access → About & saves and export a backup. Choose the file here to bring over just your Chapter I choice, race record, scarf and two crowns.')+
      text('Your other progress stays here. The file is read only in this browser.')+
      (warning?text(warning):'')+row(primary('file','Choose backup'),button('book','Cancel')));
  }
  private pickFile(){
    const picker=document.createElement('input');
    picker.type='file';picker.accept='.json,application/json';
    picker.onchange=async()=>{
      const file=picker.files?.[0];
      if(!file)return;
      try{
        if(file.size>24*1024*1024)throw Error();
        const backup=JSON.parse(await file.text());
        const notice=JSON.parse(backup.data[hearthKey]).quay;
        if(backup.app!=='frontline'||!validQuay(notice)||notice.stage!=='complete')throw Error();
        if(this.disposed||this.q.stage!=='intro')return;
        this.transfer=notice;
        this.page('book','From your backup · Chapter I',quayRole(notice.route),
          text(notice.route==='alongside'?'You went alongside the ferry.':'You lit the beacon at Gull Quay.')+
          text('Accept this rescue as your Chapter I choice here? It will determine your duty and cape.')+
          row(primary('import','Bring my notice'),button('book','Cancel')));
      }catch{if(!this.disposed)this.transferPage('Choose a game backup with a completed Last Boat at Six.')}
    };
    picker.click();
  }
  private action(id:string){
    if(id.startsWith('watch-')){this.scene(id.slice(6) as Scene,true);return}
    switch(id){
      case 'transfer':this.transferPage();break;
      case 'file':this.pickFile();break;
      case 'import':
        if(this.transfer&&this.hearth.importQuay(this.transfer))this.g.audio.kingdom();
        this.transfer=undefined;this.book();break;
      case 'reload':this.hearth.reload();this.book();break;
      case 'first':this.leave(false,1);break;
      case 'visit':case 'leave':this.leave(id==='visit');break;
      case 'start':this.resume();break;
      case 'go':case 'help':this.run.guide=this.assist=id==='help';this.handsOn();break;
      case 'pause':this.pause();break;
      case 'resume':this.handsOn();break;
      case 'reset':this.run.reset();this.root.focus();break;
      case 'retry':this.brief();break;
      case 'guide':this.run.guide=this.assist=!this.run.guide;this.root.focus();break;
      case 'ask':this.conversation(this.speaker!,true);break;
      case 'listen':
        if(!this.speaker||!this.record({type:'speak',worker:this.speaker}))return;
        this.speaker=undefined;
        if(this.run.finished)this.resume();
        else{this.handsOn();this.checkpoint()}
        break;
      case 'post':if(this.record({type:'post'}))this.resume();break;
      case 'claim':
        if(this.mode==='claim'&&this.record({type:'sign'})){
          this.g.audio.kingdom();this.rewards();
        }break;
      case 'wear':{
        const g=this.g,id=this.cape.toLowerCase();
        if(!g.career.setLook('cape',id)){this.rewards('Unable to change your outfit. Try the Tailor in camp.');return}
        // A captain snapshot contains clothing IDs only.
        const {paints:_,...look}=hunterLook(g.career.data.look,undefined,g.career.data.regalia?.equipped,g.choice.cls);
        if(!g.hollow.skin){
          this.outfit=look;
          this.play.dispose();this.play=new BankPlay(g.choice.cls,look,this.reduced);
        }
        this.rewards(g.hollow.skin||look.cape!==id?'Your current outfit covers the cape.':this.cape+' equipped.');
        break;
      }
      case 'place':this.rewards(placePilotLamp(this.hearth,this.g.career.data));break;
      case 'repeat':case 'other':
        if(this.b?.stage!=='complete')return;
        this.practice={route:id==='repeat'?this.route:this.pilot?'beacon':'alongside'};
        this.run=new BankRun(this.route);
        this.page('book','Practice · No changes to your save',this.role,
          text(this.pilot?'Take the wheel while Iona keeps the light.':'Take the lantern crew up Signal Bluff while Iona pilots the boat.')+
          text('Your original duty, signatures and rewards will stay as you left them.')+
          row(primary('start','Start practice'),button('book','Return to rewards')));break;
      case 'book':this.book();break;
    }
  }
  key(code:string){
    const pad=this.g.input.padActive;
    if(this.film){
      if(code!=='Enter'||pad)this.film.key(pad&&code==='KeyC'?'Escape':pad&&code==='KeyE'?'Enter':code);
      return;
    }
    if(code==='Escape'||pad&&code==='KeyC'){
      if(this.mode==='pause')this.handsOn();
      else if(this.mode==='play')this.pause();
      else if(this.practice)this.book();
      else if(this.mode==='complete'||this.mode==='book')this.leave(false);
      else this.book();
      return;
    }
    if(this.mode==='play'){
      if(code==='KeyR')this.run.reset();
      if(code==='KeyH')this.action('guide');
      return;
    }
    if(!pad)return;
    const list=Array.from(this.root.querySelectorAll<HTMLButtonElement>('button'));
    const i=list.findIndex(b=>b===document.activeElement);
    if(code==='Space'||code==='KeyE')list[i]?.click();
    else if(['KeyW','KeyA','KeyS','KeyD'].includes(code))
      list[(i+list.length+(['KeyW','KeyA'].includes(code)?-1:1))%list.length]?.focus();
  }
  private pause(){
    if(this.mode!=='play')return;
    this.page('pause','Night crossing · Paused',this.run.objective,text(this.controls(this.run.hint))+
      text(this.practice?'Practice never changes your save.':'You can return to your last checkpoint from Quests.')+
      row(primary('resume','Resume'),button('retry','Restart leg'),button('book',this.practice?'End practice':'Chapter menu'),camp));
  }
  private handsOn(){
    this.show('play',`<div class="qq-active">
      <div class="qq-top"><section><small>${this.practice?'Practice · ':''}${this.role} &nbsp; / &nbsp; The Unlit Bank</small>
      <h2></h2><div class="qq-task"></div><div class="qq-track"><i></i></div></section>
      <div class="qq-controls">${button('pause','Pause')}${button('reset','Recover')}${button('guide','Guide')}</div></div>
      <div class="qq-compass"><i>↑</i><b></b></div><div class="qq-pin">◆</div>
      <div class="qq-hint"></div><aside class="bn-flash" role="status" hidden></aside>
      <div class="qq-pads">${[['left','◀','Left'],['right','▶','Right'],['brake','■','Brake'],['action','Use','Interact'],['forward','▲','Forward']].map(([k,icon,label])=>`<button data-helm="${k}" aria-label="${label}">${icon}</button>`).join('')}</div></div>`);
    const find=(s:string)=>this.root.querySelector<HTMLElement>(s)!;
    this.hud={title:find('h2'),detail:find('.qq-task'),hint:find('.qq-hint'),bar:find('.qq-track i'),
      guide:find('[data-bank=guide]'),action:find('[data-helm=action]'),dial:find('.qq-compass'),
      hand:find('.qq-compass i'),distance:find('.qq-compass b'),mark:find('.qq-pin'),flash:find('.bn-flash')};
  }
  private checkpoint(){
    if(!this.hud||this.practice)return;
    this.flash=2.2;this.hud.flash.textContent=this.b?.stage==='meet'?'Name recorded':'Checkpoint saved';
  }
  private updateHud(dt:number){
    const r=this.run,h=this.hud!;
    const mark=this.play.marker(r);
    this.root.classList.toggle('qq-landing',r.phase==='landing');
    h.title.textContent=r.objective;
    h.detail.textContent=r.detail;
    h.hint.textContent=this.controls(r.hint);
    h.bar.style.transform='scaleX('+clamp(r.progress,0,1)+')';
    h.hand.style.transform='rotate('+(-r.error)+'rad)';
    h.dial.hidden=!r.target;
    h.distance.textContent=r.phase==='signal'?Math.round(Math.abs(r.error)*180/Math.PI)+'°':Math.round(r.distance)+' m';
    h.guide.textContent=r.guide?'Guide on':r.misses>=2?'Need help?':'Guide';
    h.guide.setAttribute('aria-pressed',String(r.guide));
    h.action.classList.toggle('bn-ready',r.call||r.nearby||r.signalling&&r.aligned&&r.green||
      (r.phase==='climb'||r.phase==='moor')&&r.distance<3);
    h.mark.hidden=!mark||mark.behind||mark.x<0||mark.x>100||r.distance<3||r.phase==='landing';
    if(mark){
      h.mark.style.left=clamp(mark.x,6,94)+'%';h.mark.style.top=clamp(mark.y,18,76)+'%';
      h.mark.classList.toggle('bn-clear',r.signalling&&r.aligned&&r.green);
    }
    this.flash-=dt;h.flash.hidden=this.flash<=0;
  }
  private advance(dt:number){
    const r=this.run,inp=this.g.input,touch=Array.from(this.pads.values());
    const down=(code:string,arrow:string,k='')=>Number(inp.down(code)||inp.down(arrow)||touch.includes(k));
    const input={helm:down('KeyD','ArrowRight','right')-down('KeyA','ArrowLeft','left'),
      throttle:down('KeyW','ArrowUp','forward')-down('KeyS','ArrowDown'),
      brake:inp.down('Space')||touch.includes('brake'),action:inp.down('KeyE')||touch.includes('action')};
    const {first,phase,checkpoint,opened,lamps}=r;
    for(let t=dt;t>0;t-=1/120){
      r.step(Math.min(t,1/120),input);
      if(r.crossed||r.first!==first||r.finished)break;
    }
    if(phase!==r.phase||opened!==r.opened||lamps!==r.lamps)this.g.audio.storyNote('roll',r.opened+r.lamps);
    if((this.wave-=dt)<=0&&(Math.abs(r.speed)>1||r.walking)){
      this.wave=r.walking?.35:.57;this.g.audio.play(r.walking?'cloth':'whiz','amb',.15,r.walking?.86:.36);
    }
    if(checkpoint===0&&r.checkpoint===1){
      if(!this.record({type:'midway'}))return;
      this.checkpoint();
    }
    if(r.crossed){
      if(this.record({type:'land'}))this.resume();
    }else if(r.finished)this.conversation(r.second!);
    else if(r.first!==first)this.conversation(r.first!);
  }
  frame(dt:number){
    if(this.disposed||document.hidden)return;
    if(this.film){this.film.frame(dt);return}
    if(this.mode==='play')this.advance(dt);
    if(this.mode==='film')return;
    const view=this.mode==='play'||this.mode==='pause'?'play':this.mode==='talk'?'talk':this.mode==='complete'?'award':'menu';
    this.play.render(this.g.gr.renderer,this.run,this.mode==='pause'?0:dt,view,this.speaker);
    if(this.mode==='play')this.updateHud(dt);
  }
  dispose(){
    this.disposed=true;this.controller.abort();this.film?.dispose();this.play.dispose();this.pads.clear();
    this.g.audio.ambience=this.ambience;this.g.input.exploring=false;this.root.remove();
  }
}
