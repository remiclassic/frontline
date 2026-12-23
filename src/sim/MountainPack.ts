import { Vector3 } from 'three/webgpu';
import { dampAngle, mulberry32, yawTo } from '../core/math';
import { MAT_STONE, MAT_WOOD, raySphere } from '../world/Colliders';
import { MAP_HALF, WATER_Y } from '../world/Layout';
import type { BeastEncounter } from './BeastEncounter';
import type { Match, TraceResult } from './Match';
import type { MountainHunt, MountainSite } from './MountainHunt';
import { veiled } from './Powers';
import type { Soldier } from './Soldier';

// reach is the distance travelled after the warning. A guardian plants
// its feet and sends out a shock instead of rolling across the ground.
const wolf={reach:6,radius:1.15,tell:.63,span:.43,height:.85,size:.8,damage:10};
const alpha={reach:8.5,radius:1.6,tell:.88,span:.56,height:1.5,size:1.35,damage:19};
const rockling={reach:9,radius:1.2,tell:.78,span:.58,height:.82,size:.82,damage:13};
const guardian={reach:0,radius:5,tell:1.2,span:.38,height:1.8,size:1.6,damage:23};
export const mountainMove=(frost:boolean,leader:boolean)=>frost?(leader?alpha:wolf):(leader?guardian:rockling);

export type MountainMinion={
  id:number;pos:Vector3;yaw:number;hp:number;maxHp:number;leader:boolean;
  phase:'idle'|'chase'|'windup'|'lunge'|'recover'|'emerge'|'flee'|'fallen';
  speed:number;progress:number;alert:boolean;routed:boolean;hurtAt:number;diedAt:number;
  target?:Soldier;site?:MountainSite;
  home:Vector3;goal:Vector3;nextGoal:number;route:number;path:number[];side:number;
};

const delta=(a:Vector3,b:Vector3)=>Math.hypot(a.x-b.x,a.z-b.z);
const turns=[0,.55,-.55,1,-1,1.5,-1.5,2,-2];
const surface={t:0,nx:0,ny:0,nz:0,mat:0};
const groupSize=5;

export class MountainPack {
  readonly members:MountainMinion[]=[];
  tally=0;
  private called=false;
  private scattered=false;
  private nextStrike=new WeakMap<Soldier,number>();
  private random=mulberry32(24765);
  private step=new Vector3();

  constructor(private m:Match, private boss:BeastEncounter, private hunt:MountainHunt){
    // Place two sentries on the trail into each clearing and keep the
    // others on its far side. Leave the interaction point itself open.
    const {camp,den}=boss;
    for(const site of hunt.sites){
      const q=site.pos;
      const angle=Math.atan2(camp.z-q.z,camp.x-q.x);
      for(let n=0;n<groupSize;n++){
        const a=angle+n*2*Math.PI/groupSize,d=n===0?6:12;
        this.spawn(q.x+Math.cos(a)*d,q.z+Math.sin(a)*d,n===0,site);
      }
    }
    // Independent scouts patrol the shortcuts. The camp stays safe while
    // the player checks the contract or waits for a squadmate to return.
    const trail=[camp,...hunt.sites.map(s=>s.pos),den];
    for(let i=1;i<trail.length;i++){
      const a=trail[i-1],b=trail[i],yaw=yawTo(b.x-a.x,b.z-a.z);
      for(const side of [-1,1]){
        const d=i===1?5:14;
        const q=a.clone().lerp(b,.5);
        this.spawn(q.x+Math.cos(yaw)*d*side,q.z-Math.sin(yaw)*d*side,false);
      }
    }
  }

  private move(a:MountainMinion){return mountainMove(this.hunt.frost,a.leader);}

