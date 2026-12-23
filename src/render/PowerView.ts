import * as T from 'three/webgpu';
import { clamp, smoothstep, TAU } from '../core/math';
import type { Match } from '../sim/Match';
import { powerRadius, powerActive, type PowerId, type PowerUse } from '../sim/Powers';
import { gadgetRadius, isGadget, type GadgetId } from '../sim/FieldGadgets';
import type { Soldier } from '../sim/Soldier';
import type { RayHit } from '../world/Colliders';
import { PowerArt } from './PowerArt';
import { SpellEffects,fieldSpells } from './SpellEffects';
import { SpellPack } from './SpellPack';

const colors = {
  mending:0x54ffd0, roots:0xffad49, echo:0x62cbff,
  bramble:0xcd9aff, spring:0xffe166, veil:0x97f684,
  grapple:0x79f0fc,sentry:0xff9857,bulwark:0xffca52,rally:0xffdb85,
  recall:0xe8b3fd,tracker:0x67eec2,jammer:0xf392ff,cache:0x8ac3ff
} satisfies Record<PowerId,number>;
const ids=Object.keys(colors) as PowerId[];
const spans=72;
// Local outline of one ward plate, from the crest to its two bottom facets.
const plate=[[0,.42],[.24,.21],[.21,-.08],[0,-.44],[-.21,-.08],[-.24,.21]];
const facets=[0xd6aaff,0xa468ff,0x733ad5,0x9044ee,0xc67aff,0xf1cdff];

export class PowerView {
  static inUse(m:Match) {
    for(const id of ids)if(m.powers?.[id] && powerActive(m,id))return true;
    return false;
  }

  private art:PowerArt;
  private camera=new T.Vector3();
  private a=new T.Vector3();
  private b=new T.Vector3();
  private c=new T.Vector3();
  private d=new T.Vector3();
  private edge=plate.map(()=>new T.Vector3());
  private reach=new Float32Array(spans);
  private refresh=-Infinity;
  private hit:RayHit={t:0,nx:0,ny:0,nz:0,mat:0};
  private trail=Array.from({length:10},()=>({p:new T.Vector3(),time:-Infinity}));
  private head=0;

  private spells:SpellPack;
  private magic:SpellEffects;
  private detailed=0;
  private scans=0;
  constructor(scene:T.Scene) {
    // Keep the two shared draw calls. Reserve room for three snares and one healing weave.
    this.art=new PowerArt(scene,'Field powers',6900,672);
    this.magic=new SpellEffects(this.art);
    this.spells=new SpellPack(this.art);
  }
  dispose() { this.art.dispose(); }

  /** Tilt the ward's facets outward. Thin, lit edges remain visible as
   * shield health drops and the centres become increasingly transparent. */
  private ward(use:PowerUse,t:number,alpha:number) {
    const {art,edge,a}=this, {pos:p,bodyHeight:h}=use.owner;
    this.spells.seal('thorn',p,.94,t,alpha);
    const scale=Math.min(1,h*.78), r=.72+.14*(1-smoothstep(0,.4,t));
    for(let i=0;i<7;i++) {
      const angle=TAU*i/7+t*.82, x=Math.cos(angle), z=Math.sin(angle);
      const y=p.y+h*(.6+.105*Math.sin(i*3+t*2.8));
      // Leave the avatar legible through the plates closest to the camera.
      const opacity=alpha*(1-.62*smoothstep(.36,1,-x*art.forward.x-z*art.forward.z));
      a.set(p.x+x*(r+.13),y,p.z+z*(r+.13));
      for(let j=0;j<6;j++) {
        const u=plate[j][0],v=plate[j][1]*scale;
        edge[j].set(p.x+x*(r+.13*v)-z*u,y+v,p.z+z*(r+.13*v)+x*u);
      }
      for(let j=0;j<6;j++) {
        const v=edge[j],w=edge[(j+1)%6];
        art.tone(facets[j],1.24);
        art.triangle(a,v,w,opacity*(.28+.47*use.shield/24));
        art.tone(colors.bramble,2.3);
        art.beam(v,w,.013,.009,opacity);
        art.beam(a,v,.004,.001,opacity*.86);
      }
      art.tone(0x9634ff);
      art.halo(a,.98,1.28,opacity*.54);
      art.tone(0xffdeff,2);
      art.glint(edge[0],.092+.042*Math.cos(4*t+i),opacity);
    }
  }

