import type { Game } from '../Game';
import { QuayStage, type QuayOptions, type QuayShot } from '../render/QuayStage';
import './quayFilm.css';

export type { QuayOptions };
type Beat = [shot:QuayShot, seconds:number, speaker:''|'Captain'|'Iona'|'Rivet', text:string];

/** The rescue decision is outside the film. These lines and shots can be
 * replayed or stepped through in either direction without writing a save. */
export function quayScript({scene,cls,route,won,token}:QuayOptions):Beat[] {
  const rivet=cls==='engineer';
  if(scene==='intro')return [
    ['dock',3.7,'Iona',rivet?'Rivet! I brought your pennant back.':'Captain! Has Rivet told you how he came second here?'],
    ['raceDay',4.4,rivet?'Captain':'Rivet',rivet?'I thought I lost that in the reeds. The day I fished you out.':
      'There was a little owl in the reeds. I turned back for her.'],
    ['pilot',4.2,'Iona','That little owl has a pilot’s licence now. And a faster boat.'],
    ['offer',4.6,'Iona',token?'Bring that old ferry token for luck. Three gates. First one through wins.':
      'Three gates, Captain. First one through wins. Take the pennant.'],
    ['captain',3.6,'Captain',rivet?'One condition. You write to me when you get home.':'Rivet’s kept every letter you’ve sent him.'],
    ['start',4.4,'Iona',rivet?'Only if you answer my question this time. When’s the last boat?':
      'And never answered the last line. What time’s the last boat now?'],
  ];
  if(scene==='turn')return [
    ['finish',3.1,'Iona',won?'You beat me! I owe you a rematch.':'I win! You nearly had me at the last gate.'],
    ['ferry',3.5,'','A horn cuts out. The ferry goes dark beyond the last buoy.'],
    ['watch',3.5,'Captain','She’s drifting onto the rocks. Iona, can you hold her?'],
    ['call',4.3,'Iona','I’ve got her. Come alongside or light the way for the harbour launch.'],
  ];
  return [
    ['return',4.6,'Iona',route==='beacon'?'Your light brought the launch right to us. Everyone’s ashore.':
      'You held her steady for every last passenger. Everyone’s ashore.'],
    ['notice',2.6,'','Under the wet race notice, the old sign still reads “Last boat 6 PM”.'],
    ['photo',2.9,'Captain',rivet?'I still have that cup.':'That’s the day Rivet pulled you out.'],
    ['banks',5.2,'Iona','Mum finished at seven. I thought I could swim across and walk her home.'],
    ['wipe',3.9,'Iona',rivet?'I know. I polish it every time I visit.':'They gave him a cup for saving me.'],
    ['reaction',3.8,'Iona','They still stop at six.'],
    ['write',3.6,'Captain','How many of you finish at seven?'],
    ['answer',2.7,'Iona','Which bank?'],
    ['post',2.8,'Captain',rivet?'Both. I’ll put my answer up at East Bridge.':'Both. I’ll put the call for a crew up at East Bridge.'],
  ];
}

const button=(id:string,label:string)=>`<button type="button" data-quay-film="${id}">${label}</button>`;
import type {SpeechTrack} from '../render/creatures/SpeechTrack'
type Stage<S extends string,V extends string>={rivetSpeech?:(speaker:string)=>SpeechTrack|undefined,rivetNarration?:boolean,render:(shot:S,speaker:V,k:number,dt:number)=>void,dispose:()=>void};
type Film<S extends string,V extends string>={
  scene:string,title:string,cls:QuayOptions['cls'],book?:'bank',beats:[S,number,V,string][],
  stage:()=>Stage<S,V>,voiceIndex:Record<Exclude<V,''>,number>,
  score:(shot:S)=>'quiet'|'atlas',
  cut:(shot:S)=>void, sound:(shot:S,age:number,index:number)=>number
};
/** Shared playback, captions, keyboard, local voice and reduced-motion lifecycle.
 * The stage and soundtrack are supplied by each chapter. */
