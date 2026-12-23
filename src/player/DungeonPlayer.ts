import type { PerspectiveCamera } from 'three/webgpu';
import type { Input } from '../core/Input';
import type { Settings } from '../core/Settings';
import type { Profile } from '../loot/Types';
import type { Mark, Match } from '../sim/Match';
import { veiled } from '../sim/Powers';
import type { RayHit } from '../world/Colliders';
import { Soldier } from '../sim/Soldier';
import { createDungeonMatch, syncDungeonFloor } from '../sim/DungeonMatch';
import type { BlackwakeRun, WakeActor, WakeInput } from '../sim/Blackwake';
import { castWake } from '../sim/BlackwakeAim';
import { PlayerController } from './PlayerController';
import { arsenalItem } from '../core/Arsenal';
import { loadHunter } from '../core/Hunts';
import { equipSignatures } from '../sim/Signatures';

type Location={x:number,y:number,z:number};
type Tracer={ox:number,oy:number,oz:number,ex:number,ey:number,ez:number,ends?:Location[]};
const put=(s:Soldier,a:WakeActor)=>{
  s.pos.set(a.x,a.y,a.z);
  s.yaw=a.yaw+Math.PI;
};

/** Run the same infantry simulation as a match. The room supplies collision,
 * shaped enemy hulls and damage gates. It never simulates a second controller. */
