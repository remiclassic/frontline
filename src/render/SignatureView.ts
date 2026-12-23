import { Vector3, type Camera, type Scene } from 'three/webgpu';
import { clamp, smoothstep, TAU } from '../core/math';
import type { Match } from '../sim/Match';
import type { SignatureUse } from '../sim/Signatures';
import { PowerArt } from './PowerArt';

const colors={
  leader:0xffcf4a, rifleman:0xff6630, medic:0x38ffc3, engineer:0xffa52f,
  support:0x6ce2ff, marksman:0x29ccff, scout:0x9bff54, crewman:0xffc337,
  thornback:0x54ef80, frostfang:0x80f4ff, stonemaw:0xff9a36
} satisfies Record<SignatureUse['id'],number>;

// Survey leaves ordinary contact marks after its one sweep. Instant actions
// have no buff timer, so their visuals get a short, independent lifetime.
function lifetime(use:SignatureUse) {
  return use.id==='marksman' ? 1.65 : use.until-use.start || 1.5;
}
function polar(out:Vector3, origin:Vector3, angle:number, radius:number, y:number) {
  return out.set(origin.x+Math.cos(angle)*radius, origin.y+y, origin.z+Math.sin(angle)*radius);
}

/** One signature can be live per player. Trails, gleams and sparks use
 * match time and fixed phase offsets, leaving the game's random stream alone. */
export class SignatureView {
  static inUse(m:Match) {
    const use=m.signature, p=m.player;
    return !!use && !m.over && p===use.owner && p.spawnCount===use.spawn && p.state==='alive' && !p.vehicle &&
      m.time>=use.start && m.time-use.start<lifetime(use);
  }

  private readonly art:PowerArt;
  private readonly center=new Vector3();
  private readonly a=new Vector3();
  private readonly b=new Vector3();
  private readonly c=new Vector3();
  private readonly d=new Vector3();
  private readonly e=new Vector3();
  private tint=0;
  private alpha=1;
  private density=1;
  private t=0;
  private forward=0;
  private first=false;

  constructor(scene:Scene) { this.art=new PowerArt(scene,'Class signatures',440,96); }
  dispose() { this.art.dispose(); }

  update(m:Match,cam:Camera,quality:number,reduced:boolean,film:boolean) {
    this.art.begin(cam);
    if (!film && SignatureView.inUse(m) && !('fov' in cam && Number(cam.fov)<38)) {
      const use=m.signature!, age=m.time-use.start, p=m.player;
      this.first=!p.showBody && cam.position.distanceToSquared(p.pos)<6;
      this.tint=colors[use.id];
      this.density=reduced ? .38 : clamp(quality,.4,1);
      this.t=reduced ? .5 : age;
      this.alpha=smoothstep(0,.13,age+.025)*smoothstep(0,.48,lifetime(use)-age)*
        (reduced ? .68 : 1)*(this.first ? .75 : 1);
      this.forward=-p.yaw-Math.PI/2;
      this.center.copy(p.pos);
      // In first person the body is hidden. Frame the casting effect just
      // in front of the hands without moving the actual impact positions.
      if (this.first) this.center.copy(cam.position).addScaledVector(this.art.forward,1.85).addScaledVector(this.art.up,-1.62);
      // Keep shoulder-camera trails above the ability bar, following stance.
      // The contact ring and actual treatment/repair sites stay on the ground.
      else this.center.y+=Math.max(0,.6*p.eye-.38);
      switch (use.id) {
        case 'leader': this.rally(); break;
        case 'rifleman': this.heartbeat(); break;
        case 'medic': case 'support':
          this.aid(this.center,use.id==='medic',true,p.pos.y);
          for (let i=0;i<Math.min(use.targets.length,Math.ceil(6*this.density));i++)
            this.aid(use.targets[i],use.id==='medic',false);
          break;
        case 'engineer': case 'crewman': this.forge(use); break;
        case 'marksman': this.survey(use); break;
        case 'scout': this.rush(use); break;
        default: this.armor(use);
      }
    }
    this.art.finish();
  }

  /** A broad coloured stroke and a narrow pale core read against snow and foliage. */
  private strand(a:Vector3,b:Vector3,w:number,opacity:number) {
    const fx=this.art;
    fx.tone(this.tint,1.65);
    fx.beam(a,b,w,w,opacity*.78);
    fx.tone(0xfff7d8,1.6);
    fx.beam(a,b,w*.28,w*.28,opacity);
  }