export class QuayScreen<S extends string,V extends string> {
  private readonly root=document.createElement('section');
  private readonly beats:[S,number,V,string][];
  private stage?:Stage<S,V>;
  private index=0;
  private age=0;
  private notes=0;
  private ended=false;
  private auto=true;
  private voice=false;
  private speaking?:SpeechSynthesisUtterance;
  private readonly listeners=new AbortController();
  private get beat(){return this.beats[this.index]}
  get score():'quiet'|'atlas' {
    return this.options.score(this.beat[0]);
  }
  private control(id:string) {
    return this.root.querySelector<HTMLButtonElement>(`[data-quay-film="${id}"]`)!;
  }
  constructor(private g:Game,host:HTMLElement,private options:Film<S,V>,private finish:(complete:boolean)=>void) {
    const {title,beats}=options;
    this.beats=beats;
    const root=this.root;
    root.className='quay-film';
    root.dataset.scene=options.scene;
    root.setAttribute('aria-label',title+' cutscene');
    root.innerHTML=`<header><div><small>Gull Quay</small><span>${title}</span></div>
      <nav>${button('voice','Read aloud')}${button('auto','Auto')}${button('skip','Skip scene ↠')}</nav></header>
      <div class="qf-caption" aria-live="polite" aria-atomic="true"><strong></strong><p></p></div>
      <footer>${button('back','‹ Back')}<div class="qf-progress"><i></i></div><output></output>${button('next','Next ›')}</footer>`;
    if(options.book==='bank'){
      root.classList.add('bank-film');
      root.querySelectorAll<HTMLElement>('[data-quay-film]').forEach(b=>b.dataset.bankFilm=b.dataset.quayFilm);
    }
    host.appendChild(root);
    try {
      this.voice=localStorage.getItem('frontline.bell.voice')==='on';
      this.auto=localStorage.getItem('frontline.bell.auto')!=='off';
    }catch{/* Device storage may be unavailable. */}
    const signal=this.listeners.signal;
    if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',()=>this.settings(),{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.silence()},{signal});
    root.addEventListener('click',event=>{
      const id=(event.target as Element).closest<HTMLButtonElement>('[data-quay-film]')?.dataset.quayFilm;
      if(!id || this.ended)return;
      event.stopPropagation();
      if(id==='auto'||id==='voice') {
        this[id]=!this[id];
        try {localStorage.setItem('frontline.bell.'+id,this[id]?'on':'off')}catch{/* Session only. */}
        this.settings();
        if(id==='voice')this.read();
      } else if(id==='skip')this.end(true);
      else this.go(id==='back'?-1:1);
    },{signal});
    try{this.stage=options.stage()}catch(error){this.fallback(error)}
    this.settings();
    this.show();
  }
  private fallback(error:unknown) {
    console.warn('Using still captions for Gull Quay.',error);
    this.stage?.dispose();
    this.stage=undefined;
    this.root.style.setProperty('--qf-still',`url("${new URL('./fields/coast.jpg',document.baseURI).href}")`);
  }
  private voices() {
    return 'speechSynthesis' in window?speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en')):[];
  }
  private settings() {
    const voice=this.control('voice'), auto=this.control('auto');
    voice.hidden=!this.voices().length;
    voice.textContent=this.voice?'Voice on':'Read aloud';
    auto.textContent=this.auto?'Auto on':'Auto off';
    voice.setAttribute('aria-pressed',String(this.voice));
    auto.setAttribute('aria-pressed',String(this.auto));
  }
  private recording?:{media:HTMLAudioElement,track:SpeechTrack,listeners:AbortController}
  // An authored take is scoped to the exact current line. Loading and choosing the
  // recording is the caller's responsibility. Never infer phonemes from a caption.
  async playRecording(line:string,media:HTMLAudioElement,cues:readonly (readonly [number,string])[]){
    const [,,role,text]=this.beat
    const track=this.stage?.rivetSpeech?.(role)
    if(this.ended||!track||line!==text||media.readyState<1||!media.currentSrc)return false
    this.silence()
    track.playCues(media,cues)
    const listeners=new AbortController(), take=this.recording={media,track,listeners}
    const end=()=>{
      if(this.recording!==take)return
      this.silence()
      if(this.stage)this.stage.rivetNarration=false
    }
    for(const event of ['ended','error','emptied','abort'])media.addEventListener(event,end,{signal:listeners.signal})
    media.currentTime=0
    media.loop=false
    media.volume=this.g.settings.data.master*this.g.settings.data.radio
    try{await media.play();return this.recording===take}
    catch{end();return false}
  }
  private silence() {
    if(this.recording){
      const {listeners,track,media}=this.recording
      this.recording=undefined
      listeners.abort()
      media.pause()
      track.stop()
    }
    if(this.stage)this.stage.rivetNarration=false;
    if(this.speaking){this.speaking=undefined;speechSynthesis.cancel()}
  }
  private read(newBeat=false) {
    this.silence();
    // Only a fresh caption-only beat may start procedural dialogue again.
    if(newBeat&&this.stage&&!this.voice)this.stage.rivetNarration=undefined;
    const [,,role,line]=this.beat;
    const {master,radio}=this.g.settings.data;
    if(!role||!this.voice||!master||!radio)return;
    const voices=this.voices();
    if(!voices.length)return;
    const u=this.speaking=new SpeechSynthesisUtterance(line);
    u.voice=voices[this.options.voiceIndex[role as Exclude<V,''>]%voices.length];
    u.rate=.94;
    u.volume=master*radio;
    const motion=(active:boolean)=>{
      if(this.speaking===u&&this.stage)this.stage.rivetNarration=active;
    };
    motion(false);
    u.onstart=u.onresume=()=>motion(true);
    u.onpause=()=>motion(false);
    u.onend=u.onerror=()=>{motion(false);if(this.speaking===u)this.speaking=undefined};
    speechSynthesis.speak(u);
  }
  private show() {
    this.age=this.notes=0;
    const [shot,,role,line]=this.beat;
    const root=this.root, next=this.control('next');
    root.dataset.shot=shot;
    root.querySelector('strong')!.textContent=role==='Captain'?
      (this.options.cls==='engineer'?'You · Rivet':'You · Captain'):role;
    root.querySelector('p')!.textContent=line;
    root.querySelector('output')!.textContent=`${this.index+1} / ${this.beats.length}`;
    this.control('back').disabled=this.index===0;
    next.textContent=this.index===this.beats.length-1?'Continue ›':'Next ›';
    this.read(true);
    this.options.cut(shot);
  }
  private end(complete:boolean) {
    if(this.ended)return;
    this.ended=true;
    this.silence();
    this.finish(complete);
  }
  private go(amount:number) {
    if(this.index+amount>=this.beats.length)return this.end(true);
    if(this.index+amount<0)return;
    this.index+=amount;
    this.show();
  }
  key(code:string) {
    if(this.ended)return;
    if(code==='Escape')this.end(false);
    if(code==='ArrowLeft')this.go(-1);
    if(code==='Space'||code==='Enter'||code==='ArrowRight')this.go(1);
  }
  frame(dt:number) {
    if(document.hidden||this.ended)return;
    const [shot,seconds,role]=this.beat;
    const ratio=Math.min(1,this.age/seconds);
    try{this.stage?.render(shot,role,ratio,Math.min(dt,.067))}catch(error){this.fallback(error)}
    this.root.querySelector('i')!.style.transform=`scaleX(${(this.index+ratio)/this.beats.length})`;
    this.notes=this.options.sound(shot,this.age,this.notes);
    this.age+=Math.min(dt,.25);
    if(this.speaking&&this.age>seconds+7)this.silence();
    if(this.auto&&!this.speaking&&!this.recording&&this.age>=seconds)this.go(1);
  }
  dispose() {
    this.ended=true;
    this.silence();
    this.listeners.abort();
    this.stage?.dispose();
    this.stage=undefined;
    this.root.remove();
  }
}

