import * as T from 'three/webgpu';
import { TAU, angleDiff, clamp, damp, lerp, smoothstep } from '../../core/math';
import { wildMoves, type WildBeast } from '../../sim/WildBeast';
import type { Terrain } from '../../world/Terrain';
import { hash } from '../creatures/Sculpt';
import { carapace, eyes, leg, mandible, silhouette, guardPlate, queenShell, eggSac } from './Chitin';
import { Burrowers } from './Burrowers';
import { Instances } from './Instances';

const V=T.Vector3, up=new V(0,1,0), pose=new T.Object3D(), body=new T.Matrix4();
const tint=new T.Color(), eyeTint=new T.Color(), axis=new V(), hip=new V(), knee=new V(), toe=new V();
const p=new T.Vector3(), q=new T.Quaternion(), extent=new V(), mx=new T.Matrix4();

function segment(mesh:Instances,from:T.Vector3,to:T.Vector3,width:number){
  const length=axis.subVectors(to,from).length();
  q.setFromUnitVectors(up,axis.normalize());
  mesh.put(mx.compose(from,q,extent.set(width,length,width)));
}

function foot(){
  return {anchor:new V(),from:new V(),planted:false};
}
function gait(b:WildBeast){
  return {
    uid:b.uid,cycle:hash(b.uid),walk:0,fall:0,rest:0,yaw:b.yaw,
    feet:Array.from({length:6},foot),
  };
}
type Gait=ReturnType<typeof gait>;

/** A single species draw list. Six planted legs are solved only near the
 * viewer. Their hip pivots follow the same bob and roll as the head. */
class Colony {
  private shell:Instances;
  private eyes:Instances;
  private claws:Instances[];
  private far:Instances;
  private upper:Instances;
  private lower:Instances;
  private plates:Instances[]=[];
  private sac?:Instances;
  private parts:Instances[];
  constructor(parent:T.Group,glow:T.Material,private iron:boolean,private queen=false){
    const capacity=queen?1:iron?8:48, id=queen?'Broodmother':iron?'Ironclaw':'Razorbug';
    this.shell=new Instances(parent,id,queen?queenShell():carapace(iron),capacity,undefined,true);
    this.eyes=new Instances(parent,id+' eyes',eyes(iron),capacity,glow);
    this.claws=[1,-1].map(s=>new Instances(parent,id+' jaw',mandible(iron,s),capacity,undefined,iron));
    this.upper=new Instances(parent,id+' femur',leg(iron,true),6*capacity,undefined,iron);
    this.lower=new Instances(parent,id+' tibia',leg(iron,false),6*capacity,undefined,iron);
    this.far=new Instances(parent,id+' distant',silhouette(iron),capacity);
    this.parts=[this.shell,this.eyes,...this.claws,this.upper,this.lower,this.far];
    if(iron){
      for(let i=0;i<3;i++)this.plates.push(new Instances(parent,id+' plate '+i,guardPlate(i,queen),capacity,undefined,true));
      this.parts.push(...this.plates);
    }
    if(queen){
      this.sac=new Instances(parent,'Brood sac',eggSac(),capacity,glow);
      this.parts.push(this.sac);
    }
  }
  reset(){for(const batch of this.parts)batch.reset();}
  finish(){for(const batch of this.parts)batch.finish();}
  dispose(){for(const batch of this.parts)batch.dispose();}