  /** Two folded halves give each leaf a light-catching ridge as it turns. */
  private leaf(p:T.Vector3,angle:number,size:number,alpha:number) {
    const {art,a,b,c}=this, u=Math.sin(angle)*size,v=Math.cos(angle)*size;
    a.copy(p).addScaledVector(art.right,u).addScaledVector(art.up,v);
    b.copy(p).addScaledVector(art.right,-u).addScaledVector(art.up,-v);
    c.copy(p).addScaledVector(art.right,.5*v).addScaledVector(art.up,-.5*u);
    art.tone(0x38cc67);
    art.triangle(a,b,c,alpha);
    c.copy(p).addScaledVector(art.right,-.37*v).addScaledVector(art.up,.37*u);
    art.tone(colors.veil,1.65);
    art.triangle(a,b,c,alpha);
    art.halo(p,size*3,size*3,alpha*.25);
  }

  /** Gold wind spirals climb from the feet. Veil flows from shoulders
   * down and behind the body, with a soft train in the direction of travel. */
  private mantle(s:Soldier,veil:boolean,t:number,alpha:number,density:number) {
    const {art,a,b,d}=this, {pos:p,bodyHeight:h,gait:g}=s;
    const color=veil?colors.veil:colors.spring;
    for(let j=0;j<3;j++) {
      const phase=j*TAU/3+t*(veil?1.24:2.8);
      for(let i=0;i<=24;i++) {
        const u=i/24, angle=phase+u*(veil?3.6:5.5);
        const y=veil?1-u:u, r=(veil?.63:.51)+u*.44+.04*Math.sin(9*u+phase);
        const drag=(veil?.16*u:.06*(1-u));
        b.set(p.x+Math.cos(angle)*r-g.vx*drag,p.y+h*(.03+.92*y),p.z+Math.sin(angle)*r-g.vz*drag);
        if(i) {
          const width=(veil?.156:.081)*Math.sin(Math.PI*u);
          art.tone(veil?0x43ca6c:0xffaf17);
          art.beam(a,b,width,width,alpha*(veil?.26:.4));
          art.tone(color,1.9);
          art.beam(a,b,width*.22,width*.16,alpha*(veil?.58:.94));
          if(i%6===3)art.halo(b,.6,veil?.88:.48,alpha*.28);
        }
        a.copy(b);
      }
    }
    for(let j=0;j<24*density;j++) {
      const phase=j*2.39996+t*(veil?1.72:1), u=(j*.427+t*(veil?.36:.86))%1;
      const r=.66+.46*((j*.517)%1),y=veil?1-u:u,drag=veil?u*.16:0;
      d.set(p.x+Math.cos(phase)*r-g.vx*drag,p.y+h*y*1.13,p.z+Math.sin(phase)*r-g.vz*drag);
      const fade=alpha*Math.sin(Math.PI*u);
      if(veil)this.leaf(d,j+3*t,.08+.056*(j%3)*.5,fade);
      else {
        art.tone(colors.spring,1.8);
        a.copy(d);a.y-=.25;
        art.beam(a,d,0,.013,fade);
        art.glint(d,.078,fade);
      }
    }
  }

  /** Sample actual jumps so a change of direction bends the twin contrails. */
  private jump(s:Soldier,time:number,alpha:number) {
    const {art,trail,a,b}=this;
    if(s.airborne && !s.vaulting && time-trail[this.head].time>.026) {
      this.head=(this.head+1)%trail.length;
      trail[this.head].p.copy(s.pos);
      trail[this.head].time=time;
    }
    for(let side=-1;side<=1;side+=2) {
      a.copy(s.pos).addScaledVector(art.right,side*.18);a.y+=.21;
      art.tone(colors.spring,1.7);
      for(let i=0;i<trail.length;i++) {
        const sample=trail[(this.head-i+trail.length)%trail.length], age=time-sample.time;
        if(age>.32 || age<0 || sample.p.distanceToSquared(a)>3)break;
        const k=1-age/.32;
        b.copy(sample.p).addScaledVector(art.right,side*(.18+.24*age));b.y+=.21;
        art.beam(a,b,.066*k,.04*k,alpha*k);
        if(i%3===0)art.halo(b,.55,.55,alpha*k*.45);
        a.copy(b);
      }
    }
  }

