import * as T from 'three/webgpu';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import {fieldLevels} from '../world/FieldTrees';
import {sculptedFields} from '../world/BotanicalProfiles';
import {botanicalMaterial} from '../world/BotanicalMaterial';
import { treeLevels } from '../world/TreeLevels';
import { treeMat } from './Look';
import type { Match } from '../sim/Match';
import type { Valley } from '../sim/Valley';
import { clamp, smoothstep, TAU } from '../core/math';
import { ValleyHerdView } from './ValleyHerdView';

const {ico,ico1,cyl,cone}=UNIT;
// Keep the original 15 m falling length and the pivot at the foot of the
// trunk. The simulation still supplies the height of each individual.
function valleyPines(species:'fir'|'pine',seed:number) {
  return (sculptedFields?fieldLevels(species,seed,false,false,true):treeLevels(species,false,seed)).map(g=>{
    const spread=species==='fir'?1.48:1.32;
    return g.scale(spread,15/g.boundingBox!.max.y,spread);
  });
}
function granite(){
  const g=new GeoAcc().prim(ico1,0,1.45,0,6.6,7.6,6.5,0x4c5364,.15,.68,.34)
    .prim(ico,1,1,1,5,5.9,4.3,0x727a86,.2,.35)
    .prim(ico,0,4.06,0,4.6,2.3,4.7,0x8c8d92,.12,.2,.23);
  // Turquoise mineral seams cross each face, visible below the canopy.
  const teal=new T.Color(.018,.98,1.21),ice=new T.Color(.23,1.55,1.78);
  for(let i=0;i<5;i++){
    const a=i*TAU/5,x=Math.sin(a),z=Math.cos(a);
    g.prim(ico,x*3,.66,z*3,2.5,2.3,1.65,0x505564,.23,a,.2);
    g.prim(ico,x*2.98,2.39,z*2.98,.93,2.4,1.08,teal,-.37,a,.21);
    g.prim(ico,x*2.42,3.6,z*2.42,.67,1.93,.96,ice,-.65,a,-.27);
    g.prim(ico,x*1.05,4.82,z*1.05,.88,1.89,.98,teal,.52,a,.2);
  }
  return g.prim(ico1,0,5,0,1.46,2.22,1.3,ice,0,0,.1);
}

function den(){
  const g=new GeoAcc().prim(ico1,0,.78,0,6.3,6.9,5.86,0x393438)
    .prim(ico1,0,1.12,0,4.35,4.78,6.6,0x180f12);
  for(const s of [-1,1]){
    g.prim(ico1,s*2.27,.75,0,2.8,5.8,6,0x68605a,0,0,s*.25);
    for(const z of [-1,1]){
      g.prim(ico,s*2.25,1,z*2.12,1.94,3.82,2.3,0x665549,.25*z,.14,s*.09);
      g.prim(cone,s*1.69,1.15,z*2.77,.58,2.48,.67,0xffc77a,0,0,-s*.21);
      g.prim(ico,s*2.08,2.74,z*1.75,2.45,1.28,2.2,0x66713f,0,0,s*.12);
    }
  }
  return g;
}

// Twin pairs of eyes and broken amber arches signal an active burrow.
function denFire(){
  const g=new GeoAcc();
  for(const z of [-1,1]){
    // The rear of a den must read as an entrance on the return journey too.
    g.prim(ico1,0,1.04,z*3.07,3.08,3.72,.55,0x140c10);
    for(const s of [-1,1]){
      g.prim(ico,.42*s,1.37,z*3.4,.54,.17,.14,0xffd669,0,0,s*.32);
      g.prim(ico,.66+.24*s,.75,z*3.4,.29,.12,.15,0xff6e23,0,0,s*.12);
      for(let i=0;i<4;i++){
        const a=.44*i;
        g.prim(ico,s*1.39*Math.cos(a),1.38+1.54*Math.sin(a),z*3.18,
          .23,.73,.35,0xff831d,0,0,s*a);
      }
    }
  }
  return g;
}

