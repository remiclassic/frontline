import type { Game } from './Game';
import type { Look } from './core/Career';
import type { Hearth } from './core/Hearth';
import { QUAY_CROWNS, QUAY_PAR, quayRole, wakeScarf, type QuayEvent, type QuayRoute } from './core/Quay';
import { hunterLook } from './core/Hunts';
import { keyName } from './core/Bindings';
import { clamp } from './core/math';
import { QuayPlay } from './render/QuayPlay';
import { QuayRun, distance } from './sim/QuayRun';
import { QuayFilm, type QuayOptions } from './ui/QuayFilm';
import './ui/quay.css';

type Mode='book'|'film'|'race'|'choice'|'play'|'pause'|'notice'|'complete'|'result'|'error';
type Scene=QuayOptions['scene'];
const button=(action:string,label:string,kind='')=>`<button type="button" data-quest="${action}" class="${kind}">${label}</button>`;
const seconds=(n:number)=>n.toFixed(2)+' s';
const order={intro:'Meet Iona',race:'Race Iona',decision:'Choose a rescue',rescue:'Resume rescue',ending:'Return to the pier',notice:'Post the notice',complete:'View rewards'};
const routeName={alongside:'Go alongside',beacon:'Light the beacon'};
const nextRole={alongside:'Pilot the night crossing through the inlets. Iona will keep the light.',beacon:'Lead the crew to Signal Bluff and guide Iona through the fog.'};
const prize=`<div class="qq-prize"><svg viewBox="0 0 54 54" aria-hidden="true"><path d="M20 20L11 46L21 44L26 49L33 25M32 20L45 40L36 40L32 46L24 26" fill="#285e9a" stroke="#f5bb5c" stroke-width="2"/><path d="M10 12Q24 2 44 12L40 25Q26 34 13 25Z" stroke="#f5bb5c" stroke-width="2" fill="#377bb3"/><path d="M12 14Q26 24 43 14M14 22Q27 30 40 22" fill="none" stroke="#a6d4ec" stroke-width="2"/></svg><div><small>Quest reward</small><b>Wake scarf &nbsp; · &nbsp; ${QUAY_CROWNS} crowns</b></div></div>`;
const sub=(text:string)=>`<div class="qq-sub">${text}</div>`;
const actions=(...items:string[])=>`<div class="qq-actions">${items.join('')}</div>`;
const back=button('leave','Back to camp');
const role=(r:QuayRoute)=>`<div class="qq-role"><small>Next duty · ${quayRole(r)}</small>${nextRole[r]}</div>`;

/** Quests borrow the camp renderer and input loop, never a live battle.
 * Only the checkpoint events in commit() may advance the real story. */
export class QuaySession {
  readonly root=document.createElement('section');
  private mode:Mode='book';
  private play:QuayPlay;
  private film?:QuayFilm;
  private run=new QuayRun();
  private trial=false;
  private rehearsal=false;
  private countdown=0;
  private afterCountdown=0;
  private pads=new Map<number,string>();
  private listeners=new AbortController();
  private ambience:Game['audio']['ambience'];
  private disposed=false;
  private wash=0;
  private reduced:boolean;
  private hud?:{title:HTMLElement,detail:HTMLElement,hint:HTMLElement,mark:HTMLElement,stat:HTMLElement,
    bar:HTMLElement,clock:HTMLElement,hand:HTMLElement,guide:HTMLElement};
  private get q(){return this.hearth.quay}
  get score(){return this.film?.score??(this.mode==='play'?'active':'atlas')}

