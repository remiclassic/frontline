import { Vector3 } from 'three/webgpu';
import { angleDiff } from '../core/math';
import type { Trail, Task } from '../core/TideAtlas';
import type { Frontier } from './Frontier';
import type { Soldier } from './Soldier';

type Notice=(title:string,body:string)=>void;
type Destination=Readonly<{x:number,y:number,z:number}>;
const delays:Partial<Record<Task,number>>={search:2.4,beacon:5,drive:1.25,hold:18,lift:6,cache:2};
const moving=new Set<Task>(['hunt','duel','boss','recover','escape']);
/** Field events are bound to real frontier objects. The player can discover
 * them in an ordinary sortie. Replay and non-player kills never settle them. */
export class TrailEncounter{
  private timer=0;
  private alarm=0;
  private expected=0;
  private count=0;
  private serial=0;
  private contact?:Soldier;
  private retry=0;
  private clock=0;
  private active=false;
  private announced=false;
  private seenLife=0;
  private rally=false;
  private start=new Vector3();
  private origin=new Vector3();
  target=new Vector3();
  get step(){return this.t.steps[this.index]}
  get complete(){return this.index>=this.t.steps.length}
  get static(){return !this.complete&&(this.rally||!moving.has(this.step.task))}
  get visible(){return !this.complete&&(this.active||this.index>0||this.distance<115)}
  get progress(){return this.timer/(delays[this.step?.task]??1)}
  get distance(){return this.target.distanceTo(this.position)}
  private get position(){const p=this.f.m.player;return p.vehicle?.pos??p.pos}
  // At the second desert mirror rotate through the directions carved into the first.
  private get mirror(){return this.t.id==='sun'&&this.step?.task==='beacon'}
  private get alignment(){return angleDiff(this.f.m.player.yaw,[0,-Math.PI/2,Math.PI][Math.min(2,Math.floor(this.timer*3/5))])}
  get label(){
    if(this.complete)return 'Route charted';
    const task=this.step.task;
    if(task==='escape'&&this.rally)return 'Recover the escape route';
    if(this.mirror&&this.distance<7&&!this.f.m.player.vehicle){
      const a=this.alignment;
      return 'Align · Face '+['north','east','south'][Math.min(2,Math.floor(this.timer*3/5))]+' · '+(Math.abs(a)<.27?'Hold':a>0?'turn left':'turn right');
    }
    if(task==='hunt')return 'Roaming pack · '+Math.min(2,this.count)+' / 2';
    if(task==='race')return this.rally?'Return to restart':this.step.goal+' · '+Math.ceil(this.clock)+'s';
    if(task==='hold'&&this.timer>0)return 'Defend · '+Math.ceil(18-this.timer)+'s';
    if(task==='drive'&&this.distance<14&&!this.f.m.player.vehicle)return 'Bring a vehicle here';
    if(this.static&&this.distance<10&&task!=='drive'&&this.f.m.player.vehicle)return 'Dismount to investigate';
    return this.step.goal;
  }
  constructor(private f:Frontier,readonly t:Trail,public index:number,private award:(index:number)=>{ok:boolean,message:string},
    private notice:Notice){
    const {m}=f;
    this.assign();
    m.ev.on('kill',({attacker,target}:{attacker:Soldier|null,target:Soldier})=>{
      if(this.step?.task==='duel'&&this.contact===target&&attacker===m.player&&target.team!==m.player.team)this.count=1;
    });
    m.ev.on('wildPickup',()=>{if(this.step?.task==='recover')this.count=1});
  }
  private at(pos:Destination){this.target.set(pos.x,pos.y,pos.z)}
  private assign(){
    if(this.complete)return;
    const f=this.f,p=f.m.player,team=p.team,side=team?1:-1;
    this.contact=undefined;this.count=this.timer=this.alarm=0;
    this.serial=p.spawnCount;
    const hq=f.exits.find(q=>q.team===team&&q.kind==='hq')!;
    this.start.copy(hq.pos);
    this.rally=this.step.task==='escape'&&!this.active;
    this.clock=105;
    if(!this.index){
      this.origin.copy(f.landmark(hq.pos.x*.85,hq.pos.z*.88+side*21));
    }else if(this.step.task==='race'){
      // A restored sprint starts at the friendly depot, never in transit.
      this.start.copy(this.active?this.target:hq.pos);
      this.origin.copy(f.landmark(-this.start.x*.39,side*86));
      this.clock=Math.max(65,this.start.distanceTo(this.origin)/4.15);
    }else{
      const phase=this.index===1?-1:1;
      this.origin.copy(f.landmark(-side*phase*(48+this.t.id.length*5),side*phase*91));
    }
    this.at(this.origin);
    this.expected=this.tally();
    this.locate();
  }
  private tally(){
    let n=0;
    for(const [id,v] of Object.entries(this.f.kills))if(this.step.task==='hunt'||
      ['tidebreaker','thornback','stonemaw','worldbreaker','broodmother','frostfang','stormwing','nightstalker'].includes(id))n+=v;
    return n;
  }
  private locate(){
    const {f}=this,p=f.m.player,task=this.step.task;
    if(task==='escape'){this.at(this.rally?this.origin:f.exitFor(p.team,this.position).pos);return}
    if(task==='duel'){
      if(!this.contact||this.contact.state!=='alive'){
        const enemies=f.m.teams[1-p.team].filter(s=>s.state==='alive'&&!s.isPlayer);
        this.contact=enemies.find(s=>s.cls==='leader')??enemies[0];
        if(this.contact)this.contact.name=this.t.id==='veil'?'Marshal Vesper':'Ivory Standard';
      }
      if(this.contact)this.at(this.contact.vehicle?.pos??this.contact.pos);
      return;
    }
    if(task==='recover'||task==='hunt'||task==='boss'){
      const targets=task==='recover'?f.sites.filter(q=>q.count>0):
        f.wild.beasts.filter(q=>q.hp>0&&(task!=='boss'||q.heavy));
      let closest=Infinity;
      for(const q of targets){
        const d=q.pos.distanceToSquared(this.position);
        if(d<closest){closest=d;this.at(q.pos)}
      }
    }
  }
  update(dt:number){
    const {f}=this,m=f.m,p=m.player;
    if(this.complete||m.over||!p.spawnCount||p.state!=='alive'||dt<=0)return;
    if(!this.active){
      if(this.distance>54&&!this.index)return;
      this.active=true;
      if(!this.announced){this.notice(this.t.name,this.step.goal);this.announced=true}
    }
    if(this.retry>0){this.retry-=dt;return}
    const task=this.step.task;
    if(this.serial!==p.spawnCount){
      this.serial=p.spawnCount;
      if(task==='escape'&&this.seenLife)this.rally=true;
      if(task==='race'&&this.seenLife)this.rally=true;
      this.timer=0;
    }
    this.seenLife=this.serial;
    if(this.rally){
      this.at(task==='escape'?this.origin:this.start);
      if(this.distance>10)return;
      this.rally=false;
      if(task==='race'){this.clock=Math.max(65,this.start.distanceTo(this.origin)/4.15);this.at(this.origin)}
      this.notice(this.t.name,this.step.goal);
    }
    this.locate();
    switch(task){
      case 'duel':case 'recover':if(!this.count)return;break;
      case 'escape':if(!f.atExit(p.team,this.position)||p.vehicle&&p.vehicle.alt>1)return;break;
      case 'hunt':case 'boss':
        this.count=this.tally()-this.expected;
        if(this.count<(task==='hunt'?2:1))return;
        break;
      case 'race':
        this.clock-=dt;
        if(this.clock<=0){this.rally=true;this.notice(this.t.name,'Return to the starting flare for another run.');return}
        if(this.distance>12||this.t.id==='flight'&&!p.vehicle)return;
        break;
      default:{
        const radius=task==='hold'?15:task==='drive'?11:7;
        if(this.distance>radius||(task==='drive'?!p.vehicle:!!p.vehicle)){
          this.timer=Math.max(0,this.timer-dt*1.6);return;
        }
        if((task==='beacon'||task==='hold'||task==='lift')&&(this.alarm-=dt)<=0){
          f.wild.disturb(this.origin.x,this.origin.z);this.alarm=7;
        }
        if(this.mirror&&Math.abs(this.alignment)>.27)return;
        if(task==='hold'&&m.enemyNear(p.team,this.target.x,this.target.z,radius)){
          this.timer=Math.max(0,this.timer-dt*.5);return;
        }
        this.timer+=dt;
        if(this.timer<(delays[task]??1))return;
        break;
      }
    }
    const result=this.award(this.index);
    if(!result.ok){this.retry=8;this.notice('Discovery pending',result.message);return}
    const line=this.step.found;
    this.index++;
    this.notice(this.complete?this.t.name+' · Complete':this.t.name,line);
    m.notice(result.message,true);
    this.assign();
  }
}