  /** Only mist respects walls. Trace at the same height as healing and
   * refresh for opening doors or new cover, independently of frame rate. */
  private clipMist(m:Match,p:T.Vector3) {
    if(m.time<this.refresh)return;
    this.refresh=m.time+.25;
    const radius=powerRadius(m,'mending');
    for(let i=0;i<spans;i++) {
      const angle=TAU*i/spans,c=Math.cos(angle),s=Math.sin(angle);
      const blocked=m.col.raycast(p.x,p.y+.75,p.z,c,0,s,radius,this.hit);
      this.reach[i]=blocked?Math.max(0,this.hit.t-.05):radius;
    }
  }

  /** Contour to the terrain, skipping sudden drops over ledges. */
  private wave(m:Match,id:PowerId,p:T.Vector3,r:number,t:number,alpha:number) {
    const {art}=this,field=id==='mending',thorns=id==='roots';
    const width=Math.min(r*.22,.29+r*.024),lift=field?1.45:id==='echo'?1.12:.76;
    let x=0,y=0,z=0,dx=0,dz=0,h=0;
    for(let i=0;i<=spans;i++) {
      const angle=TAU*i/spans, c=Math.cos(angle), s=Math.sin(angle);
      const reach=field?this.reach[i%spans]:r;
      const nx=p.x+reach*c,nz=p.z+reach*s,ny=m.groundAt(nx,nz,p.y)+.09;
      const nh=lift*(thorns?i%3===0?1.75:.14:.76+.24*Math.sin(6*angle+t*2));
      const gap=field && (Math.abs(ny-.09-p.y)>1.5 || Math.abs(y-.09-p.y)>1.5 ||
        Math.abs(reach-this.reach[(i+spans-1)%spans])>1);
      if(i && !gap && Math.abs(ny-y)<Math.max(.6,r*.09)) {
        art.tone(colors[id],2.1);
        art.vertex(x,y,z,alpha);
        art.vertex(x-dx,y,z-dz,.08*alpha);
        art.vertex(nx,ny,nz,alpha);
        art.vertex(nx-width*c,ny,nz-width*s,.08*alpha);
        art.tone(colors[id],1.23);
        const base=alpha*(thorns?.95:field?.52:.72);
        art.vertex(x,y,z,base);
        art.vertex(x+dx*.27,y+h,z+dz*.27,0);
        art.vertex(nx,ny,nz,base);
        art.vertex(nx+width*c*.27,ny+nh,nz+width*s*.27,0);
      }
      x=nx;y=ny;z=nz;dx=width*c;dz=width*s;h=nh;
    }
  }

  private mist(m:Match,p:T.Vector3,t:number,alpha:number,density:number) {
    const {art,a,b,d}=this;
    this.clipMist(m,p);
    this.spells.seal('grove',p,Math.min(1.75,Math.min(...this.reach)),t,alpha);
    this.wave(m,'mending',p,powerRadius(m,'mending'),t,alpha);
    for(let i=0;i<54*density;i++) {
      const angle=i*2.399963,phase=(t*.45+i*.347)%1;
      const r=this.reach[Math.round(angle/TAU*spans)%spans]*(.23+.69*((i*.69)%1));
      const x=p.x+Math.cos(angle)*r,z=p.z+Math.sin(angle)*r;
      const floor=m.groundAt(x,z,p.y);
      if(r<.8 || Math.abs(floor-p.y)>1.5)continue;
      d.set(x,floor+.14+phase*2.1,z);
      const glow=alpha*Math.sin(Math.PI*phase)*smoothstep(1,2,d.distanceTo(this.camera));
      if(!glow)continue;
      art.tone(colors.mending,1.2);
      if(i%2) {
        art.glint(d,.109,glow);
        art.halo(d,1.38,1.15,glow*.18);
      } else {
        const size=.135+.04*Math.sin(i);
        art.halo(d,.76,.85,glow*.38);
        art.tone(0x96ffe6,2);
        for(let j=0;j<2;j++) {
          const axis=j?art.right:art.up;
          a.copy(d).addScaledVector(axis,-size);
          b.copy(d).addScaledVector(axis,size);
          art.beam(a,b,.31*size,.31*size,glow);
        }
      }
    }
  }

