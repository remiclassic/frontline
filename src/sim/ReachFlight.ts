import { Vector3 } from 'three/webgpu';
import { angleDiff, clamp, damp, dampAngle, lerp, smoothstep, yawTo } from '../core/math';
import type { Collider } from '../world/Colliders';
import type { IronColossus } from './Colossus';
import type { Match } from './Match';
import type { ReachStation } from './ReachTurrets';

const passX=758, passZ=194, ceiling=196;

/** The spires and wheels in ReachWonders extend above the infantry colliders.
 * Each roof includes room for the banked tips of the pilot's smaller Kite.
 * Sloped approaches begin lifting the craft before it reaches the silhouette. */
function skyline(x:number,z:number) {
  const side=Math.abs(z);
  return Math.max(
    81-Math.max(0,Math.abs(x+605)-28,Math.abs(z+11)-49),
    109-Math.max(0,Math.hypot(x+442,side-104)-16),
    131-Math.max(0,Math.hypot(x-244,side-54)-16),
    134-Math.max(0,Math.abs(x-380)-16,side-35),
    121-Math.max(0,Math.hypot(x-380,side-56)-16),
    151-Math.max(0,Math.abs(x-607)-17,side-69),
  );
}

function giantFloor(u:IronColossus,x:number,z:number) {
  const d=Math.hypot(x-u.pos.x,z-u.pos.z);
  let y=u.deck.y+21-Math.max(0,d-32);
  for (const p of u.palms)
    y=Math.max(y,p.y+16-Math.max(0,Math.hypot(x-p.x,z-p.z)-16));
  return y;
}

/** A powered hover craft. The sight can look steeply down while the pilot
 * steers horizontally. Releasing movement brakes to a hover at the selected
 * height. The controller owns the pilot, cable and all weapon actions. */
export class ReachFlight {
  readonly pos=new Vector3();
  readonly velocity=new Vector3();
  phase:'parked'|'launch'|'flying'|'return'='parked';
  progress=0;
  yaw=0;
  pitch=0;
  roll=0;
  aimYaw=0;
  aimPitch=0;
  speed=0;
  altitude=0;
  boosting=false;
  limited=false;
  circle=false;

  private station?:ReachStation;
  private start=new Vector3();
  private last=new Vector3();
  private obstacles:Collider[]=[];
  private duration=0;
  private verticalReturn=false;
  private cruise=0;
  private forward=0;
  private strafe=0;
  private climb=0;
  private boost=false;
  private circling=false;
  private radius=0;
  private lateral=0;
  private trim=0;

  constructor(private m:Match,private u:IronColossus){}
  get active(){return this.phase!=='parked';}
  private get rival(){return this.m.colossus!.assault!.turrets.rival;}

  launch(station:ReachStation) {
    if(this.active || this.m.over || this.m.colossus!.assault!.revealing)return false;
    this.station=station;
    this.phase='launch';
    this.duration=1.3;
    this.progress=0;
    this.pos.copy(station.pos);
    this.pos.y=this.dock();
    this.altitude=this.pos.y-this.m.terrain.heightAt(this.pos.x,this.pos.z);
    this.cruise=this.lift();
    this.yaw=this.aimYaw=-Math.PI/2;
    this.aimPitch=-.08;
    const r=this.rival;
    if(r.active && !r.fallen && r.unit.pos.distanceToSquared(this.pos)<200**2) {
      const [a,b]=r.ankles;
      const leg=a.distanceToSquared(this.pos)<b.distanceToSquared(this.pos)?a:b;
      const dx=leg.x-this.pos.x,dz=leg.z-this.pos.z;
      this.yaw=this.aimYaw=yawTo(dx,dz);
      this.aimPitch=clamp(Math.atan2(leg.y-this.cruise,Math.hypot(dx,dz)),-1.4,1.4);
    }
    return true;
  }

  private lift(){
    const s=this.station!;
    return Math.max(s.pos.y+(s.deck?23:56),this.floor(s.pos.x,s.pos.z));
  }

