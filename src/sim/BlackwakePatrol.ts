import { clamp } from '../core/math';
import { bearing, offset, range, type DungeonFloor, type FloorPoint } from './DungeonFloor';
import type { WakeActor, WakeFixture } from './Blackwake';

type Floor=DungeonFloor<WakeFixture>;
type Motion={x:number,z:number,vx:number,vz:number};
type Order={
  target:WakeActor;
  side:number;
  rounds:number;
  planted:number;
  flank?:FloorPoint;
  nextMove:number;
};

function track(a:WakeActor):Motion{return {x:a.x,z:a.z,vx:0,vz:0}}
function sample(m:Motion,p:WakeActor,dt:number){
  // The enemies read recent movement. They never read player input,
  // and a warning on the floor cannot move after it has been placed.
  const blend=1-Math.exp(-9*dt);
  m.vx+=blend*(clamp((p.x-m.x)/dt,-8,8)-m.vx);
  m.vz+=blend*(clamp((p.z-m.z)/dt,-8,8)-m.vz);
  m.x=p.x;m.z=p.z;
}

/** One command group per area. Contact alerts nearby sentries. When a
 * player ducks behind cover, a watcher leaves the old firing line to find
 * a new one. Hounds and wardens contest the route the player is using. */
export class BlackwakePatrol{
  private orders=new Map<WakeActor,Order>();
  private nextShot=0;
  private nextRush=0;
  private think=0;
  private heroMotion:Motion;
  private allyMotion:Motion;
  constructor(private floor:Floor,private hero:WakeActor,private ally:WakeActor){
    this.heroMotion=track(hero);this.allyMotion=track(ally);
  }

  update(time:number,dt:number,foes:WakeActor[],party:WakeActor[],coast:boolean,
      obscured?:(a:WakeActor,b:WakeActor)=>boolean){
    sample(this.heroMotion,this.hero,dt);
    sample(this.allyMotion,this.ally,dt);
    if(this.think>time)return;
    this.think=time+.16;
    const p=this.hero,a=this.ally;
    let onHero=0,onAlly=0;
    for(const f of foes){
      if(!f.hp||(f.kind!=='watch'&&f.kind!=='hound'&&f.kind!=='warden'&&f.kind!=='caller'))continue;
      const d=range(f,p),da=a.hp?range(f,a):Infinity;
      const sees=d<28&&this.floor.clear(f,p)&&!obscured?.(f,p);
      const seesAlly=da<24&&this.floor.clear(f,a)&&!obscured?.(f,a);
      let order=this.orders.get(f);
      if(!order){
        // The rear guard stays at its post until the crossing is in play.
        if(coast&&f.z<0&&p.z>7&&f.hp===f.max)continue;
        const near=Math.min(d,da),sound=(p.attack||a.attack||f.hit)?26:17;
        if(!party.includes(f)&&!sees&&!seesAlly&&near>sound&&f.hp===f.max
          &&!foes.some(g=>g.hp&&this.orders.has(g)&&range(g,f)<15&&near<28))continue;
        const slot=this.orders.size;
        order={target:p,side:slot%2?-1:1,rounds:0,planted:0,nextMove:0};
        this.orders.set(f,order);
        f.cooldown=Math.max(f.cooldown,.55+(slot%4)*.17);
      }
      // Split attention when the ally pushes. A single visible foe still
      // fights the Captain unless the companion draws it around a corner.
      const tie=order.target===a?1.75:0;
      if(seesAlly&&da<19&&(!sees||da<3&&d>5||onHero>onAlly&&da<d+3+tie)){
        order.target=a;onAlly++;
      }else{order.target=p;onHero++}
      if(f.kind==='watch'&&order.nextMove<time){
        order.nextMove=time+1.4;
        order.flank=this.flank(f,order);
      }
    }
  }

  get(f:WakeActor){return this.orders.get(f)}

  /** Pick opposite firing lanes among positions the watcher can reach
   * in the current movement window. Rescore after the squad moves. */
  private flank(f:WakeActor,o:Order){
    const p=o.target,d=range(f,p),toward=bearing(f,p);
    let point:FloorPoint|undefined,score=-Infinity;
    for(const turn of [1.34,-1.34,.68,-.68,2.1,-2.1]){
      const yaw=toward+turn*o.side;
      const path=this.floor.cast(f,yaw,4.3,f.r);
      if(path.distance<1.25)continue;
      const end=offset(f,yaw,path.distance-.14);
      if(!this.floor.clear(end,p))continue;
      const next=range(end,p),ideal=clamp(d,8,14);
      const quality=path.distance+(turn>0?1.4:0)-Math.abs(next-ideal);
      if(quality>score){point=end;score=quality}
    }
    return point;
  }

  lead(target:WakeActor,seconds:number){
    const m=target===this.hero?this.heroMotion:this.allyMotion;
    const estimate={x:target.x+m.vx*seconds,z:target.z+m.vz*seconds};
    return this.floor.clear(target,estimate,target.r)?estimate:target;
  }

  /** Stagger salvos so two watchers don't always warn and resolve on the
   * same frame. A committed cast must finish before its source moves. */
  commit(time:number,order:Order,duration:number,rush=false){
    if(time<(rush?this.nextRush:this.nextShot))return false;
    if(rush)this.nextRush=time+.36;
    else this.nextShot=time+.48;
    order.rounds++;
    order.planted=time+duration;
    order.side*=-1;
    order.nextMove=time+duration-.10;
    return true;
  }
}
