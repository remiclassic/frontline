import * as T from 'three/webgpu';
import { angleDiff, clamp, damp, smoothstep } from '../core/math';
import { CLASS_CHARACTER, type CharacterId } from '../sim/CreatureMovement';
import type { Match } from '../sim/Match';
import type { ReachFlight } from '../sim/ReachFlight';
import { release, sharedMat } from '../world/Geo';
import { characterMid } from './creatures/Species';
import * as art from './ReachSkyArt';
import { Instances } from './wild/Instances';

const p=new T.Vector3(),axis=new T.Vector3(),eye=new T.Vector3(),scale=new T.Vector3();
const q=new T.Quaternion(),mx=new T.Matrix4(),angles=new T.Euler(),z=new T.Vector3(0,0,1);
const tint=new T.Color(),sphere=new T.Sphere(),sides=[-1,1];
const samples=24,lanes=4,across=5;

/** Four ribbons in a single draw. Hold the actual wake in world space
 * so the two engine streams and two fine tip trails curl round a bank.
 * Advance the ring at most 48 times per second, even on high refresh. */
class Wake {
  private history=Array.from({length:samples},()=>({
    time:0,power:0,boost:0,points:Array.from({length:lanes},()=>new T.Vector3())
  }));
  private head=0;
  private count=0;
  private saved=-Infinity;
  private position=new T.BufferAttribute(new Float32Array(samples*lanes*across*3),3).setUsage(T.DynamicDrawUsage);
  private color=new T.BufferAttribute(new Float32Array(samples*lanes*across*4),4).setUsage(T.DynamicDrawUsage);
  private geometry=new T.BufferGeometry();
  private material=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true});
  private mesh=new T.Mesh(this.geometry,this.material);

  constructor(parent:T.Group){
    const indices:number[]=[];
    for(let j=0;j<samples-1;j++)for(let l=0;l<lanes;l++)for(let k=0;k<across-1;k++){
      const a=(j*lanes+l)*across+k,b=a+lanes*across;
      indices.push(a,b,b+1,a,b+1,a+1);
    }
    this.geometry.setIndex(indices).setAttribute('position',this.position).setAttribute('color',this.color);
    this.mesh.name='Kite slipstream';
    this.mesh.frustumCulled=this.mesh.visible=false;
    parent.add(this.mesh);
  }
  clear(){
    this.mesh.visible=false;
    this.count=0;
    this.saved=-Infinity;
  }
  update(hull:T.Group,camera:T.Camera,t:number,speed:number,boost:number){
    if(t<this.saved||t-this.saved>.25)this.clear();
    if(t-this.saved>=1/48){
      this.saved=t;
      this.head=(this.head+1)%samples;
      this.count=Math.min(samples,this.count+1);
    }
    const current=this.history[this.head];
    current.time=t;
    current.power=smoothstep(3,36,speed);
    current.boost=boost;
    for(let l=0;l<lanes;l++){
      const s=l%2?1:-1;
      current.points[l].set(s*(l<2?4.68:7.97),l<2?.36:1.54,l<2?2.29:1.06).applyMatrix4(hull.matrix);
    }
    let live=0;
    for(let i=0;i<this.count;i++){
      const at=(samples+this.head-i)%samples,frame=this.history[at],age=t-frame.time;
      if(age>.52)break;
      const next=this.history[(at+(i?1:-1)+samples)%samples];
      const b=frame.boost;
      for(let l=0;l<lanes;l++){
        const a=frame.points[l],jet=l<2;
        const lifetime=jet?.19+.14*b:.27+.25*b;
        const fade=1-smoothstep(.035,lifetime,age);
        const alpha=frame.power*fade*(jet?.68+.28*b:.4+.45*b)
          *smoothstep(1,4,a.distanceTo(camera.position));
        const width=(jet?.38+.23*b:.079+.19*b)*(.47+.53*fade);
        // Face both banks toward the camera, even during a vertical lift.
        eye.subVectors(camera.position,a);
        axis.subVectors(next.points[l],a).multiplyScalar(i?1:-1).cross(eye).normalize();
        for(let k=0;k<across;k++){
          const v=(i*lanes+l)*across+k,offset=k-2;
          p.copy(a).addScaledVector(axis,offset*width*(Math.abs(offset)===1?.24:.5));
          this.position.setXYZ(v,p.x,p.y,p.z);
          if(!offset)this.color.setXYZW(v,1.4+b,2.2,2.6,alpha);
          else this.color.setXYZW(v,.052,jet?1.34:1.09,2.13,Math.abs(offset)===1?.77*alpha:0);
        }
      }
      if(frame.power>.001)live=i+1;
    }
    this.mesh.visible=live>1;
    if(!this.mesh.visible)return;
    this.geometry.setDrawRange(0,(live-1)*lanes*(across-1)*6);
    this.position.needsUpdate=this.color.needsUpdate=true;
  }
  dispose(){
    this.geometry.dispose();
    this.material.dispose();
  }
}

