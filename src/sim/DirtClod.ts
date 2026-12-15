import {Vector3} from 'three/webgpu';
import {smoothstep, yawTo} from '../core/math';
import type {BeastEncounter} from './BeastEncounter';
import type {Match} from './Match';
import {activeSignature} from './Signatures';
import type {Soldier} from './Soldier';
import type {Animal} from './Valley';

export const dirtThrow={
  boss:{tell:1.4,span:1.05,radius:4.6,damage:26},
  leader:{tell:1.05,span:.85,radius:3.2,damage:15},
} as const;
const surface={t:0,nx:0,ny:0,nz:0,mat:0};

/** The warning circle, flight path, and splash all share one locked
 * point on the ground. Only hitting terrain or cover shortens a throw. */
export class DirtClod {
  readonly start=new Vector3();
  readonly pos=new Vector3();
  readonly target:Vector3;
  readonly boss:boolean;
  readonly radius:number;
  readonly tell:number;
  readonly span:number;
  private readonly scoop=new Vector3();
  private readonly sample=new Vector3();
  private readonly loft:number;
  phase:'windup'|'air'='windup';
  progress=0;
  get remaining(){return this.phase==='air'?(1-this.progress)*this.span:(1-this.progress)*this.tell+this.span;}

  constructor(m:Match,readonly source:Animal|BeastEncounter,prey:Soldier){
    this.boss=!('leader' in source);
    const scale=this.boss?1:.66;
    const spec=this.boss?dirtThrow.boss:dirtThrow.leader;
    this.radius=spec.radius;
    this.tell=spec.tell;
    this.span=spec.span;
    this.target=prey.pos.clone();
    this.target.y=m.terrain.heightAt(this.target.x,this.target.z);
    const p=source.pos;
    source.yaw=yawTo(this.target.x-p.x,this.target.z-p.z);
    const x=-Math.sin(source.yaw)*scale,z=-Math.cos(source.yaw)*scale;
    this.scoop.set(p.x+x*3.8,0,p.z+z*3.8);
    this.scoop.y=Math.max(p.y,m.terrain.heightAt(this.scoop.x,this.scoop.z))+.25*scale;
    this.pos.copy(this.scoop);
    this.start.set(p.x+x*4.68,p.y+3.7*scale,p.z+z*4.68);
    this.loft=Math.min(7,2.1*scale+.13*this.start.distanceTo(this.target));
  }

  /** Sweep each arc segment. Start the impact just outside the solid
   * so a wall shields hunters behind it, including at low frame rates. */
  private blocked(m:Match,q:Vector3){
    const {x,y,z}=this.pos;
    const d=q.distanceTo(this.pos);
    if(d<1e-5)return false;
    const dx=(q.x-x)/d,dy=(q.y-y)/d,dz=(q.z-z)/d;
    let hit=m.terrain.raycast(x,y,z,dx,dy,dz,d,.45);
    if(m.col.raycast(x,y,z,dx,dy,dz,hit,surface))hit=surface.t;
    if(hit>=d){this.pos.copy(q);return false;}
    const travel=Math.max(0,hit-.08);
    this.pos.set(x+travel*dx,y+travel*dy,z+travel*dz);
    return true;
  }

  private land(m:Match){
    m.ev.emit('dirtImpact',this);
    const {x,y,z}=this.pos;
    const damage=this.boss?dirtThrow.boss.damage:dirtThrow.leader.damage;
    for(const s of m.soldiers){
      if(s.state!=='alive')continue;
      const dx=s.pos.x-x,dy=s.pos.y+.9-y,dz=s.pos.z-z;
      const d=Math.hypot(dx,dz),line=Math.hypot(d,dy-.4);
      if(d>this.radius||Math.abs(dy)>3.2)continue;
      if(line>.1&&(m.col.raycast(x,y+.4,z,dx/line,(dy-.4)/line,dz/line,line,surface)||
          m.terrain.raycast(x,y+.4,z,dx/line,(dy-.4)/line,dz/line,line,.45)<line))continue;
      const before=s.hp,armor=activeSignature(m,s)==='thornback'?.65:1;
      m.damage(s,damage*(1-.4*d/this.radius)*armor,null,false,false,this.boss?'Thornback':'Pack leader');
      if(before<=s.hp)continue;
      s.hurtX=this.source.pos.x;s.hurtZ=this.source.pos.z;
      s.impact(m.time,x,z,before-s.hp);
      m.ev.emit('dirtHit',{clod:this,target:s});
      if(s.isPlayer)m.ev.emit('herdStrike',this.source);
    }
    return false;
  }

  /** Return false when the throw is interrupted or hits its destination. */
  advance(m:Match,dt:number){
    if(this.phase==='windup'){
      const s=this.source;
      if(!s.hp||('leader' in s?s.phase!=='scoop':s.state==='stagger'))return false;
      const left=(1-this.progress)*this.tell;
      this.progress=Math.min(1,this.progress+dt/this.tell);
      this.pos.lerpVectors(this.scoop,this.start,smoothstep(.68,1,this.progress));
      if(this.progress<1-1e-7)return true;
      this.phase='air';this.progress=0;
      m.ev.emit('dirtLaunch',this);
      this.pos.copy(s.pos);this.pos.y=this.start.y;
      if(this.blocked(m,this.start))return this.land(m);
      dt=Math.max(0,dt-left);
    }
    const end=Math.min(1,this.progress+dt/this.span);
    while(this.progress<end){
      const t=this.progress=Math.min(end,this.progress+.025);
      this.sample.lerpVectors(this.start,this.target,t);
      this.sample.y+=4*this.loft*t*(1-t);
      if(this.blocked(m,this.sample))return this.land(m);
    }
    return this.progress<1-1e-7||this.land(m);
  }
}
