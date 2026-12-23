import * as T from 'three/webgpu';
import { angleDiff, clamp, smoothstep } from '../../core/math';
import { wildMoves, type WildBeast } from '../../sim/WildBeast';
import { GeoAcc, release, sharedMat, UNIT } from '../../world/Geo';
import type { Terrain } from '../../world/Terrain';
import { BeastSignals } from '../BeastSignals';
import { fin, loft, ring } from '../creatures/Sculpt';

const ink=0x231932, plum=0x562673, lilac=0xab6bc4, lime=0xc5ff26, ivory=0xfeefbf;
const axis=new T.Vector3(0,1,0),joint=new T.Vector3(),knee=new T.Vector3(),foot=new T.Vector3();
const pose=new T.Object3D(),contact=new T.Vector3();
function mesh(root:T.Object3D,name:string,a:GeoAcc,material:T.Material=sharedMat) {
  const o=new T.Mesh(a.build(),material);
  o.name=name;
  o.castShadow=o.receiveShadow=material===sharedMat;
  root.add(o);
  return o;
}
function limb(parent:T.Object3D,upper:boolean) {
  const a=new GeoAcc(),w=upper?.124:.094;
  loft(a,[ring('y',[0,0,0],w,w,6),ring('y',[0,.28,0],w*1.2,w*1.35,6),
    ring('y',[0,.8,0],w*.76,w*.71,6),ring('y',[0,1,0],upper?w:.017,upper?w:.017,6)],
    (p,n)=>p.y>.8?upper?lilac:ivory:n.x>.2?plum:ink,{capStart:true,capEnd:true});
  if(upper) a.prim(UNIT.ico,0,.98,0,.23,.23,.23,lime);
  else fin(a,[0,.16,.089],[0,.51,.075],[0,.42,.299],.089,lilac);
  const o=new T.InstancedMesh(a.build(),sharedMat,6);
  o.frustumCulled=false;
  o.castShadow=o.receiveShadow=true;
  parent.add(o);
  return o;
}
function link(o:T.InstancedMesh,i:number,from:T.Vector3,to:T.Vector3) {
  pose.position.copy(from);
  foot.subVectors(to,from);
  pose.scale.set(1,foot.length(),1);
  pose.quaternion.setFromUnitVectors(axis,foot.normalize());
  pose.updateMatrix();
  o.setMatrixAt(i,pose.matrix);
}

/** A six-legged marsh beetle. Its glowing abdomen inflates beneath the
 * wing cases, then contracts as the cheek fans snap open and discharge. */
