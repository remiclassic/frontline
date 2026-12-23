import { clamp } from '../core/math';
import { resolveCircleCollider, type Collider } from '../world/Colliders';
import type { Breakable, Section } from '../world/Dynamic';
import { MAP_HALF } from '../world/Layout';
import type { Match } from './Match';
import type { Transport, Vehicle, VehicleType } from './Vehicle';

export type ImpactKind = Breakable['kind'] | 'crate' | 'pine';

// Relative to a supply truck. Compare normal kinetic energy, so a scrape down
// the side of a fence doesn't carry the force of a head-on strike.
const mass: Record<VehicleType,number> = {
  atv:.14, rover:.46, medic:.85, truck:1, apc:2.8, tank:6, boat:.65, heli:.8,
};
const variantMass: Record<Transport,number> = {
  standard:mass.rover, recovery:mass.truck, sidecar:mass.atv, amphibian:.75,
  train:8, plane:.52, airship:1.1,
};
// Head-on speed (m/s) for a truck, and relative resistance when giving way.
const material: Record<ImpactKind,{speed:number; resistance:number}> = {
  hay:    {speed:4.2, resistance:.025},
  barrel: {speed:17,  resistance:.045},
  fence:  {speed:1.9, resistance:.04},
  crate:  {speed:5.5, resistance:.13},
  pine:   {speed:15,  resistance:.55},
};
const tipped = Math.PI/2;

export class PropPhysics {
  private nearby: Collider[] = [];
  private moving = new Set<Breakable>();
  private next = {x:0,z:0};

  constructor(private m:Match) {}

  /** Use the same projection as solid scenery. Snapshot the local grid cells
   * first because a contact can relocate or remove its own collider. */
  resolve(v:Vehicle, p:{x:number;z:number}, radius:number, step:number, vx:number, vz:number) {
    const {col,dyn,battle}=this.m, y=v.pos.y, height=v.spec.height;
    if (battle.destruction===false) return col.resolveCircle(p,radius,y,height,step);
    let blocked=false;
    for (const c of col.near(p.x,p.z,radius,this.nearby)) {
      if (c.y1<=y+step || c.y0>=y+height) continue;
      const b=dyn.props.get(c);
      if (v.railLength && !b) continue; // the train follows an authored track
      const x=p.x,z=p.z;
      if (!resolveCircleCollider(p,radius,c)) continue;
      if (b) {
        const dx=x-p.x, dz=z-p.z, depth=Math.hypot(dx,dz);
        if (depth>1e-7 && this.hit(v,b,dx/depth,dz/depth,depth,vx,vz)) {
          p.x=x; p.z=z;
          continue;
        }
      } else {
        const shell=dyn.shellByCollider.get(c);
        if(shell){
          const dx=x-p.x, dz=z-p.z, depth=Math.hypot(dx,dz);
          const weight=v.mech ? mass.tank : v.type==='rover' ? variantMass[v.variant] : mass[v.type];
          if(depth>1e-7)this.m.destruction.ram(shell,(vx*dx+vz*dz)*Math.sqrt(weight)/depth,v.driver);
          if(shell.stage===3){p.x=x; p.z=z; continue;}
        }
      }
      blocked=true;
    }
    return blocked;
  }

  private hit(v:Vehicle, b:Breakable|Section, nx:number, nz:number, depth:number, vx:number, vz:number) {
    const speed=nx*vx+nz*vz;
    if (speed<=0) return false;
    const vehicleMass=v.mech ? mass.tank : v.type==='rover' ? variantMass[v.variant] : mass[v.type];
    const equivalentSpeed=speed*Math.sqrt(vehicleMass);
    const kind=b.kind;
    if (kind!=='pine' && kind!=='crate' && kind!=='fence' && kind!=='barrel' && kind!=='hay') return false;
    const rule=material[kind];
    const share=rule.resistance/(vehicleMass+rule.resistance);
    let transfer=speed;
    if ('stage' in b) {
      const size=kind==='pine' ? b.w/.65 : Math.sqrt(b.w*b.h*b.d);
      if (equivalentSpeed<rule.speed*size*(1-.22*b.stage)) return false;
      if (kind==='pine') b.fallYaw=Math.atan2(-nz,nx);
      this.m.damageSection(b,3,{vx,vz});
    } else if (kind==='fence') {
      if (equivalentSpeed<rule.speed) return false;
      this.m.breakProp(b,{vx,vz});
    } else {
      const motion=b.motion;
      // Only transfer the difference in velocity when pushing the same bale
      // for many frames. Moving at bumper speed costs no further momentum.
      transfer=Math.max(0,speed-(motion ? motion.vx*nx+motion.vz*nz : 0));
      if (transfer*Math.sqrt(vehicleMass)>=rule.speed) {
        this.m.breakProp(b,{vx,vz});
      } else {
        const {x,y,z,yaw}=b;
        const u=b.motion??={origin:{x,y,z,yaw},vx:0,vz:0,tip:0,spin:0};
        const first=!this.moving.has(b);
        if (kind==='barrel' && !u.tip && speed>1.5) {
          b.yaw=Math.atan2(nx,nz);
          u.tip=.01;
        }
        // A metal drum rebounds more than a soft bale. Split the normal
        // impulse between the bodies according to their relative masses.
        transfer*=kind==='hay'?1.08:1.18;
        const kick=transfer*(1-share);
        u.vx+=kick*nx; u.vz+=kick*nz;
        this.move(b, nx*(depth+.012), nz*(depth+.012));
        if ((b.x-x)*nx+(b.z-z)*nz<depth-.001) {
          // Pinning a loose object against a wall crushes it. The wall still
          // participates in this same collision query.
          this.m.breakProp(b,{vx,vz});
        } else {
          this.moving.add(b);
          if (first) this.m.ev.emit('propBump',b);
        }
      }
    }
    // Vehicles only have longitudinal speed. Project the reaction back onto
    // the direction of travel, preserving tangential speed on grazing hits.
    v.speed*=Math.max(0,1-share*transfer*speed/(vx*vx+vz*vz));
    return true;
  }