/** The player's captured Kite. The crew torso is borrowed from the
 * character cache. Airframe, lights, vanes and wake belong to this view. */
export class ReachFlightView {
  private root=new T.Group();
  private hull=new T.Group();
  private body=new T.Mesh(art.metal(a=>art.flier(a,false,true)),sharedMat);
  private lamps=new T.Mesh(art.enamel(art.kiteLamps),new T.MeshBasicMaterial({vertexColors:true}));
  private flaps=new Instances(this.hull,'Kite ailerons',art.metal(art.aileron),2);
  private jets=new Instances(this.hull,'Kite thrusters',art.enamel(art.exhaust),2,this.lamps.material);
  private wake=new Wake(this.root);
  private pilot:T.Mesh;
  private character:CharacterId;
  private boost=0;
  private spin=0;

  constructor(parent:T.Group,private m:Match,private rotors:Instances,private halos:Instances){
    this.character=CLASS_CHARACTER[m.player?.cls??'leader'];
    this.pilot=new T.Mesh(characterMid(this.character).torso,sharedMat);
    this.pilot.position.set(0,1.38,-1.56);
    this.pilot.scale.setScalar(1.63);
    this.pilot.name='Kite pilot';
    this.root.name='Player flight';
    this.hull.name='Captured Kite';
    this.body.name='Blue and gold airframe';
    this.lamps.name='Kite beacons';
    this.root.visible=false;
    this.hull.add(this.body,this.lamps,this.pilot);
    this.root.add(this.hull);
    parent.add(this.root);
  }

  update(f:ReachFlight|undefined,dt:number,camera:T.Camera,lens:T.Frustum,still:boolean){
    const {root,hull,pilot}=this;
    const progress=!f?.active?0:f.phase==='launch'?smoothstep(0,.24,f.progress):
      f.phase==='return'?smoothstep(1,.78,f.progress):1;
    if(!f||progress<.001||!lens.intersectsSphere(sphere.set(f.pos,8))||camera.position.distanceToSquared(f.pos)<4){
      if(root.visible)this.wake.clear();
      root.visible=false;
      this.boost=0;
      return;
    }
    root.visible=true;
    const size=.72*progress;
    hull.position.copy(f.pos);
    hull.rotation.set(f.pitch,f.yaw,f.roll,'YXZ');
    hull.scale.setScalar(size);
    hull.updateMatrix();
    const id=CLASS_CHARACTER[this.m.player?.cls??'leader'];
    if(this.character!==id)pilot.geometry=characterMid(this.character=id).torso;
    const strength=this.boost=damp(this.boost,f.boosting?1:0,8,dt);
    const power=smoothstep(0,48,f.speed);
    const lean=still?0:clamp(angleDiff(f.yaw,f.aimYaw),-.32,.32);
    pilot.rotation.set(-.11-.081*strength,lean,-lean*.27,'YXZ');
    this.lamps.material.color.setRGB(1+.6*strength,1+.23*strength,1+.5*strength);
    this.spin=still?0:this.spin+dt*(9+power*5+strength*4);
    this.flaps.reset();this.jets.reset();
    for(const s of sides){
      const flap=still?0:clamp(-f.pitch*.6+s*f.roll*.49-.15*strength,-.49,.49);
      p.set(s*6.83,1.036,1.41);
      q.setFromEuler(angles.set(flap,0,s*.25,'ZXY'));
      this.flaps.put(mx.compose(p,q,scale.setScalar(1)));
      const plume=(still?0:Math.sin(this.m.time*21+s)*.055)+.57+.5*power+.92*strength;
      p.set(s*4.68,.36,1.95);
      this.jets.put(mx.compose(p,q.identity(),scale.set(1,1,plume)));
      // Rotors and additive engine flares share the raid's world batches.
      p.set(s*4.68,.36,-3.25).applyMatrix4(hull.matrix);
      q.setFromAxisAngle(z,s*this.spin).premultiply(hull.quaternion);
      this.rotors.put(mx.compose(p,q,scale.setScalar(size)));
      p.set(s*4.68,.36,2.27).applyMatrix4(hull.matrix);
      tint.setRGB(.071,.84+strength*.36,1.35+.82*strength);
      this.halos.put(mx.compose(p,camera.quaternion,scale.setScalar(size*(2.16+strength*1.16))),tint);
    }
    this.flaps.finish();this.jets.finish();
    if(still||progress<.5)this.wake.clear();
    else this.wake.update(hull,camera,this.m.time,f.speed,strength);
  }
  dispose(){
    this.root.removeFromParent();
    this.flaps.dispose();this.jets.dispose();
    release(this.root);
    this.wake.dispose();
    this.body.geometry.dispose();
    this.lamps.geometry.dispose();
    this.lamps.material.dispose();
  }
}