  /** An escort can be standing directly above a roadside station when
   * launch or recall is requested. Keep the Kite clear of its armour. */
  private dock(){
    const s=this.station!;
    if(s.deck)return s.pos.y+6;
    const {x,z}=s.pos,u=this.u;
    const pad=s.pos.y+6,clearance=smoothstep(47,36,Math.hypot(x-u.pos.x,z-u.pos.z));
    let y=Math.max(pad,lerp(pad,u.deck.y+18,clearance));
    for(const palm of u.palms)
      y=Math.max(y,lerp(pad,palm.y+12,smoothstep(23,14,Math.hypot(x-palm.x,z-palm.z))));
    return y;
  }

  control(yaw:number,pitch:number,forward:number,strafe:number,climb:number,boost:boolean) {
    if(!this.active || this.phase==='return')return;
    this.aimYaw=yaw;
    this.aimPitch=clamp(pitch,-1.4,1.4);
    const scale=Math.max(1,Math.hypot(forward,strafe));
    this.forward=forward/scale;
    this.strafe=strafe/scale;
    this.climb=clamp(climb,-1,1);
    this.boost=boost;
  }

  recall(){
    if(!this.active || this.phase==='return')return false;
    this.phase='return';
    this.progress=0;
    this.start.copy(this.pos);
    const s=this.station!.pos;
    this.verticalReturn=Math.hypot(s.x-this.pos.x,s.z-this.pos.z)<2;
    this.duration=this.verticalReturn ? clamp(.4+Math.abs(this.pos.y-this.dock())/80,.4,1.5) :
      clamp(.95+this.pos.distanceTo(s)/196,1,4);
    this.circle=this.circling=this.boosting=this.limited=false;
    return true;
  }

  cancel(){
    this.phase='parked';
    this.station=undefined;
    this.progress=this.speed=this.altitude=this.pitch=this.roll=0;
    this.forward=this.strafe=this.climb=0;
    this.boost=this.boosting=this.limited=this.circle=this.circling=false;
    this.velocity.set(0,0,0);
  }

  /** A bounded grid query includes current buildings and temporary props.
   * Granite ridges and the bridge lips are sampled under the whole wingspan. */
  private floor(x:number,z:number) {
    const {terrain,col}=this.m;
    const rock=Math.max(terrain.heightAt(x,z),terrain.heightAt(x-6,z),terrain.heightAt(x+6,z),
      terrain.heightAt(x,z-6),terrain.heightAt(x,z+6));
    const ground=Math.max(46,rock+14);
    let y=Math.max(ground,skyline(x,z),giantFloor(this.u,x,z));
    if(this.rival.active)y=Math.max(y,giantFloor(this.rival.unit,x,z));
    col.near(x,z,32,this.obstacles);
    for(const c of this.obstacles) {
      if(c.y1+12<=y)continue;
      const d=Math.max(c.bx0-x,x-c.bx1,c.bz0-z,z-c.bz1);
      y=Math.max(y,lerp(ground,c.y1+12,smoothstep(32,8,d)));
    }
    return y;
  }

  private transfer(dt:number) {
    const s=this.station!,p=this.pos;
    this.progress=Math.min(1,this.progress+dt/this.duration);
    const t=this.progress;
    if(this.phase==='launch'){
      this.cruise=this.lift();
      p.copy(s.pos);
      p.y=lerp(this.dock(),this.cruise,smoothstep(0,1,t));
      if(t>=1)this.phase='flying';
      return;
    }
    // Track a moving deck right through the final vertical descent.
    if(this.verticalReturn){
      p.lerpVectors(this.start,s.pos,smoothstep(0,1,t));
      p.y=lerp(this.start.y,this.dock(),smoothstep(0,1,t));
    }else{
      p.lerpVectors(this.start,s.pos,smoothstep(.22,.78,t));
      const span=this.start.distanceTo(s.pos);
      const high=Math.max(this.start.y,this.lift(),Math.min(173,s.pos.y+48+span*.42));
      const level=lerp(this.start.y,high,smoothstep(0,.22,t));
      p.y=lerp(Math.max(level,this.floor(p.x,p.z)),this.dock(),smoothstep(.78,1,t));
    }
    if(t>=1)this.cancel();
  }

