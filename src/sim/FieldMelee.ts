import { WEAPONS } from '../config';
import { angleDiff, yawTo } from '../core/math';
import { Fighter, SHIELDS, type MeleeEvent, type MeleeInput } from './Melee';
import type { Soldier } from './Soldier';
import type { Match } from './Match';

export const fieldArms = {
  sabre:'sabre',winterblade:'longsword',timber:'axe',hatchet:'axe',acorn:'maul',rowan:'maul',
} as const;
export function fieldArm(id:string){
  return Object.hasOwn(fieldArms,id)?fieldArms[id as keyof typeof fieldArms]:undefined;
}

// Battlefield movement, armor, HP and scoring stay on the real soldiers.
// The arena fighters supply the strike clock, swept contacts and paired poses.
export type BladePose={
  id:string; phase:Fighter['phase']; progress:number; strike:Fighter['strike']; side:1|-1;
  combo:number; stamina:number; slashIndex:number; bashing:boolean; counter:boolean;
  speed:number; victim?:number; frame?:number; take?:number; contact?:number; block?:number;
};
export class FieldMelee {
  private contact=0;
  private replicaSpeed=0;
  private age=0;
  // Smooth the display between snapshots, never advance combat or apply hits here.
  sampleReplica(dt:number){
    const step=Math.min(dt,Math.max(0,.12-this.age));
    this.age+=step;
    const f=this.fighter;
    f.progress=Math.min(1,f.progress+step*this.replicaSpeed);
    if(f.execution)f.execution.frame=Math.min(f.execution.end,f.execution.frame+43.5*step);
  }
  private shieldEvent=0;
  snapshot(roster:Soldier[]):BladePose{
    const f=this.fighter,e=f.execution;
    return {id:this.weaponId,speed:f.remaining>0?+((1-f.progress)/f.remaining).toFixed(3):0,phase:f.phase,progress:+f.progress.toFixed(3),strike:f.strike,
      side:f.side,combo:f.combo,stamina:Math.round(f.stamina),slashIndex:f.slashIndex,
      bashing:f.bashing,counter:f.counter,contact:this.contact,block:this.shieldEvent,
      ...(this.finishing&&e?{victim:roster.indexOf(this.victim!),frame:e.frame,take:Number(e.attack.slice(-1))}:{})};
  }