  /** Three curling roots coil around the legs, branching into thorns. */
  private roots(p:T.Vector3,r:number,h:number,t:number,alpha:number) {
    const {art,a,b,c}=this;
    for(let j=0;j<3;j++) {
      const phase=TAU*j/3+.13*Math.sin(t*3+j);
      for(let i=0;i<=6;i++) {
        const u=i/6,angle=phase+(j===1?-1:1)*u*3.54;
        const x=Math.cos(angle),z=Math.sin(angle),w=r*(.85+.36*(i%2)+.7*(1-u)**4);
        b.set(p.x+x*w,p.y+.02+h*u,p.z+z*w);
        if(i) {
          art.tone(0xbd4a08);
          art.beam(a,b,r*(.28-.18*u),r*(.23-.21*u),alpha);
          art.tone(colors.roots,2);
          art.beam(a,b,r*.066,r*.034,alpha);
          if(i%2) {
            c.set(b.x+x*r*.47,b.y+h*.29,b.z+z*r*.47);
            art.beam(b,c,r*.107,0,alpha);
          }
        }
        a.copy(b);
      }
      art.tone(0xffd480,2);
      art.glint(a,.118+.022*r,alpha);
    }
  }

  private sonar(p:T.Vector3,r:number,h:number,t:number,alpha:number) {
    const {art,d}=this,phase=(t*.85)%1;
    art.tone(colors.echo,2.1);
    d.set(p.x,p.y+h*(.1+.9*phase),p.z);
    art.ring(d,r*1.25,.17*r,alpha*Math.sin(Math.PI*phase),.22,20);
    d.y=p.y+h+.28+.08*Math.sin(5*t);
    art.ring(d,Math.min(.56,r),.085,alpha,-.33,18);
    art.tone(0xa9f6ff,2.4);
    art.glint(d,.22,alpha);
    art.tone(colors.echo);
    art.halo(d,1.45,.98,.74*alpha);
  }

  private pulse(m:Match,use:PowerUse,id:'echo'|'roots',t:number,alpha:number,density:number) {
    const {art,d}=this,echo=id==='echo',p=use.pos;
    // One outward cast wave. Only those caught by it carry the full effect.
    const progress=t/(echo?1.3:.99);
    if(progress<1)this.wave(m,id,p,powerRadius(m,id)*(.06+.94*progress),t,alpha*smoothstep(1,.57,progress));
    d.set(p.x,p.y+.28,p.z);
    art.tone(colors[id],2);
    art.ring(d,1.18,.11,alpha,.11);
    // A small cast glyph remains at the origin, well inside the radius.
    // Tilt the sonar arcs up beside the shoulders to clear the HUD.
    if(echo) {
      d.y+=.54;
      art.ring(d,1.35,.055,alpha*.84,.35+.18*Math.sin(3*t));
      art.ring(d,1.35,.055,alpha*.84,-.35-.18*Math.sin(3*t));
    }
    for(let i=0;i<9;i++) {
      const angle=TAU*i/9+(echo?t:0),r=1.35+.08*Math.sin(3*t+i);
      const x=Math.cos(angle),z=Math.sin(angle);
      d.set(p.x+x*r,p.y+.82+.47*Math.sin(2*t+i),p.z+z*r);
      if(echo)art.glint(d,.143,alpha);
      else {
        this.a.set(d.x,p.y+.04,d.z);
        this.b.set(p.x+x*(r+.17),p.y+.51,p.z+z*(r+.17));
        d.y=p.y+1.12+.2*Math.sin(2*t+i);
        art.tone(0xe96d0b);
        art.beam(this.a,this.b,.082,.109,alpha);
        art.beam(this.b,d,.109,0,alpha);
        art.tone(colors.roots,2);
        art.beam(this.b,d,.051,0,alpha);
        art.halo(d,.62,.92,.56*alpha);
      }
    }
    if(!use.targets)return;
    let visible=0;
    for(const {entity:e,spawn} of use.targets) {
      if(e.hp<=0 || ('spawnCount' in e && (e.state!=='alive' || e.spawnCount!==spawn || e.vehicle)))continue;
      const soldier='bodyHeight' in e;
      const r=soldier?.42:'spec' in e?e.spec.radius:e.id==='stonemaw'?2.6:2.1;
      const h=soldier?e.bodyHeight:('spec' in e?e.spec.height:e.id==='stonemaw'?4.6:3)*1.45;
      const front=d.subVectors(e.pos,this.camera).dot(art.forward);
      if(front < -r)continue;
      const fade=alpha*smoothstep(.65,1.7,d.length());
      if(visible++<Math.ceil(10*density)) {
        if(echo&&this.scans>0&&fade>0){
          this.scans--;
          this.magic.draw('Echo',t,e.pos,r*1.7,h*.59,fade);
        }else if(echo)this.sonar(e.pos,r,h,t,fade);
        else if(this.detailed>0&&d.lengthSq()<36*36&&fade>0){
          this.detailed--;
          const phase=2.4*t/(use.until-use.start);
          this.magic.draw('Roots',phase,e.pos,r*1.73,h*.46,fade);
        }else this.roots(e.pos,r,h*(soldier?.57:.68),t,fade);
      } else {
        art.tone(colors[id],2);
        d.copy(e.pos);d.y+=echo?h+.28:h*.44;
        art.glint(d,.19,fade);
      }
      if(visible>=28)break;
    }
  }

