import * as THREE from 'three/webgpu';
import { TAU, angleDiff, clamp, damp, lerp, smoothstep } from '../core/math';
import { moves } from '../sim/BeastEncounter';
import { GeoAcc, release, sharedMat } from '../world/Geo';
import type { Terrain } from '../world/Terrain';
import {
  beastCrown, beastEyes, beastFoot, beastHead, beastJaw, beastLeg, beastShoulder,
  beastTail, beastTorso, stoneArm,
} from './creatures/Beasts';
import { BeastSignals, type BeastPose } from './BeastSignals';
import type { Valley } from '../sim/Valley';
import { scoopPose } from './DirtClodView';

const V = THREE.Vector3, up=new V(0,1,0), down=new V(0,-1,0);
const axis=new V(), knee=new V(), bend=new V(), foot=new V(), hip=new V();
const mark=new THREE.Matrix4(), extent=new V();

// Contact shade survives when the graphics preset disables shadow maps.
function contactShade() {
  const disc=new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2);
  const rgba=new Float32Array(disc.attributes.position.count*4).fill(1);
  for(let i=7;i<rgba.length;i+=4)rgba[i]=0;
  disc.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
  const material=new THREE.MeshBasicMaterial({
    color:0x261b21,vertexColors:true,transparent:true,depthWrite:false,opacity:.65,
  });
  const shade=new THREE.InstancedMesh(disc,material,4);
  shade.frustumCulled=false;
  shade.name='Foot shadows';
  return shade;
}
interface Limb {
  upper: THREE.Mesh;
  lower: THREE.Mesh;
  paw: THREE.Mesh;
  joint: THREE.Vector3;
  front: boolean;
  offset: number;
  planted: boolean;
  anchor: THREE.Vector3;
  from: THREE.Vector3;
}

function link(mesh:THREE.Mesh,start:THREE.Vector3,end:THREE.Vector3) {
  mesh.position.copy(start);
  mesh.scale.y=axis.subVectors(end,start).length();
  mesh.quaternion.setFromUnitVectors(down,axis.normalize());
}

/** Regional variants can sculpt individual bones around the same IK rig. */
export type SculptBone=(a:GeoAcc,name:string,base:()=>void)=>void;

/** Root position, facing, attack windows and armour belong to the simulation. */
export class BeastView {
  readonly root=new THREE.Group();
  private torso:THREE.Mesh;
  private head:THREE.Mesh;
  private eyes:THREE.Mesh;
  private jaw:THREE.Mesh;
  private tail?:THREE.Mesh;
  private plates:THREE.Mesh[];
  private legs:Limb[]=[];
  private arms:{upper:THREE.Mesh; lower:THREE.Mesh; side:number}[]=[];
  private glow=new THREE.MeshBasicMaterial({vertexColors:true});
  private contacts=contactShade();
  private signals?:BeastSignals;
  private terrain:Pick<Terrain,'heightAt'>;
  private lastYaw=0;
  private cycle=0;
  private time=0;
  private walk=0;
  private sleep=0;
  private feeding=0;
  private fall=0;
  private bodyHeight:number;

