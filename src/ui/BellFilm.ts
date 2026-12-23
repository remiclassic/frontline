import type { Game } from '../Game';
import { sequence, type Beat, type Line, type Moment, type Shot } from '../core/BellScript';
import type { StoryChapter } from '../core/StoryChapters';
import { BellStage } from '../render/BellStage';
import './bellFilm.css';

const control=(key:string,label:string)=>`<button type="button" data-film="${key}">${label}</button>`;
const inCast=(speaker:string)=>speaker!=='Stage'&&speaker!=='Captain';
const label=(name:string)=>name==='Rowan'?'Marshal Rowan':name==='Senn'?'Prefect Senn':name==='Captain'?'You · Captain':name;
const cadence=(line:Line)=>line[3]==='roll'?3.9:line[3]==='hush'?3.5:Math.max(2.95,1.55+line[1].length*.053);

/** The modal owns all playback. Only reaching the end of a chapter opening
 * (including Skip) can start a task. Scene replays never call a story mutation. */
export class BellFilm {
  private stage?:BellStage;
  private lines:Beat[];
  private i=0;
  private clock=0;
  private notes=0;
  private length=0;
  private auto=true;
  private voice=false;
  private speaking?:SpeechSynthesisUtterance;
  private actors:string[];
  private cue?:Line[3];
  private disposed=false;
  private phone:boolean;
  private music:'menu'|'atlas'|'quiet';
  get score(){return this.cue==='hush'||this.cue==='roll'||this.cue==='ninth'?'quiet':this.music}
  private root:HTMLElement;
  private controls=new AbortController();
  private get current(){return this.lines[this.i]}
  private part=(what:string)=>this.root.querySelector<HTMLElement>('.bf-'+what)!;
  private btn=(what:string)=>this.root.querySelector<HTMLButtonElement>('[data-film="'+what+'"]')!;
  constructor(private g:Game,box:HTMLElement,c:StoryChapter,moment:Moment,private endLabel:string,
      private finish:(complete:boolean)=>void){
    const choices=g.story.data.choices;
    this.phone=c.id==='04';
    this.music=c.id==='16'&&moment==='close'?'menu':moment==='decision'?'quiet':
      c.id==='01'||c.id.startsWith('D')?'menu':'atlas';
    this.lines=sequence(c.id,moment,choices).slice();
    this.actors=this.lines.flatMap(l=>Array.isArray(l)&&this.onSet(l[0])?[l[0]]:[]);
    const intro=c.id==='01'&&moment==='open',end=c.id==='16'&&moment==='close';
    const mast=intro?'Prologue':end?'Epilogue':(c.id.startsWith('D')?'Detour ':'Chapter ')+c.id;
    this.auto=this.getSetting('auto')!=='off';
    this.voice=this.getSetting('voice')==='on';
    const canSpeak='speechSynthesis' in window;
    this.root=document.createElement('section');
    this.root.className='bell-film';
    this.root.setAttribute('aria-label',c.title+' cutscene');
    this.root.style.setProperty('--bf-field','url("'+new URL('./fields/'+c.map+'.jpg',document.baseURI).href+'")');
    this.root.innerHTML=`<header><div class="bf-stamp"><b>${mast}</b><span>${intro||end?'The Ninth Bell':c.title}</span></div>
      <div class="bf-controls">${canSpeak?control('voice','Read aloud'):''}${control('auto','Auto')}${control('skip','Skip scene ↠')}</div></header>
      <div class="bf-title" hidden>THE NINTH BELL</div>
      <div class="bf-lower">
        <div class="bf-copy" aria-live="polite" aria-atomic="true"><strong class="bf-speaker"></strong><p class="bf-words"></p></div>
        <div class="bf-options"></div>
        <footer>${control('prev','‹ Back')}<div class="bf-strip"><div class="bf-bar"></div></div>
        <small class="bf-count"></small>${control('next','Next ›')}</footer>
      </div>`;
    box.replaceChildren(this.root);box.scrollTop=0;
    this.root.classList.toggle('bf-intro',intro);
    this.root.addEventListener('click',e=>{
      const key=(e.target as Element).closest<HTMLElement>('[data-film]')?.dataset.film;
      if(!key)return;
      e.stopPropagation();
      if(key==='auto'){
        this.auto=!this.auto;this.setting('auto',this.auto);this.buttons();
      }else if(key==='voice'){
        this.voice=!this.voice;this.setting('voice',this.voice);this.buttons();this.read();
      }else if(key==='skip')this.finish(true);
      else if(key==='next')this.next();
      else if(key==='prev')this.back();
      else this.reply(Number(key));
    });
    const capture=(e:KeyboardEvent)=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      if(['ArrowLeft','ArrowRight','Escape','Digit1','Digit2','Space','Enter'].includes(e.code)){
        e.stopImmediatePropagation();
        if((e.code==='Enter'||e.code==='Space')&&e.target instanceof HTMLButtonElement&&this.root.contains(e.target))return;
        e.preventDefault();
        if(!e.repeat)this.key(e.code);
      }
    };
    window.addEventListener('keydown',capture,{capture:true,signal:this.controls.signal});
    if(canSpeak)speechSynthesis.addEventListener('voiceschanged',()=>this.buttons(),{signal:this.controls.signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.silence()},{signal:this.controls.signal});
    try{this.stage=new BellStage(g,c,moment,choices,this.actors)}
    catch(e){this.fallback(e)}
    this.buttons();this.show();
  }
  private onSet(name:string){return inCast(name)&&!(this.phone&&name==='Nell')}
  private getSetting(key:string){
    try{return localStorage.getItem('frontline.bell.'+key)}catch{return null}
  }
  private setting(key:string,on:boolean){
    try{localStorage.setItem('frontline.bell.'+key,on?'on':'off')}catch{/* Playback still works without storage. */}
  }
  private voices(){
    return 'speechSynthesis' in window?speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en')):[];
  }
  private buttons(){
    const auto=this.btn('auto'),voice=this.btn('voice');
    auto.setAttribute('aria-pressed',String(this.auto));auto.textContent=this.auto?'Auto on':'Auto off';
    if(voice){
      voice.hidden=!this.voices().length;
      voice.setAttribute('aria-pressed',String(this.voice));
      voice.textContent=this.voice?'Voice on':'Read aloud';
      voice.title='Use English voices installed on this device';
    }
  }
  private silence(){
    if(!this.speaking)return;
    this.speaking=undefined;speechSynthesis.cancel();
  }
  private read(){
    this.silence();
    const l=this.current;
    if(!this.voice||!Array.isArray(l)||l[0]==='Stage')return;
    const voices=this.voices(),s=this.g.settings.data;
    if(!voices.length||!s.master||!s.radio)return;
    const u=new SpeechSynthesisUtterance(l[1]);
    const deep=['Rowan','Senn','Oak','Bramble'].includes(l[0]);
    u.voice=voices[(deep?0:['Clover','Nell','Wisp','Fern'].includes(l[0])?1:2)%voices.length];
    u.volume=s.master*s.radio;u.pitch=deep?.84:l[0]==='Clover'?1.12:1;u.rate=deep?.93:1;
    u.onend=u.onerror=()=>{if(this.speaking===u)this.speaking=undefined};
    this.speaking=u;speechSynthesis.speak(u);
  }
  private show(){
    const l=this.current,question=!Array.isArray(l);
    this.clock=0;this.notes=0;
    this.cue=question?undefined:l[3];
    this.length=question?0:cadence(l);
    const speaker=question?'Captain':l[0];
    this.root.classList.toggle('bf-stage',speaker==='Stage');
    this.root.classList.toggle('bf-question',question);
    this.part('title').hidden=!(this.i===0&&this.root.classList.contains('bf-intro'));
    const remote=this.phone&&speaker==='Nell';
    this.part('speaker').textContent=question?'Your reply':speaker==='Stage'?'':remote?'Nell · Field phone':speaker==='Captain'&&this.g.identity?'Captain '+this.g.identity.captain.name:label(speaker);
    this.part('words').textContent=question?l.ask:l[1];
    this.part('options').replaceChildren();
    if(question)l.replies.forEach(([words],j)=>{
      const b=document.createElement('button');b.type='button';b.dataset.film=String(j);
      b.textContent=words;this.part('options').append(b);
    });
    this.part('count').textContent=(this.i+1)+' / '+this.lines.length;
    this.part('bar').style.width=(100*(this.i+1)/this.lines.length)+'%';
    this.btn('prev').disabled=this.i===0;
    this.btn('next').hidden=question;
    this.btn('next').textContent=this.i===this.lines.length-1?this.endLabel:'Next ›';
    const previous=this.lines.slice(0,this.i).reverse().find(a=>Array.isArray(a)&&this.onSet(a[0])&&a[0]!==speaker);
    const other=Array.isArray(previous)?previous[0]:this.actors.find(n=>n!==speaker)||'Clover';
    const shot:Shot=question?'pair':l[2]??(speaker==='Captain'?'pair':'near');
    try{this.stage?.cut(remote?'Stage':speaker,other,remote?'detail':shot,this.cue)}catch(e){this.fallback(e)}
    this.read();
    if(this.cue&&this.cue!=='hush'&&this.cue!=='roll')this.g.audio.storyNote(this.cue);
    if(question)this.btn('0').focus({preventScroll:true});
    else if(!['auto','voice'].includes((document.activeElement as HTMLElement)?.dataset.film??''))this.btn('next').focus({preventScroll:true});
  }
  private fallback(error:unknown){
    console.warn('Switching story scene to illustrated captions.',error);
    this.stage?.dispose();this.stage=undefined;this.root.classList.add('bf-still');
  }
  private reply(ix:number){
    const l=this.current;
    if(Array.isArray(l)||!l.replies[ix])return;
    const [question,speaker,line]=l.replies[ix];
    this.lines.splice(this.i,1,['Captain',question,'pair'],[speaker,line,'near']);
    this.show();
  }
  private back(){if(this.i>0){this.i--;this.show()}}
  private next(){
    if(!Array.isArray(this.current)||this.disposed)return;
    if(this.i+1===this.lines.length){this.finish(true);return}
    this.i++;this.show();
  }
  key(code:string){
    if(code==='Escape')this.finish(false);
    else if(code==='ArrowLeft')this.back();
    else if(code==='Digit1'||code==='Digit2')this.reply(code==='Digit1'?0:1);
    else if(code==='Space'||code==='Enter'||code==='ArrowRight')this.next();
  }
  frame(dt:number){
    if(document.hidden)return;
    try{this.stage?.render(Math.min(dt,.06))}catch(e){this.fallback(e)}
    this.clock+=dt;
    if(this.cue==='roll'&&this.notes<8&&this.clock>=this.notes*.325)this.g.audio.storyNote('roll',this.notes++);
    if(this.speaking&&this.clock>this.length+7)this.silence();
    if(this.auto&&!this.speaking&&this.length&&this.clock>=this.length&&this.i<this.lines.length-1)this.next();
  }
  dispose(){
    this.disposed=true;this.controls.abort();this.silence();
    this.stage?.dispose();this.stage=undefined;
    this.root.remove();
  }
}