  add(b:WildBeast,dt:number,t:number,g:Gait,ground:Terrain,near:boolean,shadow:Instances){
    const big=this.iron, k=this.queen?5.62:big?3.1:1, stride=k*1.02;
    const {pos,yaw,state,progress:u}=b;
    const variation=hash(b.uid);
    const turn=Math.abs(angleDiff(g.yaw,yaw));
    g.yaw=yaw;
    g.rest=damp(g.rest,state==='rest'?1:0,6,dt);
    g.fall=clamp(g.fall+(state==='fallen'?dt/(big?1.33:.65):0),0,1);
    const dead=smoothstep(.02,.95,g.fall);
    const travel=dt*b.speed+turn*.52*k;
    g.cycle=(g.cycle+Math.min(.35,travel/stride))%1;
    g.walk=damp(g.walk,clamp(b.speed/k+turn/Math.max(.01,dt),0,1),17,dt);
    const walk=g.walk*(1-dead), phase=g.cycle*TAU;
    const thrust=state==='attack', rushing=b.attack==='charge';
    const tell=state==='windup'?smoothstep(0,.93,u):0;
    const rest=state==='recover'?1-smoothstep(.03,.8,u):0;
    const strike=b.move.strike;
    const bite=thrust&&!rushing?smoothstep(.05,strike,u):0;
    const gape=tell+(thrust?1-bite:0);
    const stun=state==='stagger'?Math.sin(Math.PI*Math.sqrt(u)):0;
    const quake=b.attack==='quake';
    const swat=rushing||quake?0:thrust?1-2*bite:tell-rest;
    const c=Math.cos(yaw),s=Math.sin(yaw),r=.49*k;
    const slope=near?clamp((ground.heightAt(pos.x-r*s,pos.z-r*c)-
      ground.heightAt(pos.x+r*s,pos.z+r*c))/(2*r),-.38,.38):0;
    const breath=Math.sin(t*(big?3:7)+variation*TAU);
    const y=pos.y+k*(.45+.018*breath+.042*walk*Math.cos(2*phase)
      -.084*gape-.065*stun-.145*g.rest-.225*dead+(quake?.235*gape-.119*(bite+rest):0));
    pose.position.set(pos.x,y,pos.z);
    pose.rotation.set(slope+.034*breath+.04*walk*Math.sin(2*phase)+.26*stun
      +(rushing?-.154*gape:.19*gape-.207*(bite+rest)),yaw+.256*swat,
      .089*walk*Math.sin(phase)+.29*stun+(variation>.5?1:-1)*1.74*dead,'YXZ');
    pose.scale.setScalar(k);
    pose.updateMatrix();
    body.copy(pose.matrix);
    tint.setRGB(1.16-.34*variation,.85+.21*variation,.79+.33*variation).multiplyScalar(1-.5*dead);
    if(!near){
      this.far.put(body,tint);
      return;
    }
    this.shell.put(body,tint);
    for(let i=0;i<this.plates.length;i++)if(b.armor[i]>0)this.plates[i].put(body);
    if(this.sac){
      const pulse=.039*breath+.084*gape;
      mx.makeScale(1+pulse,1+pulse,1).premultiply(body);
      eyeTint.setScalar((.726+1.66*gape+.087*breath)*(1-.75*dead));
      this.sac.put(mx,eyeTint);
    }
    if(dead<.4){
      eyeTint.setScalar((1+1.8*gape+.57*(b.phase-1))*(1-.79*g.rest));
      this.eyes.put(body,eyeTint);
    }
    for(let i=0;i<2;i++){
      const side=i? -1:1;
      pose.position.set(side*(big?.261:.153),big?-.094:-.037,-.428);
      pose.scale.setScalar(1);
      pose.rotation.set(-.16+.087*breath+.27*gape-.37*bite,
        side*(-.117-.69*gape+.194*bite-.059*breath),side*(.16+.17*stun));
      pose.updateMatrix();
      this.claws[i].put(mx.multiplyMatrices(body,pose.matrix));
    }
    pose.position.copy(pos);
    pose.position.y+=.025;
    pose.rotation.set(slope,yaw,0,'YXZ');
    pose.scale.set(.78*k,1,.91*k);
    pose.updateMatrix();
    shadow.put(pose.matrix);

    // A tripod of two outside legs on one side and the middle on the
    // opposite side bears weight while the other three swing forward.
    for(let i=0;i<6;i++){
      const l=g.feet[i], side=i<3?1:-1, row=i%3-1;
      const cycle=(g.cycle+(i%2)*.5)%1;
      const lift=smoothstep(.5,1,cycle), reach=4*lift*(1-lift);
      const dx=side*((big?.92:.761)-.094*Math.abs(row))*k;
      const dz=row*.641*k+walk*stride*(cycle-.25-(cycle>.5?1:0));
      const x=pos.x+c*dx+s*dz,z=pos.z+c*dz-s*dx;
      const reset=walk<.08||(l.anchor.x-x)**2+(l.anchor.z-z)**2>stride*stride*1.46;
      if(reset||(cycle<=.5&&!l.planted)){
        l.planted=true;
        l.anchor.set(x,0,z);
      }else if(cycle>.5){
        if(l.planted)l.from.copy(l.anchor);
        l.planted=false;
        l.anchor.set(lerp(l.from.x,x,lift),0,lerp(l.from.z,z,lift));
      }
      const weight=smoothstep(.08,.63,walk);
      const tx=lerp(x,l.anchor.x,weight), tz=lerp(z,l.anchor.z,weight);
      const h=clamp(ground.heightAt(tx,tz)-pos.y,-.35*k,.38*k);
      toe.set(tx,pos.y+h+(.197*reach*walk-.012)*k,tz);
      hip.set(side*(big?.31:.175),-.048,row*.266).applyMatrix4(body);
      knee.set(side*((big?.707:.579)-.066*Math.abs(row)),.157,row*.497).applyMatrix4(body);
      knee.y+=.065*k*reach*walk;
      knee.x+=.32*(toe.x-x);
      knee.z+=.32*(toe.z-z);
      segment(this.upper,hip,knee,k);
      segment(this.lower,knee,toe,k);
    }
  }
}