export class DungeonPlayer{
  readonly match:Match;
  readonly pc:PlayerController;
  readonly crew:Soldier;
  private next=100;
  private actors=new Map<WakeActor,Soldier>();
  private enemies=new Map<Soldier,WakeActor>();
  private use=false;
  private pulse=false;
  private current:WakeActor;
  private reserveLimit=0;
  constructor(readonly run:BlackwakeRun,readonly input:Input,settings:Settings,camera:PerspectiveCamera,profile:Profile){
    const r=run,m=this.match=createDungeonMatch(r,r.options.cls??'rifleman',profile),p=m.player;
    const mate=this.crew=new Soldier(90,r.companion,p.team,r.allyClass);
    mate.squad=p.squad;mate.spawnCount=1;
    m.teams[p.team].push(mate);m.soldiers.push(mate);
    if(!m.squad.includes(mate))m.squad.push(mate);
    equipSignatures(m,loadHunter());
    this.current=r.hero;
    this.pc=new PlayerController(m,input,settings,camera);
    this.pc.fieldInteraction=pressed=>{
      if(r.canRevive||!r.prompt)return '';
      this.use=pressed;
      return (input.padActive?'[Y] ':'[E] ')+r.prompt;
    };
    m.expeditionTrace=(hit,ox,oy,oz,dx,dy,dz)=>{
      const shot=castWake({x:ox,y:oy,z:oz},Math.atan2(-dx,-dz),Math.atan2(dy,Math.hypot(dx,dz)),r.fixtures,r.foes,r.floorAt);
      const enemy=shot.target&&this.actors.get(shot.target);
      if(!enemy||enemy.state!=='alive')return;
      const t=Math.hypot(shot.end.x-ox,shot.end.y-oy,shot.end.z-oz);
      if(t>=hit.t)return;
      hit.t=t;hit.type='soldier';hit.soldier=enemy;hit.vehicle=null;
      hit.head=shot.critical;hit.collider=undefined;
    };
    m.expeditionHit=(target,amount,attacker,head,explosive,weapon)=>{
      const f=this.enemies.get(target);
      if(!f||!f.hp||attacker!==p)return false;
      const family=arsenalItem(p.slot.def.id)?.family;
      const melee=!explosive&&family==='melee'&&weapon===p.slot.def.name;
      // Use the hit already resolved by Match, including equipped gear, fire
      // mode, spread, headshots and falloff. Convert to monster health units.
      const scale=explosive?.64:melee?.58:p.slot.def.auto||family==='shotgun'?.19:.245;
      r.fieldStrike(f,amount*scale,head,melee,explosive);
      target.hp=f.hp;
      if(f.hp)return false;
      target.state='dead';p.kills++;p.score+=head?125:100;
      m.ev.emit('kill',{attacker:p,target,head,weapon});
      return true;
    };
    r.incoming=amount=>{
      p.hp=100*r.hero.hp/r.hero.max;
      const before=p.hp;
      m.damage(p,100*amount/r.hero.max,null);
      return p.hp>0?(before-p.hp)*r.hero.max/100:r.hero.hp;
    };
    const cover={} as RayHit;
    r.obscured=(a,b)=>{
      const target=b===r.hero?p:b===r.ally?mate:undefined;
      const dx=b.x-a.x,dz=b.z-a.z;
      if(target&&veiled(m,target,dx*dx+dz*dz))return true;
      const start=a.y+1.4,end=b.y+(target?.eye??1.4)*.75;
      if(m.smoked(a.x,start,a.z,b.x,end,b.z))return true;
      if(!m.sandbags.length)return false;
      const dy=end-start,d=Math.hypot(dx,dy,dz);
      return d>.1&&m.col.raycast(a.x,start,a.z,dx/d,dy/d,dz/d,d-.1,cover);
    };
    m.ev.on('spotted',(mark:Mark|null)=>{
      const target=mark?.soldier&&this.enemies.get(mark.soldier);
      if(target)r.markEnemy(target,mark.life);
    });
    m.ev.on('revive',({target}:{target:Soldier})=>{
      if(target!==mate)return;
      r.ally.invulnerable=2;
      r.effects.push({kind:'aid',x:r.hero.x,z:r.hero.z,toX:r.ally.x,toZ:r.ally.z,age:0,ttl:.19});
      r.fieldNotice(r.companion+' is back on their feet.');
    });
    const shot=(s:Tracer,melee:boolean)=>{
      const start={x:s.ox,y:s.oy,z:s.oz};
      r.fieldShot(melee,start,{x:s.ex,y:s.ey,z:s.ez});
      r.recoil=Math.min(1,r.recoil+.28);
    };
    m.ev.on('shot',(s:Tracer)=>shot(s,false));
    m.ev.on('swing',(s:Tracer)=>shot(s,true));
    m.ev.on('power',()=>{this.pulse=true});
    m.ev.on('notice',({text}:{text:string})=>r.fieldNotice(text));
    m.ev.on('fireMode',(mode:string)=>r.fieldNotice(p.slot.def.name+' · '+mode));
    m.ev.on('explosion',(e:{x:number,y:number,z:number,r:number})=>{
      r.effects.push({kind:'break',x:e.x,z:e.z,y:e.y,toX:e.x,toZ:e.z,age:0,ttl:.65});
    });
    this.enter(true);
  }
  private enter(fresh:boolean){
    const {run:r,match:m,pc,crew}=this,p=m.player;
    this.current=r.hero;
    if(!fresh){
      for(const s of this.enemies.keys()){
        const n=m.soldiers.indexOf(s);
        if(n>=0)m.soldiers.splice(n,1);
      }
      m.teams[1].length=0;this.enemies.clear();this.actors.clear();
      if(p.dragging)m.dropCasualty(p);
      p.reloadT=p.burstLeft=0;
    }
    put(p,r.hero);p.yaw=r.hero.z<0?Math.PI:0;p.pitch=r.zone==='spire'&&r.hero.z>0?.08:0;
    p.state='alive';p.bleed=p.treatT=p.knockdownT=0;
    p.hp=100;crew.reviveProg=0;crew.reviver=null;
    pc.resetForDrill();
    this.sync();
    const slot=p.slots[0];
    // Blackwake provisions each new room and each checkpoint retry. Use the
    // issued magazine size, including any locker modifications, for the cap.
    this.reserveLimit=Math.min(slot.def.reserve,Math.round(r.reserveMax*slot.def.mag/r.capacity));
    slot.ammo=slot.def.mag;
    slot.reserve=this.reserveLimit;
    if(fresh)m.ev.emit('spawn',p);
    r.ammo=slot.ammo;r.reserve=slot.reserve;
  }
  private sync(){
    const {run:r,match:m,crew}=this;
    // Opening the cage and breaking cover don't advance the save revision.
    syncDungeonFloor(m,r);
    for(const [a,s] of this.actors)if(!a.hp||!r.foes.includes(a))s.state='dead';
    for(const a of r.foes){
      if(!a.hp)continue;
      let s=this.actors.get(a);
      if(!s){
        s=new Soldier(this.next++,a.kind,1,'rifleman');s.spawnCount=1;
        this.actors.set(a,s);this.enemies.set(s,a);
        m.teams[1].push(s);m.soldiers.push(s);
      }
      s.state='alive';s.hp=a.hp;put(s,a);
    }
    if(!crew.draggedBy)put(crew,r.ally);
    crew.hp=100*r.ally.hp/r.ally.max;
    crew.state=r.captive?'dead':crew.hp>0?'alive':'down';
    if(crew.state==='down')crew.downT=60;
  }
  step(dt:number){
    const {match:m,run:r,pc,input,crew}=this,p=m.player;
    if(r.dead||r.finished||dt<=0)return;
    if(r.hero!==this.current)this.enter(false);
    this.sync();
    const h=r.hero,slot=p.slots[0],beforeCombat=r.reserve;
    p.hp=100*h.hp/h.max;slot.reserve=r.reserve;
    const wasAboard=r.aboard;
    this.pulse=this.use=false;
    m.updateExpedition(dt);
    if(p.hp<=0||p.state!=='alive'){h.hp=0;return}
    pc.update(dt);
    h.hp=p.hp*h.max/100;
    if(!r.captive){
      r.ally.hp=crew.state==='alive'?crew.hp*r.ally.max/100:0;
      if(p.dragging===crew){r.ally.x=crew.pos.x;r.ally.z=crew.pos.z}
    }
    if(!wasAboard){h.x=p.pos.x;h.z=p.pos.z;h.y=r.floorAt(h.x,h.z)}
    h.yaw=p.yaw+Math.PI;
    r.aimYaw=pc.yaw;r.aimPitch=pc.pitch;
    r.lift=Math.max(0,p.pos.y-h.y);r.crouch=Number(p.crouch);
    r.spread=pc.spread;r.sprint=p.sprinting;
    // A kill can award reserve during either a projectile tick or player fire.
    // Merge those rewards with the match's reload and supply changes.
    slot.reserve=Math.min(this.reserveLimit,slot.reserve+Math.max(0,r.reserve-beforeCombat));
    r.ammo=slot.ammo;r.reserve=slot.reserve;r.reloadCd=p.reloadT;
    const fw=input.active?Number(input.down('KeyW'))-Number(input.down('KeyS'))+input.moveY:0;
    const right=input.active?Number(input.down('KeyD'))-Number(input.down('KeyA'))+input.moveX:0;
    const c=Math.cos(pc.yaw),s=Math.sin(pc.yaw);
    const cmd:WakeInput={field:true,x:c*right-s*fw,z:-s*right-c*fw,attack:false,skill:this.pulse,
      dodge:p.gait.dodge>.2||p.gait.roll>.25||p.gait.combatDive>.35,use:this.use};
    const before=r.revision;
    for(const [f,a] of this.actors){
      if(!f.hp||f.armor)continue;
      if(a.taggedFor>0)f.stun=Math.max(f.stun,Math.min(a.taggedFor,.1));
      if(a.cooldown>0)f.cooldown=Math.max(f.cooldown,a.cooldown);
    }
    r.step(dt,cmd);
    if(h!==r.hero){
      this.enter(false);
      return;
    }
    if(before!==r.revision)this.sync();
    if(r.ammo>slot.ammo){slot.ammo=slot.def.mag;r.ammo=slot.ammo;p.reloadT=0}
    slot.reserve=Math.min(r.reserve,this.reserveLimit);
    if(r.options.difficulty==='story')slot.reserve=this.reserveLimit;
    r.reserve=slot.reserve;
    // Scripted force (current, moving deck, boss pull) is applied after
    // native movement and copied back exactly once.
    p.pos.x=h.x;p.pos.z=h.z;
    if(wasAboard||r.aboard){p.pos.y=h.y;pc.velY=0;pc.onGround=true}
    p.hp=100*h.hp/h.max;
  }
  /** Apply a committed workshop supply to the same actor the HUD displays.
   * A room limits replenishment even when the match kit can carry more. */
  get primaryLimit(){return this.reserveLimit}
  syncPack(){
    const p=this.match.player,r=this.run;
    p.slots[0].reserve=r.reserve=Math.min(this.reserveLimit,p.slots[0].reserve);
    r.hero.hp=p.hp*r.hero.max/100;
  }
  dispose(){
    this.run.incoming=undefined;this.run.obscured=undefined;
    this.match.disposeBattleObjects();
  }
}
