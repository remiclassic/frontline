import { clamp } from '../core/math';
import { MAT_METAL, type Collider } from '../world/Colliders';
import type { Breakable, Section, Shell } from '../world/Dynamic';
import type { Match, Structure } from './Match';
import type { Soldier } from './Soldier';

type Fuel = Shell | Section | Breakable | Structure;
interface Integrity {
  shell:Shell; hp:number; max:number;
}
export interface Blaze {
  target:Fuel; owner:Soldier|null;
  x:number; y:number; z:number; life:number;
}

function strength(b:Shell) {
  return b.kind==='tower' ? 275 : b.material===MAT_METAL ? 540 : 420;
}

/** A whole building can fail without changing the rules for the individual
 * breachable wall panels, doorways, gatehouses or bridge spans. */
export class Destruction {
  private integrity=new Map<Shell,Integrity>();
  private wear=new WeakMap<Breakable|Section,number>();
  private heat=new WeakMap<Fuel,{n:number; last:number}>();
  private ramAt=new WeakMap<Shell,number>();
  readonly fires=new Map<Fuel,Blaze>();
  focus?:Integrity;
  focusUntil=0;

  constructor(private m:Match) {}

  remaining(b:Shell) { return this.integrity.get(b)?.hp ?? strength(b); }

  private damage(b:Shell,amount:number,owner:Soldier|null) {
    const m=this.m;
    if(m.battle.destruction===false || b.stage===3 || !(amount>0))return;
    let q=this.integrity.get(b);
    if(!q){
      const max=strength(b);
      this.integrity.set(b,q={shell:b,max,hp:max});
    }
    q.hp=Math.max(0,q.hp-amount);
    if(owner===m.player){
      this.focus=q;
      this.focusUntil=m.time+1.8;
    }
    const next=q.hp<=0 ? 3 : q.hp<=q.max*.38 ? 2 : q.hp<=q.max*.76 ? 1 : 0;
    if(next<=b.stage)return;
    m.dyn.setShellStage(m.col,b,next);
    if(next===3){
      this.fires.delete(b);
      for(const s of m.soldiers)if(s.ladder && b.ladders.includes(s.ladder)){
        s.ladder=undefined;
        s.climbing=false;
        s.airborne=true;
      }
    }
    m.ev.emit('shell',b);
  }

  /** One impact even if both ends of the vehicle hit several support posts. */
  ram(b:Shell,speed:number,owner:Soldier|null) {
    if(speed<7 || (this.ramAt.get(b)??-1)>this.m.time)return;
    this.ramAt.set(b,this.m.time+.65);
    this.damage(b,Math.min(175,(speed-5)*8),owner);
  }

  /** Measure to the rotated footprint. A blast beside a wide facade matters
   * as much as one at the centre, and a deck hit counts only once. */
  blast(x:number,y:number,z:number,radius:number,power:number,owner:Soldier|null,hot=true) {
    const m=this.m;
    if(m.battle.destruction===false || radius<=0 || power<=0)return;
    let closest=Infinity, focus:Integrity|undefined;
    for(const b of m.dyn.shells){
      if(b.stage===3)continue;
      const dx=x-b.x,dz=z-b.z;
      if(Math.max(Math.abs(dx),Math.abs(dz))>radius+(b.w+b.d)*.5)continue;
      const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
      const u=c*dx-s*dz, v=s*dx+c*dz;
      const d=Math.hypot(Math.max(0,Math.abs(u)-b.w*.5),Math.max(0,Math.abs(v)-b.d*.5),Math.max(0,b.y-y,y-b.y-b.h));
      if(d>=radius)continue;
      const amount=Math.min(205,power*(1-d/radius));
      this.damage(b,amount,owner);
      if(owner===m.player && d<closest){closest=d;focus=this.integrity.get(b);}
      if(hot && amount>=104 && b.stage!==3 && b.material!==MAT_METAL){
        this.ignite(b,b.x+c*clamp(u,-b.w/2,b.w/2)+s*clamp(v,-b.d/2,b.d/2),
          clamp(y,b.y+.32,b.y+b.h-.5), b.z-s*clamp(u,-b.w/2,b.w/2)+c*clamp(v,-b.d/2,b.d/2),owner);
      }
    }
    if(focus)this.focus=focus;
  }

