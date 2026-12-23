import { Vector3 } from 'three/webgpu';
import { DEFAULT_BATTLE, type BattleConfig } from '../config';
import { rand } from '../core/math';
import { nightTrials } from '../core/HollowNight';
import { MAP_HALF, WATER_Y } from '../world/Layout';
import type { ModeRules, Verdict } from './Modes';
import type { Match } from './Match';
import { veiled } from './Powers';
import { SovereignFight } from './SovereignFight';
import type { CrownPowers } from './CrownPowers';
import { NightForts } from './NightForts';
import { NightField } from './NightField';
import { NightDirector } from './NightDirector';
import type { Soldier, ZombieKind } from './Soldier';

export type NightDifficulty = 'story' | 'normal' | 'nightmare';
type Gift = {kind:'ward'|'flare'; pos:Vector3};
export type NightTarget = {
  kind:typeof nightTrials[number]['kind']; pos:Vector3; radius:number; progress:number;
};
export const bellSeconds=6;
const intensity = {
  story:     {count:.75, damage:.68, speed:.91, respite:16, escape:60},
  normal:    {count:1,   damage:1,   speed:1,   respite:12, escape:45},
  nightmare: {count:1.3, damage:1.2, speed:1.1, respite:9,  escape:35},
};
export const infected = {
  husk:   {name:'Husk',   hp:58,  speed:3.45, damage:14, reach:1.6,  windup:.55},
  runner: {name:'Runner', hp:46,  speed:6.8,  damage:11, reach:1.65, windup:.38},
  howler: {name:'Howler', hp:108, speed:4.5,  damage:16, reach:1.65, windup:.55},
  brute:  {name:'Brute',  hp:395, speed:3.8,  damage:38, reach:2.35, windup:1},
  skitter:{name:'Skitter',hp:34,  speed:6.65, damage:8,  reach:1.48, windup:.32},
  blight: {name:'Blight', hp:132, speed:3.75, damage:12, reach:1.8,  windup:.68},
  colossus:{name:'Goliath',hp:560,speed:3.1, damage:34, reach:2.7, windup:1.15},
};
const waveSize = [15,23,31,39,50];

// Use the free battlefield layout, with neither capture points nor conventional reinforcements.
export function nightBattle():BattleConfig {
  return {...DEFAULT_BATTLE, map:'mourning', mode:'tdm', teamSize:28, squadSize:4, layer:'standard',
    time:'night', weather:'fog', pace:'arcade', vehicles:false, events:false, wildlife:false, switching:'off'};
}
export const zombieRules:ModeRules = {
  objectives:()=>[], canCapture:()=>false, spawnCost:()=>0,
  tick:(m,dt)=>m.zombies!.tick(dt),
  verdict:m=>m.zombies!.verdict(),
  status:m=>m.zombies!.phase==='escape'?'Reach the Dawn Gate':m.zombies!.phase==='boss'?'Defeat Grave Sovereign':'Hollow Night · Wave '+Math.max(1,m.zombies!.wave),
};

/** A fixed actor pool keeps the render and hit-test costs bounded throughout a run.
 * Each rise has its own telegraphs, pursuit clock and recovery state. */
export class ZombieSurvival {
  readonly waves = waveSize.length;
  wave=0;
  cleared=0;
  left=0;
  phase:'ready'|'wave'|'break'|'boss'|'escape'='ready';
  boss?:SovereignFight;
  crown?:CrownPowers;
  readonly forts:NightForts;
  readonly field:NightField;
  readonly director:NightDirector;
  bossDefeated=false;
  private lostFor=0;
  timer=5;
  readonly start:Vector3;
  readonly exit=new Vector3();
  readonly radius=6;
  progress=0;
  kills=0;
  streak=0;
  best=0;
  frenzy=0;
  shield=0;
  flare=false;
  gifts:Gift[]=[];
  // Powers carry over, but every escape requires all three trials in this run.
  startPowers=0;
  powers=0;
  completed=0;
  heartSpent=false;
  skinEarned=false;
  legendaryEarned=false;
  target?:NightTarget;
  private thief?:Soldier;
  private thiefHP=0;
  private enraged=false;
  private lastKill=-Infinity;
  private readonly swarm:Soldier[];
  private readonly queue:ZombieKind[]=[];
  private nextSpawn=0;
  private bearing=0;
  private pack=0;
  private readonly rise=new Map<Soldier,{lastContact:number; howlAt:number; stun:number; speed:number}>();
  private readonly grace=new Map<Soldier,number>();
  private readonly tuning;