  /** Twin brass rotors around a little acorn housing. Reuse the power
   * buffers so a device needs no separate materials or scene objects. */
  private device(id:PowerId,use:PowerUse,t:number,alpha:number){
    const {a,b,c,d,art}=this, fixed=id==='roots';
    const at=fixed||id==='mending'||id==='echo'||isGadget(id)?use.pos:use.owner.pos;
    const phase=t*.76+ids.indexOf(id)*2.4;
    const x=at.x+(fixed?0:Math.sin(phase)*.85);
    const y=at.y+(fixed?.52:use.owner.bodyHeight+.66+.085*Math.sin(t*4));
    const z=at.z+(fixed?0:Math.cos(phase)*.85);
    const tint=colors[id];
    d.set(x,y,z);
    const fade=alpha*smoothstep(.7,1.5,d.distanceTo(this.camera));
    if(!fade)return;
    if(use.service){
      const q=use.service;
      a.copy(q.pos);a.y+=('bodyHeight' in q?q.bodyHeight:q.spec.height)*.58;
      art.tone(tint,1.65);
      art.beam(d,a,.013,.038,fade*.75);
      art.glint(a,.11,fade);
    }
    if(fixed){
      art.tone(0x825223);
      art.beam(a.set(x,at.y,z),d,.11,.057,fade);
      art.tone(tint,2);
      art.ring(d,.4,.06,fade,0,16);
    }else for(const side of [-1,1]){
      c.set(x+side*.22,y+.07,z);
      art.tone(0x654127);
      art.beam(d,c,.047,.033,fade);
      art.tone(0xe9af56);
      art.ring(c,.156,.031,fade,.08*side,12);
      const s=.123*Math.sin(27*t*side),u=.123*Math.cos(27*t*side);
      a.set(c.x+s,c.y,c.z+u);b.set(c.x-s,c.y,c.z-u);
      art.tone(0xffeab5);
      art.beam(a,b,.022,.022,fade);
      art.tone(tint,1.5);art.glint(c,.041,fade);
    }
    for(let j=0;j<8;j++){
      const q=TAU*j/8,r=q+TAU/8;
      a.set(x+.14*Math.cos(q),y+.03,z+.14*Math.sin(q));
      b.set(x+.14*Math.cos(r),y+.03,z+.14*Math.sin(r));
      art.tone(j%2?0x89572f:0xd5994a);
      art.triangle(a,b,c.set(x,y+.15,z),fade);
      art.tone(j%2?0x1e3344:0x365468);
      art.triangle(a,b,c.set(x,y-.16,z),fade);
    }
    art.tone(tint,2.3);
    art.ring(d,.144,.042,fade,.1,12);
    d.y-=.114;
    art.glint(d,.096,fade);
  }