  constructor(private g:Game,private hearth:Hearth,private outfit:Look,private leave:(visit:boolean,chapter?:1|2)=>void){
    this.ambience=g.audio.ambience;g.audio.ambience='harbour';
    this.reduced=g.settings.data.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
    // A finished story keeps its original costume in Memories. Show the
    // current wardrobe on the reward page and for new practice runs.
    this.play=this.q.stage==='complete'?new QuayPlay(g.choice.cls,outfit,this.reduced):
      new QuayPlay(this.q.cls??g.choice.cls,this.q.look??outfit,this.reduced);
    const root=this.root;
    root.id='gull-quay';
    root.tabIndex=-1;
    root.setAttribute('role','dialog');
    root.setAttribute('aria-label','Last Boat at Six');
    root.setAttribute('aria-modal','true');
    document.body.append(root);
    const signal=this.listeners.signal;
    root.addEventListener('click',e=>{
      const b=(e.target as HTMLElement).closest<HTMLElement>('[data-quest]');
      if(!b||!b.isConnected||!b.dataset.quest)return;
      this.g.audio.uiClick();
      this.action(b.dataset.quest);
    });
    root.addEventListener('pointerdown',e=>{
      const b=(e.target as HTMLElement).closest<HTMLElement>('[data-helm]');
      if(!b?.dataset.helm)return;
      e.preventDefault();b.setPointerCapture(e.pointerId);
      this.pads.set(e.pointerId,b.dataset.helm);b.classList.add('pressed');
    });
    root.addEventListener('lostpointercapture',e=>{
      this.pads.delete(e.pointerId);
      (e.target as HTMLElement).classList.remove('pressed');
    });
    window.addEventListener('blur',()=>this.pause(),{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()},{signal});
    // Keep native Tab / Enter on focused controls. While the film itself has
    // focus, arrows, Space and Enter are transport controls.
    root.addEventListener('keydown',e=>{
      if(this.film&&(['ArrowLeft','ArrowRight'].includes(e.code)||
        (document.activeElement===root&&['Enter','Space'].includes(e.code)))){
        e.preventDefault();e.stopPropagation();
        if(!e.repeat)this.film.key(e.code);
      }
    });
    this.book();
  }

  private show(mode:Mode,html=''){
    this.mode=mode;
    const playing=mode==='play';
    this.pads.clear();
    this.g.input.exploring=playing;
    this.g.input.endFrame();
    this.root.dataset.mode=mode;
    this.root.innerHTML=html;
    this.root.focus({preventScroll:true});
    if(!playing)this.root.querySelector<HTMLElement>('.qq-main, .qq-option')?.focus({preventScroll:true});
    if(this.hearth.warning&&mode!=='film'){
      const warn=document.createElement('aside');warn.className='qq-warning';warn.textContent=this.hearth.warning;
      warn.setAttribute('role','alert');this.root.append(warn);
    }
  }

  private page(mode:Mode,caption:string,title:string,content:string){
    this.show(mode,`<div class="qq-panel"><article><small>${caption}</small><h1>${title}</h1>${content}</article></div>`);
  }

  private book(){
    this.trial=false;this.rehearsal=false;
    const q=this.q;
    if(q.stage==='complete'){this.rewards();return}
    this.run=new QuayRun();
    this.page('book','Second Place &nbsp; / &nbsp; Gull Quay','Last Boat at Six',
      sub(q.stage==='intro'?'The owl Rivet once pulled from the reeds has come home with a pilot’s licence. She wants a race.':
        q.stage==='notice'?'Everyone made it home. Sign the night crossing notice at East Bridge to claim your reward.':
        q.stage==='ending'?'The passengers are safe. Meet Iona by the old timetable on the pier.':
        q.route?`Iona is holding the ferry clear of the rocks. Your order is saved. <strong>${routeName[q.route]}.</strong>`:
        q.stage==='race'?'Your launch is ready. Beat Iona through the three gates or take the course at your own pace.':
        'The race is over. A ferry has lost power beyond the final buoy. Iona needs your call.')+
      prize+actions(button('start',order[q.stage]+'  ›','qq-main'),back)+
      (q.stage!=='intro'?actions(button('watch-intro','Replay opening','qq-link'),q.time?button('watch-turn','Replay finish','qq-link'):''):''));
  }

