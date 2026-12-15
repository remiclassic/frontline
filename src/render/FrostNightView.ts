import * as T from 'three/webgpu';
import {mulberry32} from '../core/math';
import {frostBuildings,frostBridges} from '../world/Frostfall';
import {frostFlues} from '../world/FrostFlues';
import {LOOK} from './Look';
import {NightLight} from './FrostNightLight';
import {FrostNightSigns} from './FrostNightSigns';
import type {FrostRescueView} from './FrostRescueView';

const amber=0xffb158,ember=0xff712d,red=0xff3528,cyan=0x69caff,ice=0xb7e5ff;
const teal=0x53f6cf,violet=0x9b89ff,rose=0xff6b84,honey=0xffd88c;
const sides=[-1,1];
const tau=2*Math.PI;
const fract=(n:number)=>n-Math.floor(n);
const clamp=(x:number)=>Math.min(1,Math.max(0,x));

/** Fixed fixtures use the same addresses as the gate clocks, shelters,
 * gibbet lamps and evacuation wagons. No sightline or collider changes. */
const lamps=[
  // x, z, pair separation from street axis, axis (1 across X)
  [0,-75.6,2.08,1],[0,-114.9,2.08,1],[0,72.2,2.08,1],[0,-224.9,2.08,1],
  [21.1,50,4.85,0],[-31.6,50,4.85,0],[50,-110.1,4.74,1],[-50,-164,4.79,1],[-244,58,4.78,1],
];
const trams=[
  [-8.34,-74.15,-.019,amber],[16.74,55.32,Math.PI/2+.014,amber],
  [-45.16,-161.7,.062,red],[-249.5,25,-.015,ice],
];
const westSpans=[-88,-62,-32,12,37,75];
const marketZ=[-114,-120,-126,-132,-138];
const seats=[
  // Source, direction of its helix and color of the remaining coals.
  [-4.86,9.75,108,1,ember],[4.86,9.75,108,-1,ember],
  [-8.18,13.2,111.95,1,amber],[8.18,13.2,111.95,-1,amber],
  [55,9.9,-116,-1,amber],[45,9.9,-128,1,amber],
];

function tenancies(){
  const rng=mulberry32(5197);
  return frostBuildings.map(b=>{
    const mile=b.x< -184,north=b.z< -100,tone=mile?violet:north?red:cyan;
    const panes:{x:number;y:number;z:number;s:number;w:number;color:number;k:number}[]=[];
    for(let n=0;n<b.levels;n++)for(const s of sides){
      for(let j=-2;j<=2;j++){
        // Only solid side walls receive the grid. The snowy front
        // openings, lift landings and shared walkways stay transparent.
        if(rng()>(n===0?.31:.37)||s<0&&j===0&&b.levels>1)continue;
        const x=b.x+s*(b.w/2+.166),z=b.z+j*(b.d-2)/5,y=10+4*n;
        const color=b.kind==='clinic'?teal:rng()<.55?amber:rng()<.58?tone:ice;
        panes.push({x,y,z,s,w:(b.d-2)/5-.32,color,k:.13+rng()*.41});
      }
    }
    const entrance=b.kind==='clinic'?teal:b.kind==='home'||b.kind==='shop'?amber:tone;
    return {b,panes,entrance,tone};
  });
}
const tenanted=tenancies();

export class FrostNightView {
  private readonly light:NightLight;
  private readonly signs:FrostNightSigns;
  private time=0;
  private moving=true;
  private blackout=false;
  private rich=true;
  constructor(root:T.Group){
    this.light=new NightLight(root);
    this.signs=new FrostNightSigns(root);
  }

  private beacon(x:number,y:number,z:number,color:number,k:number,phase:number){
    const l=this.light;
    const pulse=this.moving?.44+.56*(.5+.5*Math.cos(this.time*1.83+phase))**5:.81;
    const q=pulse*k;
    l.glow(x,y,z,1.46,1.46,color,3.16*q);
    l.glow(x,y,z,9,8.6,color,.83*q);
    if(this.rich)l.glow(x,y,z,9.3,.44,color,.69*q);
  }

