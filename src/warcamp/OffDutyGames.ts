import { clamp } from '../core/math';

export const tunes=[
  {id:'sausage' as const,name:'The Stolen Sausage',keys:[0,2,4,4,5,4,2,0]},
  {id:'waltz' as const,name:'A Waltz for Two Left Feet',keys:[3,5,7,6,4,2,1,3,2,0]},
  {id:'chandelier' as const,name:'Last Call for the Chandelier',keys:[4,2,3,4,5,7,7,6,4,1,2,0]},
];

/** Hear a request, then play it at any speed. Free play uses the same octave. */
export class Piano {
  song=-1;
  cursor=0;
  misses=0;
  note=-1;
  private sustain=0;
  private delay=0;
  private listen=-1;
  get tune(){return tunes[this.song];}
  get playing(){return this.listen>=0;}
  get complete(){return !!this.tune&&this.cursor===this.tune.keys.length;}
  request(song:number) {
    this.song=song;
    this.cursor=this.misses=this.delay=this.sustain=0;
    this.note=-1;
    this.listen=this.tune?0:-1;
  }
  private sound(key:number) {
    this.note=key;
    this.sustain=.22;
    return key;
  }
  strike(key:number){
    if(key<0||key>7||!Number.isInteger(key))return;
    this.listen=-1;
    if(this.tune&&!this.complete){
      if(this.tune.keys[this.cursor]===key)this.cursor++;
      else this.misses++;
    }
    return this.sound(key);
  }
  tick(dt:number){
    if((this.sustain-=dt)<=0)this.note=-1;
    if(!this.playing || (this.delay-=dt)>0)return;
    this.delay+=.38;
    if(this.listen===this.tune.keys.length){this.listen=-1;return;}
    return this.sound(this.tune.keys[this.listen++]);
  }
}

export const moves=['Punch','Duck','Block'] as const;
const tells=['Biscuit stops to flex','Here comes the haymaker','Paws up, quick jab!'];
const calls=['POW!','WHOOSH!','CLONK!'];
const cheers=['Clean as a whistle!','He punched his own hat!','The crowd goes nuts!'];
const heckles=['That one rattled the cutlery.','You zigged. Biscuit also zigged.','Nell gives the floor a point.'];

/** Cue, response and recovery each get their own beat, so a held key
 * cannot skip through the exchanges. The loser wears the last pie. */
export class Brawl {
  phase:'ready'|'cue'|'impact'|'over'='ready';
  player=0;
  biscuit=0;
  cue=0;
  answer=-1;
  time=0;
  limit=0;
  get correct(){return this.cue===this.answer;}
  get won(){return this.player===5;}
  get impact(){return this.phase==='impact'?this.time:Infinity;}
  get caption(){
    if(this.phase==='ready')return 'Biscuit stole your pie. Loser wears the next one.';
    if(this.phase==='over')return this.won?'You win! Biscuit gets his just desserts.':'Biscuit wins. You get the custard hat.';
    if(this.phase==='cue')return tells[this.cue]+' · '+moves[this.cue]+'!';
    return this.correct?calls[this.cue]+' '+cheers[this.cue]:heckles[this.cue];
  }
  begin(){
    this.player=this.biscuit=0;
    this.next();
  }
  private next(){
    this.phase='cue';
    this.time=0;
    this.cue=Math.floor(Math.random()*moves.length);
    this.answer=-1;
    this.limit=1.85-.09*(this.player+this.biscuit);
  }
  respond(index:number) {
    if(this.phase!=='cue')return false;
    this.answer=index;
    if(this.correct)this.player++;
    else this.biscuit++;
    this.time=0;
    this.phase='impact';
    return true;
  }
  tick(dt:number,relaxed:boolean){
    this.time+=dt;
    if(this.phase==='cue'&&!relaxed&&this.time>=this.limit)return this.respond(-1);
    if(this.phase==='impact'&&this.time>=.95){
      if(this.won||this.biscuit===5){this.phase='over';this.time=0;}
      else this.next();
    }
    return false;
  }
}

/** One rep per pass. The next target starts fresh after the lift animation. */
export class Workout {
  reps=0;
  hits=0;
  streak=0;
  time=0;
  duration=0;
  target=0;
  hit=false;
  phase:'ready'|'lift'|'rest'|'over'='ready';
  get progress(){return this.duration?clamp(this.time/this.duration,0,1):0;}
  get width(){return this.quick?.19:.29;}
  constructor(readonly quick=false){}
  private next(){
    this.phase='lift';
    this.target=.36+Math.random()*.42;
    this.duration=(this.quick?1.65:2.4)-this.reps*.065;
    this.time=0;
  }
  start(){
    this.reps=this.hits=this.streak=0;
    this.next();
  }
  lift(){
    if(this.phase!=='lift')return;
    this.hit=Math.abs(this.progress-this.target)<=this.width/2;
    this.reps++;
    if(this.hit){this.hits++;this.streak++;}
    else this.streak=0;
    this.time=0;
    this.phase='rest';
    return this.hit;
  }
  tick(dt:number){
    this.time+=dt;
    if(this.phase==='lift'&&this.time>=this.duration)return this.lift();
    if(this.phase==='rest'&&this.time>=.8){
      if(this.reps===8)this.phase='over';
      else this.next();
    }
  }
  get caption(){
    if(this.phase==='over')return this.hits===8?'Eight perfect lifts! I’m putting your name on my cape.':
      this.hits>4?'Beautiful. You’ve earned the good towel.':'You lifted my spirits. Those count.';
    if(this.phase==='lift')return 'Lift when the diamond reaches the gold band.';
    if(this.hit)return ['Yes! Give it some sparkle!','That’s one for the mirror!','Now you’re showing off.','Breathe in. Radiate.'][this.streak%4];
    return ['The floor caught it. Good teamwork!','My tassels were distracting, weren’t they?','A lovely curtsy. We’re lifting.'][this.reps%3];
  }
}
