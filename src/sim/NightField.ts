import { Vector3 } from 'three/webgpu';
import { raySphere } from '../world/Colliders';
import { MAP_HALF, WATER_Y } from '../world/Layout';
import type { Match, TraceResult } from './Match';
import type { Soldier } from './Soldier';

export type NightZone={
  kind:'blight'|'slam'; origin:Soldier; pos:Vector3;
  radius:number; duration:number; remaining:number; life:number; next:number;
};
export type NightTank={pos:Vector3; state:'idle'|'carried'|'lit'|'spent'; fuse:number};
export const tankRadius=8;

/** Short-lived ground hazards and moveable scenery belong to one run. */
export class NightField {
  readonly zones:NightZone[]=[];
  readonly tanks:NightTank[]=[];
  carried?:NightTank;
  detonated=0;
  private lastAttack=-10;
  constructor(private m:Match,start:Vector3){
    // Leave a clear street down the centre and a pair of cans close to
    // the starting squad. The other pairs cover the two house approaches.
    for(const [x,z] of [[-3,-4],[4,-5],[-10,-13],[11,-14],[-21,-11],[23,-11],[-5,10],[6,12]]){
      const pos=this.site(start.x+x,start.z+z);
      if(pos && !this.tanks.some(t=>t.pos.distanceToSquared(pos)<9))
        this.tanks.push({pos,state:'idle',fuse:0});
    }
  }

  private site(x:number,z:number){
    const m=this.m;
    for(let i=0;i<12;i++){
      const a=i*2.4, d=i*.35, u=x+Math.sin(a)*d,v=z+Math.cos(a)*d;
      if(Math.max(Math.abs(u),Math.abs(v))>MAP_HALF-4||m.nav.isBlocked(u,v))continue;
      const p=new Vector3(u,m.terrain.heightAt(u,v),v);
      if(p.y>WATER_Y&&!m.col.resolveCircle(p,.48,p.y,1.45,0))return p;
    }
  }

  nearby(yaw:number){
    if(this.carried)return this.carried;
    const p=this.m.player;
    let best:NightTank|undefined,nearest=2.65;
    for(const tank of this.tanks){
      if(tank.state!=='idle')continue;
      const {x,y,z}=tank.pos;
      const d=this.m.reachableSupply(p,x,y,z,nearest);
      if(d>=nearest || d>1 && -(x-p.pos.x)*Math.sin(yaw)-(z-p.pos.z)*Math.cos(yaw)<.25*d)continue;
      best=tank;nearest=d;
    }
    return best;
  }

  use(t:NightTank,yaw:number){
    const p=this.m.player;
    if(p.state!=='alive' || this.m.over || this.nearby(yaw)!==t)return false;
    if(t===this.carried)return this.drop(yaw);
    this.carried=t;
    t.state='carried';
    this.m.ev.emit('nightCarry',true);
    return true;
  }

  private drop(yaw:number){
    const p=this.m.player,t=this.carried!;
    for(const d of [1.9,1.2,.65,0]){
      const q=this.site(p.pos.x-Math.sin(yaw)*d,p.pos.z-Math.cos(yaw)*d);
      if(!q || this.m.reachableSupply(p,q.x,q.y,q.z,2.45)===Infinity)continue;
      t.pos.copy(q);t.state='idle';this.carried=undefined;
      this.m.ev.emit('nightCarry',false);
      return true;
    }
    return false;
  }

  trace(r:TraceResult,ox:number,oy:number,oz:number,dx:number,dy:number,dz:number){
    for(let i=0;i<this.tanks.length;i++){
      const t=this.tanks[i];
      if(t.state!=='idle')continue;
      const {x,y,z}=t.pos;
      const hit=Math.min(raySphere(ox,oy,oz,dx,dy,dz,x,y+.39,z,.39),
        raySphere(ox,oy,oz,dx,dy,dz,x,y+.83,z,.38));
      if(hit<r.t){
        r.type='propane';r.part=i;r.t=hit;
        r.soldier=r.vehicle=null;r.head=false;
      }
    }
  }

  ignite(i:number){
    const tank=this.tanks[i];
    if(!tank || tank.state!=='idle' || this.m.over)return;
    tank.state='lit';tank.fuse=.68;
    this.m.ev.emit('nightFuse',tank);
  }

  private pop(t:NightTank){
    const m=this.m,{x,y,z}=t.pos;
    t.state='spent';
    this.detonated++;
    let count=0;
    // Friendly magic protects the squad. One can clears lesser dead,
    // while the champion and the boss still need sustained attention.
    for(const s of m.teams[1-m.player.team]){
      if(s.state!=='alive'||!s.zombie||s.zombieRise>0)continue;
      const d=m.reachableSupply(s,x,y,z,tankRadius);
      if(d===Infinity)continue;
      const damage=s===m.zombies?.boss?.actor?145:320-22*d;
      if(m.damage(s,damage,m.player,false,true,'Propane'))count++;
    }
    m.ev.emit('nightDetonate',{pos:t.pos,count});
  }

  windUp(s:Soldier,victim:Soldier,d:number){
    const m=this.m,blight=s.zombie==='blight';
    if(blight?d<4 || d>19:d>6.6)return false;
    if(m.time-this.lastAttack<1.1 || m.zombies?.forts.screens(s,victim) ||
       m.reachableSupply(s,victim.pos.x,victim.pos.y,victim.pos.z,20)===Infinity)return false;
    const pos=(blight?victim:s).pos.clone(),duration=blight?1.65:2.1;
    const zone:NightZone={kind:blight?'blight':'slam',origin:s,pos,duration,remaining:duration,
      radius:blight?3.05:6.9,life:blight?4:.42,next:0};
    this.zones.push(zone);
    s.howling=duration;
    this.lastAttack=m.time;
    m.ev.emit('nightHazard',zone);
    return true;
  }

  danger(p:Soldier){
    return this.zones.find(z=>(z.remaining>0||z.kind==='blight') && this.inside(z,p));
  }

  private inside(a:NightZone,s:Soldier){
    const {x,y,z}=a.pos;
    return this.m.reachableSupply(s,x,y,z,a.radius)<Infinity;
  }

  reset(){
    for(const z of this.zones)if(z.remaining>0)z.origin.howling=0;
    this.zones.length=0;
  }

  tick(dt:number,scale:number){
    const m=this.m;
    if(this.carried && m.player.state!=='alive' && !this.drop(m.player.yaw)){
      this.carried.state='idle';this.carried=undefined;
    }
    for(const t of this.tanks)if(t.state==='lit' && (t.fuse-=dt)<=0)this.pop(t);
    for(let i=this.zones.length-1;i>=0;i--){
      const a=this.zones[i],s=a.origin;
      if(a.remaining>0){
        if(s.state!=='alive'||!s.howling){this.zones.splice(i,1);continue;}
        s.howling=a.remaining=Math.max(0,a.remaining-dt);
        if(a.remaining)continue;
        s.zombieStrike=.38;
        s.cooldown=1.25;
        m.ev.emit('nightHazardHit',a);
      }
      a.next-=dt;
      if(a.next<=0){
        a.next=a.kind==='blight'?.9:1;
        for(const ally of m.squad)if(ally.state==='alive' && this.inside(a,ally)){
          m.damage(ally,Math.round((a.kind==='blight'?7:34)*scale),s,false,false,a.kind==='blight'?'Blight':'Grave slam');
        }
      }
      if((a.life-=dt)<=0)this.zones.splice(i,1);
    }
  }
}
