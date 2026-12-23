import { Vector3 } from 'three/webgpu';
import { MAT_STONE, raySphere } from '../world/Colliders';
import { passes } from '../world/MountainMaps';
import type { Match,TraceResult } from './Match';
import type { BeastEncounter } from './BeastEncounter';
import type { Soldier } from './Soldier';
import { MountainPack } from './MountainPack';

export type MountainSite={id:number;pos:Vector3;active:boolean;hp:number;maxHp:number;changedAt:number};
const firstSite=-100; // -2 through -81 belong to individual pack members.
const distance=(p:Vector3,q:Vector3)=>Math.hypot(p.x-q.x,p.z-q.z);
export const fireRadius=8;

export class MountainHunt {
  readonly sites:MountainSite[]=[];
  readonly frost:boolean;
  readonly pack:MountainPack;
  readonly weakPoint=new Vector3();
  plate=-1;
  openings=0;
  completed=0;
  allyHits=0;
  jumped=false;
  private called=false;
  private scan=0;
  private readonly sample=new Vector3();

  constructor(private m:Match,private boss:BeastEncounter){
    this.frost=boss.id==='frostfang';
    const route=passes[this.frost?'frostfang':'stonemaw'];
    // The same authored route accepts seasonal cover and different foliage LODs.
    const clear=([x,z]:readonly [number,number],radius:number)=>{
      for(let i=0;i<150;i++){
        const r=1.5*Math.sqrt(i),u=x+r*Math.sin(i*2.4),w=z+r*Math.cos(i*2.4),y=m.terrain.heightAt(u,w);
        if(!m.nav.isBlocked(u,w)&&!m.col.resolveCircle({x:u,z:w},radius,y,7,.3))return new Vector3(u,y,w);
      }
      const [u,w]=m.nav.nearestFree(x,z);
      return new Vector3(u,m.terrain.heightAt(u,w),w);
    };
    boss.camp.copy(clear(route[0],5));
    boss.den.copy(clear(route[4],7));
    boss.pos.copy(boss.den);
    for(let id=0;id<3;id++){
      const pos=clear(route[id+1],4.5),hp=this.frost?110:195;
      this.sites.push({id,pos,active:false,hp,maxHp:hp,changedAt:-Infinity});
    }
    this.pack=new MountainPack(m,boss,this);
    m.ev.on('hit',e=>{if(e.beast===boss&&!e.attacker.isPlayer)this.allyHits++;});
    m.ev.on('beastState',()=>{
      if(boss.state==='stagger'){this.openings++;this.scan=0;}
      if(boss.state==='windup')this.jumped=false;
    });
  }
  get report(){return {sites:this.completed,foes:this.pack.tally,openings:this.openings,allyHits:this.allyHits};}
  get opening(){return this.boss.state==='stagger';}
  get protected(){return !this.opening&&(this.frost||this.completed<3);}
  get warm(){return this.heated(this.m.player.pos);}
  heated(q:Vector3){return this.frost&&this.sites.some(s=>s.active&&distance(s.pos,q)<=fireRadius);}
  nearest(active=false){
    let best=Infinity,site:MountainSite|undefined;
    for(const s of this.sites)if(s.active===active){
      const d=distance(this.m.player.pos,s.pos);
      if(d<best){best=d;site=s;}
    }
    return site;
  }
  fire(){return this.frost?this.nearest(true):undefined;}
  // Leave a slower route for parties that skip the beacons and pillars.
  get multiplier(){
    if(this.opening)return this.frost?1.25:1.15;
    return this.frost?.16+.055*this.completed:.12+.18*this.completed;
  }
  trace(r:TraceResult,x:number,y:number,z:number,dx:number,dy:number,dz:number){
    this.pack.trace(r,x,y,z,dx,dy,dz);
    for(const s of this.sites){
      if(s.active)continue;
      const p=s.pos,t=raySphere(x,y,z,dx,dy,dz,p.x,p.y+2,p.z,2.2);
      if(t>=r.t)continue;
      r.type='beast';r.part=firstSite-s.id;r.t=t;r.soldier=r.vehicle=null;r.head=false;r.mat=MAT_STONE;
      r.nx=(x+t*dx-p.x)/2.2;r.ny=(y+t*dy-p.y-2)/2.2;r.nz=(z+t*dz-p.z)/2.2;
    }
  }
  blast(s:Soldier,p:Vector3,r:number,damage:number){
    this.pack.blast(s,p,r,damage);
    for(const site of this.sites){
      const d=site.pos.distanceTo(p);
      if(!site.active&&d<r)this.hitSite(s,damage*(1-d/r),firstSite-site.id);
    }
  }
  hitSite(s:Soldier,damage:number,part:number){
    const site=this.sites[firstSite-part];
    if(!site||!s.isPlayer||site.active||!this.boss.hp||damage<=0)return;
    const {m,boss}=this;
    site.hp=Math.max(0,site.hp-damage);
    site.changedAt=m.time;
    m.ev.emit('hit',{attacker:s,head:false,killed:!site.hp,beast:boss,part});
    if(site.hp)return;
    site.active=true;
    this.completed++;
    this.pack.retire(site);
    const q=site.pos,dir=s.pos.clone().sub(q).setY(0).normalize();
    if(!dir.lengthSq())dir.x=-1;
    m.dropAmmoBox(s,q.x+dir.x*3.7,q.z+dir.z*3.7,m.duration);
    m.ev.emit('mountainSite',site);
    if(!this.frost&&distance(boss.pos,q)<=22)boss.stun(4.8);
    m.notice((this.frost?'Brazier lit':'Pillar shattered')+' · '+this.completed+'/3 · Supplies by the base');
  }
  private findPlate(){
    const {m,boss:b}=this,p=m.player;
    if(!this.opening||p.state!=='alive'){this.plate=-1;return;}
    if(this.scan<=m.time){
      this.scan=m.time+.1;
      let score=Infinity;
      this.plate=-1;
      for(let i=0;i<3;i++){
        const delta=b.staggerPlate(i,this.sample).sub(p.pos);
        delta.y-=p.eye;
        const d=delta.length(),cost=d+12*b.armor[i];
        if(cost>score||d<.1||d>85)continue;
        delta.normalize();
        const hit=m.trace(p.team,p.pos.x,p.pos.y+p.eye,p.pos.z,delta.x,delta.y,delta.z,d,null,p);
        if(hit.type==='beast'&&hit.part===i){score=cost;this.plate=i;}
      }
    }
    if(this.plate>=0)b.staggerPlate(this.plate,this.weakPoint);
  }
  update(dt:number){
    if(this.boss.engaged&&!this.called&&this.boss.hp){
      this.called=true;
      this.pack.call();
      if(this.completed<3)this.m.notice(this.frost?'Howls on the flanks · Wolves closing in':'The ground is splitting · Rocklings incoming');
    }
    this.pack.update(dt);
    this.findPlate();
  }
}
