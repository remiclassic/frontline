import * as T from 'three/webgpu';
import { clamp, smoothstep, TAU } from '../core/math';
import type { Match } from '../sim/Match';
import { POWER_RADIUS, powerActive, type PowerId } from '../sim/Powers';
import type { RayHit } from '../world/Colliders';

const colors = {
  mending:0x58f6bf, roots:0xf0ac54, echo:0x6dcfff,
  bramble:0xc5e780, spring:0xffdf86, veil:0xc7b2ff
} satisfies Record<PowerId,number>;
const ids = Object.keys(colors) as PowerId[];
const spans = 72, crosses = 16;
// Two strips per effect and two short strokes per healing cross, even if all
// six powers overlap. The mesh is outside ActorBatch and owns its buffers.
const vertices = 4 * (ids.length * spans * 2 + crosses * 2);

export class PowerView {
  static inUse(m:Match) {
    for (const id of ids) if (m.powers?.[id] && powerActive(m,id)) return true;
    return false;
  }

  private position = new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
  private color = new T.BufferAttribute(new Float32Array(vertices*4),4).setUsage(T.DynamicDrawUsage);
  private tint = new T.Color();
  private right = new T.Vector3();
  private reach = new Float32Array(spans);
  private refresh = -Infinity;
  private hit:RayHit = { t:0,nx:0,ny:0,nz:0,mat:0 };
  private count = 0;
  private mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
  }));

  constructor(scene:T.Scene) {
    const indices:number[] = [];
    for (let i=0;i<vertices;i+=4) indices.push(i,i+1,i+2,i+2,i+1,i+3);
    this.mesh.geometry.setAttribute('position',this.position).setAttribute('color',this.color).setIndex(indices);
    this.mesh.visible=this.mesh.frustumCulled=false;
    this.mesh.name='Field powers';
    scene.add(this.mesh);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  private vertex(x:number,y:number,z:number,alpha:number) {
    const i=this.count++, c=this.tint;
    this.position.setXYZ(i,x,y,z);
    this.color.setXYZW(i,c.r,c.g,c.b,alpha);
  }

  /** Only mist respects walls. Trace at the same height as healing and
   * refresh for opening doors or new cover, independently of frame rate. */
  private clipMist(m:Match,p:T.Vector3) {
    if (m.time<this.refresh) return;
    this.refresh=m.time+.25;
    const radius=POWER_RADIUS.mending;
    for (let i=0;i<spans;i++) {
      const a=TAU*i/spans,c=Math.cos(a),s=Math.sin(a);
      const blocked=m.col.raycast(p.x,p.y+.75,p.z,c,0,s,radius,this.hit);
      this.reach[i]=blocked ? Math.max(0,this.hit.t-.05) : radius;
    }
  }

  /** Trace the ground once per span. Skip sudden drops over ledges so a
   * cast from a rooftop never draws glowing curtains down the building. */
  private wave(m:Match,id:PowerId,p:T.Vector3,r:number,t:number,alpha:number) {
    const field=id==='mending', thorns=id==='roots' || id==='bramble';
    const width=Math.min(r*.14,.14+r*.015);
    const lift=field?.68:id==='echo'?.44:.3;
    let x=0,y=0,z=0,dx=0,dz=0,h=0;
    for (let i=0;i<=spans;i++) {
      const a=TAU*i/spans, c=Math.cos(a), s=Math.sin(a);
      const reach=field?this.reach[i%spans]:r;
      const nx=p.x+reach*c,nz=p.z+reach*s,ny=m.groundAt(nx,nz,p.y)+.09;
      const nh=lift*(thorns ? i%3===0 ? 1.75 : .14 : .76+.24*Math.sin(6*a+t*2));
      const gap=field && (Math.abs(ny-.09-p.y)>1.5 || Math.abs(y-.09-p.y)>1.5 ||
        Math.abs(reach-this.reach[(i+spans-1)%spans])>1);
      if (i && !gap && Math.abs(ny-y)<Math.max(.6,r*.09)) {
        // A fine bright boundary reads at ground level. Feather the inner
        // edge and fade toward the top to leave silhouettes unobscured.
        this.vertex(x,y,z,alpha);
        this.vertex(x-dx,y,z-dz,.08*alpha);
        this.vertex(nx,ny,nz,alpha);
        this.vertex(nx-width*c,ny,nz-width*s,.08*alpha);
        const base=alpha*(thorns?.85:field?.36:.53);
        this.vertex(x,y,z,base);
        this.vertex(x+dx*.27,y+h,z+dz*.27,0);
        this.vertex(nx,ny,nz,base);
        this.vertex(nx+width*c*.27,ny+nh,nz+width*s*.27,0);
      }
      x=nx;y=ny;z=nz;dx=width*c;dz=width*s;h=nh;
    }
  }

  private stroke(x:number,y:number,z:number,w:number,h:number,alpha:number) {
    const dx=this.right.x*w,dz=this.right.z*w;
    this.vertex(x-dx,y-h,z-dz,alpha);
    this.vertex(x+dx,y-h,z+dz,alpha);
    this.vertex(x-dx,y+h,z-dz,alpha);
    this.vertex(x+dx,y+h,z+dz,alpha);
  }

  private mist(m:Match,p:T.Vector3,t:number,alpha:number,density:number) {
    this.tint.setHex(0xaeffda).multiplyScalar(1.45);
    for (let i=0;i<crosses*density;i++) {
      const a=i*2.399963, phase=(t*.56+i*.347)%1;
      const r=this.reach[Math.round(a/TAU*spans)%spans]*(.38+.53*((i*.69)%1));
      const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
      const floor=m.groundAt(x,z,p.y);
      if (r<.8 || Math.abs(floor-p.y)>1.5) continue;
      const y=floor+.14+phase*1.22;
      const glow=Math.sin(Math.PI*phase),size=.095*(.65+glow*.45);
      this.stroke(x,y,z,size,.29*size,alpha*glow);
      this.stroke(x,y,z,.29*size,size,alpha*glow);
    }
  }

  update(m:Match,cam:T.Camera,quality:number,reduced:boolean,film:boolean) {
    this.mesh.visible=false;
    if (film || m.over) return;
    this.count=0;
    for (const id of ids) {
      const use=m.powers[id];
      if (!use || !powerActive(m,id)) continue;
      const age=m.time-use.start;
      this.tint.setHex(colors[id]).multiplyScalar(1.45);
      if (id==='mending') {
        const alpha=smoothstep(0,.18,age)*smoothstep(0,.48,use.until-m.time);
        const t=reduced?0:age;
        this.clipMist(m,use.pos);
        this.wave(m,id,use.pos,POWER_RADIUS.mending,t,alpha);
        this.right.set(1,0,0).applyQuaternion(cam.quaternion).setY(0).normalize();
        this.mist(m,use.pos,t,alpha,reduced?.4:clamp(quality,.4,1));
      } else {
        // A pulse affects targets at cast time only. A lingering boundary
        // would imply that enemies entering later were affected too.
        const radial=id==='echo' || id==='roots';
        const progress=age/(id==='echo'?1.15:radial?.88:.64);
        if (progress>=1 || reduced && !radial) continue;
        const radius=radial?POWER_RADIUS[id]:1.25;
        const r=radius*(reduced?1:.12+.88*progress);
        const alpha=smoothstep(0,.09,progress)*smoothstep(1,.55,progress);
        this.wave(m,id,use.pos,r,reduced?0:age,alpha);
      }
    }
    if (!this.count) return;
    this.mesh.geometry.setDrawRange(0,this.count/4*6);
    this.position.needsUpdate=this.color.needsUpdate=true;
    this.mesh.visible=true;
  }
}