  static receive(m:Match,s:Soldier,a:BladePose|undefined){
    let b=m.playerBlades.get(s);
    if(!a||!fieldArm(a.id)||s.state!=='alive'){
      m.playerBlades.delete(s);
      return;
    }
    let slot=s.slots.findIndex(x=>x.def.id===a.id);
    if(slot<0){
      const def=WEAPONS[a.id];
      slot=s.slots.push({def,ammo:def.mag,reserve:def.reserve,mode:0})-1;
    }
    s.cur=slot;
    s.holstered=false;
    if(!b||b.spawn!==s.spawnCount||b.weaponId!==a.id){
      b=new FieldMelee(s,a.id);
      m.playerBlades.set(s,b);
      b.contact=a.contact??0;
      b.shieldEvent=a.block??0;
    }
    b.drawing=true;b.age=0;b.replicaSpeed=a.speed;
    const f=b.fighter,was=f.phase;
    const victim=a.victim===undefined?undefined:m.soldiers[a.victim];
    if(!victim&&f.execution){
      f.reset(s.pos.x,s.pos.z,s.yaw);
      b.victim=b.reaction=undefined;b.side=0;
    }
    f.phase=a.phase;f.progress=a.progress;f.strike=a.strike;f.side=a.side;
    f.combo=a.combo;f.stamina=a.stamina;f.slashIndex=a.slashIndex;
    f.bashing=a.bashing;f.counter=a.counter;f.yaw=s.yaw;
    if(victim&&victim!==s&&victim.state==='dead'){
      if(b.victim!==victim||!f.execution){
        b.victim=victim;
        const other=b.reaction=new Fighter(victim.id,victim.team as 0|1,'longsword');
        other.protector='bot';
        f.x=f.z=0;
        other.reset(victim.pos.x-s.pos.x,victim.pos.z-s.pos.z,victim.yaw);
        f.strike=a.take===3?'overhead':a.take===2?'thrust':'slash';
        f.bashing=false;
        f.finishWith(other);
      }
      const e=f.execution!;
      e.frame=a.frame??0;
      f.yaw=e.yaw;b.reaction!.yaw=e.yaw+Math.PI;
    }
    if(a.phase==='release'&&was!=='release')b.sound(m);
    if(a.contact&&a.contact!==b.contact)b.sound(m,m.soldiers[a.contact%1000-1]);
    if(a.block&&a.block!==b.shieldEvent)m.ev.emit('shieldContact',{s,blocked:a.block>0});
    b.contact=a.contact??0;b.shieldEvent=a.block??0;
  }
  readonly fighter:Fighter;
  private readonly bodies=new Map<Soldier,Fighter>();
  private readonly nearby:Fighter[]=[];
  private readonly events:MeleeEvent[]=[];
  drawnAt=0;
  lastClose=0;
  previousSlot=0;
  temporary?:Soldier['slots'][number];
  private idleSince=0;
  private drawing=false;
  readonly spawn:number;
  victim?:Soldier;
  reaction?:Fighter;
  side=0;
  constructor(readonly owner:Soldier,readonly weaponId:string){
    this.spawn=owner.spawnCount;
    this.fighter=new Fighter(owner.isPlayer?0:owner.id,owner.team as 0|1,fieldArm(weaponId)!,weaponId==='sabre'?'kite':'none');
    this.fighter.protector='player';
  }
  get active(){
    const s=this.owner;
    return this.drawing&&s.spawnCount===this.spawn&&s.state==='alive'&&!s.vehicle&&!s.holstered&&
      s.slot.def.id===this.weaponId&&!s.swimming&&!s.climbing&&!s.vaulting&&!s.dragging&&s.knockdownT<=0;
  }
  get finishing(){return this.active&&!!this.victim&&this.victim.state==='dead'&&!!this.fighter.execution;}
  suspend(time:number){
    if(!this.drawing)return;
    this.drawing=false;
    this.idleSince=time;
    this.side=0;
    this.victim=this.reaction=undefined;
    this.bodies.clear();
    const f=this.fighter,energy=f.stamina;
    f.reset(0,0,0);
    f.stamina=energy;
  }
  block(m:Match,attacker:Soldier,damage:number){
    const f=this.fighter,s=this.owner;
    if(!this.active||f.phase!=='guard'||f.shield==='none'||attacker.team===s.team||attacker.vehicle)return damage;
    const bearing=yawTo(attacker.pos.x-s.pos.x,attacker.pos.z-s.pos.z);
    if(Math.abs(angleDiff(s.yaw,bearing))>SHIELDS[f.shield].arc)return damage;
    const blocked=f.absorbRound(Math.max(8,damage*.85));
    this.shieldEvent=(Math.abs(this.shieldEvent)+1)*(blocked?1:-1);
    m.ev.emit('shieldContact',{s,blocked});
    return blocked?0:damage*.35;
  }
  // An unopposed step into a cut helps keep pace with a retreating rifleman.
  // Return displacement to the ordinary swept foot solver, never snap a soldier.
  closeStep(m:Match,dt:number,motion:{stepX:number;stepZ:number}){
    const s=this.owner,f=this.fighter;
    if(!this.active||this.finishing||s.gait.mode==='dodge'||f.phase!=='windup'&&f.phase!=='release')return;
    let best=2.85,target:Soldier|undefined;
    for(const foe of m.teams[1-s.team]){
      if(foe.state!=='alive'||foe.vehicle||Math.abs(foe.pos.y-s.pos.y)>.65)continue;
      const dx=foe.pos.x-s.pos.x,dz=foe.pos.z-s.pos.z,d=Math.hypot(dx,dz);
      if(d>=best||Math.abs(angleDiff(s.yaw,yawTo(dx,dz)))>.68)continue;
      best=d;target=foe;
    }
    if(!target||best<1.02)return;
    const x=(target.pos.x-s.pos.x)/best,z=(target.pos.z-s.pos.z)/best;
    const dy=target.pos.y-s.pos.y;
    const len=Math.hypot(best,dy);
    if(m.trace(s.team,s.pos.x,s.pos.y+1,s.pos.z,x*best/len,dy/len,z*best/len,len+.12,null,s).soldier!==target)return;
    const boost=Math.max(0,Math.min(best-1,dt*4.4)-motion.stepX*x-motion.stepZ*z);
    motion.stepX+=boost*x;
    motion.stepZ+=boost*z;
  }