  /** Rotating roof reflectors. Each shaft ends at a street or rises
   * above the parapets. A luminous core and a broad corona share depth. */
  private projector(x:number,y:number,z:number,dx:number,dy:number,dz:number,w:number,
    color:number,k:number,ground:boolean){
    const l=this.light;
    l.glow(x,y,z,2.78,2.78,color,k*3.17);
    l.glow(x,y,z,12,9,color,k*.35);
    if(!this.rich)return;
    l.beam(x,y,z,dx,dy,dz,w,color,k*.174);
    if(ground){
      const u=x+dx,v=z+dz,a=Math.atan2(dx,dz);
      l.plane(u,8.115,v,w*1.3,w*1.83,'y',color,k*.349,'lit',a);
      l.plane(u,8.131,v,w*.77,w*1.16,'y',0x142537,k,'shadow',a+.107);
    }
  }

  private streets(){
    const l=this.light;
    for(const [x,z,r,axis] of lamps){
      const k=l.fade(x,12,z,93,10);
      if(!k)continue;
      for(const s of sides){
        const u=x+s*axis*r,v=z+s*(1-axis)*r,y=r<3?13.758:13.624;
        const c=z< -100?ember:amber;
        l.glow(u,y,v,5.18,5.18,c,k*.79);
        l.glow(u,y,v,1.66,1.66,honey,k*1.36);
        // Avoid a false floor spanning a station cut.
        if(x!==0)l.plane(u,8.107,v,7.31,7.31,'y',c,k*.39);
        if(this.rich)l.beam(u,y-.18,v,.51*s,-5.33,.42,4.97,c,k*.09);
      }
    }
    for(const [x,z,yaw,c] of trams){
      const k=l.fade(x,10,z,71,11);
      if(!k)continue;
      const u=Math.sin(yaw),v=Math.cos(yaw);
      for(const s of sides){
        const a=x+u*5.34+v*s*.73,b=z+v*5.34-u*s*.73;
        const q=k*(s>0?.32:.94);
        l.glow(a,9.05,b,1.06,1.06,c,2*q);
        l.glow(a,9.05,b,3.9,2.41,c,.4*q);
        if(this.rich)l.beam(a,9.06,b,u*7,-.96,v*7,2.72,c,.146*q);
        l.plane(a+u*3.62,8.103,b+v*3.62,1.88,7.47,'y',c,.33*q,'lit',yaw);
      }
    }
    for(const p of frostBridges){
      if(p.a.levels===1)continue;
      const {x,z}=p,y=8+p.a.levels*4-1.741;
      const q=l.fade(x,y,z,this.rich?85:46,8);
      if(!q)continue;
      const c=x< -184?violet:z< -100?red:cyan;
      l.glow(x,y,z,5.72,4,c,q*.47);
      if(this.rich){
        l.beam(x,y,z,2.13,-(y-8.15),1.1,6.51,c,q*.109);
        if(x!==0)l.plane(x+2.13,8.107,z+1.1,9.66,8.43,'y',c,q*.22);
      }
    }
  }

  private windows(eye:T.Vector3){
    const l=this.light;
    for(const {b,panes,entrance,tone} of tenanted){
      const {x,z,w,d,levels}=b;
      const weight=l.fade(x,11,z,this.rich?105:70,24);
      if(!weight)continue;
      const quiet=this.blackout&&b.id!=='hs-refuge'?.045:1;
      const q=weight*quiet;
      for(const p of panes){
        if((eye.x-p.x)*p.s<0)continue;
        const power=q*p.k;
        l.plane(p.x,p.y,p.z,p.w,2.137,'x',p.color,power,'pane');
        if(!this.rich)continue;
        l.plane(p.x+.017*p.s,p.y,p.z,p.w*1.96,4.65,'x',p.color,power*.33);
        if(p.y===10){
          l.plane(p.x+1.69*p.s,8.106,p.z,3.28,p.w*1.08,'y',p.color,power*.41,'pane');
          l.plane(p.x+2.12*p.s,8.103,p.z,6.72,p.w*1.97,'y',p.color,power*.39);
        }
      }
      for(const s of sides){
        const front=z+s*d*.5;
        if((eye.z-front)*s<0)continue;
        l.glow(x,10.89,front+s*.91,5.47,2.87,entrance,.57*q);
        l.plane(x,8.107,front+s*2.41,6.21,8.03,'y',entrance,.38*q);
        if(this.rich){
          l.beam(x,10.91,front+s*.73,0,-2.77,s*3.23,4.26,entrance,.18*q);
          const mark=x+w*.5-1.42;
          l.plane(mark,11.97,front+s*.642,4.84,5.26,'z',entrance,.52*q);
          l.plane(x-w*.5+.786,8+levels*2,front+s*.217,1.48,levels*4.19,'z',tone,.33*q);
        }
      }
    }
  }