/** Attack footprints are painted on the actual slope. Only nearby attackers
 * need terrain sampling and the entire set of warnings shares one draw. */
class WarningBands {
  private readonly steps=32;
  private readonly material=new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,opacity:.86,depthWrite:false,side:T.DoubleSide,
  });
  private readonly geometry=new T.BufferGeometry();
  private readonly mesh=new T.Mesh(this.geometry,this.material);
  private readonly position:T.BufferAttribute;
  private readonly color:T.BufferAttribute;
  private drawn=0;
  constructor(parent:T.Group,private terrain:Terrain){
    const cap=64,n=cap*(this.steps+1)*2,indices:number[]=[];
    for(let k=0;k<cap;k++){
      const start=k*(this.steps+1)*2;
      for(let j=0;j<2*this.steps;j+=2){
        const i=start+j;
        indices.push(i,i+1,i+2,i+2,i+1,i+3);
      }
    }
    this.position=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    this.color=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    this.geometry.setAttribute('position',this.position).setAttribute('color',this.color).setIndex(indices);
    this.mesh.name='Swarm warnings';
    this.mesh.visible=this.mesh.frustumCulled=false;
    parent.add(this.mesh);
  }
  reset(){this.drawn=0;}
  add(b:WildBeast) {
    const base=this.drawn*2*(this.steps+1);
    if(base>=this.position.count)return;
    const big=b.id==='ironclaw', charge=big&&b.attack==='charge';
    const move=b.move;
    const wind=b.state==='windup', c=Math.cos(b.yaw),s=Math.sin(b.yaw);
    const len=charge?wildMoves.ironclaw.charge.length*(wind?1:1-b.progress):0;
    const w=(big?.31:.115)*(wind?.57+.54*b.progress:1);
    tint.setHex(wind?0xff672c:0xffdb68).multiplyScalar(wind?.81+.83*b.progress:1.71);
    for(let i=0;i<=this.steps;i++){
      const u=i/this.steps;
      let dx:number,dz:number,z:number;
      if(charge){
        if(u<.25||u>=.5&&u<.75){
          dx=u<.25?1:-1;dz=0;z=-len*(dx>0?u*4:1-(u-.5)*4);
        }else{
          const front=u<.5,a=Math.PI*(u-(front?.25:.75))*4+(front?0:Math.PI);
          dx=Math.cos(a);dz=-Math.sin(a);z=front?-len:0;
        }
      }else{
        dx=Math.sin(TAU*u);dz=-Math.cos(TAU*u);z=0;
      }
      for(let j=0;j<2;j++){
        const r=move.radius-j*w, idx=base+i*2+j;
        const wx=b.pos.x+c*r*dx+s*(z+r*dz), wz=b.pos.z+c*(z+r*dz)-s*r*dx;
        this.position.setXYZ(idx,wx,this.terrain.heightAt(wx,wz)+.089,wz);
        this.color.setXYZ(idx,tint.r,tint.g,tint.b);
      }
    }
    this.drawn++;
  }
  finish(){
    this.mesh.visible=this.drawn>0;
    if(!this.mesh.visible)return;
    this.geometry.setDrawRange(0,this.drawn*this.steps*6);
    this.position.needsUpdate=this.color.needsUpdate=true;
  }
  dispose(){
    this.geometry.dispose();
    this.material.dispose();
  }
}