  private commit(event:QuayEvent){
    if(this.hearth.advanceQuay(event))return true;
    this.page('error','Checkpoint','Check your save',sub('This step could not be recorded. Your previous progress is safe.')+
      actions(button('reload','Review progress','qq-main'),back));
    return false;
  }
  private resume(){
    const q=this.q;
    switch(q.stage){
      case 'intro':this.scene('intro');break;
      case 'race':this.brief();break;
      case 'decision':this.choose();break;
      case 'rescue':this.sail(q.route!);break;
      case 'ending':this.scene('pier');break;
      case 'notice':this.notice();break;
      case 'complete':this.rewards();break;
    }
  }

  private scene(scene:Scene,replay=false){
    const q=this.q,returnToChoice=replay&&this.mode==='choice';
    this.show('film');
    this.film=new QuayFilm(this.g,this.root,{
      scene,cls:q.cls??this.g.choice.cls,look:q.look??this.outfit,
      route:this.rehearsal?this.run.route:q.route,won:q.won,token:this.hearth.data.members[2].completed
    },done=>{
      this.film?.dispose();this.film=undefined;
      if(returnToChoice){this.choose();return}
      if(!done||replay||this.rehearsal){this.book();return}
      if(scene==='intro'&&!this.commit({type:'intro',cls:this.g.choice.cls,look:this.outfit}))return;
      if(scene==='pier'&&!this.commit({type:'ending'}))return;
      this.resume();
    });
  }

  private brief(){
    this.run=new QuayRun();
    this.page('race',this.trial?'Time trial · Personal best '+(this.q.best?seconds(this.q.best):'—'):'Gull Quay · Regatta',
      'Three gates',sub('Pass between the gold pennants in order. The clock stops at the third gate.')+
      `<div class="qq-role"><small>Iona’s time &nbsp; · &nbsp; ${seconds(QUAY_PAR)}</small>Beat her without steering help to earn a gold hem. Finish at any pace to continue.</div>`+
      sub(this.instructions)+actions(button('go','Start race','qq-main'),button('help','Use steering help'),back));
  }

  private choose(){
    this.page('choice','Rescue &nbsp; / &nbsp; Race time '+seconds(this.q.time!),'The ferry’s gone dark',
      sub('Iona can keep the ferry off the rocks. How will you get the passengers home?')+
      `<div class="qq-options">${(['alongside','beacon'] as const).map(r=>button(r,`<strong>${routeName[r]} &nbsp; ›</strong>
        <span>${r==='alongside'?'Bring your launch close, take the passengers aboard and carry them to the pier.':'Dock at the pier, climb the steps and guide the harbour launch with two lights.'}</span>
        <small>Next duty · ${quayRole(r)}</small>`,'qq-option')).join('')}</div>`+
      actions(button('watch-turn','Watch again','qq-link'),back));
  }

