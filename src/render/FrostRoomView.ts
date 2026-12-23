import * as T from 'three/webgpu';
import {atLot} from '../core/FrostLife';
import type {FrostState} from '../core/FrostfallSave';
import {questPoints} from '../sim/FrostQuests';
import type {FrostFlight} from '../sim/FrostFlight';
import {breachRadius,type FrostBreach} from '../sim/FrostBreach';
import {GeoAcc} from '../world/Geo';
import {LOOK} from './Look';

// A single room follows the camera, even in spectator mode. The gradient
// is evaluated once, leaving the same six narrow shafts for all 48 lots.
function falloff(beam:boolean){
  const n=96,data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const u=(i%n+.5)/n*2-1,v=(Math.floor(i/n)+.5)/n;
    const fade=beam?Math.pow(Math.max(0,1-u*u),1.5)*Math.pow(v,.82)*
      Math.min(1,(1-v)*12)*(.74+.21*Math.sin(u*16)+.05*Math.cos(57*u)):
      Math.max(0,1-u*u-(v*2-1)**2)**2;
    data.fill(255,i*4,i*4+3);data[i*4+3]=Math.round(255*fade);
  }
  const map=new T.DataTexture(data,n,n);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function clue(){
  const a=new GeoAcc();
  a.box(0,0,0,.31,.41,.034,0x5b3225);
  a.box(.012,.004,.027,.29,.38,.017,new T.Color(1.9,1.52,.81));
  a.box(.015,.143,.041,.214,.019,.01,0x93251b);
  for(let i=0;i<5;i++)a.box(0,.079-i*.039,.039,.18+.038*Math.sin(i*7),.011,.008,0x59341f);
  a.box(.091,-.108,.046,.07,.072,.012,0xa4271a,0,0,.31);
  a.box(-.081,.187,.047,.033,.113,.02,0xc28a3d,0,0,-.31);
  return a.build();
}

