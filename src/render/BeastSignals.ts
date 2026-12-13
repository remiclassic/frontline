import * as THREE from 'three/webgpu';
import { TAU, clamp, lerp, mulberry32 } from '../core/math';
import { moves, type BeastEncounter } from '../sim/BeastEncounter';
import type { Terrain } from '../world/Terrain';
import { WATER_Y } from '../world/Layout';
import { GeoAcc, UNIT, release } from '../world/Geo';

/** Both the solitary hunt and field encounters drive these same rigs. */
export type BeastPose = Pick<BeastEncounter,
  'pos'|'target'|'state'|'attack'|'yaw'|'speed'|'phase'|'armor'|'progress'> & {
    readonly id:BeastEncounter['id']|'nightstalker'|'worldbreaker';
    readonly rigScale?:number;
  };
type SignalPose = Omit<BeastPose,'id'> & {readonly id:string};

const pose=new THREE.Object3D(), point=new THREE.Vector3();
const segments=128;
const up=new THREE.Vector3(0,1,0), trailLength=32;

/** One draw call for the most recent tracks, from actual planted back feet. */
function trail(id:string){
  const g=new GeoAcc();
  const pad=(x:number,z:number,w:number,d:number,turn=0)=>
    g.prim(UNIT.ico,x,0,z,w,.02,d,0xffffff,0,turn);
  if(id==='thornback'){
    for(const side of [-1,1])pad(.17*side,0,.31,.77,.22*side);
  }else if(id==='frostfang'||id==='nightstalker'){
    pad(0,.15,.65,.52);
    for(const side of [-1,1]){
      pad(.13*side,-.3,.21,.27);
      pad(.36*side,-.16,.18,.23);
    }
  }else{
    pad(0,.2,1.25,.92);
    for(const side of [-1,0,1])pad(.44*side,-.45+.09*Math.abs(side),.4,.48);
  }
  const tracks=new THREE.InstancedMesh(g.build(),new THREE.MeshBasicMaterial({
    color:id==='frostfang'?0x2f5472:0x322016,transparent:true,opacity:.51,depthWrite:false,
  }),trailLength);
  tracks.count=0;
  tracks.name='Beast tracks';
  tracks.frustumCulled=false;
  return tracks;
}

/** A warning painted along the actual attack boundary. Sampling the terrain
 * keeps it visible on slopes without revealing the creature through walls. */