  private spawn(x:number,z:number,leader:boolean,site?:MountainSite,reinforcement=false){
    const {m,boss,hunt}=this,id=this.members.length;
    if(id>=80)return;
    const {size}=mountainMove(hunt.frost,leader);
    for(let i=0;i<90;i++){
      const a=i*2.4,d=2*Math.sqrt(i);
      const pos=new Vector3(x+Math.cos(a)*d,0,z+Math.sin(a)*d);
      if(Math.max(Math.abs(pos.x),Math.abs(pos.z))>MAP_HALF-3||m.nav.isBlocked(pos.x,pos.z))continue;
      pos.y=m.terrain.heightAt(pos.x,pos.z);
      if(pos.y<=WATER_Y+.3||m.col.resolveCircle(pos,size,pos.y,2*size,.3))continue;
      if(delta(pos,boss.camp)<33||delta(pos,boss.den)<7||hunt.sites.some(s=>delta(pos,s.pos)<4))continue;
      if(reinforcement&&(delta(pos,boss.pos)<9||m.soldiers.some(s=>s.state==='alive'&&s.dist2({pos})<14**2)))continue;
      if(this.members.some(b=>b.hp&&delta(b.pos,pos)<this.move(b).size+size+1))continue;
      const hp=hunt.frost?(leader?380:63):(leader?490:85);
      const unit:MountainMinion={
        id,leader,site,pos,hp,maxHp:hp,yaw:id*2.4,speed:0,progress:0,phase:reinforcement?'emerge':'idle',
        alert:reinforcement,routed:false,hurtAt:-Infinity,diedAt:-Infinity,home:pos.clone(),goal:pos.clone(),
        nextGoal:this.random()*4,route:0,path:[],side:id%2?-1:1,
      };
      this.members.push(unit);
      if(reinforcement)m.ev.emit('mountainSpawn',unit);
      return;
    }
  }

  // One answering pair per unfinished site. Their affiliation is retained
  // so finishing the objective mid-fight also routes those reinforcements.
  call(){
    if(this.called||!this.boss.hp)return;
    this.called=true;
    const p=this.m.player;
    for(const a of this.members)if(a.hp&&a.site&&!a.site.active&&!a.routed)a.alert=true;
    for(const site of this.hunt.sites){
      if(site.active)continue;
      for(const side of [-1,1]){
        const angle=p.yaw+side*(1.25+site.id*.5);
        this.spawn(p.pos.x-24*Math.sin(angle),p.pos.z-24*Math.cos(angle),false,site,true);
      }
    }
  }

  retire(site:MountainSite){
    for(const a of this.members)if(a.hp&&a.site===site)this.scatter(a,site.pos);
  }

  private begin(a:MountainMinion,phase:MountainMinion['phase']){
    a.phase=phase;a.progress=a.speed=0;
  }
  private scatter(a:MountainMinion,from:Vector3){
    if(a.routed)return;
    this.begin(a,'flee');
    a.alert=false;a.routed=true;a.target=undefined;a.route=0;
    a.pos.y=this.m.terrain.heightAt(a.pos.x,a.pos.z);
    const yaw=yawTo(a.pos.x-from.x,a.pos.z-from.z)+a.side*.36;
    a.goal.set(a.pos.x-Math.sin(yaw)*34,a.pos.y,a.pos.z-Math.cos(yaw)*34);
  }

  // IDs never change or move to a different target when a body falls.
  trace(r:TraceResult,x:number,y:number,z:number,dx:number,dy:number,dz:number){
    for(const a of this.members){
      if(!a.hp||a.phase==='emerge'&&a.progress<.45)continue;
      const p=a.pos,move=this.move(a);
      let cx=p.x,cy=p.y+move.height,cz=p.z,rad=move.size;
      let t=raySphere(x,y,z,dx,dy,dz,cx,cy,cz,rad);
      if(this.hunt.frost){
        const hx=cx-Math.sin(a.yaw)*rad,hz=cz-Math.cos(a.yaw)*rad,hy=cy+.3*rad;
        const head=raySphere(x,y,z,dx,dy,dz,hx,hy,hz,rad*.68);
        if(head<t){t=head;cx=hx;cy=hy;cz=hz;rad*=.68;}
      }
      if(t>=r.t)continue;
      r.type='beast';r.part=-2-a.id;r.t=t;r.soldier=r.vehicle=null;r.head=false;
      r.mat=this.hunt.frost?MAT_WOOD:MAT_STONE;
      r.nx=(x+t*dx-cx)/rad;r.ny=(y+t*dy-cy)/rad;r.nz=(z+t*dz-cz)/rad;
    }
  }
  hit(s:Soldier,damage:number,part:number){
    const a=this.members[-2-part];
    if(!this.boss.hp||!a?.hp||damage<=0||this.m.over)return;
    a.hurtAt=this.m.time;
    a.hp=Math.max(0,a.hp-damage);
    if(!a.hp){
      this.tally++;
      this.begin(a,'fallen');
      a.alert=false;a.target=undefined;a.diedAt=this.m.time;
      a.pos.y=this.m.terrain.heightAt(a.pos.x,a.pos.z);
      if(a.leader){
        this.m.shop.rewardPackLeader();
        this.m.notice((this.hunt.frost?'Alpha':'Guardian')+' down · +75 credits');
      }
      this.m.ev.emit('mountainDown',a);
    }else if(!a.routed||s.isPlayer){
      a.routed=false;a.alert=true;
      if(a.phase==='flee')this.begin(a,'chase');
    }
    this.m.ev.emit('hit',{attacker:s,head:false,killed:!a.hp,beast:this.boss,part});
  }
  blast(s:Soldier,p:Vector3,r:number,damage:number){
    for(const a of this.members){
      const d=p.distanceTo(a.pos);
      if(a.hp&&d<r&&this.visible(p,a.pos))this.boss.hit(s,damage*(1-d/r),-2-a.id);
    }
  }