  constructor(private m:Match, readonly difficulty:NightDifficulty) {
    this.tuning=intensity[difficulty];
    // North of the square, clear of the flagpole and the crates behind it.
    this.start=this.ground(-86,-8);
    this.forts=new NightForts(m);
    this.field=new NightField(m,this.start);
    this.director=new NightDirector(m);
    this.swarm=m.teams[1-m.player.team];
    for (const s of this.swarm) {
      s.zombie='husk';
      s.cls='rifleman';
      s.respawnT=Infinity;
    }
    m.ev.on('revive',({target})=>this.grace.set(target,m.time+2.25));
    m.ev.on('hurt',({target,amount})=>{
      if(this.phase==='boss' && this.boss?.actor===target)this.boss?.hurt(amount);
    });
    m.ev.on('kill',({target,attacker})=>{
      if (!target.zombie || !attacker || attacker.team!==m.player.team || m.over) return;
      if(this.phase==='boss' && this.boss && this.boss.actor===target && target.hp<=0 &&
         this.boss.engaged && !this.bossDefeated){
        this.bossDefeated=true;
        this.boss.end();
      }
      this.kills++;
      if(target===this.thief)this.completeTrial();
      if(this.powers>=2 && (target.zombie==='howler'||target.zombie==='brute'||target.zombie==='colossus')){
        this.stunPack(target);
        m.ev.emit('nightKnell',target);
      }
      if (attacker!==m.player) return;
      const p=m.player;
      if(this.powers>=1 && p.state==='alive' && p.hp<100){
        const restored=Math.min(5,100-p.hp);
        p.hp+=restored;
        m.ev.emit('nightSiphon',restored);
      }
      this.streak=m.time-this.lastKill<=4?this.streak+1:1;
      this.lastKill=m.time;
      this.best=Math.max(this.streak,this.best);
      if (this.streak%5) return;
      if (p.slot.def.kind==='gun') {p.slot.ammo=p.slot.def.mag;p.reloadT=0;}
      this.stunPack(p);
      m.ev.emit('nightPulse',p);
    });
  }

  private stunPack(source:Soldier) {
    for(const [s,r] of this.rise)if(s!==this.boss?.actor && s.state==='alive' && source.pos.distanceToSquared(s.pos)<12**2){
      r.stun=this.m.time+2;
      s.windup=s.howling=0;
    }
  }

  /** After shields and class powers have absorbed their share. */
  saveHeart(s:Soldier) {
    if(s!==this.m.player || this.powers<3 || this.heartSpent)return false;
    this.heartSpent=true;
    s.hp=50;
    this.grace.set(s,this.m.time+2.25);
    this.stunPack(s);
    this.m.ev.emit('nightHeart',s);
    return true;
  }

  private completeTrial() {
    const trial=nightTrials[this.completed];
    if(!trial || this.target?.kind!==trial.kind || trial.wave!==this.wave)return;
    this.target=this.thief=undefined;
    this.completed++;
    this.powers=Math.max(this.powers,this.completed);
    this.m.ev.emit('nightTrial',trial);
  }

  private ground(x:number,z:number) {
    const [a,b]=this.m.nav.nearestFree(x,z);
    return new Vector3(a,this.m.terrain.heightAt(a,b),b);
  }

  opening(s:Soldier) {
    const i=this.m.squad.indexOf(s);
    const p=s.isPlayer?this.start:this.m.player.pos;
    const {x,z}=this.ground(p.x+(i===1?-2.8:i===2?2.8:0),p.z+(i===3?5:i?2:0));
    return {x,z,yaw:0};
  }

  damage(target:Soldier,attacker:Soldier|null,amount:number,head:boolean) {
    if (this.m.over) return 0;
    if (target.zombie) {
      const scaled=attacker?.isPlayer?amount*(head?1.55:1)*(this.flare?1.4:1):
        amount*(this.difficulty==='story'?.72:this.difficulty==='normal'?.51:.43);
      return this.boss?.actor===target?this.boss.damage(attacker,scaled):scaled;
    }
    if ((this.grace.get(target)??0)>this.m.time) return 0;
    if (target.isPlayer && this.shield>0) {
      const blocked=Math.min(this.shield,amount);
      this.shield-=blocked;
      amount-=blocked;
      this.m.ev.emit('wardHit',target);
    }
    return target.isPlayer && this.crown?this.crown.absorb(amount):amount;
  }