export class QuayFilm extends QuayScreen<QuayShot,Beat[2]> {
  constructor(g:Game,host:HTMLElement,options:QuayOptions,finish:(complete:boolean)=>void){
    const a=g.audio;
    super(g,host,{
      title:{intro:'Last Boat at Six',turn:'Beyond the last buoy',pier:'The night crossing'}[options.scene],
      scene:options.scene,cls:options.cls,beats:quayScript(options),stage:()=>new QuayStage(g,options),
      voiceIndex:{Captain:0,Iona:1,Rivet:2},
      score:shot=>options.scene==='intro'||shot==='post'?'atlas':'quiet',
      cut:shot=>{
        if(shot==='offer'||shot==='photo'||shot==='notice'||shot==='write')a.play('cloth','sfx',.29,.72);
        if(shot==='ferry')a.play('carHorn','sfx',.34,.45);
        if(shot==='post')a.storyNote('chord');
        if(shot==='return')a.play('hatch','sfx',.18,.62);
        if(shot!=='reaction')a.play('whiz','amb',.105,.23);
      },
      sound:(shot,age,n)=>{
        if((shot==='dock'||shot==='return')&&n<3&&age>.12+n*(shot==='dock'?.31:.64))a.piano([1,4,5][n++],true);
        if(shot==='write'&&n<4&&age>.24+.65*n)a.play('cloth','sfx',.16,1.33+.13*n++);
        return n;
      }
    },finish);
  }
}