  constructor(scene:THREE.Scene,terrain:Terrain|null,private beast:BeastPose & {readonly valley?:Pick<Valley,'clods'>},variant?:SculptBone) {
    // A studio preview has a level floor and no battlefield trail emitters.
    this.terrain=terrain??{heightAt:()=>0};
    const id=beast.id==='nightstalker'?'frostfang':beast.id==='worldbreaker'?'stonemaw':beast.id;
    const giant=id==='stonemaw', wolf=id==='frostfang';
    this.root.name=beast.id;
    this.root.scale.setScalar(beast.rigScale??1);
    this.lastYaw=beast.yaw;
    this.bodyHeight=giant ? 4.6 : 3;
    const headHeight=giant ? 6.54 : wolf ? 4.02 : 3.5;
    const mesh=(parent:THREE.Object3D,name:string,sculpt:(a:GeoAcc)=>void,lit=true)=>{
      const a=new GeoAcc();
      if(variant)variant(a,name,()=>sculpt(a));
      else sculpt(a);
      const m=new THREE.Mesh(a.build(),lit ? sharedMat : this.glow);
      m.name=name;
      m.castShadow=m.receiveShadow=lit;
      parent.add(m);
      return m;
    };
    this.torso=mesh(this.root,'Torso',a=>beastTorso(a,id));
    this.head=mesh(this.torso,'Head',a=>beastHead(a,id));
    this.head.position.set(0,headHeight-this.bodyHeight,giant ? -1.31 : -2.52);
    this.eyes=mesh(this.head,'Eyes',a=>beastEyes(a,id),false);
    this.jaw=mesh(this.head,'Jaw',a=>beastJaw(a,id));
    this.jaw.position.set(0,giant ? -.85 : wolf ? -.34 : -.55,giant ? -.49 : -.63);
    this.plates=[mesh(this.head,'Crown',a=>beastCrown(a,id))];
    if(!giant){
      this.tail=mesh(this.torso,'Tail',a=>beastTail(a,id));
      this.tail.position.set(0,wolf ? .54 : .21,2.91);
    }
    for(const side of [1,-1]){
      const plate=mesh(this.torso,side>0 ? 'Left plate':'Right plate',a=>beastShoulder(a,id,side));
      plate.position.set(side*(giant ? 3 : 1.6),giant ? 1.8 : .5,giant ? 0 : -1);
      this.plates.push(plate);
      if(giant){
        const upper=mesh(this.torso,'Arm',a=>stoneArm(a,side,true));
        const lower=mesh(this.torso,'Fist',a=>stoneArm(a,side,false));
        upper.position.set(side*3,1.51,0);
        upper.scale.y=2.63;
        lower.scale.y=2.12;
        this.arms.push({upper,lower,side});
      }
      for(const front of giant ? [false]:[true,false]){
        const width=giant ? 1.35:front ? 1.17:wolf ? .94 : 1.11;
        const joint=new V(side*width,giant ? -.94:front ? .14 : .01,giant ? 0:front ? -1.43 : 1.94);
        this.legs.push({
          upper:mesh(this.root,'Thigh',a=>beastLeg(a,id,front,true)),
          lower:mesh(this.root,'Shin',a=>beastLeg(a,id,front,false)),
          paw:mesh(this.root,'Foot',a=>beastFoot(a,id)),
          joint,front,offset:((side<0 ? .5 : 0)+(front ? .5 : 0))%1,planted:true,anchor:new V(),from:new V()
        });
      }
    }
    if(terrain)this.signals=new BeastSignals(scene,terrain,beast);
    this.root.add(this.contacts);
    scene.add(this.root);
    this.update(0);
  }

