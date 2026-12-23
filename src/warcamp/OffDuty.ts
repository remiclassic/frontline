import {livingEnabled} from '../living/Traits';
import { COMPANY } from '../core/Hearth';
import type { Game } from '../Game';
import { keyName } from '../core/Bindings';
import { recordStitchRequest } from '../core/StitchFeats';
import { button, campHeader } from './Guide';
import { Gym } from './Gym';
import { site } from './Places';
import { Brawl, moves, Piano, tunes, Workout } from './OffDutyGames';
import { TavernGames } from './TavernGames';
import { TavernStage, type TavernCrowd, type PubView } from './TavernStage';
import type { Walker } from './Walker';

const signs={
  poker:'M13 8 5 11l7 25 8-3M16 6l17-2 3 25-17 2zM26 10l-5 8 7 5 4-7z',
  dice:'M4 9l15-6 17 6v20l-16 8L4 29zM4 9l16 7 16-7M20 16v21M19 9h1M10 17h.5M14 26h.5M26 19h.5M31 24h.5M26 29h.5',
  blackjack:'M5 9h17v26H5zM9 15l4 4 4-4-4-3zM23 7l10-2 4 25-10 2M9 27l8-3M28 13l2 8',
  bar:'M6 11q-2-9 7-6 5-6 11 0 9-1 6 7H6v21q11 5 22 0V12M29 16h5q5 0 3 8l-2 4h-6M12 17v12m10-12v12',
  piano:'M3 9h34v23H3zM11 9v23M19 9v23M28 9v23M8 9h5v11H8zM25 9h5v11h-5zM16 9h5v11h-5z',
  brawl:'M11 30Q3 23 4 15 5 4 18 4q12-1 12 10v5q8-6 6 3l-7 8v6H11zM11 30h18M29 17l-6 5m-13-9q0-4 6-4',
};
function icon(k:keyof typeof signs) {
  return `<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${signs[k]}"/></svg>`;
}
function tile(key:keyof typeof signs,label:string,sub:string) {
  const action=(key==='poker'||key==='dice'||key==='blackjack'?'stakes:':'pub:')+key;
  return `<button data-camp="${action}">${icon(key)}<span>${label}<small>${sub}</small></span></button>`;
}

const barLines={
  Nell:['Our house beer is called Mind the Step. We used to have a step.',
    'Pip ordered a light beer. Tess put a candle in it.',
    'The chandelier’s on its third chain and its second marriage.',
    'The owl keeps buying rounds. Asks who’s paying. Starts a fight every time.'],
  Tess:['I’ve seen better footwork from the table. And one of its legs is a book.',
    'You’ve got the face of a poker champion. Try using just one of them.',
    'That cape is very brave. Going out in public like that.',
    'You dance like you’re trying to get a mouse out of each boot.'],
};
const keyboard=['C','D','E','F','G','A','B','C′'];
const dance=[0,2,4,2,5,4,2,1,0,2,4,7,5,4,2,0];
const setText=(el:HTMLElement,s:string)=>{if(el.textContent!==s)el.textContent=s;};
const inPlay=(phase:string)=>phase!=='ready'&&phase!=='over';

/** The venues share the normal camp history and action router. A subpage
 * stays within its venue, so Esc always puts the player back at the door
 * menu before returning to the map, a conversation or the street. */