  private sail(route:QuayRoute){
    const help=this.run.guide;
    this.run=new QuayRun(route);this.countdown=0;this.run.guide=help;
    this.handsOn();
  }
  private notice(){
    this.run=new QuayRun();
    this.page('notice','East Bridge · Dispatch post','One last thing',
      `<div class="qq-paper"><b>Gull Quay · Crew wanted</b><em>Night crossing</em>For everyone whose shift ends after the last boat leaves.<br><strong>Signed by the Captain · ${quayRole(this.q.route)}</strong></div>`+
      sub('Pin your notice to the north rail at East Bridge to finish the quest.')+
      actions(button('sign','Post notice & claim','qq-main'),back));
  }
  private rewards(equipMessage=''){
    const q=this.q;
    this.run=new QuayRun();
    const equipped=this.g.career.data.look.scarf===wakeScarf(q);
    this.page('complete','Second Place &nbsp; / &nbsp; Quest complete','Last Boat at Six',
      prize+sub(`${q.gold?'Gold hem unlocked':'Blue silk'} &nbsp; · &nbsp; ${this.hearth.data.crowns} crowns in camp<br>
        First race · ${seconds(q.time!)}${q.assisted?' · Assisted':q.won?' · First place':' · Second place'}
        ${q.best&&q.best!==q.time?'<br>Unassisted best · '+seconds(q.best):''}`)+role(q.route!)+
      (equipMessage?sub(equipMessage):equipped?sub('Wake scarf equipped.'):'')+
      actions(button('bank',q.bank?.stage==='complete'?'The Unlit Bank  ›':'Continue · The Unlit Bank  ›','qq-main'),
        equipped?'':button('wear','Wear now'),button('visit','Visit the post'))+
      actions(button('trial','Time trial','qq-link'),button('alternate','Try other rescue','qq-link'),button('leave','Back to camp','qq-link'))+
      `<div class="qq-memories"><small>Memories</small>${button('watch-intro','Opening','qq-link')}${button('watch-turn','Race','qq-link')}${button('watch-pier','Pier','qq-link')}</div>`);
  }
  private pause(){
    if(this.mode!=='play')return;
    this.page('pause','Gull Quay · Paused',this.objective,sub(this.instructions)+
      sub(this.rehearsal||this.trial?'Leave to return to your completed story.':'Leaving restarts this leg from its last saved checkpoint.')+
      actions(button('resume','Resume','qq-main'),button('retry','Restart leg'),back));
  }
  private action(id:string){
    switch(id){
      case 'visit':case 'leave':this.leave(id==='visit');return;
      case 'bank':this.leave(false,2);return;
      case 'start':this.resume();return;
      case 'watch-intro':case 'watch-turn':case 'watch-pier':this.scene(id.slice(6) as Scene,true);return;
      case 'go':case 'help':
        this.countdown=3;this.run.guide=id==='help';this.handsOn();return;
      case 'pause':this.pause();return;
      case 'resume':this.handsOn();return;
      case 'reset':this.run.reset();this.root.focus();return;
      case 'guide':this.run.guide=!this.run.guide;this.root.focus();return;
      case 'retry':if(this.run.route)this.sail(this.run.route);else this.brief();return;
      case 'alongside':case 'beacon':
        if(this.mode==='choice'&&this.commit({type:'choose',route:id}))this.sail(id);return;
      case 'sign':
        if(this.mode==='notice'&&this.commit({type:'sign'})){
          this.g.audio.kingdom();this.rewards('Notice posted · Your reward is in the Tailor’s wardrobe.');
        }return;
      case 'reload':this.hearth.reload();this.book();return;
      case 'trial':this.trial=true;this.brief();return;
      case 'book':this.book();return;
      case 'alternate':this.rehearsal=true;this.sail(this.q.route==='beacon'?'alongside':'beacon');return;
      case 'wear':{
        const id=wakeScarf(this.q);
        if(!this.g.career.setLook('scarf',id)){this.rewards('Could not equip this scarf. Reopen the Tailor.');return}
        // Keep the voyage's clothing snapshot independent of the Armory.
        const g=this.g,{paints:_,...look}=hunterLook(g.career.data.look,undefined,g.career.data.regalia?.equipped,g.choice.cls);
        if(!g.hollow.skin){
          this.play.dispose();
          this.play=new QuayPlay(g.choice.cls,look,this.reduced);
        }
        this.rewards(g.hollow.skin||look.scarf!==id?'Equipped underneath your current outfit.':'Wake scarf equipped.');
        return;
      }
    }
  }

  key(code:string){
    const pad=this.g.input.padActive;
    if(this.film){
      if(code==='Enter'&&!pad)return;
      this.film.key(code==='KeyC'&&pad?'Escape':code==='KeyE'&&pad?'Enter':code);
      return;
    }
    if(code==='Escape'||pad&&code==='KeyC'){
      if(this.mode==='play')this.pause();
      else if(this.mode==='pause')this.handsOn();
      else if(this.mode==='book'||this.mode==='complete'||this.mode==='error')this.leave(false);
      else this.book();
      return;
    }
    if(this.mode==='play'){
      if(code==='KeyR')this.run.reset();
      if(code==='KeyH'||pad&&code==='KeyE')this.run.guide=!this.run.guide;
      return;
    }
    if(!pad)return;
    const list=Array.from(this.root.querySelectorAll('button')),i=list.findIndex(b=>b===document.activeElement);
    if(code==='Space'||code==='KeyE')list[i]?.click();
    else if(['KeyW','KeyA','KeyS','KeyD'].includes(code))list[(i+list.length+(['KeyW','KeyA'].includes(code)?-1:1))%list.length]?.focus();
  }

