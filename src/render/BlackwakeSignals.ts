import * as T from 'three/webgpu';
import { clamp, TAU } from '../core/math';
import type { BlackwakeRun, WakeActor, WakeZone, WakeFx } from '../sim/Blackwake';

type Point=[number,number,number];
const aqua=0x52ffdf,peach=0xff5150,cream=0xffedb8;
const color=new T.Color();

/** Fixed buffers. No new meshes, shaders or GPU uploads per effect. */
class Ink {
  terrain?:(x:number,z:number)=>number;
  private n=0;
  private readonly p=new T.BufferAttribute(new Float32Array(24576*3),3).setUsage(T.DynamicDrawUsage);
  private readonly c=new T.BufferAttribute(new Float32Array(24576*3),3).setUsage(T.DynamicDrawUsage);
  private readonly geo=new T.BufferGeometry();
  private readonly mat:T.MeshBasicNodeMaterial;
  readonly mesh:T.Mesh;
  constructor(alpha=1,overlay=false){
    this.geo.setAttribute('position',this.p);this.geo.setAttribute('color',this.c);
    this.mat=new T.MeshBasicNodeMaterial({transparent:true,opacity:alpha,depthWrite:false,depthTest:!overlay,
      side:T.DoubleSide,fog:false,vertexColors:true,toneMapped:false});
    this.mat.forceSinglePass=true;
    this.mesh=new T.Mesh(this.geo,this.mat);this.mesh.frustumCulled=false;
    this.mesh.renderOrder=overlay?10:alpha;
  }
  tri(a:Point,b:Point,d:Point,tint:number){
    if(this.n+3>this.p.count)return;
    color.set(tint);
    for(const v of [a,b,d]){
      const elevation=this.terrain?.(v[0],v[2])??0;
      this.p.setXYZ(this.n,v[0],v[1]+elevation,v[2]);this.c.setXYZ(this.n++,color.r,color.g,color.b);
    }
  }
  quad(a:Point,b:Point,c:Point,d:Point,tint:number){this.tri(a,b,c,tint);this.tri(c,d,a,tint)}
  line(a:Point,b:Point,w:number,c:number){
    const dx=b[0]-a[0],dz=b[2]-a[2],r=w/Math.max(.001,Math.hypot(dx,dz))*.5;
    const p=(t:Point,s:number):Point=>[t[0]+s*r*dz,t[1],t[2]-s*r*dx];
    this.quad(p(a,-1),p(b,-1),p(b,1),p(a,1),c);
  }
  arc(x:number,y:number,z:number,r:number,w:number,c:number,start=0,span=TAU,n=36){
    if(r<=0)return;
    const at=(i:number,k:number):Point=>[x+Math.sin(start+span*i/n)*k,y,z+Math.cos(start+span*i/n)*k];
    for(let i=0;i<n;i++){
      if(w>=r)this.tri(at(i,r),at(i+1,r),[x,y,z],c);
      else this.quad(at(i,r),at(i+1,r),at(i+1,r-w),at(i,r-w),c);
    }
  }
  finish(){
    this.mesh.visible=this.n>0;this.geo.setDrawRange(0,this.n);
    for(const b of [this.p,this.c]){
      b.clearUpdateRanges();if(this.n)b.addUpdateRange(0,this.n*3);b.needsUpdate=true;
    }
    this.n=0;
  }
  dispose(){this.geo.dispose();this.mat.dispose()}
}

