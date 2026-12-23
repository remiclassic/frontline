import type { OrderType } from './AI';
import type { BlackwakeRun, WakeActor, WakeFixture } from './Blackwake';
import { castWake, focusHeight, wakeRay } from './BlackwakeAim';
import { bearing, DungeonFloor, offset, range, type FloorPoint } from './DungeonFloor';
import { angleDiff, distToSegment } from '../core/math';
import { turnToward } from './Facing';

export type WakeOrder=Exclude<OrderType,'none'>|'medic'|'ammo';
const actions={follow:'Follow',attack:'Attack',hold:'Hold',defend:'Defend',regroup:'Regroup'};
const active=(f:WakeActor)=>f.hp>0&&!f.armor&&!f.invulnerable;
const eye=1.5;
type Terrain=DungeonFloor<WakeFixture>;

/** The second member occupies the forward wing, like a match squad. Each
 * decision separates the destination from the direction of the next shot.
 * Travel uses the live floor graph. Sight and hits use the player's 3D cast. */
export class BlackwakeCompanion{
  order:keyof typeof actions='follow';
  request?:'medic'|'ammo';
  aid=0;
  supplied=false;
  target?:WakeActor;
  pitch=0;
  reload=0;
  stats={shots:0,hits:0,kills:0,damage:0,healing:0};
  private burst=0;
  private marked?:{actor:WakeActor,until:number};
  private left=0;
  private think=0;
  private guard={x:0,z:0};
  private post={x:0,z:0};
  private side=-1;
  private heading=Math.PI;
  private aimed=false;
  private activity='';
  private busy=0;
  private get tight(){return this.order==='regroup'||!!this.request}
  get aiming(){return !!this.target&&this.aimed&&!this.reload}
  get status(){
    if(this.busy>0)return this.activity;
    if(this.request)return this.request==='medic'?'Medic':'Resupply';
    if(this.reload)return 'Reloading';
    if(this.aiming)return this.burst?'Firing':'Covering';
    if(this.target&&this.order!=='hold')return 'Flanking';
    return actions[this.order];
  }
  mark(actor:WakeActor,until:number){
    this.marked={actor,until};
    this.think=0;
  }
  command(order:WakeOrder,run:BlackwakeRun){
    this.think=0;
    this.busy=0;
    if(order==='ammo'||order==='medic'){
      this.request=order;
    }else{
      this.request=undefined;
      this.order=order;
      this.guard={x:run.hero.x,z:run.hero.z};
    }
  }
  delivered(what:string){
    this.request=undefined;
    this.activity=what;this.busy=1.6;this.think=0;
  }
  private sight(r:BlackwakeRun,from:FloorPoint,f:WakeActor){
    const x=f.x-from.x,z=f.z-from.z,origin={x:from.x,z:from.z,y:r.floorAt(from.x,from.z)+eye};
    const dy=focusHeight(f)-origin.y,n=Math.max(.01,Math.hypot(x,dy,z));
    if(n>28)return false;
    if(distToSegment(r.hero.x,r.hero.z,from.x,from.z,f.x,f.z)<.66&&range(f,r.hero)>1.25)return false;
    return wakeRay(origin,{x:x/n,y:dy/n,z:z/n},r.fixtures,n,0,r.floorAt)>=n-f.r*.65;
  }

  private select(r:BlackwakeRun,now:number){
    const a=r.ally,anchor=this.order==='hold'||this.order==='defend'?this.guard:r.hero;
    let best=Infinity,next:WakeActor|undefined;
    if(this.marked&&(!this.marked.actor.hp||this.marked.until<=now))this.marked=undefined;
    for(const f of r.foes){
      if(!active(f)||r.obscured?.(a,f))continue;
      const d=range(a,f),threat=range(anchor,f),marked=f===this.marked?.actor;
      if(this.order!=='attack'&&Math.min(d,threat)>(marked?28:24))continue;
      const visible=this.sight(r,a,f);
      if(!visible&&(this.order==='hold'||this.order!=='attack'&&threat>21))continue;
      // A nearby rushing foe can interrupt a burst. Otherwise favour
      // callers and finishing a wounded enemy over splitting the damage.
      const score=d*.65+threat*.35+(visible?0:24)-(marked&&visible?32:0)-(f.kind==='caller'?6:0)
        -(f.hp<=18?4:0)-(f===this.target?3:0)-(Math.min(d,threat)<4?8:0);
      if(score<best){next=f;best=score}
    }
    if(next!==this.target){
      if(next)a.cooldown=Math.max(a.cooldown,.24);
      this.burst=0;this.target=next;
    }
  }

