import { angleDiff, clamp, dampAngle, mulberry32, yawTo } from '../core/math';
import { HQ, MAP_HALF, WATER_Y } from '../world/Layout';
import type { RayHit } from '../world/Colliders';
import type { Match, TraceResult } from './Match';
import { veiled } from './Powers';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';
import { WildBeast, type WildId } from './WildBeast';
export { WildBeast, type WildId, wildMoves } from './WildBeast';

type Point = {x:number,z:number};
export type WildCue = 'roar'|'strike'|'break'|'swarm'|'fall';
export interface WildOptions {
  difficulty:number;
  phase:()=>number;
  dens:readonly Point[];
  onKill:(beast:WildBeast,killer:Soldier)=>void;
  onCue?:(cue:WildCue,beast:WildBeast)=>void;
  mode?:string;
  population?:50|100|200|300|500;
}
const obstruction:RayHit={t:0,nx:0,ny:0,nz:0,mat:0};
const distance2=(a:Point,b:Point)=>(a.x-b.x)**2+(a.z-b.z)**2;
const cellSize=6;
const out={x:0,z:0};

/** Local to an expedition. No faction membership, ticket accounting or direct
 * loot awards here. The field receives a death once, then creates a haul. */
export class WildDirector {
  readonly beasts:WildBeast[]=[];
  readonly limit:number;
  readonly random;
  private readonly difficulty;
  private readonly dens;
  private readonly index=new Map<number,WildBeast>();
  private readonly pool:WildBeast[]=[];
  private readonly scans=new WeakMap<Soldier|Vehicle,{next:number,uid:number}>();
  private readonly wheels=new WeakMap<Vehicle,Point>();
  protected serial=0;
  private stage=-1;
  private nextWave=0;
  private nextAlert=0;
  private nextCheck=0;
  private nextPath=0;
  private nextBugSound=0;
  private titanSeen=false;
  private legendarySeen=false;
  private coastSeen=false;
  private queenSeen=false;
  private hatchAt?:Point;
  private waves=0;
  private alarm?:Point;
  private readonly side=Math.ceil(MAP_HALF*2/cellSize)+2;
  private readonly first=new Int16Array(this.side*this.side);
  private readonly next=new Int16Array(500);

  constructor(readonly m:Match,readonly opts:WildOptions) {
    this.random=mulberry32((m.battle.seed||Math.floor(Math.random()*2**32))^0x71b5363);
    this.difficulty=clamp(Math.round(opts.difficulty),0,6);
    this.limit=opts.mode==='frostfall'?8:clamp(opts.population??(28+7*this.difficulty),16,500);
    this.dens=opts.dens.length?opts.dens:[{x:0,z:0}];
    // The city restores its own, much smaller population from the expedition.
    if(opts.mode==='frostfall'||opts.mode==='arena')return;
    const count=opts.population?this.limit-5:Math.floor(this.limit*.36);
    for(let i=0;i<this.dens.length && i<count;i++) {
      const den=this.dens[i];
      this.pack(den,Math.ceil((count-this.beasts.length)/(this.dens.length-i)),true);
    }
    // Leave a large, guarded landmark to discover even during the opening minutes.
    this.spawn('thornback',this.dens[Math.floor(this.random()*this.dens.length)],true);
    // Forward scouts protect the first seams on both sides, outside camp range.
    if(!opts.population) for(const h of HQ) {
      const at={x:h.x-Math.sign(h.x)*62,z:h.z};
      this.pack(at,3+Math.floor(this.difficulty/2),true);
    }
    this.rebuildGrid();
  }