  private outer(){
    const l=this.light,t=this.time;
    const x=0,z=-98;
    const k=l.fade(x,16,z,153,31);
    if(k){
      l.glow(0,16.28,z,8.81,7.29,honey,.26*k);
      for(const s of sides){
        const a=6.67*s;
        this.beacon(a,17.23,z,s>0?red:ice,k,s*1.41);
        this.projector(a,17.26,z,s*(17+8*Math.sin(t*.187+s)),47,10*Math.cos(t*.142+s),14,
          s>0?ice:cyan,k,false);
        l.plane(a,12,z+.48,2.9,9.31,'z',ice,k*.44);
        l.plane(a,8.125,z,4.67,7.92,'y',cyan,k*.44);
      }
    }
    for(const s of sides){
      const gate=s<0?107:109,u=100*s,q=l.fade(u,15,gate,126,27);
      if(q){
        this.beacon(u-7,15.4,gate,red,q,s);
        this.projector(u+7,15.34,gate,-7+4*Math.sin(t*.34),-7.21,-11,6.7,ice,q,true);
      }
      const a=l.fade(s*11,15,131,118,24);
      if(a){
        this.projector(s*11,15.74,131,s*5,38,12*Math.sin(t*.21+s),13,honey,a,false);
        l.glow(s*4.86,9.6,108,7.91,6.6,ember,a*.47);
        l.plane(s*4.86,8.125,108,6.56,6.56,'y',amber,a*.51);
      }
    }
  }

  private hollow(){
    const l=this.light,t=this.time;
    const q=l.fade(100,22,-264,168,48);
    if(q){
      this.beacon(100,30.48,-264,red,q*1.2,0);
      for(const s of sides){
        const u=100+6.5*s;
        this.projector(u,18.07,-264,(-6.5+3.7*Math.sin(t*.28+s))*s,-9.96,14+s*4,7.2,s>0?amber:red,q,true);
        l.plane(u,11.53,-261.43,6.51,8.69,'z',red,q*.53);
      }
      l.glow(100,21.2,-261,10.49,8.83,amber,.49*q);
    }
    const market=l.fade(50,12,-126,91,20);
    if(market)for(const [i,z] of marketZ.entries())for(const s of sides){
      const x=50+s*4.86,c=i%2?amber:ember;
      l.glow(x,10.37,z,4.54,4.73,c,.62*market);
      l.plane(x-s*1.22,8.114,z,6.37,7.62,'y',c,.43*market);
      if(this.rich)l.beam(x,11.14,z,-s*2.08,-2.96,.97,3.63,c,.135*market);
    }
    for(const s of sides){
      const k=l.fade(100,14,-175,102,22);
      if(k){
        this.beacon(100+s*5.47,13.52,-175+s*.7,red,k,1.7*s);
        l.plane(100+s*4.71,8.147,-175,7.42,18.42,'y',red,k*.56);
      }
    }
  }

  private mile(){
    const l=this.light,t=this.time,k=l.fade(-265,16,-75,158,43);
    if(k){
      l.glow(-265,15.86,-75,15,16,teal,.87*k);
      for(const s of sides)this.projector(-265+s*2.4,16.82,-75,s*(14+8*Math.sin(t*.21)),47,4,15,s>0?ice:violet,k,false);
    }
    for(const z of westSpans){
      const q=l.fade(-244,14,z,109,19);
      if(!q)continue;
      for(const s of sides){
        const x=-244+6.62*s;
        l.glow(x,14.63,z,7.21,6.41,amber,q*.55);
        l.plane(x-s*.92,8.117,z,7.35,9.8,'y',honey,q*.51);
        if(z===37||z===-62){
          l.glow(-244,15.33,z,7.12,6.72,honey,q*.29);
          this.projector(x,15.88,z,-s*5,-7.77,z===37?7:-8,5.61,s>0?violet:cyan,.86*q,true);
        }
      }
    }
  }

