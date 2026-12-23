import type {Match} from '../sim/Match';
import type {Soldier} from '../sim/Soldier';

const lines={
  greet:['Morning, captain. Saved you a spot.','Good to see you again.','I packed a little extra for the road.'],
  memory:['Still owe you tea from last time.','Same crew, same promise.','Another page for the field journal.'],
  board:['All aboard. Watch the bumps!','Mind my tail, please.','Save me the window seat.'],
  thanks:['Thanks. I can walk from here.','I knew you’d find me.','That was close. I owe you one.'],
  help:['Easy now. Take my paw.','There we are. Catch your breath.','Up you get. Stay near me.'],
  capture:['That banner looks good up there.','We did that together.','A fine place for a rest.'],
  winter:['Listen to the snow underfoot.','I can barely feel my ears.','Hot cider when we get home?'],
  castle:['Those bells carry for miles.','The old stones remember us.','Hear that echo?'],
  field:['Look at the light between the trees.','Race you to the next bend?','I’ll keep the kettle warm.']
} as const;
type Topic=keyof typeof lines;

/** Presentation only. Never draw from the simulation RNG or replace an order. */
export class FieldDialogue {
  private recent:string[]=[];
  private next=0;
  private cursor=0;
  private idle=0;
  private greeting=true;
  private speaking=false;
  constructor(private m:Match){
    m.ev.on('radio',()=>{if(!this.speaking)this.next=Math.max(this.next,m.time+6)});
    m.ev.on('revive',({target,by}:{target:Soldier;by:Soldier|null})=>{
      if(by===m.player)this.say('thanks',target);
      else if(target===m.player&&by)this.say('help',by);
    });
    m.ev.on('enterVehicle',({s}:{s:Soldier})=>{if(s===m.player)this.say('board')});
    m.ev.on('capture',({team}:{team:number})=>{if(team===m.player.team)this.say('capture')});
  }
  update(winter:boolean) {
    const m=this.m;
    if(m.time<this.idle||m.time<3||m.player.state!=='alive')return;
    this.idle=m.time+6;
    if(m.player.suppress>.03||m.time<this.next)return;
    const topic=this.greeting?'greet':winter?'winter':m.battle.mode==='siege'?'castle':'field';
    if(this.say(topic)){this.idle=m.time+52;this.greeting=false;}
  }
  private say(topic:Topic,speaker?:Soldier){
    const m=this.m;
    if(m.over||m.time<this.next||m.player.state!=='alive')return false;
    const choices=m.squad.filter(s=>s!==m.player&&s.companion&&s.state==='alive'&&s.dist2(m.player)<32*32);
    if(!choices.length)return false;
    const s=speaker??choices[this.cursor%choices.length];
    if(!s||!choices.includes(s))return false;
    if(topic==='greet'&&s.companion!.history.length)topic='memory';
    const bank=lines[topic],start=(s.id+this.cursor++)%bank.length;
    let line:string=bank[start];
    for(let i=1;i<bank.length&&this.recent.includes(line);i++)line=bank[(start+i)%bank.length];
    if(this.recent.includes(line))return false;
    this.recent.push(line);if(this.recent.length>5)this.recent.shift();
    this.next=m.time+14;
    if(!s.vehicle&&!s.celebration&&s.gestureUntil<m.time&&s.suppress<.05){
      s.gesture=topic==='capture'?'cheer':topic==='field'?'point':'wave';s.gestureUntil=m.time+1;
    }
    this.speaking=true;
    try{m.ev.emit('radio',{name:s.name,text:line,team:s.team})}finally{this.speaking=false}
    return true;
  }
}