  cue(cue:WildCue,b:WildBeast) {
    if(b.id==='razorbug' && cue!=='swarm') {
      if(this.m.time<this.nextBugSound || this.m.player.dist2(b)>32**2) return;
      this.nextBugSound=this.m.time+.23;
    }
    this.opts.onCue?.(cue,b);
  }
  safe(p:Point) { return distance2(p,HQ[0])<17**2||distance2(p,HQ[1])<17**2; }
  hatch(queen:WildBeast) { this.hatchAt={x:queen.pos.x,z:queen.pos.z}; }
  private get reserve() {
    return Number(!this.titanSeen)+Number(!this.queenSeen)+
      Number(!this.beasts.some(b=>b.id==='stormwing'))+Number(!this.beasts.some(b=>b.id==='frostfang'));
  }
  protected place(b:WildBeast) {
    this.beasts.push(b);
    this.index.set(b.uid,b);
  }
  protected spawn(id:WildId,center:Point,opening=false) {
    if(this.beasts.length>=this.limit) return;
    if(id==='burrower' && this.beasts.filter(q=>q.id===id).length>=8) return;
    if(id==='spitter' && this.beasts.filter(q=>q.id===id).length>=2) return;
    const slot=this.pool.findIndex(b=>b.id===id);
    const b=slot<0 ? new WildBeast(id) : this.pool[slot];
    if(b.heavy && this.beasts.some(q=>q.id===id && q.hp)) return;
    const {m,random}=this,angle=random()*Math.PI*2;
    const sea=id==='tidebreaker';
    const radius=sea?3:opening?2+random()*(this.opts.population?24:8):27+random()*9;
    const r=b.spec.radius;
    for(let i=0;i<(b.heavy?140:32);i++) {
      const a=angle+2.39996*i, reach=radius+i*.28;
      const x=center.x+Math.sin(a)*reach,z=center.z+Math.cos(a)*reach;
      if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF-7 || !sea && m.nav.isBlocked(x,z)) continue;
      const at={x,z};
      if(distance2(at,HQ[0])<34**2||distance2(at,HQ[1])<34**2 ||
        m.soldiers.some(s=>s.state==='alive' && distance2(s.pos,at)<(s.isPlayer?25:12)**2)) continue;
      const height=m.terrain.heightAt(x,z),y=sea?WATER_Y-.5:height;
      if((sea?height>WATER_Y-1:height<WATER_Y+.2) || m.col.resolveCircle({x,z},r+.2,y,b.spec.height*1.6,.38)) continue;
      if(this.beasts.some(q=>distance2(q.pos,at)<(q.spec.radius+r+.26)**2)) continue;
      if(slot>=0) this.pool.splice(slot,1);
      b.reset(++this.serial,x,y,z,a);
      if(!opening) b.lure(center.x,center.z,m.time+14);
      this.place(b);
      return b;
    }
  }
  private pack(center:Point,count:number,opening=false) {
    const stride=Math.max(5,11-this.difficulty-this.stage);
    const iron=opening?0:this.waves%2;
    let first:WildBeast|undefined;
    const max=this.limit-this.reserve;
    for(let i=0;i<count && this.beasts.length<max;i++) {
      const digger=i%7===3 && (this.stage>0||this.difficulty>=4);
      const acid=i===2 && (this.stage>0 || this.difficulty>=5);
      const b=this.spawn(i%stride===iron?'ironclaw':digger?'burrower':acid?'spitter':'razorbug',center,opening)
        ??this.spawn('razorbug',center,opening);
      if(b && !first) first=b;
    }
    if(first && !opening) this.cue('swarm',first);
  }
  /** Resource collection alerts the local pack immediately. Simultaneous
   * harvests are coalesced into one event and cannot skip a respite. */
  disturb(x:number,z:number) {
    const at={x,z};
    for(const b of this.beasts) if(distance2(b.pos,at)<50**2) b.lure(x,z,this.m.time+11);
    if(this.m.time>=this.nextAlert && !this.safe(at)) {
      this.alarm=at;
      this.nextAlert=this.m.time+8;
      this.nextWave=Math.min(this.nextWave,this.m.time+5);
    }
  }
  private redirect(at:Point) {
    for(const b of this.beasts) {
      if(!b.hp || b.prey && b.prey.dist2(b)<20**2) continue;
      if(distance2(at,b.pos)<(b.heavy?125:74)**2) b.lure(at.x,at.z,this.m.time+24);
    }
  }
  private activeNest() {
    const nests=this.m.frontier?.sites.filter(q=>q.kind==='nest' && q.count>0);
    return nests?.length ? nests[Math.floor(this.random()*nests.length)].pos : null;
  }
  private assaultDepots(wave:number) {
    const pads=this.m.frontier?.exits.filter(e=>e.kind==='airship');
    if(!pads?.length) return;
    // Split the remaining slots evenly. If a large existing population fills
    // the map, redirect idle minions instead of creating more actors.
    const size=Math.ceil(wave*.62);
    const slots=Math.max(0,Math.floor((this.limit-this.reserve-this.beasts.length)/pads.length));
    for(const {pos} of pads) {
      const start=this.beasts.length;
      this.pack(pos,Math.min(slots,size));
      const raiders=this.beasts.slice(start);
      if(raiders.length<size) {
        const available=this.beasts.slice(0,start).filter(b=>b.hp && !b.heavy && !b.raiding && !b.prey);
        available.sort((a,b)=>distance2(a.pos,pos)-distance2(b.pos,pos));
        raiders.push(...available.slice(0,size-raiders.length));
      }
      for(const b of raiders) {
        b.lure(pos.x,pos.z,this.m.time+30);
        b.raiding=true;
      }
    }
  }
  protected direct() {
    const {m,opts}=this, t=m.time;
    if(this.hatchAt) {
      const source=opts.mode==='infestation'?this.activeNest():this.hatchAt;
      if(source) this.pack(source,3+this.difficulty);
      this.hatchAt=undefined;
    }
    const stage=opts.phase(), changed=stage!==this.stage;
    if(!changed && t<this.nextCheck) return;
    this.nextCheck=t+.45;
    this.stage=stage;
    const finale=stage>=4;
    const exits=m.frontier?.exits??[];
    for(const e of exits) if(e.active && e.progress>0) this.redirect(e.pos);
    if(changed) {
      this.nextWave=t+(stage===0?10:finale?0:3);
      if(finale) for(const b of this.beasts) b.raiding=false;
    }
    const region=m.battle.map;
    if(!this.coastSeen && (opts.mode==='leviathan' || (region==='coast'||region==='dreadmarsh') && stage>=2)) {
      const sea=this.spawn('tidebreaker',{x:0,z:region==='shattered'?255:235});
      if(sea) {
        this.coastSeen=true;
        this.cue('roar',sea);
        m.notice('Tidebreaker sighted off the southern beach · '+m.gridRef(sea.pos.x,sea.pos.z));
      }
    }
    if(!this.queenSeen && (opts.mode==='infestation' || stage===2 || stage===3)) {
      const den=(opts.mode==='infestation'?this.activeNest():null)??this.dens[Math.floor(this.random()*this.dens.length)];
      const queen=this.spawn('broodmother',den);
      if(queen) {
        this.queenSeen=true;
        this.cue('roar',queen);
        m.notice('Broodmother calls the hive · '+m.gridRef(queen.pos.x,queen.pos.z));
      }
    }
    if(!this.titanSeen && (stage>=3 || opts.mode==='titan' || region==='hollowlands' && stage===2)) {
      // An unmistakeable appearance close enough to join, outside attack range.
      const at=region==='hollowlands'?{x:0,z:0}:m.player.state==='alive'?m.player.pos:this.dens[0];
      const titan=this.spawn('stonemaw',at);
      if(titan) {
        this.titanSeen=true;
        this.cue('roar',titan);
        m.notice('Stonemaw rises · '+m.gridRef(titan.pos.x,titan.pos.z));
      }
    }
    if(!this.legendarySeen && stage>=3 && this.titanSeen &&
        (opts.mode==='titan' || this.difficulty>=4 && !this.beasts.some(b=>b.id==='stonemaw'))) {
      const giant=this.spawn('worldbreaker',m.player.state==='alive'?m.player.pos:this.dens[0]);
      if(giant) {
        this.legendarySeen=true;
        this.cue('roar',giant);
        m.notice('Worldbreaker awakens · '+m.gridRef(giant.pos.x,giant.pos.z));
      }
    }
    if(t<this.nextWave) return;
    this.waves++;
    const night=opts.mode==='night' && stage>=2;
    const wave=Math.round(4+this.difficulty*1.4+stage*1.6+(opts.mode==='infestation'||night?4:0));
    if(finale) {
      // Send pressure towards both extractions independently. A camp's inner
      // spawn circle remains safe, so a lost delivery can still be recovered.
      for(const team of [m.player.team,1-m.player.team]) {
        const pads=exits.filter(e=>e.active&&e.team===team);
        const lead=team===m.player.team && m.player.state==='alive'?m.player:m.teams[team].find(s=>s.state==='alive');
        const near=pads.find(e=>lead===m.player && lead.pos.distanceToSquared(e.pos)<e.radius**2)??pads.sort((a,b)=>b.progress-a.progress||
          (lead?distance2(lead.pos,a.pos)-distance2(lead.pos,b.pos):a.id-b.id))[0];
        const at=near?.pos??lead?.pos??this.dens[team%this.dens.length];
        this.redirect(at);
        if(team===m.player.team && this.difficulty>0) this.spawn('stormwing',at);
        if(this.waves%2===team) this.spawn('thornback',at);
        this.pack(at,Math.ceil(wave*.64));
      }
    } else {
      const player=m.player;
      const den=this.dens[Math.floor(this.random()*this.dens.length)];
      const lead=player.state==='alive'&&!this.safe(player.pos)&&this.waves%2===1;
      const nest=opts.mode==='infestation'?this.activeNest():null;
      const at=nest??(lead?player.pos:this.alarm??den);
      this.redirect(at);
      if(stage>=2 && (this.waves%2===1 || this.difficulty>=4)) this.spawn('stormwing',at);
      if(stage>=2 && (night || this.waves%3===1)) this.spawn('frostfang',at);
      else if(stage>=1) this.spawn('thornback',at);
      if((stage>=2 || opts.mode==='night') && this.beasts.length<this.limit-this.reserve)
        this.spawn('nightstalker',at);
      if(opts.mode==='hold') this.assaultDepots(wave);
      else if(opts.mode!=='infestation' || nest) this.pack(at,wave);
    }
    this.alarm=undefined;
    const respite=this.waves%3===0 && !finale ? 14 : 0;
    this.nextWave=t+Math.max(8,30-this.difficulty*2.6-stage*3)+this.random()*6+respite;
    this.nextAlert=Math.max(this.nextAlert,t+respite+5);
  }

  private cell(p:Point) {
    return Math.floor((p.x+MAP_HALF)/cellSize)+1+(Math.floor((p.z+MAP_HALF)/cellSize)+1)*this.side;
  }
  protected rebuildGrid() {
    this.first.fill(-1);
    for(let i=0;i<this.beasts.length;i++) {
      const b=this.beasts[i];
      if(!b.hp) continue;
      const k=this.cell(b.pos);
      this.next[i]=this.first[k];
      this.first[k]=i;
    }
  }
  /** Fixed buckets keep pack steering local, without a pairwise all-swarm pass. */
  separation(b:WildBeast) {
    const cell=this.cell(b.pos);
    let x=0,z=0;
    for(let r=cell-this.side;r<=cell+this.side;r+=this.side) {
      for(let k=r-1;k<=r+1;k++) for(let i=this.first[k];i>=0;i=this.next[i]) {
        const q=this.beasts[i];
        if(q===b || Math.abs(q.pos.y-b.pos.y)>4) continue;
        const dx=b.pos.x-q.pos.x,dz=b.pos.z-q.pos.z,dd=dx*dx+dz*dz;
        const span=b.spec.radius+q.spec.radius+.68;
        if(dd>=span*span) continue;
        const f=2*(1/Math.sqrt(dd+.001)-1/span);
        x+=dx*f;
        z+=dz*f;
      }
    }
    out.x=x; out.z=z;
    return out;
  }
  /** Hard global budget. Small creatures steer directly until blocked. */
  routeAvailable() {
    if(this.m.time<this.nextPath) return false;
    this.nextPath=this.m.time+.075;
    return true;
  }
  sense(b:WildBeast) {
    const {m}=this,alert=m.time<b.alertUntil;
    let nearest=Infinity,prey:Soldier|null=null;
    for(const s of m.soldiers) {
      if(s.state!=='alive'||s.vehicle && (s.vehicle.alt>3||b.id==='razorbug')) continue;
      const dist=s.dist2(b);
      // A depot wave can be intercepted, but a distant skirmish cannot pull
      // everybody off the objective.
      const loud=m.time-s.lastShotT<1.6 || s.vehicle && Math.abs(s.vehicle.speed)>4;
      const sense=b.raiding?10:b.spec.sense+(loud?16:0)+(alert?22:0);
      if(dist>=sense*sense || dist>=nearest || this.safe(s.pos) || veiled(m,s,dist)) continue;
      nearest=dist;
      prey=s;
    }
    b.prey=prey;
    b.nextSense=m.time+(prey?.19:.68)+this.random()*.13;
  }

  /** Use the leading edge of actual ground movement. A stopped or respawned
   * transport cannot damage a creature overlapping its hull every tick. */
  private contact(v:Vehicle,dt:number) {
    const driver=v.driver,p=v.pos;
    if(v.spec.move!=='ground' || v.afloat || !v.alive || driver?.state!=='alive') {
      this.wheels.delete(v);
      return;
    }
    const last=this.wheels.get(v);
    if(!last) {
      this.wheels.set(v,{x:p.x,z:p.z});
      return;
    }
    const dx=p.x-last.x,dz=p.z-last.z;
    last.x=p.x;
    last.z=p.z;
    if(Math.abs(v.speed)<6 || this.safe(p) || dx*dx+dz*dz>(v.spec.maxSpeed*dt+1)**2) return;
    const fx=-Math.sin(v.yaw)*Math.sign(v.speed),fz=-Math.cos(v.yaw)*Math.sign(v.speed);
    const travel=dx*fx+dz*fz;
    if(travel<dt*4) return;
    for(const b of this.beasts) {
      if(!b.hp || b.buried || b.pos.y>p.y+v.spec.height || b.pos.y+b.spec.height*1.5<p.y) continue;
      const x=b.pos.x-p.x,z=b.pos.z-p.z;
      const edge=x*fx+z*fz-v.spec.hz-b.spec.radius;
      if(edge>0 || edge<=-travel || Math.abs(x*fz-z*fx)>v.spec.hx+b.spec.radius*.75) continue;
      const hit=Math.abs(v.speed);
      b.hurt(this,driver,hit*(v.spec.gun?19:12),3);
      if(!b.heavy && !b.hp) {
        v.speed*=.93;
        continue;
      }
      v.speed*=b.heavy?.16:.56;
      this.m.damageVehicle(v,hit*(b.heavy?6:2),null);
      break;
    }
  }

  /** The regular AI owns movement and enemy engagements. Only an idle AI
   * operator may turn to a large, visible creature, using the normal ammo,
   * cooldown, hull and line-of-sight rules for their existing seat. */
  private crew(v:Vehicle,dt:number) {
    const s=v.operator,m=this.m;
    if(!v.alive || v.gunOut || !v.ammo || !s?.ai || s.isPlayer || s.state!=='alive' ||
      s.ai.passive || v.ai?.target?.state==='alive' || s.ai.mount?.target?.state==='alive' ||
      v.ai?.fix || v.ai?.holdT===-1) return;
    const {x,z}=v.pos,y=v.pos.y+(v.spec.gun===2?1.95:v.type==='boat'?1.3:2.45);
    let scan=this.scans.get(v);
    if(!scan) {
      scan={next:0,uid:-1};
      this.scans.set(v,scan);
    }
    if(m.time>=scan.next) {
      scan.uid=-1;
      scan.next=m.time+.4;
      let best=100**2;
      for(const b of this.beasts) {
        if(!b.hp || !b.heavy && b.id!=='ironclaw') continue;
        const dist=distance2(b.pos,v.pos);
        if(dist>=best || dist<12**2) continue;
        const dx=b.pos.x-x,dy=b.pos.y+b.spec.height-y,dz=b.pos.z-z,r=Math.hypot(dx,dy,dz);
        if(m.col.raycast(x,y,z,dx/r,dy/r,dz/r,r-.3,obstruction) ||
          m.terrain.raycast(x,y,z,dx/r,dy/r,dz/r,r-.3)<r-.3) continue;
        scan.uid=b.uid;
        best=dist;
      }
    }
    const b=this.index.get(scan.uid);
    if(!b?.hp) return;
    const dx=b.pos.x-x,dy=b.pos.y+b.spec.height-y,dz=b.pos.z-z,dist=Math.hypot(dx,dz);
    const yaw=yawTo(dx,dz),pitch=Math.atan2(dy,dist);
    if(dist<12 || pitch<-.14 || pitch>.5) return;
    v.turretYaw+=clamp(angleDiff(v.turretYaw,yaw),-2.8*dt,2.8*dt);
    v.turretPitch+=clamp(pitch-v.turretPitch,-1.7*dt,1.7*dt);
    if(v.cooldown>0 || Math.abs(angleDiff(v.turretYaw,yaw))>.01 || Math.abs(pitch-v.turretPitch)>.01) return;
    const r=Math.hypot(dist,dy);
    if(m.trace(s.team,x,y,z,dx/r,dy/r,dz/r,r,v).type==='beast') m.fireCannon(v,s);
  }

  /** Soldier AI remains responsible for medical care, orders and movement.
   * Cache threat scans between decisions, then use real sight lines to fire. */
  assist(s:Soldier,dt=1/60) {
    const a=s.ai,m=this.m;
    if(!a || s.vehicle || s.state!=='alive' || s.climbing || s.dragging || s.knockdownT>0 ||
      a.reviveTarget || a.assist || s.slot.def.kind!=='gun' || m.over) return false;
    let scan=this.scans.get(s);
    if(!scan) {
      scan={next:0,uid:-1};
      this.scans.set(s,scan);
    }
    if(m.time>=scan.next) {
      scan.uid=-1;
      scan.next=m.time+.14+(s.id%7)*.018;
      let best=a.seen&&a.target?Math.max(11**2,s.dist2(a.target)*.7):70**2;
      for(const b of this.beasts) {
        const dist=s.dist2(b);
        if(!b.hp || b.buried || best<=dist || dist>(b.heavy?68:b.id==='ironclaw'?36:22)**2) continue;
        const dx=b.pos.x-s.pos.x,dy=b.pos.y+b.spec.height-s.pos.y-s.eye,dz=b.pos.z-s.pos.z;
        const r=Math.hypot(dx,dy,dz);
        if(r<.1 || m.col.raycast(s.pos.x,s.pos.y+s.eye,s.pos.z,dx/r,dy/r,dz/r,r-.3,obstruction)) continue;
        best=dist;
        scan.uid=b.uid;
      }
    }
    const b=this.index.get(scan.uid);
    if(!b?.hp || b.buried) return false;
    const ox=s.pos.x,oy=s.pos.y+s.eye,oz=s.pos.z;
    const dx=b.pos.x-ox,dy=b.pos.y+b.spec.height-oy,dz=b.pos.z-oz;
    const yaw=yawTo(dx,dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));
    s.yaw=dampAngle(s.yaw,yaw,13,dt);
    s.pitch=dampAngle(s.pitch,pitch,13,dt);
    if(s.cooldown>0 || s.reloadT>0 || m.time<a.pauseT || Math.abs(angleDiff(s.yaw,yaw))>.22) return true;
    if(!s.slot.ammo) {
      if(s.slot.reserve) s.reloadT=s.slot.def.reload;
      return true;
    }
    const dist=Math.hypot(dx,dy,dz);
    if(dist<.1 || m.trace(s.team,ox,oy,oz,dx/dist,dy/dist,dz/dist,dist,null).type!=='beast') return false;
    m.fireGun(s,ox,oy,oz,dx/dist,dy/dist,dz/dist);
    if(--a.burst<=0) {
      a.burst=2+s.id%3;
      a.pauseT=m.time+.72+this.random()*.63;
    }
    return true;
  }

  trace(r:TraceResult,ox:number,oy:number,oz:number,dx:number,dy:number,dz:number) {
    for(const b of this.beasts) b.trace(r,ox,oy,oz,dx,dy,dz);
  }
  plated(part:number) {
    return (this.index.get(Math.floor(part/4))?.armor[part%4]??0)>0;
  }
  hit(s:Soldier,damage:number,part:number) {
    this.index.get(Math.floor(part/4))?.hurt(this,s,damage,part%4);
  }
  blast(s:Soldier,x:number,y:number,z:number,radius:number,damage:number,exclude=-1) {
    for(const b of this.beasts) {
      if(!b.hp || b.uid===Math.floor(exclude/4)) continue;
      const dx=b.pos.x-x,dy=b.pos.y+b.spec.height-y,dz=b.pos.z-z;
      const dist=Math.hypot(dx,dy,dz),gap=Math.max(0,dist-b.spec.radius);
      if(gap>=radius || gap>.1 && this.m.col.raycast(x,y,z,dx/dist,dy/dist,dz/dist,gap,obstruction)) continue;
      b.hurt(this,s,damage*(1-gap/radius),3,false);
    }
  }
  update(dt:number) {
    if(this.m.over || !(dt>0)) return;
    this.direct();
    for(let i=this.beasts.length-1;i>=0;i--) {
      const b=this.beasts[i];
      if(b.hp || b.progress<1) continue;
      this.beasts.splice(i,1);
      this.index.delete(b.uid);
      this.pool.push(b);
    }
    for(const v of this.m.vehicles) {
      this.contact(v,dt);
      if(v.operator) this.crew(v,dt);
    }
    this.rebuildGrid();
    for(const b of this.beasts) b.update(this,dt);
  }
}