  private rally() {
    const {art:fx,center:p,t,alpha,a,b,c}=this;
    const reach=1-smoothstep(0,1.35,t);
    const n=2*Math.round(3*this.density)+4;
    for (let i=0;i<=n;i++) {
      const angle=this.forward+(i/n-.5)*3.9;
      const r=1.06+reach*(1.8+.65*(i%2))+.08*Math.cos(3*t+i);
      const h=.35+reach*.42+.16*(i%2);
      polar(a,p,angle,.48,.17);
      polar(b,p,angle,r,h);
      fx.tone(this.tint,1.8);
      fx.beam(a,b,.01,.085,alpha*(.25+.56*reach));
      fx.halo(b,.48,.64,alpha*.4);
      polar(c,p,angle,r+.12,h+.25);
      for (const side of [-1,1]) {
        polar(a,p,angle+side*.13/r,r,h+.03);
        this.strand(a,c,.035,alpha);
      }
    }
  }

  private heartbeat() {
    const {art:fx,center:p,t,alpha,a,b}=this;
    const beat=Math.pow(Math.max(0,Math.cos(t*7)),4);
    // Two opposing traces, each with a sharp pulse and a tapering tail.
    const n=Math.round(20*this.density)+18;
    for (let j=0;j<2;j++) {
      for (let i=0;i<=n;i++) {
        const f=i/n, angle=this.forward+Math.PI*j+t*2.8+f*2.85;
        const pulse=Math.max(0,1-Math.abs(f-.67)*16)-.43*Math.max(0,1-Math.abs(f-.76)*16);
        const r=this.first ? .77+.12*beat : 1.01+.15*beat;
        polar(b,p,angle,r,.26+.55*f+pulse*(.34+.15*beat));
        if (i) this.strand(a,b,(.012+.04*f)*(1+.38*beat),alpha*f);
        if (i%3===0 || i===n) {
          fx.tone(this.tint,2);
          fx.halo(b,.46,.55,alpha*f*(.34+.3*beat));
        }
        a.copy(b);
      }
      fx.glint(b,.16,alpha);
    }
  }

  private aid(p:Vector3,heal:boolean,self:boolean,ground=p.y) {
    const {art:fx,alpha,t,a,b,c}=this;
    const n=self?Math.ceil(7*this.density):3;
    const phase=smoothstep(0,1.48,t);
    fx.tone(this.tint,1.7);
    a.copy(p); a.y=ground+.12;
    fx.ring(a,(self?1.15:.75)*(.72+.28*phase),.12,alpha,0,self?40:20);
    for (let i=0;i<n;i++) {
      const h=(heal?phase:1-phase)*.99+.36+.15*(i%3);
      polar(c,p,this.forward+TAU*i/n+(heal?t*.6:0),self ? .96 : .6,self ? h*.71 : h);
      const s=(self ? .15 : .105)*(.75+.25*Math.sin(i+3*t));
      fx.tone(this.tint,1.75);
      fx.halo(c,s*5,s*5,alpha*.58);
      if (heal) {
        for (const axis of [fx.right,fx.up]) {
          a.copy(c).addScaledVector(axis,-s);
          b.copy(c).addScaledVector(axis,s);
          this.strand(a,b,.31*s,alpha);
        }
      } else {
        for (let j=0;j<2;j++) {
          b.copy(c); b.y+=(j-.5)*s;
          for (const side of [-1,1]) {
            a.copy(b).addScaledVector(fx.right,side*s);
            a.y+=s*.68;
            this.strand(a,b,s*.26,alpha);
          }
        }
      }
    }
  }