export class SpitterView {
  private readonly root=new T.Group();
  private readonly glow=new T.MeshBasicMaterial({vertexColors:true});
  private readonly signals:BeastSignals;
  private readonly body;
  private readonly sac;
  private readonly head;
  private readonly fans;
  private readonly thighs=limb(this.root,true);
  private readonly shins=limb(this.root,false);
  private readonly planted=Array.from({length:6},()=>new T.Vector3());
  private readonly swing=new Array<boolean>(6).fill(true);
  private yaw=0;
  private time=0;
  private stride=0;
  constructor(scene:T.Scene,private terrain:Terrain,private b:WildBeast) {
    this.root.name='spitter';
    const trunk=new GeoAcc(),sac=new GeoAcc(),face=new GeoAcc(),eyes=new GeoAcc();
    loft(trunk,[ring('z',[0,.17,-.95],.27,.28,10),ring('z',[0,.046,-.49],.57,.49,10),
      ring('z',[0,-.04,.29],.52,.41,10),ring('z',[0,.03,1.01],.29,.27,10)],
      (p,n)=>n.y<-.17?ink:plum,{capStart:true,capEnd:true});
    loft(sac,[ring('z',[0,0,-.66],.23,.32,10),ring('z',[0,.11,-.08],.66,.71,10),
      ring('z',[0,.09,.41],.49,.54,10),ring('z',[0,-.12,.79],.11,.16,10)],
      (p,n)=>n.y<0?0x4b7534:n.y>.6?lime:0x89cc21,{capStart:true,capEnd:true});
    loft(face,[ring('z',[0,0,-.63],.15,.19,10),ring('z',[0,.04,-.39],.31,.27,10),
      ring('z',[0,.09,-.14],.46,.41,10),ring('z',[0,0,.24],.32,.27,10)],
      (p,n)=>p.z<-.59?ink:n.y>.43?lilac:plum,{capStart:true,capEnd:true});
    eyes.prim(UNIT.ico1,0,0,-.63,.133,.217,.06,lime);
    for(const s of [-1,1]) {
      // Curved wing cases overlap the soft sac, leaving narrow luminous seams.
      for(let j=0;j<3;j++) {
        const z=-.12+j*.33,h=.24+j*.055;
        loft(trunk,[ring('z',[s*.379,h,z],.24,.46,7),ring('z',[s*.487,h+.051,z+.17],.256,.512,7),
          ring('z',[s*.488,h+.19,z+.39],.154,.35,7)],
          (p,n)=>p.z>z+.29?lilac:n.y>-.21?plum:ink,{capStart:true,capEnd:[s*.41,h+.64,z+.65]});
        fin(trunk,[s*.44,h+.32,z],[s*.53,h+.43,z+.24],[s*.86,h+.77,z+.43],.089,ivory);
      }
      face.prim(UNIT.ico1,s*.261,.143,-.329,.267,.255,.311,ink);
      eyes.prim(UNIT.ico1,s*.27,.148,-.394,.194,.154,.226,lime);
      eyes.prim(UNIT.ico,s*.211,.279,-.299,.082,.082,.093,ivory);
      fin(face,[s*.122,.027,-.51],[s*.227,-.122,-.294],[s*.12,-.208,-.724],.09,ivory);
      fin(face,[s*.068,.246,-.38],[s*.301,.273,-.14],[s*.43,.524,.084],.128,ink);
    }
    this.body=mesh(this.root,'Thorax',trunk);
    this.sac=mesh(this.body,'Luminous sac',sac,this.glow);
    this.sac.position.set(0,.35,.61);
    this.head=mesh(this.body,'Spout',face);
    mesh(this.head,'Eyes',eyes,this.glow);
    this.fans=[-1,1].map(s=>{
      const fan=new GeoAcc();
      for(let j=0;j<5;j++) {
        const a=j*.48-.7;
        fin(fan,[0,.13,0],[0,-.14,.06],[s*.49*Math.cos(a),.63*Math.sin(a),.29],
          .105,j%2?lime:lilac);
      }
      const o=mesh(this.head,'Cheek fan',fan);
      o.position.set(s*.318,.06,-.02);
      return {o,s};
    });
    this.signals=new BeastSignals(scene,terrain,b,wildMoves.spitter.frost);
    this.yaw=b.yaw;
    scene.add(this.root);
    this.update(0);
  }
  update(dt:number) {
    const b=this.b,p=b.progress,t=this.time+=dt,dead=b.state==='fallen'?smoothstep(0,1,p):0;
    const wind=b.state==='windup'?smoothstep(.05,.9,p):0;
    const fire=b.state==='attack'?1-smoothstep(.6,1,p):0;
    const fill=wind+(b.state==='attack'?1-smoothstep(.09,wildMoves.spitter.frost.strike,p):0);
    const turn=Math.abs(angleDiff(this.yaw,b.yaw));
    this.stride=(this.stride+Math.min(.32,(dt*b.speed+turn*1.05)/2.15))%1;
    this.root.position.copy(b.pos);
    this.root.rotation.y=this.yaw=b.yaw;
    const bob=Math.sin(this.stride*Math.PI*4)*Math.min(b.speed*.016,.1);
    this.body.position.set(0,1.06+bob+.035*Math.sin(t*3)-.64*dead,.11*fill);
    this.body.rotation.set(-.135*fill+.061*fire,0,.053*Math.sin(t)*wind+.87*dead);
    this.head.position.set(0,.27+.21*fill,-.83-.22*fire);
    this.head.rotation.x=.27*fill-.135*fire;
    this.sac.scale.setScalar(.84+.26*fill-.21*fire+.031*Math.sin(5*t));
    this.glow.color.setScalar((.84+1.42*fill+.073*Math.sin(6*t))*(1-dead));
    for(const {s,o} of this.fans)o.rotation.y=s*(-.89+wind*.68+fire*1.27);
    const c=Math.cos(b.yaw),sn=Math.sin(b.yaw);
    this.body.updateMatrix();
    for(let i=0;i<6;i++) {
      const side=i<3?-1:1,k=i%3-1,u=(this.stride+(i%2)*.5)%1;
      const swing=u>.52 && (b.speed>.01 || turn>.002);
      const x=side*(1.38-.21*Math.abs(k)),z=k*.98;
      const anchor=this.planted[i];
      const wx=b.pos.x+c*x+sn*z,wz=b.pos.z+c*z-sn*x;
      if(swing || this.swing[i] || Math.hypot(anchor.x-wx,anchor.z-wz)>1.09) {
        const target=clamp(b.speed*.087,0,.5);
        const dx=wx+sn*(swing?target:0),dz=wz+c*(swing?target:0);
        anchor.lerp(foot.set(dx,this.terrain.heightAt(dx,dz),dz),swing&&dt?Math.min(1,dt*17):1);
      }
      this.swing[i]=swing;
      const dx=anchor.x-b.pos.x,dz=anchor.z-b.pos.z;
      const lift=swing?.348*Math.sin((u-.52)*Math.PI/.48):0;
      joint.set(side*.39,-.042,k*.46).applyMatrix4(this.body.matrix);
      contact.set(dx*c-dz*sn,clamp(anchor.y-b.pos.y,-.86,.92)+lift+.59*dead,dz*c+dx*sn);
      knee.copy(contact).lerp(joint,.39);
      knee.x+=side*.15;
      knee.y+=.67+.18*lift;
      link(this.shins,i,knee,contact);
      link(this.thighs,i,joint,knee);
    }
    this.shins.instanceMatrix.needsUpdate=this.thighs.instanceMatrix.needsUpdate=true;
    this.signals.update(dt);
  }
  dispose() {
    this.root.removeFromParent();
    release(this.root);
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    this.shins.dispose();
    this.thighs.dispose();
    this.glow.dispose();
    this.signals.dispose();
  }
}