  /** Only awake props integrate. Roll with the slope, lose speed to ground
   * friction, and sleep once both translation and tipping have stopped. */
  update(dt:number) {
    const terrain=this.m.terrain;
    for (const b of this.moving) {
      if (!b.alive || !b.motion) { this.moving.delete(b); continue; }
      const u=b.motion, hay=b.kind==='hay';
      const steps=Math.max(1,Math.ceil(Math.hypot(u.vx,u.vz)*dt/.35)), t=dt/steps;
      for (let i=0;i<steps;i++) {
        if (u.tip>0) u.tip=Math.min(tipped,u.tip+t*4.9);
        // A bridge or platform resting above the terrain supplies a flat floor.
        if (b.y<=terrain.heightAt(b.x,b.z)+.14) {
          const slopeX=terrain.heightAt(b.x+.5,b.z)-terrain.heightAt(b.x-.5,b.z);
          const slopeZ=terrain.heightAt(b.x,b.z+.5)-terrain.heightAt(b.x,b.z-.5);
          u.vx-=clamp(slopeX,-1,1)*7*t;
          u.vz-=clamp(slopeZ,-1,1)*7*t;
        }
        const speed=Math.hypot(u.vx,u.vz);
        const friction=hay ? 2.1 : u.tip ? 1.45 : 4;
        const drag=Math.max(0,1-t*(.7+friction/Math.max(.001,speed)));
        u.vx*=drag; u.vz*=drag;
        this.move(b,u.vx*t,u.vz*t);
      }
      if (Math.hypot(u.vx,u.vz)<.06 && (!u.tip || u.tip===tipped)) {
        u.vx=u.vz=0;
        this.moving.delete(b);
      }
    }
  }

  private move(b:Breakable, dx:number, dz:number) {
    const m=this.m, u=b.motion!, c=b.col!, p=this.next, hay=b.kind==='hay';
    const sin=Math.sin(u.tip), cos=Math.cos(u.tip);
    const radius=hay ? c.r : .38*cos+.575*sin;
    const height=hay ? 1.4 : 1.15*cos+.8*sin;
    const edge=MAP_HALF-radius;
    p.x=clamp(b.x+dx,-edge,edge); p.z=clamp(b.z+dz,-edge,edge);
    if (p.x!==b.x+dx) u.vx=0;
    if (p.z!==b.z+dz) u.vz=0;
    if (m.col.resolveCircle(p,radius,b.y,height,.14,c)) {
      const nx=p.x-b.x-dx, nz=p.z-b.z-dz;
      const k=Math.min(0,(u.vx*nx+u.vz*nz)/Math.max(1e-8,nx*nx+nz*nz));
      u.vx-=1.18*k*nx; u.vz-=1.18*k*nz;
    }
    const x=p.x-b.x,z=p.z-b.z;
    const floor=Math.max(m.terrain.heightAt(p.x,p.z),m.col.groundTop(p.x,p.z,b.y,.14));
    if (!x && !z && floor===b.y && c.r===radius && c.y1===floor+height) return;
    if (hay) u.spin+=(x*Math.sin(b.yaw)+z*Math.cos(b.yaw))/.7;
    else u.spin-=(x*Math.cos(b.yaw)-z*Math.sin(b.yaw))*sin/.4;
    b.x=p.x; b.z=p.z; b.y=floor;
    m.col.moveCylinder(c,b.x,b.z,radius,b.y-(hay ? .2 : .05),b.y+height);
    m.dyn.navDirty=true;
    m.ev.emit('propMove',b);
  }
}
