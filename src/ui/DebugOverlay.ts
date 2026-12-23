import * as THREE from 'three/webgpu';
import type { Match } from '../sim/Match';
import { AI_STATE_NAMES } from '../sim/AI';

const TEAM_COL = ['#5ab0f0', '#f0604d'];
const v = new THREE.Vector3();

/** F3 overlay: what every AI soldier, vehicle and commander is doing, drawn over the 3D view. */
export class DebugOverlay {
  on = false;
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private readonly lab=document.createElement('a');

  constructor() {
    this.cv = document.createElement('canvas');
    this.cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40;display:none';
    document.body.appendChild(this.cv);
    this.ctx = this.cv.getContext('2d')!;
    this.lab.href='./motion.html';
    this.lab.target='_blank';this.lab.rel='noopener';
    this.lab.textContent='F4   ·   Motion lab  ↗';
    this.lab.style.cssText='display:none;position:fixed;left:8px;top:182px;z-index:550;background:#102421;color:#ffda94;border:1px solid #90815a;border-radius:4px;padding:7px 11px;font:600 13px Segoe UI,sans-serif;text-decoration:none';
    document.body.appendChild(this.lab);
  }

  toggle(force?: boolean) {
    this.on = force ?? !this.on;
    this.cv.style.display = this.on ? '' : 'none';
    this.lab.style.display=this.on?'':'none';
  }

  private w = 0; private h = 0;
  private proj(cam: THREE.Camera, x: number, y: number, z: number): [number, number] | null {
    v.set(x, y, z).project(cam);
    if (v.z > 1 || v.z < -1) return null;
    return [(v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h];
  }

  private path(cam: THREE.Camera, m: Match, x: number, z: number, pts: number[], from: number, col: string) {
    const c = this.ctx;
    c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath();
    let pen = false;
    const add = (px: number, pz: number) => { const s = this.proj(cam, px, m.terrain.heightAt(px, pz) + 0.4, pz); if (!s) { pen = false; return; } if (pen) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); pen = true; };
    add(x, z);
    for (let i = from; i < pts.length; i += 2) add(pts[i], pts[i + 1]);
    c.stroke();
  }

  draw(m: Match | null, cam: THREE.Camera, lines: string[]) {
    if (!this.on) return;
    const W = window.innerWidth, H = window.innerHeight;
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    this.w = W; this.h = H;
    const c = this.ctx;
    c.clearRect(0, 0, W, H);
    c.font = '600 10px Consolas, monospace'; c.textBaseline = 'bottom'; c.textAlign = 'center';
    if (m) {
      const cp = cam.position;
      for(const room of m.dyn.indoor.rooms) {
        const d=room.door??{x:room.x-Math.sin(room.yaw)*room.d/2,z:room.z-Math.cos(room.yaw)*room.d/2,y:room.y,open:true};
        if(Math.hypot(cp.x-d.x,cp.z-d.z)>65) continue;
        const label=this.proj(cam,d.x,d.y+2,d.z);
        if(label) { c.fillStyle=d.open?'#98fabe':'#f9cd7b'; c.fillText('L0 '+(d.open?'OPEN':'CLOSED')+(room.rear?.stage===3?' + BREACH':''),label[0],label[1]); }
        if(room.gallery) {
          const top=this.proj(cam,room.x,room.y+3.3,room.z);
          if(top) { c.fillStyle='#ffd891'; c.fillText('L1 STAIRS',top[0],top[1]); }
        }
      }
      lines.push('Tasks '+m.tasks.jobs.size+' · complete '+m.tasks.completed+' · failed '+m.tasks.failed+' · reassigned '+m.tasks.reassigned);
      lines.push('Nav queued ' + m.nav.pending + ' · refreshed ' + m.nav.recent.length + ' · reroutes ' + m.nav.invalidations);
      for (const k of m.nav.recent) {
        const x=m.nav.cx(k%m.nav.N), z=m.nav.cx(Math.floor(k/m.nav.N));
        const spot=this.proj(cam,x,m.terrain.heightAt(x,z)+0.25,z);
        if (spot) { c.fillStyle=m.nav.vehicleBlocked(x,z)?'#ff9865':'#74dfaa'; c.fillRect(spot[0]-3,spot[1]-3,6,6); }
      }
      for (const s of m.soldiers) {
        const b = s.ai;
        if (!b || s.state !== 'alive' || s.vehicle) continue;
        const d = Math.hypot(s.pos.x - cp.x, s.pos.z - cp.z);
        if (d > 260) continue;
        const col = TEAM_COL[s.team];
        if (d < 170 && b.path.length) this.path(cam, m, s.pos.x, s.pos.z, b.path, b.pi, col + '88');
        const p = this.proj(cam, s.pos.x, s.pos.y + 2.2, s.pos.z);
        if (!p) continue;
        const g = m.objectives[b.goal];
        const leader = m.commanders[s.team]?.leaders[s.squad] === s;
        c.fillStyle = 'rgba(8,10,12,0.72)';
        const txt = `${b.partial ? 'REROUTE ' : ''}${b.stuck ? 'STUCK ' : ''}${leader ? '★' : ''}S${s.squad + 1} ${AI_STATE_NAMES[b.state]}${g ? ' →' + g.def.id : ''}${b.order !== 'none' ? ' [' + b.order + ']' : ''} ${b.trait}${b.rogue ? '!' : ''}`;
        const tw = c.measureText(txt).width + 6;
        c.fillRect(p[0] - tw / 2, p[1] - 12, tw, 12);
        c.fillStyle = col; c.fillText(txt, p[0], p[1] - 1);
        if (b.target) { const q = this.proj(cam, b.target.pos.x, b.target.pos.y + 1.2, b.target.pos.z); if (q) { c.strokeStyle = '#ffd24a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); } }
      }
      for (const veh of m.vehicles) {
        if (!veh.ai || !veh.alive) continue;
        this.path(cam, m, veh.pos.x, veh.pos.z, veh.ai.path, veh.ai.pi, '#ffffffaa');
        const p = this.proj(cam, veh.pos.x, veh.pos.y + 3.4, veh.pos.z);
        if (!p) continue;
        const g = m.objectives[veh.ai.goal];
        c.fillStyle = '#fff';
        c.fillText(`${veh.type.toUpperCase()} ${veh.ai.job ?? (g ? '→' + g.def.id : '')} ${Math.round(veh.speed * 3.6)}km/h fails ${veh.ai.fails}`, p[0], p[1]);
      }
    }
    c.textAlign = 'left'; c.font = '600 11px Consolas, monospace';
    c.fillStyle = 'rgba(8,10,12,0.78)'; c.fillRect(8, 222, 470, 16 * lines.length + 10);
    lines.forEach((l, i) => { c.fillStyle = i === 0 ? '#f2b33d' : '#dfe6e8'; c.fillText(l, 14, 242 + i * 16); });
  }
}