  private steer(dt:number) {
    const v=this.velocity, p=this.pos;
    this.circling=false;
    const c=Math.cos(this.aimYaw),s=Math.sin(this.aimYaw);
    const f=this.forward*(this.forward<0 ? (this.boost?47:29) : (this.boost?78:46));
    const r=this.strafe*(this.boost?63:36);
    const response=f||r?5.7:9;
    v.x=damp(v.x,r*c-f*s,response,dt);
    v.z=damp(v.z,-r*s-f*c,response,dt);
    p.x+=v.x*dt;
    p.z+=v.z*dt;
    if(this.climb>0)this.cruise=Math.max(this.cruise,p.y);
    if(this.climb)this.cruise=clamp(this.cruise+this.climb*dt*(this.boost?39:26),46,ceiling);
  }

  /** A latched cable supplies centripetal force. Integrating the turn in the
   * rival's horizontal plane lets the sight move freely through a full wrap. */
  private orbit(dt:number) {
    const p=this.pos, hub=this.rival.unit.pos;
    const dx=p.x-hub.x,dz=p.z-hub.z;
    const distance=Math.hypot(dx,dz);
    if(!this.circling){
      this.circling=true;
      this.radius=60;
      this.lateral=this.trim=0;
    }
    this.radius=clamp(this.radius-this.forward*dt*28,42,92);
    this.lateral=damp(this.lateral,this.strafe*(this.boost?68:45),8,dt);
    const radius=distance+clamp(damp(distance,this.radius,3,dt)-distance,-56*dt,56*dt);
    const turn=this.lateral*dt/Math.max(42,radius);
    const angle=(distance>.01?Math.atan2(dx,dz):this.aimYaw)+turn;
    p.x=hub.x+Math.sin(angle)*radius;
    p.z=hub.z+Math.cos(angle)*radius;
    this.trim=clamp(this.trim+this.climb*dt*26,-19,64);
    this.cruise=hub.y+48+this.trim;
    const follow=1.4+Math.abs(this.strafe)*2.4;
    this.aimYaw=dampAngle(this.aimYaw+turn,angle,follow,dt);
    this.aimPitch=damp(this.aimPitch,Math.atan2(hub.y+6-p.y,radius),follow,dt);
  }

  private fly(dt:number) {
    const p=this.pos;
    this.boosting=this.boost && !!(this.forward || this.strafe || this.climb);
    if(this.circle && this.rival.active && !this.rival.fallen)this.orbit(dt);
    else this.steer(dt);
    this.limited=Math.abs(p.x)>passX || Math.abs(p.z)>passZ;
    p.x=clamp(p.x,-passX,passX);
    p.z=clamp(p.z,-passZ,passZ);
    // Rise early and settle back to the pilot's selected altitude once the
    // ridge is behind us. The hard lower bound also covers sudden reversals.
    const floor=this.floor(p.x,p.z),lead=.4/dt;
    const ahead=this.floor(clamp(p.x+(p.x-this.last.x)*lead,-passX,passX),
      clamp(p.z+(p.z-this.last.z)*lead,-passZ,passZ));
    const height=damp(p.y,Math.max(this.cruise,floor,ahead),6,dt);
    p.y=Math.max(floor,p.y+clamp(height-p.y,-40*dt,56*dt));
  }

  tick(dt:number) {
    if(!this.active || !(dt>0))return;
    this.last.copy(this.pos);
    const flying=this.phase==='flying';
    if(flying)this.fly(dt);
    else this.transfer(dt);
    if(!this.active)return;
    this.velocity.subVectors(this.pos,this.last).multiplyScalar(1/dt);
    this.speed=this.velocity.length();
    this.altitude=this.pos.y-this.m.terrain.heightAt(this.pos.x,this.pos.z);
    const turn=angleDiff(this.yaw,this.aimYaw);
    this.yaw=dampAngle(this.yaw,this.aimYaw,10,dt);
    const bank=flying?clamp(turn*1.5-this.strafe*(this.boost?.62:.46),-.96,.96):0;
    this.roll=damp(this.roll,bank,5,dt);
    this.pitch=damp(this.pitch,clamp(.21*this.aimPitch+.009*this.velocity.y,-.52,.52),6,dt);
  }
}