  private formation(r:BlackwakeRun,floor:Terrain){
    const a=r.ally,p=r.hero,foe=this.target,close=this.tight;
    const anchor=!close&&(this.order==='hold'||this.order==='defend')?this.guard:p;
    const post=this.post;
    if(!close&&this.order==='hold'){
      post.x=anchor.x;post.z=anchor.z;return;
    }
    const forward=foe?bearing(anchor,foe):this.heading;
    const radius=close?2.2:this.order==='defend'?4:6;
    let best=Infinity,wing=this.side;
    post.x=anchor.x;post.z=anchor.z;
    // Search both wings, including a short rear step for a close attacker.
    // Never abandon the Captain to chase a target unless ordered forward.
    for(const side of [this.side,-this.side])for(const theta of [.58,1.18,1.91,2.55]){
      const q=offset(anchor,forward+theta*side,radius);
      if(floor.blocked(q,.58)||!floor.clear(anchor,q,.5))continue;
      if(r.fixtures.some(f=>f.kind==='trap'&&range(q,f)<3||f.kind==='sink'&&f.active&&Math.abs(q.x-f.x)<f.w/2))continue;
      const lane=foe?this.sight(r,q,foe):true;
      const score=theta*2+(side===this.side?0:1.1)+range(q,a)*.14+(lane?0:16)+(foe&&range(q,foe)<5?7:0);
      if(score<best){best=score;post.x=q.x;post.z=q.z;wing=side}
    }
    this.side=wing;
    if(!close&&this.order==='attack'&&foe&&!this.sight(r,a,foe)&&range(a,foe)>5){
      // Use the nav graph to clear a corner on the way to the objective.
      post.x=foe.x;post.z=foe.z;
    }
  }
  plan(r:BlackwakeRun,floor:Terrain,dt:number,now:number){
    const a=r.ally;
    this.aimed=false;this.busy-=dt;this.think-=dt;
    this.aid=Math.max(0,this.aid-dt);
    this.reload=Math.max(0,this.reload-dt);
    this.heading=turnToward(this.heading,r.hero.yaw,dt,2.5,3);
    if(this.think<=0||this.target&&!active(this.target)){
      this.think=.22;
      this.select(r,now);
      this.formation(r,floor);
    }
    if(range(a,this.post)>.88)return this.post;
  }
  /** Resolve a short burst against actual geometry. A door shutting,
   * an intervening enemy or a newly shielded singer can waste a shot. */
  shoot(r:BlackwakeRun,previousYaw:number,dt:number){
    const a=r.ally,f=this.target;
    if(!f||!active(f)||range(a,f)>28){
      this.pitch=0;return;
    }
    const yaw=bearing(a,f);
    a.yaw=turnToward(previousYaw,yaw,dt,8,22);
    const origin={x:a.x,y:r.floorAt(a.x,a.z)+eye,z:a.z};
    this.pitch=Math.atan2(focusHeight(f)-origin.y,range(a,f));
    if(this.reload||a.stun||Math.abs(angleDiff(a.yaw,yaw))>.09||r.obscured?.(a,f))return;
    this.aimed=this.sight(r,a,f);
    if(!this.aimed||a.cooldown>0)return;
    const shot=castWake(origin,a.yaw+Math.PI,this.pitch,r.fixtures,r.foes,r.floorAt);
    a.attack=.13;
    this.stats.shots++;
    if(!this.left)this.left=18;
    this.burst=(this.burst+1)%3;
    a.cooldown=this.burst?.14:r.options.medic?1.36:1.49;
    if(!--this.left)a.cooldown=this.reload=2.35;
    return {origin,...shot};
  }
}