function lightSheet(beam:boolean,n:number){
  const mat=new T.MeshBasicMaterial({map:falloff(beam),transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,forceSinglePass:true});
  return new T.InstancedMesh(new T.PlaneGeometry(),mat,n);
}
const chipCount=66;
const frac=(x:number)=>x-Math.floor(x);
export class FrostRoomView{
  private readonly root=new T.Group();
  private readonly pose=new T.Object3D();
  private readonly color=new T.Color();
  private readonly pools=lightSheet(false,14);
  private readonly shafts=lightSheet(true,6);
  private readonly haze=lightSheet(false,16);
  private readonly dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xd9edf9,
    transparent:true,depthWrite:false,opacity:.54}),112);
  private readonly evidence=new T.InstancedMesh(clue(),new T.MeshBasicMaterial({vertexColors:true}),8);
  private readonly chips=new T.InstancedMesh(new T.DodecahedronGeometry(.5),new T.MeshBasicMaterial(),chipCount);
  private readonly ring=new T.Mesh(new T.RingGeometry(breachRadius-.064,breachRadius,48),
    new T.MeshBasicMaterial({color:0xffad5b,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  private readonly objects=[this.pools,this.shafts,this.dust,this.evidence,this.chips,this.haze,this.ring];
  constructor(root:T.Group,private breach:FrostBreach){
    this.root.name='Frostfall · window light and falling plaster';
    this.ring.rotation.x=-Math.PI/2;
    for(const o of this.objects){
      o.frustumCulled=false;o.visible=false;
      if(o instanceof T.InstancedMesh)o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.root.add(o);
    }
    root.add(this.root);
  }
  private stamp(batch:T.InstancedMesh,x:number,y:number,z:number,sx:number,sy:number,sz:number,tint?:number,scale=1){
    const p=this.pose;
    p.position.set(x,y,z);p.scale.set(sx,sy,sz);p.updateMatrix();
    if(tint!==undefined)batch.setColorAt(batch.count,this.color.setHex(tint).multiplyScalar(scale));
    batch.setMatrixAt(batch.count++,p.matrix);
  }
  draw(camera:T.Camera,time:number,motion:boolean,state?:FrostState,powered?:(id:string)=>boolean,flight?:FrostFlight){
    const eye=camera.position,b=atLot(eye),p=this.pose;
    this.root.visible=!!b;
    if(!b)return;
    for(const m of this.objects)if(m instanceof T.InstancedMesh)m.count=0;
    const y=8+Math.floor((eye.y-7.8)/4)*4,{x,z}=b,D=b.d/2,t=motion?time:0;
    const brightness=.95-.77*LOOK.night.value;
    const lit=powered?.(b.id)??true;
    const cold=b.kind==='relay'||b.kind==='lab';
    const color=cold?0x68efff:0xffb269;
    for(const s of [-1,1]){
      // Deliberately leave gaps for the window frames. Opaque furniture
      // and stair wells occlude the angled planes in the depth buffer.
      for(let i=-1;i<=1;i++){
        const u=x+i*2.55-.56,v=z+s*(D-2.54);
        p.rotation.set(s*.97,0,.19);
        this.stamp(this.shafts,u,y+1.87,v,2.72,5.62,1,0xbddfff,.079*brightness);
        p.rotation.set(-Math.PI/2,0,-s*.36);
        this.stamp(this.pools,u-.68,y+.063,v-s*1.6,3.32,6.7,1,0xb9d8ff,.208*brightness);
      }
      if(lit){
        p.rotation.set(-Math.PI/2,0,0);
        this.stamp(this.pools,x,y+.067,z+s*(D-1.57),5.5,3.55,1,color,.18);
        p.quaternion.copy(camera.quaternion);
        this.stamp(this.pools,x,y+3.31,z+s*(D-1.42),4.5,1.69,1,color,.107);
      }
    }
    if(lit){
      p.rotation.set(-Math.PI/2,0,0);
      this.stamp(this.pools,x+1.32,y+.065,z,4.6,8,1,color,.15);
    }
    if(LOOK.detail.value>.5){
      for(let j=0;j<112;j++){
        const s=j%2?1:-1,u=frac(j*.37281),k=frac(j*.617+t*.052);
        const r=.006+.012*frac(j*.432);
        p.rotation.set(0,0,j+t);
        this.stamp(this.dust,x+8*(u-.5)+.3*Math.cos(t*.46+j),y+3.42*(1-k),
          z+s*(D-1-4*frac(j*.1621)-k*1.4),r,r*1.18,r);
      }
      this.dust.material.opacity=brightness*.61;
    }
    if(state)for(const point of questPoints(state)){
      const q=point.person&&flight?flight.at(point,point.person):point;
      if(Math.abs(q.y-y)>1||q.lot!==b.id)continue;
      p.quaternion.copy(camera.quaternion);
      const records=q.prop==='records',person=!!q.person;
      const h=person?(flight?.state(q.person!)==='hiding'?1.76:2.24):records?.82:1.48;
      const xq=q.x+(records?.16:person?0:-.19);
      const r=person?.82:1;
      this.stamp(this.evidence,xq,y+h+.03*Math.sin(t*2.1),q.z,r,r,r);
      this.stamp(this.pools,xq,y+h,q.z,1.45,1.44,1,0xffaf4c,.26);
    }
    const a=this.breach.active;
    this.ring.visible=false;
    if(a&&a.lot===b.id&&a.y===y){
      const age=-a.remaining,warning=age<0;
      this.ring.visible=warning;
      this.ring.position.set(a.x,y+.083,a.z);
      this.ring.material.opacity=.75+.19*Math.sin(t*3.3);
      p.rotation.set(-Math.PI/2,0,0);
      if(warning)this.stamp(this.pools,a.x,y+.096,a.z,6.52,6.52,1,0xff4110,.43);
      const fade=Math.min(1,Math.max(0,3.2-age));
      for(let j=0;j<chipCount;j++){
        const u=frac(j*.758),angle=j*2.4,d=3*Math.sqrt(u),q=frac(j*.413);
        const dt=age-q*.59;
        const h=warning?3.66-3.6*frac(t*1.48+u)**2:motion?Math.max(.12,3.58-8*Math.max(dt,0)**2):.13;
        const r=(warning?.034:fade*(.084+.24*frac(j*.573)));
        p.rotation.set(j,h*1.84,3*j);
        this.stamp(this.chips,a.x+d*Math.sin(angle),y+h,a.z+d*Math.cos(angle),r,r*.58,r*1.35,
          j%4===0?0x76584d:j%3===0?0xd8b999:0xaba5a1,.47);
      }
      p.quaternion.copy(camera.quaternion);
      for(let j=0;j<16;j++){
        const u=frac(j*.629),angle=j*2.4,d=u*2.4;
        const h=warning?3.29:motion?.5+age*.54:1;
        this.stamp(this.haze,a.x+Math.sin(angle)*d,y+h+u*.43,a.z+Math.cos(angle)*d,
          3.7,2.8,1,0xf0dbc3,warning?.043:.152*fade);
      }
    }
    for(const m of this.objects)if(m instanceof T.InstancedMesh){
      m.visible=m.count>0;
      if(m.visible){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
    }
  }
  dispose(){
    this.root.removeFromParent();
    for(const o of this.objects){
      if(o instanceof T.InstancedMesh)o.dispose();
      o.geometry.dispose();o.material.map?.dispose();o.material.dispose();
    }
  }
}