export class BlackwakeSignals {
  private readonly shadow=new Ink(.45);
  private readonly wash=new Ink(.34);
  private readonly ink=new Ink(.98);
  private readonly hud=new Ink();
  private sx=1;
  private sz=0;
  private menu=false;
  private eye=new T.Vector3();
  allyMuzzle?:T.Vector3;
  begin(yaw:number,menu:boolean,eye:T.Vector3,r:BlackwakeRun){
    // Project warnings and contact shadows onto the same ramps as locomotion.
    this.wash.terrain=this.shadow.terrain=this.ink.terrain=r.zone==='canal'?
      (x,z)=>Math.max(.226,r.floorAt(x,z)):r.floorAt;
    this.sx=Math.cos(yaw);this.sz=-Math.sin(yaw);this.menu=menu;this.eye.copy(eye);
  }
  private readonly layers=[this.shadow,this.wash,this.ink,this.hud];
  constructor(scene:T.Scene){scene.add(...this.layers.map(a=>a.mesh))}
  private zone(a:WakeZone){
    const {x,z,r,len,yaw}=a,t=clamp(a.age/Math.max(a.delay,.001),0,1);
    // Watch volleys need a sidestep. Keep violet for waves that a jump clears.
    const volley=a.source?.kind==='watch';
    const c=volley?0xff9c49:a.kind==='heal'?aqua:a.kind==='wave'?0xff80ec:a.kind==='crack'?0xff9335:peach;
    const hot=t>=1,sy=Math.sin(yaw),cy=Math.cos(yaw);
    if(volley&&!hot){
      // Aiming in first person can hide the near end of a floor warning.
      const sight=(u:number,v:number):Point=>[x+sy*.76+this.sx*u,1.42+v,z+cy*.76+this.sz*u];
      const radius=.18+.26*t;
      this.wash.quad(sight(-radius,0),sight(0,.19),sight(radius,0),sight(0,-.19),c);
      this.ink.quad(sight(-radius,0),sight(0,.055),sight(radius,0),sight(0,-.055),cream);
    }
    const y=.161+(hot?.055:0);
    // Match the capsule used by the simulation, including its round caps.
    const point=(u:number,v:number):Point=>[x+cy*u+sy*v,y,z-sy*u+cy*v];
    if(len>0){
      const end=point(0,len);
      for(let j=0;j<len;j++){
        const next=Math.min(j+1,len);
        this.wash.quad(point(-r,j),point(r,j),point(r,next),point(-r,next),c);
        for(const s of [-1,1]){
          this.ink.line(point(r*s,j),point(r*s,next),.094,c);
          this.ink.line(point(r*s*(1-t),j),point(r*s*(1-t),next),hot?.31:.048,cream);
        }
      }
      for(const s of [-1,1]){
        const [u,,v]=s<0?[x,y,z]:end;
        const angle=yaw+Math.PI*s/2-Math.PI;
        this.wash.arc(u,y,v,r,r,c,angle,Math.PI);
        this.ink.arc(u,y,v,r,.109,c,angle,Math.PI);
      }
      for(let i=0;i<len-.4;i+=1.71)for(const s of [-1,1])
        this.ink.line(point(.38*s,i),point(0,i+.37),.096,c);
    }else{
      this.wash.arc(x,y,z,r,r,c);
      this.ink.arc(x,y,z,r,hot?.31:.099,c);
      this.ink.arc(x,y,z,r*t,.063,cream);
      if(hot)this.ink.arc(x,y+.11,z,r*.8,.24,c);
    }
  }
  private fx(a:WakeFx){
    const {x,z,toX:u,toZ:v}=a,t=clamp(a.age/a.ttl,0,1),d=1-t;
    const aid=a.kind==='aid',slash=a.kind==='slash',roll=a.kind==='roll';
    const yaw=Math.atan2(u-x,v-z);
    if(aid||roll){
      this.wash.arc(u,.23,v,.83+t*1.47,.54*d,aqua);
      this.ink.arc(u,.22,v,.92+t*1.49,.12*d,cream);
    }else if(a.kind==='bolt'||a.kind==='support'){
      const terrain=this.ink.terrain;
      this.wash.terrain=this.ink.terrain=undefined;
      const squad=a.kind==='support',tip=squad?this.allyMuzzle:undefined;
      const startY=tip?.y??a.y??1.21,endY=a.toY??1.15,ox=tip?.x??x,oz=tip?.z??z;
      const point=(s:number,dy:number):Point=>[ox+(u-ox)*s,startY+(endY-startY)*s+dy,oz+(v-oz)*s];
      const width=(squad?.026:.017)*d;
      this.ink.quad(point(t,width),point(1,width),point(1,-width),point(t,-width),squad?aqua:cream);
      this.wash.line(point(t,0),point(1,0),(squad?.09:.063)*d,squad?0x70eaff:0xff9b4a);
      if(tip&&a.age<.095){
        const size=.17*(1-a.age/.095);
        const edge=(w:number,h:number):Point=>[ox+this.sx*w*size,startY+h*size,oz+this.sz*w*size];
        this.ink.quad(edge(-1,0),edge(0,1.28),edge(1,0),edge(0,-1.28),cream);
        this.wash.quad(edge(-2,0),edge(0,1.62),edge(2,0),edge(0,-1.62),aqua);
      }
      this.wash.terrain=this.ink.terrain=terrain;
    }else if(slash){
      const r=clamp(Math.hypot(u-x,v-z)*.82,1.51,3.26);
      this.ink.arc(x,.92,z,r,.26*d,0x9df5ff,yaw-1.56+t*1.31,1.96);
      this.wash.arc(x,.94,z,r,.73*d,aqua,yaw-1.56+t*1.31,1.96);
    }else{
      const size=a.kind==='break'?1.91:1;
      for(let i=0;i<10;i++){
        const p=(j:number,k:number):Point=>[x+Math.sin(j)*k*size,1+t-t*t*2+(i%4-.5)*.21,z+Math.cos(j)*k*size];
        this.ink.tri(p(i*2.4,t*1.53+d*.6),p(i*2.4-d*.26,t),p(i*2.4+d*.26,t),i%2?cream:0xff8d54);
      }
    }
  }
  actor(a:WakeActor,h:number){
    const {x,z,r}=a,hero=a.kind==='hero',ally=a.kind==='ally';
    const c=a.stun>0?cream:hero?aqua:ally?0xffd468:peach;
    this.shadow.arc(x,.041,z,r*1.31,r*1.33,0x030818,0,TAU,18);
    if(hero||this.menu||a.kind==='ferryman'||a.kind==='undertow'||a.kind==='diver')return;
    if(a.invulnerable>0)this.ink.arc(x,.11,z,r*1.38,.091,0xd99bff);
    if(ally&&a.hp>=a.max)return;
    const w=clamp(Math.hypot(x-this.eye.x,z-this.eye.z)*.083,.39,1.3);
    const point=(dx:number,dy:number):Point=>[x+dx*this.sx,h+a.y+dy,z+dx*this.sz];
    const bar=(s:number,e:number,b:number,c:number)=>this.hud.quad(point(s,b),point(e,b),point(e,-b),point(s,-b),c);
    bar(-w/2-.016,w/2+.016,.043,0x071122);
    bar(-w/2,-w/2+w*clamp(a.hp/a.max,0,1),.025,a.hit>0?cream:c);
    if(a.hp<=0&&ally){
      bar(-.28,.28,.064,cream);bar(-.064,.064,.29,cream);
    }
  }
  private water(r:BlackwakeRun){
    const boat=r.skiff;
    if(!boat)return;
    const fx=Math.sin(boat.yaw),fz=Math.cos(boat.yaw);
    // Wake spreads out behind the launch and stops at the sloped banks.
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const x=boat.x+s*fz*(1.02+i*.093),z=boat.z-s*fx*(1.02+i*.093);
      const at=(d:number,w:number):Point=>[x-d*fx+fz*w,.052,z-d*fz-fx*w];
      this.wash.line(at(-1.41,0),at(1.8,s*.33),.067,0xa6edf7);
      if(r.aboard&&Math.abs(x-5*fx)<4.2)this.wash.line(at(1.8,s*.33),at(4+i*.43,s*1.11),.094,0xf5fffc);
    }
  }
  private beacon(r:BlackwakeRun,reduced:boolean){
    if(!r.anchor)return;
    const {x,z,kind,r:radius,progress}=r.anchor;
    const gold=kind==='chime',tint=gold?0xffca4d:0x49c9ff;
    this.wash.arc(x,.15,z,radius,radius,tint);
    this.ink.arc(x,.2,z,radius,.14,tint);
    this.ink.arc(x,.21,z,radius-.28,.18,cream,0,TAU*progress);
    // A tall, open column is readable through the shoulder view. Keep
    // the centre clear for the first person camera as the Captain enters.
    for(let i=0;i<8;i++){
      const angle=TAU*i/8,s=Math.sin(angle),c=Math.cos(angle);
      const tip=(y:number,d:number):Point=>[x+s*d,y,z+c*d];
      const high=gold?1.15+Math.cos(angle*3+(reduced?0:this.elapsed*3))*.45:.32+progress*2.6;
      const edge=(y:number,w:number):Point=>[x+s*radius+c*w,y,z+c*radius-s*w];
      this.wash.quad(edge(.2,-.09),edge(.2,.09),edge(high,.09),edge(high,-.09),tint);
      this.ink.line(tip(.21,radius),tip(.21,radius-.38),.14,cream);
    }
    if(Math.hypot(r.hero.x-x,r.hero.z-z)>radius){
      const y=1.6+(reduced?0:.12*Math.sin(this.elapsed*2.7));
      const point=(u:number,v:number):Point=>[x+this.sx*u,y+v,z+this.sz*u];
      for(const s of [-1,1]){
        this.ink.quad(point(0,-.54),point(.46*s,.12),point(.31*s,.12),point(0,-.28),tint);
        this.ink.quad(point(0,.65),point(.46*s,.12),point(.31*s,.12),point(0,.39),tint);
        this.wash.quad(point(.23*s,.12),point(0,.12),point(0,4.5),point(.23*s,4.5),tint);
      }
    }
  }
  private elapsed=0;
  private shield=0;
  private pulse=0;
  draw(r:BlackwakeRun,dt:number,reduced:boolean){
    if(!this.menu){
      if(r.shield<this.shield)this.pulse=.29;
      this.shield=r.shield;this.pulse=Math.max(0,this.pulse-dt);
      if(this.pulse>0&&!reduced){
        const radius=1.22-this.pulse*.94;
        for(const y of [.18,.64,1.03])
          this.ink.arc(r.hero.x,y,r.hero.z,radius,this.pulse*.19,aqua);
      }
      this.water(r);
      this.elapsed+=dt;
      this.beacon(r,reduced);
      for(const a of r.zones){
        this.zone(a);
        if(!reduced&&a.kind==='blast'&&!a.source&&a.age>=a.delay){
          const p=clamp((a.age-a.delay)/.28,0,1);
          for(let i=0;i<16;i++){
            const angle=TAU*i/16,s=Math.sin(angle),c=Math.cos(angle);
            const tip:Point=[a.x+s*(1+p),2.45*Math.sin(p*Math.PI),a.z+c*(1+p)];
            this.wash.tri([a.x+s-.21,.07,a.z+c-.21],[a.x+s+.21,.07,a.z+c+.21],tip,0x95f2f8);
          }
        }
      }
      for(const a of r.effects)this.fx(a);
    }
    for(const l of this.layers)l.finish();
  }
  dispose(){for(const l of this.layers)l.dispose()}
}