  stunned(s:Soldier) { return this.boss?.actor===s?this.boss.exposed>0:(this.rise.get(s)?.stun??0)>this.m.time; }

  /** Called by the infantry controller, which owns pathfinding and collision.
   * Commit to a single victim during a swipe. Recheck range and walls on contact. */
  pursue(s:Soldier,dt:number) {
    const m=this.m,b=s.ai!,r=this.rise.get(s)!,kind=s.zombie!,spec=infected[kind];
    s.zombieStrike=Math.max(0,s.zombieStrike-dt);
    s.taggedFor=Math.max(0,s.taggedFor-dt);
    if (s.zombieRise>0 || m.time<r.stun) return 0;
    const lord=this.boss?.actor===s?this.boss:undefined;
    if(lord?.channeling){b.target=m.player;return 0;}
    if (!s.windup && !s.howling) {
      let closest=Infinity;
      b.target=null;
      for (const ally of m.squad) if (ally.state==='alive') {
        const distance=s.pos.distanceToSquared(ally.pos);
        if (veiled(m,ally,distance)) continue;
        const d=distance*(ally.isPlayer? .84:1);
        if (d<closest) {closest=d;b.target=ally;}
      }
    }
    const victim=b.target;
    if(s.howling && (kind==='blight'||kind==='colossus'))return 0;
    if (!victim || victim.state!=='alive') {s.windup=s.howling=0;return 0;}
    if(this.forts.intercept(s,victim,dt)){r.lastContact=m.time;return 0;}
    const p=victim.pos,d=s.pos.distanceTo(p);
    if (s.howling) {
      s.howling=Math.max(0,s.howling-dt);
      if (!s.howling) {
        this.frenzy=6;
        m.ev.emit('nightHowl',s);
      }
      return 0;
    }
    if (s.windup) {
      s.windup=Math.max(0,s.windup-dt);
      if (!s.windup) {
        s.zombieStrike=.38;
        s.cooldown=kind==='brute'?1.55:.87;
        for (const ally of m.squad) {
          if (ally!==victim && kind!=='brute' || ally.state!=='alive') continue;
          const a=ally.pos;
          if (!this.forts.screens(s,ally) && m.reachableSupply(s,a.x,a.y,a.z,spec.reach+.42)<Infinity)
            m.damage(ally,Math.round(spec.damage*this.tuning.damage),s,false,false,spec.name);
        }
        m.ev.emit('nightSwipe',s);
      }
      return 0;
    }
    if ((kind==='blight'||kind==='colossus') && m.time>=r.howlAt && s.cooldown<=0 &&
       this.field.windUp(s,victim,d)){
      r.howlAt=m.time+(kind==='blight'?9:8);
      r.lastContact=m.time;
      return 0;
    }
    if (kind==='howler' && m.time>=r.howlAt && d<19 && this.frenzy<=0) {
      s.howling=1.8;
      r.howlAt=m.time+12;
      m.ev.emit('nightWarning',s);
      return 0;
    }
    if (d<spec.reach && m.canReachPatient(s,victim)) {
      r.lastContact=m.time;
      if (s.cooldown<=0) {s.windup=spec.windup;m.ev.emit('nightLunge',s);}
      if (d<1.12 || s.windup) return 0;
    }
    if (s.zombieStrike>.18) return 0;
    const burst=kind==='skitter' && d>3 && (m.time+s.id*.3)%2.4<.68?1.35:1;
    return r.speed*burst*(lord?.enraged?1.26:this.frenzy>0?1.36:1)*(s.taggedFor>0?.45:1);
  }

  private beginWave() {
    this.phase='wave';
    this.gifts=[];
    this.wave++;
    this.pack=0;
    this.nextSpawn=0;
    this.bearing=this.m.player.yaw;
    this.left=Math.round(waveSize[this.wave-1]*this.tuning.count);
    const trial=nightTrials[this.completed];
    if(trial?.wave===this.wave && trial.kind!=='thief'){
      const lantern=trial.kind==='lantern';
      this.target={kind:trial.kind,pos:this.relicSite(lantern?14:21),radius:lantern?2.4:4.5,progress:0};
    }
    for (let i=0;i<this.left;i++) {
      const brute=this.wave>=3 && (i===6 || this.wave>=4 && i%18===16);
      const howler=this.wave>=2 && i%16===3;
      const runner=i>1 && Math.random()<.09+this.wave*.048;
      this.queue.push(brute?'brute':howler?'howler':runner?'runner':'husk');
    }
    this.director.plan(this.wave,this.queue);
    this.m.ev.emit('nightWave',this.wave);
  }