type Pine=Valley['fallen'][number];
export class ValleyView {
  readonly root=new T.Group();
  private valley:Valley;
  private slots=new Map<Pine,[T.InstancedMesh,number]>();
  private pines=Array.from({length:6},(_,i)=>valleyPines(i%2?'pine':'fir',i%2?31+i:17+i));
  private groves:{batch:T.InstancedMesh; levels:T.BufferGeometry[]}[]=[];
  private herd:ValleyHerdView;
  private embers:T.InstancedMesh;
  private rubble:T.InstancedMesh;
  private glow=new T.MeshBasicMaterial({vertexColors:true});
  private tint=new T.Color();
  private caves:T.InstancedMesh;
  private shield=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.MeshBasicMaterial({
    color:0xffba35,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending,
  }));
  private tmp=new T.Object3D();
  private batch(g:T.BufferGeometry,n:number){
    const batch=new T.InstancedMesh(g,sharedMat,n);
    batch.receiveShadow=true;
    this.root.add(batch);
    return batch;
  }
  constructor(scene:T.Scene,private m:Match){
    const v=this.valley=m.hunt!.valley!;
    const chunks=new Map<number,Pine[]>();
    for(const tree of v.trees.values()){
      const k=Math.floor(tree.pos.x/80)*20+Math.floor(tree.pos.z/80);
      if(!chunks.has(k))chunks.set(k,[]);
      chunks.get(k)!.push(tree);
    }
    for(const [key,group] of chunks){
      const levels=this.pines[((key+Math.floor(key/20))%6+6)%6];
      const batch=this.batch(levels[0],group.length);
      batch.material=sculptedFields?botanicalMaterial('pine'):treeMat;
      this.groves.push({batch,levels});
      group.forEach((tree,i)=>{
        this.slots.set(tree,[batch,i]);
        this.placeTree(tree);
        batch.setColorAt(i,new T.Color().setScalar(.76+.08*tree.yaw));
      });
    }
    const rocks=this.batch(granite().build(),v.rocks.length);
    rocks.name='Turquoise boulders';
    v.rocks.forEach((p,i)=>rocks.setMatrixAt(i,new T.Matrix4().makeRotationY(i).setPosition(p)));
    const bog=new GeoAcc();
    for(const p of v.bogs){
      // Drape the mud over the terrain, including the sloping banks.
      const at=(r:number,a:number)=>{
        const x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a);
        return new T.Vector3(x,m.terrain.heightAt(x,z)+.11,z);
      };
      for(let i=0;i<64;i++){
        const a=i*Math.PI/32,b=(i+1)*Math.PI/32;
        for(let r=0;r<14;r++){
          const color=new T.Color(r>11?0x77703b:r>9?0x5d6033:(i+r)%7?0x394e3b:0x435840);
          const l=at(r,a),h=at(r+1,a),u=at(r+1,b),w=at(r,b);
          for(const q of [l,h,u,l,u,w]){
            bog.pos.push(q.x,q.y,q.z);bog.nor.push(0,1,0);bog.col.push(color.r,color.g,color.b);
          }
        }
        const q=at(12+Math.sin(i*17)*1.6,a);
        bog.prim(cyl,q.x,q.y+.5,q.z,.09,1.4,.09,0x8c9742,0,a,.12);
        bog.prim(cyl,q.x,q.y+1.2,q.z,.16,.5,.16,0x934f29);
      }
    }
    this.root.add(new T.Mesh(bog.build(),sharedMat));
    this.caves=this.batch(den().build(),v.caves.length);
    this.caves.name='Burrows';
    this.embers=this.batch(denFire().build(),v.caves.length);
    this.embers.material=this.glow;this.embers.name='Burrow lights';
    this.rubble=this.batch(new GeoAcc().prim(ico1,0,0,0,1,1,1,0x877362).build(),8*v.caves.length);
    this.rubble.name='Burrow keystones';
    for(const mesh of [this.caves,this.embers,this.rubble])mesh.frustumCulled=false;
    this.herd=new ValleyHerdView(this.root,m);
    this.shield.scale.set(2.9,3.2,5.45);
    this.root.add(this.shield);
    scene.add(this.root);
    this.update();
  }
  private placeTree(t:Pine){
    const [mesh,i]=this.slots.get(t)!,o=this.tmp;
    o.position.copy(t.pos);o.scale.set(t.size,t.height,t.size);
    let pitch=-(Math.max(0,t.fall)**2)*Math.PI*.5;
    // Keep the sweeping crown for the impact, then let branches fold
    // flat against the slope. Upright foliage used to engulf the camera.
    if(t.fall>.79){
      const k=smoothstep(.79,1,t.fall),reach=8*t.height;
      const y=this.m.terrain.heightAt(t.pos.x-Math.sin(t.yaw)*reach,t.pos.z-Math.cos(t.yaw)*reach);
      pitch+=Math.atan2(y-t.pos.y,reach)*k;
      o.scale.z*=1-.88*k;
      o.scale.x*=1-.24*k;
      o.position.y+=.15*k;
    }
    o.rotation.set(pitch,t.yaw,0,'YXZ');
    o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.instanceMatrix.needsUpdate=true;
    if(t.fall===1)this.slots.delete(t);
  }
  private dens(){
    const {tmp:o,tint,m}=this;
    this.embers.count=0;
    for(const [i,a] of this.valley.caves.entries()){
      const age=a.hp?0:m.time-a.diedAt;
      const hurt=1-smoothstep(.02,.25,m.time-a.hurtAt);
      const collapse=smoothstep(.05,.81,age);
      const cracking=(1-a.hp/a.maxHp)*.25;
      const flash=a.phase==='windup'?1.2+.84*Math.sin(35*a.progress):0;
      o.rotation.set(.014*hurt,0,.06*hurt);
      o.position.copy(a.pos);
      o.scale.set(1,1-.7*collapse,1);o.updateMatrix();
      this.caves.setMatrixAt(i,o.matrix);
      this.caves.setColorAt(i,tint.setScalar(1+hurt*1.5-.4*collapse));
      if(a.hp){
        this.embers.setMatrixAt(this.embers.count,o.matrix);
        this.embers.setColorAt(this.embers.count++,tint.setScalar(.77+flash+.18*Math.sin(m.time*5+i)));
      }
      // The roof breaks from the middle. Each block tumbles to its own
      // landing height and remains there to mark a permanently sealed cave.
      for(let j=0;j<8;j++){
        const s=j%2?1:-1,z=j<4?1:-1,outer=j%4>=2;
        const t=clamp((age-(outer?.16:.035)-j*.014)/.68,0,1);
        const fall=t*t;
        const x=a.pos.x+s*((outer?1.63:.6)+.48*fall);
        const depth=a.pos.z+z*(1.45+1.15*fall);
        const base=m.terrain.heightAt(x,depth);
        const start=a.pos.y+(outer?3.31:3.91)-cracking;
        const end=base+(outer?.45:.83);
        o.position.set(x,start+(end-start)*fall,depth);
        o.rotation.set(z*(.18+fall*.64),.12+s*fall*.89,-s*(.26+fall*1.08));
        o.scale.set(2.65,2.23,3.78);o.updateMatrix();
        this.rubble.setMatrixAt(i*8+j,o.matrix);
        this.rubble.setColorAt(i*8+j,tint.setScalar(.78+.045*j+hurt*1.5));
      }
    }
    for(const mesh of [this.caves,this.embers,this.rubble]){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  update(){
    const {m,valley:v}=this,b=m.hunt!,time=m.time;
    for(const {batch,levels} of this.groves){
      if(!batch.boundingSphere)batch.computeBoundingSphere();
      const range=batch.boundingSphere!.center.distanceTo(m.player.pos);
      const band=range<34?0:range<75?1:range<140?2:range<238?3:4;
      batch.geometry=levels[band];
      if(sculptedFields)batch.material=band<2?botanicalMaterial('pine',band):treeMat;
      batch.visible=range<330;
    }
    this.shield.visible=b.deflecting;
    this.shield.position.copy(b.pos).y+=2.9;
    this.shield.rotation.y=b.yaw;
    this.shield.material.opacity=.125+.048*Math.sin(time*6);
    for(const tree of v.fallen)if(this.slots.has(tree))this.placeTree(tree);
    this.dens();
    this.herd.update();
  }
  dispose(){
    this.root.removeFromParent();
    const geos=new Set<T.BufferGeometry>(this.pines.flat());
    for(const mesh of this.root.children){
      if(mesh instanceof T.InstancedMesh)mesh.dispose();
      if(mesh instanceof T.Mesh)geos.add(mesh.geometry);
    }
    geos.forEach(g=>g.dispose());
    this.herd.dispose();
    this.glow.dispose();
    this.shield.material.dispose();
  }
}
