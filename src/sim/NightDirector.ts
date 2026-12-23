import type { Match } from './Match';
import type { ZombieKind } from './Soldier';

// One named ambush per wave. Use the existing wave budget, so a surge
// brings the pack together without quietly adding an extra wave.
const ambushes={
  rush: {name:'Rooftop rush', hint:'Low skitters on both flanks', mix:['skitter','runner','skitter','husk','skitter']},
  rot: {name:'Sour rain', hint:'Blights mark the ground · Keep moving', mix:['blight','husk','runner','blight','husk']},
  march: {name:'Funeral march', hint:'A Goliath leads the procession', mix:['colossus','husk','husk','howler','husk']},
  howl: {name:'Screaming streets',hint:'Silence the Howlers before the runners arrive',mix:['howler','runner','husk','howler','runner']},
} as const;
type Ambush=keyof typeof ambushes;

export class NightDirector {
  private deck:Ambush[]=[];
  private kind:Ambush='rush';
  private threshold=0;
  private queued=false;
  private resting=0;
  private recoveries=0;
  private danger=0;
  private warning=0;
  private active=0;
  private clear=false;
  get surge(){return this.active>0 || this.warning>0 ? ambushes[this.kind]:undefined;}
  get incoming(){return this.warning;}
  get flanking(){return this.active>0 && this.kind==='rush';}
  get pause(){return this.resting>0 || this.warning>0;}
  get rushing(){return this.active>0;}
  get tempo(){return this.rushing?2.6:this.clear?1.35:1;}

  constructor(private m:Match){}

  plan(wave:number,queue:ZombieKind[]){
    this.resting=this.danger=this.warning=this.active=this.recoveries=0;
    this.queued=wave>=2;
    if(!this.queued)return;
    // Introduce the small, ranged and heavy silhouettes on successive
    // waves. No repeat ambushes on a complete five-wave run.
    const options=(Object.keys(ambushes) as Ambush[]).filter(k=>!this.deck.includes(k) &&
      (wave>=4 || k!=='march') && (wave>=3 || k!=='rot'));
    this.kind=options[Math.floor(Math.random()*options.length)]??'rush';
    this.deck.push(this.kind);
    const start=Math.max(9,Math.floor(queue.length*(.42+Math.random()*.19)));
    this.threshold=queue.length-start;
    queue.splice(start,5,...ambushes[this.kind].mix);
    if(wave>=2)queue[2]='skitter';
    if(wave>=3)queue[8]='blight';
    if(wave>=4 && this.kind!=='march')queue[12]='colossus';
  }

  tick(dt:number,left:number,alive:number){
    if(this.resting>0){this.resting=Math.max(0,this.resting-dt);return;}
    const p=this.m.player;
    const struggling=p.state!=='alive'||p.hp<=28||this.m.squad.filter(a=>a.state==='alive').length<=2;
    this.clear=!struggling && alive<3 && p.hp>=65;
    this.danger=Math.max(0,this.danger+(struggling?dt:-dt*2));
    if(this.danger>=1 && this.recoveries<2 && left>0){
      this.recoveries++;
      this.danger=this.active=0;
      this.resting=4.5;
      this.m.ev.emit('nightRelief');
      return;
    }
    if(this.warning>0){
      this.warning=Math.max(0,this.warning-dt);
      if(!this.warning)this.active=4.5;
    }else if(this.queued && left<=this.threshold){
      this.queued=false;
      this.warning=2.6;
      this.m.ev.emit('nightAmbush',ambushes[this.kind]);
    }else this.active=Math.max(0,this.active-dt);
  }
}