  private forge(use:SignatureUse) {
    const {art:fx,t,alpha,a,b,c,d}=this;
    const cog=use.id==='crewman';
    const center=use.targets[0]??this.center;
    c.copy(center); c.y+=.7;
    fx.tone(this.tint,1.6);
    fx.halo(c,1.85,1.65,alpha*.44);
    if (cog) {
      for (let i=0;i<=32;i++) {
        const angle=i*TAU/32+t*1.9;
        const r=i%4===1 || i%4===2 ? .57 : .4;
        b.copy(c).addScaledVector(fx.right,r*Math.cos(angle)).addScaledVector(fx.up,r*Math.sin(angle));
        if (i) this.strand(a,b,.047,alpha);
        a.copy(b);
      }
    } else {
      // Interlocking courses of translucent stone rise in front of the builder.
      for (let row=0;row<3;row++) for (let i=-1;i<=1;i++) {
        const f=smoothstep(.12*row,.38+.12*row,t);
        a.copy(c).addScaledVector(fx.right,.47*i+.2*(row%2)-.1);
        a.y+=f*(.28*row+.3)-.62;
        b.copy(a).addScaledVector(fx.right,.21);
        a.addScaledVector(fx.right,-.21);
        fx.tone(this.tint,1.5);
        fx.beam(a,b,.11,.11,.44*f*alpha);
        this.strand(a,b,.023,alpha*f);
      }
    }
    for (let i=0;i<32*this.density;i++) {
      const age=(t*1.02+i*.168)%1, angle=i*2.39996;
      const speed=.55+(i*.71)%1;
      polar(d,c,angle,age*speed,age*(3.6*speed-4.1*age));
      if (d.y<center.y) continue;
      a.copy(d); a.y+=(2*age-speed)*.2;
      fx.tone(i%3?this.tint:0xfffacc,2.8);
      fx.beam(a,d,.006,.034,alpha);
      fx.glint(d,.083,alpha);
    }
  }

  private survey(use:SignatureUse) {
    const {art:fx,t,alpha,a,b,c}=this;
    const f=-use.yaw-Math.PI/2;
    const head=f-.65+1.3*smoothstep(0,1.5,t);
    const n=16+Math.round(this.density*24);
    for (let i=0;i<=n;i++) {
      const angle=f+(i/n-.5)*1.3;
      polar(b,use.pos,angle,8,.52);
      polar(c,use.pos,angle,7.7,i%4 ? .57 : 1);
      fx.tone(this.tint,1.95);
      fx.beam(b,c,.035,.02,alpha);
      if (i) this.strand(a,b,.04,alpha);
      a.copy(b);
      if (angle>head || angle<head-.35) continue;
      polar(c,use.pos,angle,1.25,.6);
      fx.tone(this.tint,1.8);
      fx.beam(c,b,.015,.18,alpha*(.35-head+angle));
    }
    polar(a,use.pos,head,1.3,.6);
    polar(b,use.pos,head,8,.52);
    this.strand(a,b,.06,alpha);
    fx.glint(b,.47,alpha);
  }

  private rush(use:SignatureUse) {
    const {art:fx,t,alpha,a,b,c,center:p}=this;
    const gait=use.owner.gait;
    const heading=gait.speed>1?Math.atan2(gait.vz,gait.vx):this.forward;
    for (const side of [-1,1]) for (let j=0;j<Math.ceil(3*this.density);j++) {
      polar(c,p,heading+side*Math.PI*.5,.57+.13*j,.29+.21*j);
      for (let i=0;i<=12;i++) {
        const f=i/12, bend=.09*Math.sin(6*f-t*5+j);
        polar(b,c,heading+Math.PI+side*(bend+.18),f*(1.45+.18*gait.speed)-.54,bend+.15*f);
        if (i) this.strand(a,b,.052*(1-.85*f),alpha*(1-f));
        if (i===0) { fx.tone(this.tint,2); fx.glint(b,.17,alpha); }
        a.copy(b);
      }
    }
  }

  private armor(use:SignatureUse) {
    const {art:fx,t,alpha,a,b,c,d,e,center:p}=this;
    const ice=use.id==='frostfang', stone=use.id==='stonemaw';
    const n=6+Math.round(this.density*4);
    for (let i=0;i<n;i++) {
      const angle=TAU*i/n+t*(stone ? .47 : ice?1.25:-.84);
      const y=.53+.1*Math.sin(3*t+i), r=.93+.08*Math.cos(2*t+i);
      const h=ice ? .44 : stone ? .25 : .33, width=stone ? .28 : ice ? .12 : .2;
      polar(a,p,angle,r,y-h);
      polar(b,p,angle-width,r,y);
      polar(c,p,angle+width,r,y);
      polar(d,p,angle,r+(ice?0:stone ? .05 : .34),y+h);
      polar(e,p,angle,r+.14,y+.03);
      fx.tone(ice?0x387dd6:stone?0x7c391e:0x187350,1.35);
      fx.triangle(a,b,e,alpha*.85); fx.triangle(a,c,e,alpha*.7);
      fx.tone(this.tint,1.75);
      fx.triangle(d,b,e,alpha*.86); fx.triangle(d,c,e,alpha*.44);
      fx.halo(e,.65,.78,alpha*.33);
      this.strand(stone?b:e,stone?c:d,.024,alpha);
      if (ice || i%2===0) fx.glint(d,.12,alpha);
    }
  }
}