export class OffDuty {
  private gym:Gym;
  private room?:TavernStage;
  private page?:'gym'|'tavern';
  private view:PubView='home';
  private panel!:HTMLElement;
  private back=false;
  private games=new TavernGames();
  private piano=new Piano();
  private fight=new Brawl();
  private exercise=new Workout();
  private best=[0,0];
  private speaker:'Nell'|'Tess'='Nell';
  private lines={Nell:0,Tess:-1};
  private beat=0;
  private clock=0;
  private key=-1;
  private hint='';
  constructor(private g:Game,private walker:Walker,private readonly crowd?:TavernCrowd) {
    this.gym=new Gym(g);
  }
  private readonly legacy=new URLSearchParams(globalThis.location?.search).has('legacyTavern');
  get interior(){
    if(this.page!=='tavern'||!this.room)return;
    return this.room.integrated?{scene:this.g.gr.scene,camera:this.room.camera}:this.room;
  }
  get companyVisible(){return !!this.room?.integrated&&this.room.scene.visible;}
  private pending=0;
  private ambient(dt:number){
    if(this.legacy)return;
    const p=site('tavern'),dx=this.walker.x-p.x,dz=this.walker.z-p.z;
    const distance=Math.hypot(dx-4,dz);
    if(distance>16){
      if(this.room)this.room.scene.visible=false;
      return;
    }
    const room=this.room??=new TavernStage(this.g,true,this.crowd);
    room.scene.visible=true;
    this.pending+=dt;
    if(distance>9&&this.pending<.1)return;
    const step=this.pending;
    this.pending=0;
    const inside=dx>1&&dx<9&&Math.abs(dz)<4.75;
    if(inside&&step>0)this.music(step);
    else this.key=-1;
    room.tick(step,'home',this.fight,this.key,this.speaker,'Pip',true);
  }
  private music(dt:number){
    this.clock-=dt;
    if(this.clock<=0){
      this.key=dance[this.beat++%dance.length];
      this.clock=this.beat%dance.length===0?2.7:this.beat%2?.32:.22;
      this.g.audio.piano(this.key,true);
    }else if(this.clock>.35||this.clock<.08)this.key=-1;
  }
  private get table(){return this.view==='poker'||this.view==='dice'||this.view==='blackjack';}
  enter(id:'gym'|'tavern',panel:HTMLElement,back:boolean){
    this.page=id;
    this.panel=panel;
    this.back=back;
    if(id==='tavern'){
      if(this.room)this.room.visit();
      else this.room=new TavernStage(this.g,!this.legacy,this.legacy?undefined:this.crowd);
      this.room.scene.visible=true;
      if(this.room.integrated)this.walker.visible=false;
    }else{
      this.walker.visible=false;
      this.walker.tick(0,0,0,0,0,false,false);
    }
    this.home();
  }
  private home(){
    this.games.leave();
    this.gym.stop();
    this.view='home';
    this.exercise=new Workout();
    this.piano.request(-1);
    this.fight=new Brawl();
    this.clock=0;
    this.key=-1;
    this.display();
  }
  goBack(){
    if(!this.page||this.view==='home'&&this.exercise.phase==='ready')return false;
    this.home();
    return true;
  }
  leave(){
    if(!this.page)return;
    this.games.leave();
    this.gym.stop();
    if(this.page==='gym'||this.room?.integrated){
      this.walker.visible=true;
      this.g.gr.camera.clearViewOffset();
      this.walker.tick(0,0,0,0,0,false,false);
    }
    delete this.panel.dataset.venue;
    this.page=undefined;
  }
  private label(index:number){
    return keyName(this.g.settings.data.binds['Digit'+index]??'Digit'+index);
  }
  private display(keep=false){
    const panel=this.panel, gym=this.page==='gym', exercising=this.exercise.phase!=='ready';
    const focus=keep&&document.activeElement instanceof HTMLElement?document.activeElement.dataset.camp:'';
    const top=keep?panel.scrollTop:0;
    if(this.table){
      panel.dataset.venue='table';
      panel.innerHTML=campHeader('tavern','The Copper Acorn','House tables',true)+this.games.render();
    }else{
      panel.dataset.venue=gym?'gym':this.view;
      const title=gym?site('gym').name:this.view==='home'?'The Copper Acorn':this.view==='bar'?'Oak, Nell & Tess':
        this.view==='piano'?'The Tipsy Upright':'The Last Slice';
      const detail=gym?'Fitness  ·  Coach Anaflow':this.view==='home'?'Warcamp  ·  Tavern':this.view==='bar'?'The Copper Acorn  ·  Bar':
        this.view==='piano'?'Piano  ·  Forte the otter':'Bar fight  ·  First to five';
      const home=!exercising&&this.view==='home';
      panel.innerHTML=`<div class="od-top"><div><div class="wc-kicker">${detail}</div><h2 id="wc-title">${title}</h2></div>
        <div class="od-tools">${home?button('go:'+this.page,gym?'Visit gym':'Step outside') : ''}
          ${button('back',home?(this.back?'Back':'Close'):gym?'End set':'Tavern')}</div></div>
        <div class="od-bottom">${gym?this.workout():this.view==='home'?this.hall():this.view==='bar'?this.bar():this.view==='piano'?this.keys():this.bout()}</div>`;
    }
    const restore=focus&&Array.from(panel.querySelectorAll<HTMLButtonElement>('button:enabled')).find(b=>b.dataset.camp===focus);
    const first=panel.querySelector<HTMLButtonElement>('.od-bottom button:enabled,.tg button:enabled');
    (restore||first)?.focus({preventScroll:true});
    panel.scrollTop=top;
    if(this.room?.integrated&&!gym){
      const bounds=panel.getBoundingClientRect(),cam=this.room.camera;
      if(bounds.right<innerWidth*.73&&bounds.left<innerWidth*.2){
        cam.setViewOffset(innerWidth,innerHeight,-bounds.right/2,0,innerWidth,innerHeight);
      }else cam.clearViewOffset();
    }
    this.sync();
  }
  private hall(){
    return `<div class="od-line"><div id="wc-dice" role="status">Pip · Two dice each. High roll buys bragging rights.</div>
      ${button('dice','Quick roll')}</div>
      <div class="od-tiles">
        ${tile('poker','Poker','Five-card draw')}${tile('dice','Dice','Pig & Whistle')}${tile('blackjack','Blackjack','Beat the house')}
        ${tile('bar','The bar','Beer & banter')}${tile('piano','Piano','Play a request')}${tile('brawl','Bar fight','Fists & pies')}
      </div>
      <div class="od-links"><span>${this.games.chips} free play chips</span>
        ${livingEnabled()?button('cellarkitchen','Cook with Pip'):''}${button('fire','Hearth & supper')}${button('works:craft','Crafting')}${button('emotes','Emotes')}${button('social','Residents')}</div>`;
  }
  private bar(){
    return `<div class="od-line" role="status"><strong>${this.speaker}</strong> “${barLines[this.speaker][this.lines[this.speaker]]}”</div>
      <div class="od-row">${button('member:'+COMPANY.findIndex(c=>c.name==='Oak'),'Oak · Company')}${button('pub:gossip','Ask Nell for gossip')}${button('pub:beer','Order a beer','Stumble outside · 20s',undefined,true)}${button('pub:roast','Let Tess roast me')}</div>`;
  }
  private keys(){
    return `<div class="od-line" id="od-caption" role="status"></div><div class="od-piano">
      ${keyboard.map((name,i)=>`<button data-camp="pub:note${i}"><b>${name}</b><small>${this.label(i+1)}</small></button>`).join('')}
      </div><div class="od-row od-requests">${button('pub:request','Play a request')}${button('pub:repeat','Hear it again')}${button('pub:free','Free play')}</div>`;
  }
  private bout(){
    const b=this.fight, live=inPlay(b.phase);
    return `<div class="od-match"><b>You · ${b.player}</b><span role="status" id="od-caption"></span><b>Biscuit · ${b.biscuit}</b></div>
      ${live?`<div class="od-meter"><i></i></div><div class="od-row">${moves.map((name,i)=>button('pub:move'+i,name+' · '+this.label(i+1))).join('')}</div>`:
      `<div class="od-row">${button('pub:fight',b.phase==='ready'?'Start fist fight':'Pie rematch','Match the call · Tap or press '+[1,2,3].map(i=>this.label(i)).join(', '),undefined,true)}</div>`}`;
  }
  private workout(){
    const w=this.exercise;
    if(w.phase==='ready')return `<div class="od-line"><strong>Anaflow</strong> “I do three sets of eight. Then a fourth set for the people in the back.”</div>
      <div class="od-row">${button('pub:train','Join her workout','8 lifts · Best '+this.best[0]+'/8',undefined,true)}
        ${button('pub:quick','Double espresso','Fast set · Best '+this.best[1]+'/8')}${button('track:gym','Mark on map')}</div>`;
    return `<div class="od-match"><b>${w.hits}/8 lifts</b><span id="od-caption" role="status"></span><b>${w.streak} in a row</b></div>
      ${w.phase==='over'?`<div class="od-row">${button('pub:'+(w.quick?'quick':'train'),'Another set')}${button('pub:home','Finish')}</div>`:
      `<div class="od-meter"><em></em><i></i></div><div class="od-row">${button('pub:lift','Lift · '+this.label(1),'',undefined,true)}</div>`}`;
  }
  private sync(){
    const p=this.panel, b=this.fight, w=this.exercise, a=this.piano;
    if(!this.page||this.table)return;
    const caption=p.querySelector<HTMLElement>('#od-caption');
    if(!caption)return;
    if(this.view==='piano'){
      const request=a.tune;
      const line=!request?'Play the keys or take a request from the room.':a.complete?
        (a.misses?'Pip · “A few extra notes, free of charge!”':'Standing ovation! Forte offers you his stool.'):
        request.name+' · '+(a.playing?'Listen…':this.hint+' '+a.cursor+'/'+request.keys.length+' · Next '+keyboard[request.keys[a.cursor]]);
      setText(caption,line);
      const keys=p.querySelectorAll<HTMLButtonElement>('.od-piano button');
      keys.forEach((el,i)=>{
        el.classList.toggle('playing',a.note===i);
        el.classList.toggle('next',!!request&&!a.playing&&request.keys[a.cursor]===i);
      });
      p.querySelector<HTMLButtonElement>('[data-camp="pub:repeat"]')!.hidden=!request;
    }else if(this.view==='brawl'){
      setText(caption,b.caption);
      const meter=p.querySelector<HTMLElement>('.od-meter i');
      if(meter)meter.style.transform='scaleX('+(b.phase==='cue'?this.g.settings.data.reducedMotion?1:Math.max(0,1-b.time/b.limit):0)+')';
    }else if(this.page==='gym'){
      setText(caption,w.caption);
      const meter=p.querySelector<HTMLElement>('.od-meter');
      if(!meter)return;
      const gold=meter.querySelector('em')!, diamond=meter.querySelector('i')!;
      gold.style.left=100*(w.target-w.width/2)+'%';
      gold.style.width=100*w.width+'%';
      diamond.style.left=(w.phase==='rest'?w.hit?w.target:0:w.progress)*100+'%';
      meter.classList.toggle('rest',w.phase==='rest');
    }
  }
  keypress(code:string){
    if(!this.page||this.g.input.padActive||!/^Digit[1-8]$/.test(code))return false;
    const i=Number(code.slice(-1))-1;
    if(this.view==='piano')this.act('pub','note'+i);
    else if(this.view==='brawl'&&i<3)this.act('pub','move'+i);
    else if(this.page==='gym'&&!i)this.act('pub','lift');
    return true;
  }
  act(id:string,arg:string){
    if(!this.page)return;
    if(id==='stakes'){
      const keep=this.table;
      if(arg==='poker'||arg==='dice'||arg==='blackjack')this.view=arg;
      this.games.act(arg);
      this.display(keep);
      return;
    }
    const b=this.fight,a=this.piano;
    if(arg==='home')return this.home();
    if(arg==='bar'||arg==='brawl'||arg==='piano'){
      this.view=arg;
      this.key=-1;
      this.display();
    }else if(arg==='gossip'||arg==='roast'){
      const who=this.speaker=arg==='gossip'?'Nell':'Tess';
      this.lines[who]=(this.lines[who]+1)%barLines[who].length;
      this.display(true);
    }else if(arg==='request'||arg==='repeat'||arg==='free'){
      this.hint='';
      a.request(arg==='free'?-1:arg==='repeat'?a.song:(a.song+1)%tunes.length);
    }else if(arg.startsWith('note')){
      const previous=a.misses, done=a.complete;
      const key=a.strike(Number(arg.slice(4)));
      if(key!==undefined)this.g.audio.piano(key);
      this.hint=a.misses>previous?'Try again!':'';
      if(!done&&a.complete){
        this.g.audio.kingdom();
        if(!recordStitchRequest(a.tune.id))this.g.ui.note('Piano request not saved. Check storage and retry.');
      }
    }else if(arg==='fight'){
      b.begin();
      this.display();
    }else if(arg.startsWith('move')){
      if(b.respond(Number(arg.slice(4))))this.impact();
    }else if(arg==='train'||arg==='quick'){
      this.exercise=new Workout(arg==='quick');
      this.gym.start();
      this.exercise.start();
      this.display();
    }else if(arg==='lift'){
      const rep=this.exercise.lift();
      if(rep!==undefined)this.lift(rep);
    }
    this.sync();
  }
  private impact(){
    const b=this.fight;
    this.g.audio.play(b.correct&&b.cue===1?'cloth':'thud','sfx',.6,b.correct?1.3:.8);
    this.display(true);
  }
  private lift(hit:boolean){
    this.gym.rep(hit);
    if(hit)this.g.audio.play('bronze','sfx',.24,1+this.exercise.streak*.064);
    else this.g.audio.play('thud','sfx',.42,.74);
    this.display(true);
  }
  tick(dt:number){
    if(this.page==='gym'){
      const w=this.exercise,phase=w.phase;
      const p=site('gym'),cam=this.g.gr.camera;
      const active=phase!=='ready', reach=active?2.67:3.4;
      cam.position.set(p.x+reach,this.gym.root.position.y+(active?1.34:1.46),p.z-.06);
      cam.lookAt(p.x-1.9,this.gym.root.position.y+.83,p.z+(active?0:.4));
      cam.fov=Math.min(93,2*Math.atan(Math.tan((active?42:45)*Math.PI/360)*Math.max(1,1.4/cam.aspect))*180/Math.PI);
      cam.updateProjectionMatrix();
      const rep=w.tick(dt);
      if(rep!==undefined)this.lift(rep);
      if(w.phase==='over'&&phase!=='over'){
        const i=Number(w.quick);
        this.best[i]=Math.max(w.hits,this.best[i]);
        if(w.hits>4)this.g.audio.kingdom();
      }
      if(w.phase!==phase&&rep===undefined)this.display(true);
      this.sync();
    }
    this.gym.tick(dt);
    if(!this.interior||!this.room){this.ambient(dt);return;}
    this.walker.actor.root.visible=false;
    if(this.view==='piano'){
      const n=this.piano.tick(dt);
      if(n!==undefined)this.g.audio.piano(n);
      this.key=this.piano.note;
    }else if(this.view==='home'||this.view==='bar'){
      this.music(dt);
    }else this.key=-1;
    if(this.view==='brawl'){
      const b=this.fight, phase=b.phase;
      if(b.tick(dt,this.g.settings.data.reducedMotion))this.impact();
      else if(b.phase!==phase){
        if(b.phase==='over'&&b.won)this.g.audio.kingdom();
        this.display(true);
      }
    }
    this.sync();
    this.room.tick(dt,this.view,this.fight,this.key,this.speaker,this.games.dealer);
  }
  dispose(){
    this.leave();
    this.room?.dispose();
    this.gym.dispose();
  }
}
