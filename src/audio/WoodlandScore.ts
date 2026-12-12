/** Original six-eight theme. A single audio-clock cursor keeps scene changes
 * on a beat, and expired notes are skipped after foreground interruptions. */
export type Cue='menu'|'atlas'|'deploy'|'field'|'active'|'win'|'loss'|'quiet';
type Voice='reed'|'strings'|'horn'|'drum';
export type Note={voice:Voice;midi:number;beats:number;level:number};
const phrase=[74,0,76,78,0,81,83,0,81,78,0,0,76,0,74,71,0,69,74,0,0,0,0,0,
  78,0,81,86,0,85,81,0,78,76,0,0,74,0,71,69,0,73,74,0,0,0,0,0];
const bass=[50,47,43,50,54,52,45,50];

export function scoreStep(cue:Cue,index:number):Note[]{
  const notes:Note[]=[];
  if(cue==='quiet')return notes;
  const i=index%48,bar=Math.floor(i/6),beat=i%6;
  const end=cue==='loss'||cue==='win';
  if(end&&index>=24)return notes;
  if(cue==='field'&&index%96>=48)return notes;
  const root=cue==='loss'?[47,43,45,47][bar]:bass[bar];
  const add=(voice:Voice,midi:number,beats:number,level:number)=>notes.push({voice,midi,beats,level});
  if(beat===0){
    add('strings',root,6.65,.088);
    add('strings',root+7,5.85,.041);
  }
  if(cue==='active'||cue==='deploy'){
    if(beat%3===0)add('drum',beat===0?38:45,.81,.084);
    if(beat===0||beat===4)add('horn',root+12,beat===0?2.7:1.45,.053);
  }
  if(cue==='atlas'||cue==='menu'){
    if(beat===3||beat===5)add('strings',root+(beat===3?12:19),1.1,.046);
  }
  const lead=cue==='loss'?[71,0,0,69,0,0,67,0,0,66,0,0,64,0,0,61,0,0,59][i]:phrase[i];
  if(lead&&cue!=='active'&&(cue!=='field'||beat%3===0))
    add(cue==='win'||cue==='deploy'?'horn':'reed',lead-(cue==='atlas'?12:0),i%24===18?4.6:beat%3===0?1.95:.92,cue==='field'?.033:.077);
  return notes;
}

export class WoodlandScore {
  private waves:Record<Voice,PeriodicWave>;
  private next=0;
  private step=0;
  private cue:Cue='quiet';
  private mix:GainNode;
  constructor(private ctx:AudioContext,out:GainNode){
    const wave=(a:number[])=>ctx.createPeriodicWave(new Float32Array(a.length),new Float32Array(a));
    this.waves={reed:wave([0,1,.13,.22,.035,.045]),strings:wave([0,1,.42,.24,.18,.12,.08,.03]),
      horn:wave([0,1,.68,.29,.095,.06]),drum:wave([0,1,.2,.08])};
    this.mix=ctx.createGain();this.mix.connect(out);
  }
  update(cue:Cue){
    const now=this.ctx.currentTime;
    if(cue!==this.cue){
      this.cue=cue;this.step=0;this.next=now+.12;
      this.mix.gain.setTargetAtTime(cue==='quiet'?0:cue==='active'?.55:1,now,.15);
    }
    if(cue==='quiet')return;
    if(this.next<now)this.next=now+.02;
    const period=cue==='active'?.218:cue==='loss'?.365:cue==='field'?.34:.28;
    while(this.next<now+.105){
      for(const note of scoreStep(cue,this.step))this.play(note,this.next,period);
      this.next+=period;this.step++;
    }
  }
  private play(note:Note,t:number,beat:number){
    const ctx=this.ctx,o=ctx.createOscillator(),env=ctx.createGain(),f=440*2**((note.midi-69)/12);
    const dur=beat*note.beats,attack=note.voice==='drum'?.004:note.voice==='strings'?Math.min(.21,dur*.23):.046;
    o.setPeriodicWave(this.waves[note.voice]);
    o.frequency.setValueAtTime(f,t);
    if(note.voice==='drum')o.frequency.exponentialRampToValueAtTime(f*.45,t+dur);
    else o.detune.linearRampToValueAtTime(note.voice==='strings'?-4:3,t+dur);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(note.level,t+attack);
    env.gain.exponentialRampToValueAtTime(note.level*.62,t+dur*.78);
    env.gain.exponentialRampToValueAtTime(.0001,t+dur+.12);
    o.connect(env);env.connect(this.mix);o.start(t);o.stop(t+dur+.14);
    o.onended=()=>{o.disconnect();env.disconnect()};
  }
}