  private visible(from:Vector3,to:Vector3){
    const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,d=Math.hypot(dx,dy,dz);
    return d<.35||!this.m.col.raycast(from.x,from.y+.9,from.z,dx/d,dy/d,dz/d,d-.3,surface);
  }

  /** All ground movement, including fast rolls, respects cover, steep
   * drops, the boss and other minions. Allow an overlap to resolve. */
  private free(a:MountainMinion,q:Vector3){
    const size=this.move(a).size;
    if(Math.max(Math.abs(q.x),Math.abs(q.z))>MAP_HALF-1||q.y<=WATER_Y+.2)return false;
    if(Math.abs(q.y-this.m.terrain.heightAt(a.pos.x,a.pos.z))>.85)return false;
    if(this.m.col.resolveCircle(q,size*.72,q.y,2*size,.42))return false;
    const closer=(pos:Vector3,r:number)=>
      (q.x-pos.x)**2+(q.z-pos.z)**2<r*r && delta(q,pos)<delta(a.pos,pos);
    if(closer(this.boss.pos,size+2.4))return false;
    for(const other of this.members){
      if(other!==a&&other.hp&&closer(other.pos,size+this.move(other).size))return false;
    }
    for(const s of this.hunt.sites)if(!s.active&&closer(s.pos,size+1.1))return false;
    return true;
  }
  private advance(a:MountainMinion,yaw:number,distance:number){
    const q=this.step;
    q.set(a.pos.x-Math.sin(yaw)*distance,0,a.pos.z-Math.cos(yaw)*distance);
    q.y=this.m.terrain.heightAt(q.x,q.z);
    if(!this.free(a,q))return false;
    a.pos.copy(q);
    return true;
  }
  private walk(a:MountainMinion,to:Vector3,pace:number,dt:number){
    const d=delta(a.pos,to);
    if(d<.25)return;
    const direct=d<14&&this.visible(a.pos,to);
    if(!direct&&this.m.time>=a.route){
      a.path=this.m.nav.findPath(a.pos.x,a.pos.z,to.x,to.z);
      a.route=this.m.time+.65+this.random()*.45;
    }
    while(a.path.length&&Math.hypot(a.path[0]-a.pos.x,a.path[1]-a.pos.z)<2)a.path.splice(0,2);
    const x=direct?to.x:a.path[0]??to.x,z=direct?to.z:a.path[1]??to.z;
    let aim=yawTo(x-a.pos.x,z-a.pos.z);
    // Wolves fan out right and left before the leap. Rocklings bowl
    // straight through the gap while their guardian closes behind them.
    if(this.hunt.frost&&a.alert&&!a.leader&&d>7&&d<24)aim+=(a.id%3-1)*.74*Math.sin((d-7)*Math.PI/17);
    for(const turn of turns){
      const yaw=aim+turn*a.side;
      if(!this.advance(a,yaw,Math.min(d,pace*dt)))continue;
      if(turn<0)a.side*=-1;
      a.speed=pace;a.yaw=dampAngle(a.yaw,yaw,14,dt);
      return;
    }
  }

  private strike(a:MountainMinion){
    const move=this.move(a),slam=!move.reach;
    for(const s of this.m.soldiers){
      if(s.state!=='alive'||s.dist2(a)>move.radius**2||slam&&s.airborne)continue;
      if(Math.abs(s.pos.y-a.pos.y)>2.2||!this.visible(a.pos,s.pos))continue;
      const hp=s.hp;
      const name=this.hunt.frost?(a.leader?'Alpha':'Frost wolf'):(a.leader?'Guardian':'Rockling');
      this.m.damage(s,move.damage,null,false,false,name);
      if(hp>s.hp){
        s.hurtX=a.pos.x;s.hurtZ=a.pos.z;
        s.impact(this.m.time,a.pos.x,a.pos.z,hp-s.hp);
        this.m.ev.emit('mountainImpact',{animal:a,target:s});
      }
      if(!slam)return true;
    }
    return false;
  }