  private get objective(){
    const r=this.run;
    switch(r.phase){
      case 'race':return 'Race Iona · Gate '+(r.gate+1)+' / 3';
      case 'alongside':return 'Take the passengers aboard';
      case 'boarding':return 'Passengers boarding';
      case 'return':return 'Bring everyone to the pier';
      case 'dock':return 'Dock at the beacon pier';
      case 'walk':return 'Climb to the beacon';
      case 'light':return 'Light the channel · '+(r.lit+1)+' / 2';
      case 'arrival':return 'Everyone’s coming home';
      default:return 'Gull Quay';
    }
  }
  private get instructions(){
    const r=this.run,touch=this.g.touch,pad=this.g.input.padActive;
    const label=(k:string)=>keyName(this.g.settings.data.binds[k]??k);
    const forward=touch?'▲':pad?'Stick up':label('KeyW'),lr=touch?'◀ ▶':pad?'Left stick':label('KeyA')+' / '+label('KeyD');
    if(r.phase==='boarding'||r.phase==='arrival')return 'The launch is coming in. You can pause at any time.';
    if(r.phase==='walk')return forward+' to climb the steps';
    if(r.guide)return 'Hold '+forward+' to follow the guide';
    if(r.phase==='light')return lr+' to turn the beam · Hold on each buoy';
    if(r.mooring&&r.inRing)return 'Brake and stay inside the ring · '+(r.phase==='alongside'?'3 seconds':'Docking');
    return `${forward} forward  ·  ${lr} steer  ·  ${touch?'■':pad?'A':label('Space')} brake`;
  }
  private handsOn(){
    this.show('play',`<div class="qq-active">
      <div class="qq-top"><section><small>${this.rehearsal?'Practice · No changes':this.trial?'Time trial':'Gull Quay'}</small>
      <h2></h2><div class="qq-task"></div><div class="qq-track"><i></i></div></section>
      <div class="qq-controls">${button('pause','Pause')}${button('reset','Recover')}${button('guide','Steering help')}</div></div>
      <div class="qq-compass"><i>↑</i><b></b></div><div class="qq-pin">◆</div>
      <output></output><div class="qq-hint"></div>
      <div class="qq-pads">${[['left','◀','Left'],['right','▶','Right'],['brake','■','Brake'],['forward','▲','Forward']].map(([k,icon,label])=>`<button data-helm="${k}" aria-label="${label}">${icon}</button>`).join('')}</div></div>`);
    const el=(s:string)=>this.root.querySelector<HTMLElement>(s)!;
    this.hud={title:el('h2'),detail:el('.qq-task'),hint:el('.qq-hint'),mark:el('.qq-pin'),bar:el('.qq-track i'),
      stat:el('.qq-compass b'),hand:el('.qq-compass i'),clock:el('output'),guide:el('[data-quest=guide]')};
    this.root.classList.toggle('qq-touch',!!this.g.touch);
  }
  private display(){
    const r=this.run,h=this.hud!,mark=this.play.marker(r),t=r.target,signal=r.phase==='light';
    h.clock.textContent=this.countdown>0?String(Math.ceil(this.countdown)):this.afterCountdown>0?'GO':'';
    h.title.textContent=this.objective;
    h.detail.textContent=r.phase==='race'?seconds(r.time)+'  /  '+seconds(QUAY_PAR)+(r.assisted?' · Assisted':''):
      r.mooring?r.inRing?'Hold position':'Slow down inside the gold ring':signal?'Centre the gold buoy in the beam':r.phase==='walk'?'Follow the lanterns':'Passengers safe';
    const landing=r.phase==='arrival'||r.phase==='boarding';
    this.root.classList.toggle('qq-landing',landing);
    h.hint.textContent=landing?'':this.instructions;
    h.bar.style.transform=`scaleX(${r.phase==='race'?r.gate/3:clamp(r.progress,0,1)})`;
    h.hand.style.transform=`rotate(${r.phase==='walk'?0:-r.error}rad)`;
    h.hand.parentElement!.hidden=!t;
    h.stat.textContent=signal?Math.round(Math.abs(r.error)*180/Math.PI)+'°':t?Math.round(distance(r.phase==='walk'?r.walker:r.boat,t))+' m':'';
    h.guide.setAttribute('aria-pressed',String(r.guide));
    h.guide.textContent=r.guide?'Guide on':r.misses>=2?'Need help?':'Steering help';
    h.mark.hidden=!mark||mark.behind||r.mooring&&r.inRing||mark.x<0||mark.x>100;
    if(mark){
      h.mark.style.left=clamp(mark.x,5,95)+'%';h.mark.style.top=clamp(mark.y,16,81)+'%';
    }
  }