  /** Look for dry, unoccupied ground on the same street network. Test a few
   * different approaches if a canal, building or boundary cuts the pack off. */
  private candidate(angle:number,distance:number) {
    const m=this.m,p=m.player.pos;
    const q=this.ground(p.x-Math.sin(angle)*distance,p.z-Math.cos(angle)*distance);
    if (Math.max(Math.abs(q.x),Math.abs(q.z))>MAP_HALF-5 || q.y<WATER_Y || m.nav.isBlocked(q.x,q.z) ||
        m.col.resolveCircle(q,.54,q.y,1.8,0)) return;
    return q;
  }

  /** Prefer the street ahead, then try other directions and shorter routes.
   * A party boxed into a narrow alley can always finish at its own feet. */
  private relicSite(distance:number) {
    const m=this.m,p=m.player;
    for(let i=0;i<28;i++){
      const q=this.candidate(p.yaw+i*2.4,distance*(1-.024*i));
      if(!q || q.distanceTo(p.pos)<5 || Math.abs(q.y-p.pos.y)>1.5)continue;
      if(m.reachableSupply(p,q.x,q.y,q.z,distance+3)===Infinity)continue;
      const path=m.nav.findPath(p.pos.x,p.pos.z,q.x,q.z);
      if(path.length && !m.nav.lastPartial)return q;
    }
    return this.ground(p.pos.x,p.pos.z);
  }

  private tickTrial(dt:number) {
    const m=this.m,p=m.player,t=this.target;
    if(!t)return;
    if(t.kind==='thief'){
      const boss=this.thief!;
      if(boss.state!=='alive'){
        // A lost or stranded actor was culled. Return the thief to the
        // queue instead of awarding its power or blocking the next wave.
        this.target=this.thief=undefined;
        this.queue.unshift('brute');
        return;
      }
      t.progress=1-boss.hp/this.thiefHP;
      if(!this.enraged && t.progress>=.5){
        this.enraged=true;
        this.frenzy=6;
        m.ev.emit('nightRage',boss);
      }
      return;
    }
    const {x,y,z}=t.pos;
    if(p.state!=='alive' || m.reachableSupply(p,x,y,z,t.radius)===Infinity)return;
    // A dodge out of the ring pauses the toll. The final gate, in
    // contrast, still demands one uninterrupted hold.
    t.progress=t.kind==='lantern'?1:Math.min(1,t.progress+dt/bellSeconds);
    if(t.progress>=1)this.completeTrial();
  }

  private freeSlot(){
    return this.swarm.find(q=>q!==this.boss?.actor && q.state==='dead' && q.deadT>1.6);
  }

  private raise(s:Soldier,kind:ZombieKind,q:Vector3,name=infected[kind].name){
    const m=this.m,p=m.player.pos,spec=infected[kind];
    s.zombie=kind;
    s.name=name;
    if(!m.spawn(s,'hq',{x:q.x,z:q.z,yaw:Math.atan2(q.x-p.x,q.z-p.z)}))return false;
    s.hp=spec.hp;
    s.zombieRise=.42;
    s.howling=s.windup=s.zombieStrike=0;
    this.rise.set(s,{lastContact:m.time,howlAt:m.time+1,stun:0,speed:spec.speed*rand(.92,1.09)*this.tuning.speed});
    return true;
  }

  private spawn(kind:ZombieKind) {
    const m=this.m,p=m.player.pos;
    const s=this.freeSlot();
    if (!s) return false;
    for (let i=0;i<16;i++) {
      const angle=this.bearing+rand(-.32,.32)+(i<5?0:i*2.4);
      const q=this.candidate(angle,rand(22,34));
      if (!q || m.squad.some(a=>a.state!=='dead' && a.pos.distanceToSquared(q)<16**2) ||
          this.swarm.some(a=>a.state==='alive' && a.pos.distanceToSquared(q)<1.3**2)) continue;
      const path=m.nav.findPath(q.x,q.z,p.x,p.z);
      if (!path.length || m.nav.lastPartial) continue;
      if(!this.raise(s,kind,q))continue;
      if(kind==='brute' && !this.thief && nightTrials[this.completed]?.kind==='thief' && this.wave===3){
        this.thief=s;
        this.enraged=false;
        s.name='Bell Thief';
        s.hp=this.thiefHP=this.difficulty==='story'?470:this.difficulty==='normal'?640:820;
        this.target={kind:'thief',pos:s.pos,radius:0,progress:0};
      }
      const b=s.ai!;
      b.path=path;b.pi=0;b.destX=p.x;b.destZ=p.z;
      m.ev.emit('nightRise',s);
      return true;
    }
    return false;
  }