export class BeastSignals {
  private root=new THREE.Group();
  private ribbon=new THREE.BufferGeometry();
  private position=new THREE.BufferAttribute(new Float32Array((segments+1)*6),3).setUsage(THREE.DynamicDrawUsage);
  private paint=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide});
  private outline=new THREE.Mesh(this.ribbon,this.paint);
  private mineral=new THREE.MeshBasicMaterial();
  private shards=new THREE.InstancedMesh(UNIT.ico,this.mineral,84);
  private debris:Array<{origin:THREE.Vector3;velocity:THREE.Vector3;t:number}>=[];
  private random=mulberry32(120);
  private tracks:ReturnType<typeof trail>;
  private step=0;

  constructor(scene:THREE.Scene,private terrain:Terrain,private b:SignalPose,
      private spray:{radius:number;half:number;strike:number}=moves.frost) {
    const indices=[];
    for(let i=0;i<segments*2;i+=2)indices.push(i,i+1,i+2,i+2,i+1,i+3);
    this.ribbon.setAttribute('position',this.position).setIndex(indices);
    const cool=b.id==='frostfang'||b.id==='tidebreaker'||b.id==='stormwing';
    this.mineral.color.setHex(cool ? 0x98ebff:b.id==='spitter'?0xb8ff39:
      b.id==='worldbreaker'?0xff561b:b.id==='stonemaw' ? 0xffc562 : 0xffb664);
    this.shards.count=0;
    this.outline.frustumCulled=this.shards.frustumCulled=false;
    this.root.name='Hunt signals';
    this.tracks=trail(b.id);
    this.root.add(this.outline,this.shards,this.tracks);
    scene.add(this.root);
  }

  plant(x:number,y:number,z:number,tilt:THREE.Quaternion){
    pose.position.set(x,y+.036,z);
    pose.quaternion.setFromAxisAngle(up,this.b.yaw).multiply(tilt);
    pose.scale.setScalar(this.b.rigScale??1);
    pose.updateMatrix();
    this.tracks.setMatrixAt(this.step++%trailLength,pose.matrix);
    this.tracks.count=Math.min(trailLength,this.step);
    this.tracks.instanceMatrix.needsUpdate=true;
  }

  break(plate:THREE.Mesh) {
    const origin=plate.getWorldPosition(point);
    for(let i=0;i<16;i++) {
      const a=TAU*this.random(),r=1+this.random()*5;
      this.debris.push({origin:origin.clone(),velocity:new THREE.Vector3(
        Math.cos(a)*r,this.random()*6,Math.sin(a)*r),t:0});
    }
  }

  private surface(x:number,z:number) {
    const y=this.terrain.heightAt(x,z);
    return this.b.id==='tidebreaker'?Math.max(WATER_Y+.1,y):y;
  }
  private vertex(i:number,x:number,z:number) {
    this.position.setXYZ(i,x,this.surface(x,z)+.12,z);
  }

  update(dt:number) {
    const b=this.b,p=b.progress,wind=b.state==='windup',active=b.state==='attack';
    const frost=b.attack==='frost', leap=b.attack==='pounce', lane=b.attack==='charge', quake=b.attack==='quake';
    this.outline.visible=wind||active;
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
    const origin=leap ? b.target : b.pos;
    const {radius:reach,strike}=frost?this.spray:moves[b.attack];
    const radius=quake&&active ? Math.max(.5,reach*(p-strike)/(1-strike)) : reach;
    const {half}=this.spray;
    if(this.outline.visible) {
      this.paint.color.setHex(wind ? 0xff782d:frost ? 0x88eaff : 0xffc252);
      this.paint.opacity=wind ? .64+.21*Math.sin(p*p*34) : .91;
      const w=wind ? .28+.21*p:quake ? .93 : .61;
      for(let i=0;i<=segments;i++){
        const u=i/segments;
        let x=0,z=0,dx=0,dz=0;
        if(lane){
          const length=moves.charge.length*(active ? 1-p : 1);
          if(u<.375||u>=.5&&u<.875){
            dx=u<.375 ? 1 : -1;
            x=dx*reach;
            z=-length*(dx>0 ? u/.375 : 1-(u-.5)/.375);
          }else{
            const front=u<.5;
            const a=Math.PI*(u-(front ? .375 : .875))/.125+(front ? 0:Math.PI);
            dx=Math.cos(a); dz=-Math.sin(a);
            x=reach*dx; z=reach*dz-(front ? length : 0);
          }
        }else if(frost){
          const a=half*clamp((u-.5)*4,-1,1);
          const r=reach*Math.min(1,u*4,(1-u)*4);
          x=r*Math.sin(a); z=-r*Math.cos(a);
          if(u<.25||u>.75){
            dx=Math.cos(a)*Math.sign(a);
            dz=Math.sin(a)*Math.sign(a);
          }else{dx=x/r;dz=z/r;}
        }else{
          dx=Math.sin(TAU*u);dz=-Math.cos(TAU*u);
          x=radius*dx;z=radius*dz;
        }
        const wx=origin.x+c*x+s*z,wz=origin.z-s*x+c*z;
        this.vertex(i*2,wx,wz);
        this.vertex(i*2+1,wx-w*(c*dx+s*dz),wz-w*(c*dz-s*dx));
      }
      this.position.needsUpdate=true;
    }
    this.shards.count=0;
    for(let j=this.debris.length-1;j>=0;j--) {
      const q=this.debris[j],t=q.t+=dt;
      pose.position.copy(q.origin).addScaledVector(q.velocity,t);
      pose.position.y-=9*t*t;
      if(t>1.25||pose.position.y<this.terrain.heightAt(pose.position.x,pose.position.z)){
        this.debris.splice(j,1);
        continue;
      }
      pose.rotation.set(t*5,j+t*6,j);
      pose.scale.set(.26,.46,.36).multiplyScalar(1-t*.8);
      pose.updateMatrix();
      this.shards.setMatrixAt(this.shards.count++,pose.matrix);
    }
    if(active&&(quake||frost)){
      const acid=b.id==='spitter', sprayY=acid?1.3:3.22;
      const front=acid?clamp((p-strike)/(1-strike),0,1):1;
      for(let i=0;i<36;i++){
        const t=(p*3.8+i*.618)%1;
        const a=quake ? TAU*i/36:b.yaw+half*Math.sin(i*3.83);
        const r=quake ? radius:lerp(acid?1.53:4,Math.max(1.53,reach*front),t);
        const x=b.pos.x-r*Math.sin(a),z=b.pos.z-r*Math.cos(a);
        const y=this.surface(x,z);
        pose.position.set(x,quake ? y+.44:lerp(b.pos.y+sprayY,y,t*front)+1.13*Math.sin(i)*t,z);
        pose.rotation.set(t*4,a,0);
        pose.scale.set(.33,quake ? 1.98 : acid?.54:1.46,.39).multiplyScalar(Math.sin(Math.PI*t));
        pose.updateMatrix();
        this.shards.setMatrixAt(this.shards.count++,pose.matrix);
      }
    }
    if(this.shards.count)this.shards.instanceMatrix.needsUpdate=true;
  }

  dispose() {
    this.root.removeFromParent();
    release(this.root);
    this.ribbon.dispose();
    this.paint.dispose();
    this.mineral.dispose();
    this.shards.dispose();
    this.tracks.geometry.dispose();
    this.tracks.material.dispose();
    this.tracks.dispose();
  }
}