  private advance(dt:number){
    const r=this.run,inp=this.g.input;
    const touch=Array.from(this.pads.values());
    const down=(code:string,arrow:string,k='')=>Number(inp.down(code)||inp.down(arrow)||touch.includes(k));
    const input={helm:down('KeyD','ArrowRight','right')-down('KeyA','ArrowLeft','left'),
      throttle:down('KeyW','ArrowUp','forward')-down('KeyS','ArrowDown'),brake:inp.down('Space')||touch.includes('brake')};
    if(this.countdown>0){
      const n=Math.ceil(this.countdown);this.countdown-=dt;
      if(n!==Math.ceil(this.countdown))this.g.audio.storyNote('roll',3-n);
      if(this.countdown<=0)this.afterCountdown=.6;
      return;
    }
    this.afterCountdown-=dt;
    const gate=r.gate,phase=r.phase,lit=r.lit;
    // Fixed upper bound on steps keeps docking, aiming and timing stable on slow frames.
    for(let t=dt;t>0;t-=1/120)r.step(Math.min(t,1/120),input);
    if(gate!==r.gate||lit!==r.lit||phase!==r.phase)this.g.audio.storyNote('roll',gate+lit);
    if(phase!=='boarding'&&r.phase==='boarding')this.g.audio.play('hatch','sfx',.19,.72);
    this.wash-=dt;
    if(Math.abs(r.speed)>1&&this.wash<0){
      this.wash=.48;
      this.g.audio.play('whiz','amb',.08+Math.abs(r.speed)*.009,.2+Math.abs(r.speed)*.022);
    }
    if(r.phase==='choice'){
      if(!this.commit({type:this.trial?'trial':'race',time:r.time,assisted:r.assisted}))return;
      if(this.trial){
        this.page('result','Time trial · '+seconds(r.time),r.assisted?'Guided finish':r.time<QUAY_PAR?'Ahead of Iona':'Across the line',
          sub('Personal best · '+(this.q.best?seconds(this.q.best):'No clean time yet')+
            (this.q.gold?' · Gold hem unlocked':' · Beat 20 seconds unassisted for gold.'))+
          actions(button('trial','Race again','qq-main'),button('book','Rewards'),back));
      }else this.scene('turn');
    }else if(r.finished){
      if(this.rehearsal||this.commit({type:'rescued'}))this.scene('pier');
    }
  }

  frame(dt:number){
    if(this.disposed||document.hidden)return;
    if(this.film){this.film.frame(dt);return}
    if(this.mode==='play')this.advance(dt);
    if(this.mode==='film')return;
    const view=this.mode==='play'||this.mode==='pause'?'play':this.mode==='choice'?'choice':this.mode==='complete'?'award':'menu';
    this.play.render(this.g.gr.renderer,this.run,this.mode==='pause'?0:dt,view);
    if(this.mode==='play')this.display();
  }
  dispose(){
    this.disposed=true;
    this.listeners.abort();this.film?.dispose();this.play.dispose();
    this.g.audio.ambience=this.ambience;this.g.input.exploring=false;
    this.root.remove();
  }
}