  private gather(m:Match){
    const s=this.owner,f=this.fighter;
    this.nearby.length=0;
    for(const target of m.teams[1-s.team]){
      if(target.state!=='alive'||target.vehicle||target.spawnCount===0)continue;
      const dx=target.pos.x-s.pos.x,dz=target.pos.z-s.pos.z,dy=target.pos.y-s.pos.y;
      const d=Math.hypot(dx,dz);
      if(d>f.reach||Math.abs(dy)>1.25)continue;
      const y=s.pos.y+Math.min(1.1,s.eye),vy=target.pos.y+Math.min(1,target.eye*.75)-y;
      const len=Math.max(.001,Math.hypot(dx,vy,dz));
      const ray=m.trace(s.team,s.pos.x,y,s.pos.z,dx/len,vy/len,dz/len,len+.18,null,s);
      if(ray.soldier!==target)continue;
      let body=this.bodies.get(target);
      if(!body){
        body=new Fighter(target.id,target.team as 0|1,'longsword');
        this.bodies.set(target,body);
      }
      body.protector=undefined;
      body.reset(target.pos.x,target.pos.z,target.yaw);
      this.nearby.push(body);
    }
  }
  private sound(m:Match,target?:Soldier){
    if(target)this.contact=(Math.floor(this.contact/1000)+1)*1000+m.soldiers.indexOf(target)+1;
    const a=this.owner.pos,b=target?.pos??a;
    m.ev.emit('swing',{s:this.owner,def:this.owner.slot.def,type:target?'soldier':'none',
      ox:a.x,oy:a.y+1,oz:a.z,ex:target?b.x:a.x-Math.sin(this.owner.yaw)*.95,ey:b.y+1,ez:target?b.z:a.z-Math.cos(this.owner.yaw)*.95,
      nx:Math.sin(this.owner.yaw),ny:.32,nz:Math.cos(this.owner.yaw),finisher:this.finishing});
  }
  step(m:Match,dt:number,input:MeleeInput,reduced:boolean){
    const s=this.owner,f=this.fighter;
    if(!this.drawing){
      f.stamina=Math.min(100,f.stamina+Math.max(0,m.time-this.idleSince-.5)*23);
      f.yaw=s.yaw;
      this.drawing=true;
    }
    if(this.finishing){
      this.events.length=0;
      // World positions stay collision-resolved. Sample root travel only
      // in the virtual ring, never teleport either soldier through cover.
      f.advanceExecution(dt*1.45,this.events);
      for(const e of this.events)if(e.kind==='hit')this.sound(m,this.victim);
      if(!f.execution){
        this.victim=this.reaction=undefined;
        this.side=0;
        f.reset(s.pos.x,s.pos.z,s.yaw);
        f.stamina=this.remaining;
      }
      return;
    }
    if(this.victim){this.suspend(m.time);return;}
    if(s.gait.mode==='dodge'){
      f.fieldEvade();
      input={};
    }
    const steps=Math.max(1,Math.ceil(dt*120));
    for(let i=0;i<steps;i++){
      this.events.length=0;
      f.x=s.pos.x;f.z=s.pos.z;
      const prior=f.phase;
      f.advance(dt/steps,i?{yaw:s.yaw,guard:input.guard}:{...input,yaw:s.yaw},this.events);
      f.x=s.pos.x;f.z=s.pos.z;
      if(s.isPlayer&&f.phase==='windup'&&prior!=='windup')m.ev.emit('playerFire',s.slot.def);
      if(f.phase==='release'){
        this.gather(m);
        f.contacts(this.nearby,this.events);
      }
      for(const event of this.events){
        if(event.kind==='swing'){
          s.lastShotT=m.time;
          s.swordId=this.weaponId;
          s.swordStep=f.combo;
          if(s.isPlayer&&!f.bashing)m.strikeScenery(s,f.reach);
          this.sound(m);
        }
        if(event.kind!=='hit')continue;
        const enemy=m.teams[1-s.team].find(t=>t.id===event.target);
        if(!enemy||enemy.state!=='alive')continue;
        const amount=f.bashing?event.damage:s.slot.def.dmg*event.damage/f.stats.damage*(f.combo===3?1.25:1);
        const hp=enemy.hp;
        const finish=!enemy.airborne&&!enemy.swimming&&!enemy.climbing&&!enemy.vaulting&&
          !enemy.prone&&!enemy.zombie&&Math.abs(enemy.pos.y-s.pos.y)<.65&&!s.airborne;
        const killed=m.hitSoldier(s,enemy,amount,false,s.slot.def.name,finish);
        if(enemy.hp<hp){
          this.sound(m,enemy);
          if(!killed&&enemy.ai&&!enemy.climbing&&!enemy.airborne&&!enemy.vaulting){
            const stun=f.bashing?.64:.32;
            m.meleeStun.set(enemy,m.time+stun);
            enemy.cooldown=Math.max(enemy.cooldown,stun);
          }
        }
        if(killed&&finish&&!reduced){
          const body=this.bodies.get(enemy)!;
          body.protector=enemy.isPlayer?'player':'bot';
          this.reaction=body;
          this.victim=enemy;
          this.remaining=f.stamina;
          const dx=enemy.pos.x-s.pos.x,dz=enemy.pos.z-s.pos.z;
          f.x=f.z=0;
          body.reset(dx,dz,enemy.yaw);
          f.finishWith(body);
          return;
        }
      }
    }
  }
  private remaining=100;
}