  private attack(a:MountainMinion,dt:number){
    const move=this.move(a);
    if(a.phase==='recover'){
      if((a.progress+=dt/(a.leader?1.88:1.29))>=1)this.begin(a,'chase');
      return;
    }
    if(a.phase==='windup'){
      if((a.progress+=dt/move.tell)>=1){
        this.begin(a,'lunge');
        if(!move.reach)this.strike(a);
      }
      return;
    }
    a.speed=move.reach/move.span;
    const end=Math.min(1,a.progress+dt/move.span);
    // The locked path is swept in small increments. Even with slow
    // frames a rolling rock cannot tunnel through the player or a wall.
    while(a.progress<end){
      const next=Math.min(end,a.progress+.03);
      if(move.reach&&!this.advance(a,a.yaw,move.reach*(next-a.progress)))break;
      a.progress=next;
      if(this.hunt.frost)a.pos.y+=4*next*(1-next)*(a.leader?1.48:1);
      if(move.reach&&this.strike(a))break;
      if(a.progress===end&&end<1)return;
    }
    a.pos.y=this.m.terrain.heightAt(a.pos.x,a.pos.z);
    this.begin(a,'recover');
  }

  private updateUnit(a:MountainMinion,dt:number){
    const t=this.m.time;
    a.speed=0;
    if(!a.hp){a.progress=Math.min(1,(t-a.diedAt)/4);return;}
    if(a.phase==='flee'){
      if((a.progress+=dt/5)<1)this.walk(a,a.goal,6,dt);
      else{this.begin(a,'idle');a.home.copy(a.pos);a.goal.copy(a.pos);a.nextGoal=t+3;}
      return;
    }
    if(!this.boss.hp)return;
    if(a.phase==='emerge'){
      if((a.progress+=dt/.95)>=1)this.begin(a,'chase');
      return;
    }
    if(a.phase==='windup'||a.phase==='lunge'||a.phase==='recover'){this.attack(a,dt);return;}
    let target:Soldier|undefined,best=Infinity;
    for(const s of this.m.soldiers){
      if(s.state!=='alive')continue;
      const d=s.dist2(a);
      if(veiled(this.m,s,d))continue;
      const cost=d*(a.target===s?.7:1);
      if(cost<best){best=cost;target=s;}
    }
    if(!target)return;
    const d=delta(target.pos,a.pos);
    if(!a.routed&&d<(a.site?31:21))a.alert=true;
    if(!(this.called&&a.site&&!a.site.active)&&d>56&&t-a.hurtAt>6)a.alert=false;
    if(!a.alert){
      if(a.target){a.target=undefined;a.route=0;a.nextGoal=t;}
      a.phase='idle';
      if(t>=a.nextGoal){
        const angle=this.random()*2*Math.PI;
        const r=this.hunt.frost?5:3;
        a.goal.set(a.home.x+Math.sin(angle)*r,a.home.y,a.home.z+Math.cos(angle)*r);
        a.nextGoal=t+4+this.random()*4;
      }
      this.walk(a,a.goal,this.hunt.frost?2.1:1.3,dt);
      return;
    }
    if(a.site&&!a.site.active&&a.phase==='idle'){
      for(const b of this.members)if(b.hp&&!b.routed&&b.site===a.site)b.alert=true;
    }
    if(a.target!==target)a.route=0;
    a.target=target;a.phase='chase';
    const move=this.move(a);
    if(d<=(move.reach||move.radius-.35)&&this.visible(a.pos,target.pos)){
      a.yaw=yawTo(target.pos.x-a.pos.x,target.pos.z-a.pos.z);
      if(t<(this.nextStrike.get(target)??0))return;
      this.nextStrike.set(target,t+.62);
      this.begin(a,'windup');
      this.m.ev.emit('mountainWindup',a);
      return;
    }
    const speed=this.hunt.frost?(a.leader?9.7:10.8):(a.leader?6.9:8.6);
    this.walk(a,target.pos,speed,dt);
  }
  update(dt:number){
    if(!this.boss.hp&&!this.scattered){
      this.scattered=true;
      for(const a of this.members)if(a.hp)this.scatter(a,this.boss.pos);
    }
    for(const a of this.members)this.updateUnit(a,dt);
  }
}