  update(dt:number) {
    const b=this.beast, giant=b.id==='stonemaw'||b.id==='worldbreaker', wolf=b.id==='frostfang'||b.id==='nightstalker';
    const t=this.time+=dt, p=b.progress, state=b.state;
    const wind=state==='windup' ? smoothstep(0,.89,p) : 0;
    const action=state==='attack', recover=state==='recover' ? 1-smoothstep(.02,.86,p) : 0;
    const recoil=state==='stagger' ? Math.sin(Math.PI*Math.sqrt(p)) : 0;
    const charge=b.attack==='charge' ? (action ? 1:wind+recover) : 0;
    const frost=b.attack==='frost';
    const jump=action&&b.attack==='pounce'&&p<moves.pounce.strike ? Math.sin(p*Math.PI/moves.pounce.strike) : 0;
    const swipe=b.attack==='sweep' ? (action ? 1-2*smoothstep(.23,.68,p):wind-recover) : 0;
    const {strike}=moves[b.attack];
    const raise=giant ? (action ? 1-smoothstep(.01,strike,p) : wind) : 0;
    const slam=giant ? (action ? 1-raise : recover) : 0;
    const howl=frost ? (action ? 1-smoothstep(0,.32,p):wind) : 0;
    const heat=wind+(action ? 1:recover)+recoil;
    const rate=giant ? 1.58:wolf ? 2.9 : 2.14;
    this.sleep=damp(this.sleep,state==='rest' ? 1 : 0,3,dt);
    this.feeding=damp(this.feeding,state==='feed' ? 1 : 0,3,dt);
    this.fall=clamp(this.fall+(state==='fallen' ? dt*(giant ? .68 : 1.09) : 0),0,1);
    const dead=smoothstep(0,.9,this.fall);
    const turn=Math.abs(angleDiff(this.lastYaw,b.yaw));
    this.lastYaw=b.yaw;
    const k=this.root.scale.y, travel=jump>0 ? 0:b.speed/k;
    const stride=giant ? 4.8:wolf ? 5.7 : 4.57;
    this.walk=damp(this.walk,clamp(travel*.54+turn/Math.max(dt,.01)*.23,0,1),10,dt);
    this.cycle=(this.cycle+Math.min(.28,(dt*travel+turn*1.83)/stride))%1;
    const phase=TAU*this.cycle, gait=this.walk*(1-dead);
    const breath=Math.sin(t*rate)*(1-dead);
    const roll=Math.sin(phase)*gait;
    const bob=Math.sin(phase*2-.56)*gait;
    this.root.position.copy(b.pos);
    this.root.rotation.y=b.yaw;
    // A slight uphill lean follows the terrain under the shoulder and hip.
    const cs=Math.cos(b.yaw), sn=Math.sin(b.yaw);
    const slope=clamp((this.terrain.heightAt(b.pos.x-2*k*sn,b.pos.z-2*k*cs)
      -this.terrain.heightAt(b.pos.x+2*k*sn,b.pos.z+2*k*cs))*.22/k,-.27,.27);
    const compression=wolf ? .58*(action ? 1-smoothstep(0,.19,p):wind) : charge*.38;
    const crouch=this.sleep*.99+dead*(giant ? 2.01 : 1.06)+recoil*.55+slam*.72+compression;
    this.torso.position.set(roll*(giant ? .31 : .1),this.bodyHeight+breath*.064+bob*(giant ? .18 : .115)-crouch,0);
    this.torso.rotation.set(slope*(1-jump)+.036*bob-.18*this.feeding-.14*charge-.31*slam+.17*raise-(giant ? .63 : .16)*dead,
      .049*roll+.36*swipe+.13*recoil,.052*roll+.17*recoil+dead*(giant ? .22 : 1.06));
    this.head.rotation.set(.032*breath-.48*this.feeding-.27*this.sleep-.15*charge+.59*howl+.21*recoil-.09*dead,
      .087*Math.sin(t*1.29)*(1-heat-dead)+.58*swipe,.09*roll-.23*recoil);
    this.jaw.rotation.x=-(.32+(giant ? .11 : 0)+heat*(wolf ? .6 : .39)+.072*breath+.2*this.feeding*Math.cos(t*7))*(1-this.sleep*.84);
    this.eyes.visible=this.sleep<.59&&dead<.27;
    this.glow.color.setScalar(1+heat*2+(b.phase-1)*.49);
    const scoop=state==='pursue'?scoopPose(b.valley?.clods.find(c=>c.boss),slope):undefined;
    if(scoop){
      this.torso.position.y-=scoop.crouch;
      this.torso.rotation.x+=scoop.pitch;
      this.head.rotation.x+=scoop.neck;
      this.head.rotation.y=scoop.twist;
      this.jaw.rotation.x-=scoop.open;
    }
    if(this.tail)this.tail.rotation.set(.18*Math.cos(phase)*gait+.34*charge,.46*Math.sin(t*rate*.81)*(1-dead)+.52*roll,.23*roll);
    for(const {upper,lower,side} of this.arms) {
      // A slam winds both shoulders back and drives the fists to the ground.
      const swing=.31*side*roll;
      upper.rotation.set(.11+swing+2.25*raise+.46*slam+.91*dead,.03,side*(.35+.22*raise+.37*dead));
      lower.position.copy(down).multiplyScalar(upper.scale.y).applyQuaternion(upper.quaternion).add(upper.position);
      lower.rotation.set(.56+swing+2.11*raise+.06*slam+1.38*dead,.1*side,-side*.08);
    }
    this.torso.updateMatrix();
    this.contacts.count=0;
    for(const leg of this.legs)this.placeLeg(leg,cs,sn,stride,gait,jump,dead,giant);
    if(this.contacts.count)this.contacts.instanceMatrix.needsUpdate=true;
    for(let i=0;i<this.plates.length;i++){
      const plate=this.plates[i];
      if(plate.visible && b.armor[i]<=0) {
        if(t>0)this.signals?.break(plate);
        plate.visible=false;
      }
    }
    this.signals?.update(dt);
  }