  private sparks(){
    const l=this.light,t=this.time;
    for(const [x,y,z,sign,c] of seats){
      const q=l.fade(x,y,z,48);
      if(!q)continue;
      for(let i=0;i<16;i++){
        const u=fract(t*(.32+.133*Math.sin(i))+i*.618+114);
        const h=i*4.4+u*6;
        l.glow(x+.25*Math.sin(h)+u*u*sign*.96,y+u*2.97,z+.27*Math.sin(i+u*4),
          .089,.152,c,q*4.74*Math.sin(u*Math.PI));
      }
    }
    for(const {x,y,z} of frostFlues){
      const q=l.fade(x,y,z,69);
      if(!q)continue;
      l.glow(x,y+.17,z,3.74,3.88,ember,q*.43);
      for(let i=0;i<9;i++){
        const u=fract(t*.233+i*.619),h=3.96*u;
        l.glow(x+.42*h+.21*Math.sin(u*6+i),y+.28+h,z+.39*Math.cos(i+h),.112,.173,ember,4.91*q*(1-u));
      }
    }
  }

  // Night patrols carry a shaded signal light. All effects are depth
  // tested, including the breath and snow stirred up by the gutter packs.
  private patrols(hunt:import('../sim/FrostHunt').FrostHunt){
    const {light:l,time:t}=this;
    for(const pack of hunt.packs){
      let lead=true;
      for(const s of pack.members){
        if(s.state!=='alive'||s.airborne||s.climbing)continue;
        const {x,y,z}=s.pos;
        const first=lead;lead=false;
        const fade=l.fade(x,y+1,z,first?63:32,2);
        if(!fade||y<7.5)continue;
        const beat=t*5.4+s.id*1.73;
        const height=s.crouch?1.04:1.52;
        if(first&&!s.zombie){
          const tint=pack.district==='mile'?0xbcbaff:0xff814e;
          const u=x+.25*Math.cos(s.yaw),v=z-.25*Math.sin(s.yaw);
          const h=y+height-.36+.04*Math.cos(beat);
          const intensity=fade*(hunt.active?.members.includes(s)?1.45:1);
          l.glow(u,h,v,.146,.19,tint,intensity*4);
          l.glow(u,h,v,1.56,1.56,tint,intensity*.42);
          l.beam(u,h,v,0,y+.038-h,0,1.07,tint,intensity*.17);
        }
        if(!this.rich||!this.moving)continue;
        const breath=fract(t*.58+s.id*.37);
        l.glow(x+.24*Math.sin(s.yaw)+breath*.44,y+height+breath*.32,z+.24*Math.cos(s.yaw),
          .09+breath*.81,.1+breath*.34,0xb6d4dc,fade*.19*Math.sin(breath*Math.PI));
        if(s.sprinting||s.zombie&&hunt.pursuing(s)){
          const r=fract(beat*.34);
          l.glow(x-Math.sin(s.yaw)*r,y+.13+r*.27,z-Math.cos(s.yaw)*r,.28+r*.84,.1+r*.52,0xaccce1,
            fade*.23*Math.sin(r*Math.PI));
        }
      }
    }
  }
  draw(camera:T.Camera,clock:number,motion:boolean,blackout=false,hunt?:import('../sim/FrostHunt').FrostHunt,
    rescue?:FrostRescueView,wick?:T.Vector3){
    const l=this.light,eye=camera.position;
    const night=clamp((LOOK.night.value-.04)/.92);
    this.moving=motion;this.time=motion?clock:0;this.rich=LOOK.detail.value>.5;this.blackout=blackout;
    const active=night>.004&&eye.y>7.35;
    l.begin(camera,active?night*(blackout?.43:1):rescue&&eye.y<=7.35?.84:0);
    this.signs.draw(l,eye,night,blackout);
    if(rescue&&(active||eye.y<=7.35))rescue.lights(l,this.time,this.rich,wick);
    if(!active){l.end();return;}
    this.outer();this.hollow();this.mile();
    for(const {b,tone} of tenanted){
      if(b.kind!=='relay'&&b.id!=='aurora')continue;
      const x=b.x+b.w/2-3.25,y=8+4*b.levels+(b.id==='aurora'?26.41:15.41),z=b.z-b.d/2+3.5;
      const k=l.fade(x,y,z,163,22);
      if(k)this.beacon(x,y,z,b.x< -184?tone:red,k,x*.147);
    }
    if(!blackout)this.streets();
    this.windows(eye);
    if(hunt?.enabled)this.patrols(hunt);
    if(this.rich)this.sparks();
    l.end();
  }
  dispose(){
    this.signs.dispose();this.light.dispose();
  }
}
