import * as T from 'three/webgpu';
import {clamp,smoothstep,TAU} from '../core/math';
import type {DirtClod} from '../sim/DirtClod';
import type {Match} from '../sim/Match';
import {GeoAcc,UNIT,sharedMat} from '../world/Geo';

/** Both sizes of boar share the same neck pivot and use the same launch pose.
 * Pivot down to dig, lift the tusks with the soil, then follow through. */
export function scoopPose(c:DirtClod|undefined,slope:number){
  if(!c)return;
  const air=c.phase==='air',p=c.progress;
  if(air&&p>=.38)return;
  const up=air?1:smoothstep(.68,1,p);
  const lower=(1-up)*smoothstep(0,.34,p);
  const flick=air?1-smoothstep(.11,.38,p):up;
  const lift=flick*(air?1+.82*Math.sin(Math.PI*Math.min(1,p/.22)):1);
  return {
    crouch:.64*lower-.06*lift,
    // Scoop only as low as the feet, and level the shoulders on release.
    pitch:-.24*lower+.06*lift-Math.min(0,slope)*lower-slope*flick,
    neck:-.57*lower+.16*lift,
    twist:.067*lower*Math.sin(16*p),
    open:.14*lower+.38*flick,
    flick,
  };
}

function sod(){
  // A turf cap, coarse pebbles and a few roots distinguish the thrown earth
  // from the stationary mineral rocks the player can use to break a rush.
  const g=new GeoAcc().prim(UNIT.ico1,0,0,0,1.77,1.48,1.7,0x8f4c2a)
    .prim(UNIT.ico,0,.51,.04,1.81,.68,1.63,0x7d8c32,.06,.2,-.1);
  for(let j=0;j<9;j++){
    const a=TAU*j/9,x=.69*Math.sin(a),z=.69*Math.cos(a);
    g.prim(UNIT.ico,x,-.22+.28*(j%3),z,.5,.64,.57,j%2?0xbb763a:0x632e21,a);
    g.prim(UNIT.cone,x,.77,z,.26,.34+.25*(j%3),.12,0xb2c745,.58,a,.2);
    if(j%2)g.prim(UNIT.cyl6,x*.63,-.59,z*.6,.1,.78,.13,0xf49f49,.61,a);
  }
  return g.build();
}

// Each throw has a persistent outer boundary and a narrowing countdown
// with four radial notches. Sample all vertices on the local terrain.
const steps=56,quads=2*steps+4;
export class DirtClodView {
  readonly root=new T.Group();
  private o=new T.Object3D();
  private dirt:T.InstancedMesh;
  private shadow:T.InstancedMesh;
  private places:T.BufferAttribute;
  private colors:T.BufferAttribute;
  private warnings:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  private at=0;
  private tint=new T.Color();

  constructor(scene:T.Scene,private m:Match){
    const capacity=m.hunt!.valley!.leaders.length+1;
    const n=quads*capacity;
    this.places=new T.BufferAttribute(new Float32Array(n*4*3),3).setUsage(T.DynamicDrawUsage);
    this.colors=new T.BufferAttribute(new Float32Array(n*4*3),3).setUsage(T.DynamicDrawUsage);
    const indices:number[]=[];
    for(let i=0;i<n*4;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3);
    const geo=new T.BufferGeometry().setAttribute('position',this.places).setAttribute('color',this.colors).setIndex(indices);
    this.warnings=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.92}));
    this.warnings.name='Clod impact zones';
    this.dirt=new T.InstancedMesh(sod(),sharedMat,capacity);
    this.dirt.name='Thrown turf';this.dirt.receiveShadow=true;
    this.shadow=new T.InstancedMesh(new T.CircleGeometry(1,18).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({color:0x301b17,transparent:true,depthWrite:false,opacity:.54}),capacity);
    this.shadow.name='Clod shadows';
    for(const mesh of [this.dirt,this.shadow,this.warnings])mesh.frustumCulled=false;
    this.root.add(this.dirt,this.shadow,this.warnings);
    scene.add(this.root);
    this.update();
  }
  private vertex(x:number,z:number){
    this.places.setXYZ(this.at,x,this.m.terrain.heightAt(x,z)+.135,z);
    this.colors.setXYZ(this.at++,this.tint.r,this.tint.g,this.tint.b);
  }

  private outline(c:DirtClod){
    const {x,z}=c.target;
    const left=clamp(c.remaining/(c.tell+c.span),0,1);
    const r=c.radius;
    for(let layer=0;layer<2;layer++){
      const outer=layer?r*.91*left+.08:r;
      const inner=Math.max(0,outer-(layer?.098:.17+.085*(1-left)));
      this.tint.setHex(layer?0xffbd4e:left>.17?0xff351c:0xff780d);
      for(let i=0;i<steps;i++){
        for(let j=i;j<=i+1;j++){
          const a=j*TAU/steps,dx=Math.sin(a),dz=Math.cos(a);
          this.vertex(x+dx*outer,z+dz*outer);
          this.vertex(x+dx*inner,z+dz*inner);
        }
      }
    }
    this.tint.setHex(0xff7d25);
    for(let j=0;j<4;j++){
      const a=j*TAU/4,dx=Math.sin(a),dz=Math.cos(a);
      for(const s of [-1,1]){
        this.vertex(x+dx*.13+dz*.067*s,z+dz*.13-dx*.067*s);
        this.vertex(x+dx*.89+dz*.067*s,z+dz*.89-dx*.067*s);
      }
    }
  }
  update(){
    const {o,dirt,shadow,warnings,m}=this;
    this.at=0;dirt.count=shadow.count=0;
    for(const c of m.hunt!.valley!.clods){
      if(dirt.count>=dirt.instanceMatrix.count)break;
      if(Math.min(c.pos.distanceToSquared(m.player.pos),c.target.distanceToSquared(m.player.pos))>115**2)continue;
      this.outline(c);
      const p=c.progress,air=c.phase==='air',s=c.boss?1.02:.68;
      const k=air?1:smoothstep(.25,.63,p);
      if(!k)continue;
      const {x,y,z}=c.pos,a=c.source.yaw;
      o.position.copy(c.pos);
      o.scale.setScalar(s*k);
      o.rotation.set(air?TAU*1.56*p:0,a,air?p*2.5:0,'YXZ');
      o.updateMatrix();dirt.setMatrixAt(dirt.count++,o.matrix);
      const h=m.terrain.heightAt(x,z);
      o.position.set(x,h+.07,z);
      o.rotation.set(Math.atan2(h-m.terrain.heightAt(x,z+.5),.5),0,Math.atan2(m.terrain.heightAt(x+.5,z)-h,.5));
      o.scale.setScalar(s*k*clamp(1.1-.042*(y-h),.45,1));
      o.updateMatrix();shadow.setMatrixAt(shadow.count++,o.matrix);
    }
    warnings.geometry.setDrawRange(0,this.at/4*6);
    warnings.visible=this.at>0;
    if(this.at)this.places.needsUpdate=this.colors.needsUpdate=true;
    if(dirt.count)dirt.instanceMatrix.needsUpdate=shadow.instanceMatrix.needsUpdate=true;
  }
  dispose(){
    this.root.removeFromParent();
    this.dirt.dispose();this.shadow.dispose();
    this.warnings.geometry.dispose();this.warnings.material.dispose();
    this.dirt.geometry.dispose();this.shadow.geometry.dispose();
    (this.shadow.material as T.Material).dispose();
  }
}