  private placeLeg(l:Limb,c:number,s:number,stride:number,gait:number,jump:number,dead:number,giant:boolean) {
    const b=this.beast, pos=b.pos;
    const u=(this.cycle+l.offset)%1, stance=giant ? .59 : .46;
    const swing=smoothstep(stance,1,u), lift=4*swing*(1-swing);
    const bias=l.joint.z+(l.front ? -.19 : .09);
    const lane=l.joint.x*(1.14+.39*dead);
    const step=bias+stride*gait*(u-stance*.5-(u>stance ? 1 : 0));
    const k=this.root.scale.y;
    const x=pos.x+(c*lane+s*step)*k,z=pos.z+(-s*lane+c*step)*k;
    const reset=this.time===0 || jump>0 || gait<.045 || Math.hypot(l.anchor.x-x,l.anchor.z-z)>stride*k*1.28;
    const landing=!reset && !l.front && !l.planted && u<=stance && gait>.5 && !dead;
    // Store contacts in world space through the support phase. Swing toward
    // the next predicted footprint, then solve the knee against that anchor.
    if(reset || (u<=stance && !l.planted)){
      l.anchor.set(x,0,z);
      l.planted=true;
    }else if(u>stance){
      if(l.planted)l.from.copy(l.anchor);
      l.planted=false;
      l.anchor.set(lerp(l.from.x,x,swing),0,lerp(l.from.z,z,swing));
    }
    const planted=smoothstep(.045,.75,gait);
    const ax=lerp(x,l.anchor.x,planted),az=lerp(z,l.anchor.z,planted);
    const ground=this.terrain.heightAt(ax,az);
    const groundOffset=clamp((ground-pos.y)/k,-1.32,1.26)*(1-jump);
    const y=groundOffset+lift*gait*(giant ? .61 : .54)+jump*(l.front ? .6 : 1.32);
    foot.set(((ax-pos.x)*c-(az-pos.z)*s)/k,y,((az-pos.z)*c+(ax-pos.x)*s)/k+(l.front ? -1 : 1)*jump);
    l.paw.position.copy(foot);
    axis.set(this.terrain.heightAt(ax-.35,az)-this.terrain.heightAt(ax+.35,az),.7,
      this.terrain.heightAt(ax,az-.35)-this.terrain.heightAt(ax,az+.35)).normalize();
    const nx=axis.x*c-axis.z*s,nz=axis.z*c+axis.x*s;
    l.paw.quaternion.setFromUnitVectors(up,axis.set(nx,axis.y,nz));
    if(landing)this.signals?.plant(ax,ground,az,l.paw.quaternion);
    const contact=(1-smoothstep(.01,.56,y+(pos.y-ground)/k))*(giant ? 1.72 : 1);
    if(contact>.01){
      axis.copy(foot);
      axis.y=(ground-pos.y+.026)/k;
      this.contacts.setMatrixAt(this.contacts.count++,mark.compose(
        axis,l.paw.quaternion,extent.set(contact*1.1,1,contact*1.54)));
    }
    l.paw.rotateX(-.32*lift*gait+.24*jump);
    foot.y+=giant ? .55 : .42;
    hip.copy(l.joint).applyMatrix4(this.torso.matrix);
    const distance=axis.subVectors(foot,hip).length();
    axis.normalize();
    const length=giant ? 1.76 : l.front ? 1.49 : 1.57;
    const height=Math.sqrt(Math.max(.01,length*length-distance*distance*.25));
    bend.set(l.joint.x*.14,0,l.front ? 1 : -1);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    knee.lerpVectors(hip,foot,.5).addScaledVector(bend,height);
    link(l.upper,hip,knee);
    link(l.lower,knee,foot);
  }

  dispose() {
    this.root.removeFromParent();
    release(this.root);
    this.root.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});
    this.contacts.material.dispose();
    this.contacts.dispose();
    this.glow.dispose();
    this.signals?.dispose();
  }
}