  private portalSites(count:number){
    const sites:Vector3[]=[],m=this.m,p=m.player.pos;
    const capacity=6-this.swarm.filter(s=>s.state==='alive' && s!==this.boss?.actor).length;
    for(let i=0;i<24 && sites.length<Math.min(count,capacity);i++){
      const q=this.candidate(m.player.yaw+1.1+i*2.4,10+i%5);
      if(!q || q.distanceToSquared(p)<6**2 || sites.some(a=>a.distanceToSquared(q)<4**2))continue;
      const path=m.nav.findPath(q.x,q.z,p.x,p.z);
      if(path.length && !m.nav.lastPartial)sites.push(q);
    }
    return sites;
  }

  private summon(sites:Vector3[]){
    sites.forEach((q,i)=>{
      const s=this.freeSlot();
      if(s && this.raise(s,i%2?'husk':'runner',q))this.m.ev.emit('nightRise',s);
    });
  }

  private raiseSovereign(){
    // Reserve a single actor until the end, even while its crown falls
    // and the ordinary swarm starts to rise at the gate.
    const m=this.m,s=this.boss?.actor??this.freeSlot()??this.swarm.find(a=>a.state==='dead');
    if(!s)return;
    const site=this.relicSite(17);
    if(!this.raise(s,'brute',site,'Grave Sovereign'))return;
    if(this.boss)this.boss.resurface();
    else this.boss=new SovereignFight(m,s,n=>this.portalSites(n),sites=>this.summon(sites));
    this.lostFor=0;
    this.left=1;
    m.ev.emit('sovereignRise',this.boss);
  }

  private runBoss(dt:number,alive:number){
    const m=this.m,boss=this.boss;
    if(this.bossDefeated){
      // The summoned guards fall with their master. No free kills or siphons.
      for(const s of this.swarm)if(s.state==='alive')m.kill(s);
      this.left=0;
      this.regroup();
      return;
    }
    if(!boss || boss.actor.state!=='alive'){
      this.raiseSovereign();
      return;
    }
    const s=boss.actor;
    const far=s.dist2(m.player)>48**2;
    if(far || (s.dist2(m.player)>9**2 && m.time-s.lastHurtT>7 &&
       m.reachableSupply(m.player,s.pos.x,s.pos.y,s.pos.z,50)===Infinity))this.lostFor+=dt;
    else this.lostFor=0;
    if(this.lostFor>(far?4:8)){
      m.kill(s);
      this.raiseSovereign();
      return;
    }
    this.left=alive;
    boss.tick(dt);
  }

  private regroup() {
    const m=this.m;
    this.field.reset();
    this.cleared=this.wave;
    this.frenzy=this.streak=0;
    this.lastKill=-Infinity;
    for (const s of m.squad) {
      if (s.state==='down') m.revive(s,s);
      if (s.state==='dead' && !s.isPlayer) m.spawn(s,'hq');
      s.hp=100;
      s.stamina=1;
      m.resupply(s);
      for (const slot of s.slots) if (slot.def.kind==='gun') {
        slot.reserve=slot.def.reserve;
        slot.ammo=slot.def.mag;
      }
      s.reloadT=0;
    }
    if (this.wave===this.waves) {
      if(this.difficulty==='nightmare' && !this.bossDefeated){
        this.phase='boss';
        this.timer=0;
        this.raiseSovereign();
        return;
      }
      this.phase='escape';
      this.timer=this.tuning.escape;
      this.nextSpawn=1;
      this.pack=0;
      this.chooseExit();
      m.ev.emit('nightEscape');
      return;
    }
    this.phase='break';
    this.timer=this.tuning.respite;
    this.flare=false;
    this.shield=0;
    for (const kind of ['ward','flare'] as const) {
      for (let i=0;i<22;i++) {
        const angle=m.player.yaw+(kind==='ward'?1:-1)*(.49+i*.22);
        const q=this.candidate(angle,5+i*.14);
        if (!q || q.distanceTo(m.player.pos)<3 || this.gifts.some(g=>g.pos.distanceTo(q)<4) ||
            m.reachableSupply(m.player,q.x,q.y,q.z,10)===Infinity) continue;
        this.gifts.push({kind,pos:q});
        break;
      }
    }
    m.ev.emit('nightBreak');
  }