  /** Draw a planted tool and its working area in the existing pooled meshes.
   * All effects sample the simulation's cast point, targets and remaining charge. */
  private gadget(m:Match,id:GadgetId,u:PowerUse,t:number,alpha:number,reduced:boolean){
    const {art,a,b,c,d}=this;
    const p=id==='grapple'||id==='recall'?u.owner.pos:u.pos, tint=colors[id];
    const x=p.x,y=p.y,z=p.z;
    const distance=p.distanceTo(this.camera);
    if(!reduced&&distance<42){
      const wall=id==='bulwark';
      const capacity=wall?60*(1+(m.loot?.powers.bulwark.skillPower??0)/100)*(m.loot?.variant('bulwark')?1.5:1):1;
      const fade=wall?alpha:alpha*smoothstep(.85,2,distance);
      if(fade)this.magic.draw(fieldSpells[id].name,t,p,wall?gadgetRadius(m,id):1,1,fade,wall?u.shield/capacity:1);
      if(wall)return;
    }
    const ring=(h:number,r:number,opacity:number,angle=0)=>{
      art.tone(tint,1.7);
      art.ring(d.set(x,y+h,z),r,.058,alpha*opacity,angle);
    };
    if(id==='grapple'||id==='recall'){
      if(id==='grapple'&&u.anchor){
        a.set(x,y+u.owner.eye*.72,z).addScaledVector(art.right,.3);
        art.tone(0xca883b);
        art.beam(a,u.anchor,.032,.022,alpha);
        art.tone(tint,2);
        art.beam(a,u.anchor,.013,.007,alpha);
        art.glint(u.anchor,.24,alpha);
      }
      ring(.1,.8,1);
      ring(.19,.98,.6);
      for(let i=0;i<9;i++){
        const theta=t+i*TAU/9,h=(t*.62+i*.28)%1,r=.78+.2*h;
        d.set(x+Math.cos(theta)*r,y+h*1.96,z+Math.sin(theta)*r);
        art.beam(a.copy(d).setY(d.y-.28),d,.005,.034,alpha*(1-h));
        art.glint(d,.09,alpha*(1-h));
      }
      return;
    }
    const r=gadgetRadius(m,id);
    if(id==='bulwark'){
      const health=Math.min(1,u.shield/60);
      ring(.08,r,1);
      for(let i=0;i<24;i++){
        const f=i*TAU/24,g=(i+1)*TAU/24,h=1.85+(i%3===0?.24:0);
        a.set(x+r*Math.cos(f),y,z+r*Math.sin(f));
        b.set(x+r*Math.cos(g),y,z+r*Math.sin(g));
        c.copy(a);c.y+=h;
        d.copy(b);d.y+=1.85+((i+1)%3===0?.24:0);
        art.tone(tint);
        art.point(a,alpha*.21*health);art.point(b,alpha*.21*health);
        art.point(c,alpha*.035);art.point(d,alpha*.035);
        art.tone(tint,1.5);
        art.beam(c,d,.023,.023,alpha*.7);
        if(i%3===0){
          art.beam(a,c,.095,.026,alpha*.9);
          art.glint(c,.12,alpha);
        }
      }
      return;
    }
    const drone=u.device&&(id==='tracker'||id==='rally'||id==='cache');
    if(drone)this.device(id,u,t,alpha);
    const top=id==='sentry'?1.2:id==='rally'?2.3:id==='cache'?.55:1.05;
    if(!drone){
      for(let i=0;i<3;i++){
        const angle=TAU*i/3;
        art.tone(0xc28a48);
        art.beam(a.set(x+.5*Math.cos(angle),y+.03,z+.5*Math.sin(angle)),b.set(x,y+top*.65,z),.085,.045,alpha);
      }
      art.tone(0xb3854f);
      art.beam(a.set(x,y+.04,z),b.set(x,y+top,z),.085,.046,alpha);
      if(id==='rally'){
        const offset=.19*Math.sin(t*3);
        art.tone(0xbc3c36);
        art.point(b,alpha);art.point(c.set(x+.95,y+top-.19,z+offset),alpha);
        art.point(a.set(x,y+top-.75,z),alpha);art.point(d.set(x+.95,y+top-.63,z+offset),alpha);
      }
      if(id==='cache'){
        for(const side of [-1,1]){
          art.tone(0x38607e);
          art.beam(a.set(x-.46,y+.39,z+side*.22),b.set(x+.46,y+.39,z+side*.22),.28,.28,alpha);
          art.tone(tint);
          art.beam(a.set(x+side*.32,y+.08,z-.27),b.set(x+side*.32,y+.64,z-.27),.04,.04,alpha);
        }
      }
      if(id==='sentry'||id==='jammer'||id==='tracker'){
        for(let i=0;i<6;i++){
          const f=i*TAU/6+t,g=f+TAU/6;
          a.set(x+.27*Math.cos(f),y+top,z+.27*Math.sin(f));
          b.set(x+.27*Math.cos(g),y+top,z+.27*Math.sin(g));
          art.tone(i%2?0xb67a38:0xf0af58);
          art.triangle(a,b,c.set(x,y+top+.26,z),alpha);
          art.tone(0x334450);
          art.triangle(a,b,c.set(x,y+top-.32,z),alpha);
        }
      }
      art.tone(tint,2.1);
      art.glint(d.set(x,y+top+.12,z),.19,alpha);
      art.halo(d,1.58,1.1,alpha*.53);
    }
    ring(.08,.9,1);
    if(id==='cache'||id==='rally')ring(.09,r,.58);
    if(id==='tracker'||id==='jammer'){
      ring(.41,1.3+.3*Math.cos(2*t),.8,.37);
      ring(.41,1.3+.3*Math.cos(2*t),.8,-.37);
    }
    if(id==='sentry')ring(top,.32,.9);
    if(id==='sentry')this.spells.seal('beacon',p,.82,t,alpha);
    for(const {entity:e,spawn} of u.targets??[]){
      if(e.hp<=0||'spawnCount' in e&&(e.spawnCount!==spawn||e.state!=='alive'||e.vehicle))continue;
      if(id==='sentry'&&u.pulseAt!==undefined){
        const fade=reduced?.15:Math.max(0,1-(m.time-u.pulseAt)/.32);
        a.set(x,y+top,z);
        b.copy(e.pos);b.y+='eye' in e?e.eye*.75:1;
        art.beam(a,b,.033,.014,alpha*fade);
        art.glint(b,.14,alpha*fade);
        if(!reduced&&fade>0){
          c.subVectors(b,a).normalize();
          d.lerpVectors(a,b,Math.min(1,(1-fade)*1.65));
          this.spells.flare(d,c,t,Math.min(.42,d.distanceTo(a)/6),alpha*fade);
          art.tone(tint,2.1);
        }
      }else if(id==='tracker'||id==='jammer'){
        const h='bodyHeight' in e?e.bodyHeight:'spec' in e?e.spec.height:3;
        d.copy(e.pos);d.y+=h+.45;
        art.ring(d,.35,.054,alpha,.52,10);
        art.glint(d,.1,alpha);
      }
    }
  }