export class Swarm {
  private readonly root=new T.Group();
  private readonly glow=new T.MeshBasicMaterial({vertexColors:true});
  private readonly small=new Colony(this.root,this.glow,false);
  private readonly large=new Colony(this.root,this.glow,true);
  private readonly queen=new Colony(this.root,this.glow,true,true);
  private readonly burrowers=new Burrowers(this.root,this.glow);
  private readonly states=new WeakMap<WildBeast,Gait>();
  private readonly shadows=new T.MeshBasicMaterial({
    color:0x311522,vertexColors:true,transparent:true,opacity:.67,depthWrite:false,
  });
  private readonly shade:Instances;
  private readonly warnings:WarningBands;
  private readonly frustum=new T.Frustum();
  private readonly bounds=new T.Sphere();
  constructor(parent:T.Group,private terrain:Terrain) {
    const disc=new T.CircleGeometry(1,12).rotateX(-Math.PI/2);
    const rgba=new Float32Array(disc.attributes.position.count*4).fill(1);
    for(let i=7;i<rgba.length;i+=4)rgba[i]=0;
    disc.setAttribute('color',new T.BufferAttribute(rgba,4));
    this.shade=new Instances(this.root,'Swarm shadows',disc,64,this.shadows);
    this.warnings=new WarningBands(this.root,terrain);
    parent.add(this.root);
  }
  update(dt:number,t:number,beasts:WildBeast[],camera:T.Camera){
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(mx.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),
      camera.coordinateSystem,camera.reversedDepth);
    this.small.reset();
    this.large.reset();
    this.queen.reset();
    this.burrowers.reset();
    this.shade.reset();
    this.warnings.reset();
    for(const b of beasts){
      if(b.id!=='ironclaw'&&b.id!=='razorbug'&&b.id!=='broodmother'&&b.id!=='burrower')continue;
      const queen=b.id==='broodmother';
      const d2=camera.position.distanceToSquared(b.pos),big=b.id==='ironclaw'||queen;
      if(d2>(big?390:224)**2)continue;
      if(!queen&&d2<(big?66:22)**2&&(b.state==='windup'||b.state==='attack'))this.warnings.add(b);
      p.copy(b.pos);
      p.y+=big?1.5:.5;
      if(!this.frustum.intersectsSphere(this.bounds.set(p,queen?8:big?4:2.25)))continue;
      if(b.id==='burrower'){
        this.burrowers.add(b,t,this.terrain);
        continue;
      }
      let state=this.states.get(b);
      if(!state||state.uid!==b.uid){
        state=gait(b);
        this.states.set(b,state);
      }
      const near=queen||d2<(big?97:34)**2;
      (queen?this.queen:big?this.large:this.small).add(b,dt,t,state,this.terrain,near,this.shade);
    }
    this.small.finish();
    this.large.finish();
    this.queen.finish();
    this.burrowers.finish();
    this.shade.finish();
    this.warnings.finish();
  }
  dispose(){
    this.small.dispose();
    this.large.dispose();
    this.queen.dispose();
    this.burrowers.dispose();
    this.shade.dispose();
    this.shadows.dispose();
    this.warnings.dispose();
    this.glow.dispose();
  }
}