  private chooseExit() {
    const m=this.m,p=m.player.pos;
    this.exit.copy(this.start);
    for (let i=0;i<32;i++) {
      const q=this.candidate(m.player.yaw+i*2.4,72-i);
      if (!q || m.nav.vehicleBlocked(q.x,q.z)) continue;
      const path=m.nav.findPath(p.x,p.z,q.x,q.z);
      if (!path.length || m.nav.lastPartial) continue;
      let x=p.x,z=p.z,len=0;
      for (let k=0;k<path.length;k+=2) {
        len+=Math.hypot(path[k]-x,path[k+1]-z);
        x=path[k];z=path[k+1];
      }
      if (len<108) {this.exit.copy(q);return;}
    }
  }

  tick(dt:number) {
    const m=this.m,p=m.player;
    if (!p.spawnCount || p.state==='dead' || !m.squad.some(s=>s.state==='alive')) return;
    this.forts.tick(dt);
    this.crown?.tick(dt);
    this.field.tick(dt,this.tuning.damage);
    if(!m.squad.some(s=>s.state==='alive'))return;
    this.timer=Math.max(0,this.timer-dt);
    this.frenzy=Math.max(0,this.frenzy-dt);
    if (m.time-this.lastKill>4) this.streak=0;
    if (this.phase==='ready' || this.phase==='break') {
      for (const {pos,kind} of this.gifts) {
        if (p.state!=='alive' || m.reachableSupply(p,pos.x,pos.y,pos.z,1.95)===Infinity) continue;
        if (kind==='ward') this.shield=50;
        else this.flare=true;
        this.gifts=[];
        m.ev.emit('nightGift',kind);
        break;
      }
      if (this.timer>0) return;
      this.beginWave();
    }
    let alive=0;
    for (const [s,r] of this.rise) {
      // Cull stragglers that lost the party or got stranded behind geometry.
      // No kill credit and no forced teleport into the player's view.
      if (s!==this.boss?.actor && s.state==='alive' && (s.dist2(p)>90**2 ||
          m.time-r.lastContact>30 && m.time-s.lastHurtT>7)) m.kill(s);
      if (s.state==='alive') alive++;
    }
    if(this.phase==='boss'){this.runBoss(dt,alive);return;}
    const escape=this.phase==='escape';
    if(!escape)this.tickTrial(dt);
    if (escape) {
      const inside=p.state==='alive' && p.pos.distanceToSquared(this.exit)<this.radius**2;
      this.progress=inside?Math.min(1,this.progress+dt/4):0;
    }
    if(!escape)this.director.tick(dt,this.queue.length,alive);
    this.nextSpawn-=dt*(escape?1:this.director.tempo);
    if ((escape || !this.director.pause) && this.nextSpawn<=0 && alive<(escape?18:10+this.wave*3) && (escape || this.queue.length)) {
      if (!this.pack) {
        if (escape || this.queue.length!==this.left || alive)
          this.bearing+=rand(1.3,2.65)*(Math.random()<.5?-1:1);
        this.pack=escape?5:4+this.wave;
      }
      if(!escape && this.director.flanking)this.bearing=p.yaw+(this.queue.length%2?1:-1)*1.45;
      const kind=escape?(Math.random()<.55?'runner':'husk'):this.queue[0];
      if (this.spawn(kind)) {
        alive++;
        if (!escape) this.queue.shift();
        const overwhelmed=m.squad.filter(s=>s.state==='alive').length<3;
        this.nextSpawn=--this.pack ? .22 : (escape?1.6:rand(2.1,3.6))+(overwhelmed?2:0);
      } else this.nextSpawn=.25;
    }
    this.left=this.queue.length+alive;
    if (!escape && !this.left && nightTrials[this.completed]?.wave!==this.wave) this.regroup();
  }

  verdict():Verdict|null {
    const m=this.m,t=m.player.team;
    if (!m.player.spawnCount) return null;
    if (!m.squad.some(s=>s.state==='alive')) return {winner:1-t,reason:'Squad overrun'};
    if (m.player.state==='dead') return {winner:1-t,reason:'You fell before dawn'};
    if (this.phase==='escape') {
      if (this.progress>=1 && m.player.state==='alive' && (this.difficulty!=='nightmare'||this.bossDefeated))
        return {winner:t,reason:'Escaped through the Dawn Gate'};
      if (this.timer<=0) return {winner:1-t,reason:'The Dawn Gate closed'};
    }
    return null;
  }
}