  /** Apply ordinary shots to the actual collider. Chip damage on masonry
   * is intentionally modest. Concentrated fire and heavy hits are rewarded. */
  shot(col:Collider,dmg:number,owner:Soldier) {
    const {dyn,battle}=this.m;
    if(battle.destruction===false)return;
    const b=dyn.shellByCollider.get(col);
    if(b)this.damage(b,dmg*(b.kind==='tower'?.22:.105),owner);
    else {
      const prop=dyn.props.get(col);
      if(prop)this.chip(prop,dmg);
    }
  }

  private chip(b:Breakable|Section,dmg:number) {
    const hp=b.kind==='hay'?65:b.kind==='fence'?80:b.kind==='barrel'?95:b.kind==='crate'?125:300;
    const total=(this.wear.get(b)??0)+dmg;
    this.wear.set(b,total);
    if('stage' in b){
      const levels=Math.min(3,Math.floor(total*3/hp))-b.stage;
      if(levels>0)this.m.damageSection(b,levels);
    } else if(total>=hp)this.m.breakProp(b);
  }

  fuel(col:Collider) {
    const m=this.m;
    return m.dyn.shellByCollider.get(col) ?? m.dyn.props.get(col) ?? m.built.find(s=>s.col===col);
  }

  /** Several contacts in quick succession ignite a target. A single tap
   * doesn't set the whole house alight. Each fan hits a given object once. */
  flame(b:Fuel,x:number,y:number,z:number,owner:Soldier) {
    const m=this.m;
    if(m.battle.destruction===false)return;
    if('maxHp' in b){
      if(b.team===owner.team && !m.battle.friendlyFire)return;
      m.damageStructure(b,12,owner);
      if(b.hp<=0)return;
    }else if('solids' in b){
      this.damage(b,b.material===MAT_METAL?5:b.kind==='tower'?14:10,owner);
      if(b.stage===3 || b.material===MAT_METAL)return;
    }else{
      this.chip(b,14);
      if(b.kind==='barrel' || !b.col)return;
    }
    const heat=this.heat.get(b)??{n:0,last:0};
    heat.n=m.time-heat.last>.38?1:heat.n+1;
    heat.last=m.time;
    this.heat.set(b,heat);
    if(heat.n>=4)this.ignite(b,x,y,z,owner);
  }

  private ignite(target:Fuel,x:number,y:number,z:number,owner:Soldier|null){
    const prev=this.fires.get(target);
    const life=this.m.battle.weather==='rain'?2.4:5.6;
    if(!prev && this.fires.size>=20)return;
    this.fires.set(target,{target,x,y,z,owner,life});
    if(!prev)this.m.ev.emit('ignite',{x,y,z});
  }

  update(dt:number) {
    const m=this.m;
    if(m.battle.destruction===false){ this.fires.clear(); return; }
    for(const [b,f] of this.fires){
      const elapsed=Math.min(dt,f.life);
      f.life-=dt;
      // Burn damage is independent of how often the effects are drawn.
      if('solids' in b){
        this.damage(b,elapsed*(b.kind==='tower'?12:10),null);
      }else if('maxHp' in b){
        if(b.hp<=0 || !m.built.includes(b)) { this.fires.delete(b); continue; }
        m.damageStructure(b,elapsed*14,f.owner);
      }else{
        if(!b.col){ this.fires.delete(b); continue; }
        if('motion' in b && b.motion){f.x=b.x; f.z=b.z; f.y=b.y+.4;}
        this.chip(b,elapsed*24);
      }
      if(f.life<=0 || ('stage' in b && b.stage===3) || ('alive' in b && !b.alive) || ('maxHp' in b && b.hp<=0))this.fires.delete(b);
    }
  }
}