  update(m:Match,cam:T.Camera,quality:number,reduced:boolean,film:boolean) {
    this.art.begin(cam);
    this.camera.copy(cam.position);
    const density=clamp(quality,.48,1);
    this.scans=reduced?0:Math.ceil(3*density);
    this.detailed=reduced?0:Math.ceil(3*density);
    if(!film && !m.over)for(const id of ids) {
      const use=m.powers[id];
      if(!use || !powerActive(m,id))continue;
      const age=m.time-use.start,t=reduced?1.4:age;
      const alpha=(.45+.55*smoothstep(0,.13,age))*smoothstep(0,.34,use.until-m.time);
      if(isGadget(id)){this.gadget(m,id,use,t,alpha,reduced);continue;}
      if(use.device)this.device(id,use,t,alpha);
      if(id==='mending'){
        this.mist(m,use.pos,t,alpha,reduced?density:density*.6);
        const distance=use.pos.distanceTo(this.camera);
        if(!reduced&&distance<42){
          // Repeat the weave during long heals, then close on the actual cast deadline.
          const duration=use.until-use.start,cycles=Math.max(1,Math.round(duration/2.4));
          const phase=2.4*((age*cycles/duration)%1);
          const fade=smoothstep(.85,2.6,distance);
          this.magic.draw('Mending',phase,use.pos,.94,.88,alpha*fade);
        }
      }
      else if(id==='echo' || id==='roots')this.pulse(m,use,id,t,alpha,density);
      else {
        const s=use.owner;
        if(!s.showBody)continue;
        this.d.copy(s.pos);this.d.y+=s.bodyHeight*.62;
        const fade=alpha*(1-.68*s.aimWeight)*smoothstep(1,1.85,this.d.distanceTo(this.camera));
        if(!fade)continue;
        if(id==='bramble'){
          if(reduced)this.ward(use,t,fade);
          else{
            const capacity=24*(1+(m.loot?.powers.bramble.skillPower??0)/100);
            this.spells.seal('thorn',s.pos,.94,t,fade);
            this.magic.draw('Bramble Ward',t,s.pos,.9,s.bodyHeight*.98/1.78,fade,use.shield/capacity);
          }
        }
        else {
          if(reduced||s.pos.distanceTo(this.camera)>42)this.mantle(s,id==='veil',t,fade,density);
          else this.magic.draw(fieldSpells[id].name,t,s.pos,.92,s.bodyHeight/1.8,fade);
          if(id==='spring' && !reduced)this.jump(s,m.time,fade);
        }
      }
    }
    this.art.finish();
  }
}
