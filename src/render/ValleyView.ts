import * as T from 'three/webgpu';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import type { Match } from '../sim/Match';
import type { Valley } from '../sim/Valley';
import { beastHead, beastEyes, beastJaw, beastCrown, beastTorso } from './creatures/Beasts';

const {ico,ico1,cyl,cone}=UNIT;
function pine(){
  const g=new GeoAcc().prim(cyl,0,5,0,.7,11,.7,0x623f2b);
  for(let i=0;i<5;i++){
    const w=6.3-i*.83;
    g.prim(cone,0,6.55+i*1.45,0,w,5.5,w,[0x244334,0x285036,0x32603d,0x457448,0x588751][i],0,i*.77);
    for(let j=0;j<5;j++){
      const a=j*1.257+i*2;
      g.prim(ico,Math.sin(a)*w*.31,5+i*1.45,Math.cos(a)*w*.31,w*.42,1.7,w*.5,i<2?0x315738:0x4e7840,.36,a);
    }
  }
  return g;
}
function granite(){
  return new GeoAcc().prim(ico1,0,1.45,0,6.6,7.6,6.5,0x797679,.15,.68,.34)
    .prim(ico,1,1,1,5,5.9,4.3,0x99918a,.2,.35)
    .prim(ico,0,4.1,0,4.4,2.3,4.7,0xd8c7aa,.12,.2,.23);
}
function den(){
  const g=new GeoAcc().prim(ico1,0,1,0,6.6,7,5.9,0x393438)
    .prim(ico1,0,1,0,4,5,6.6,0x180f12);
  for(const s of [-1,1]){
    g.prim(ico1,s*2,1,0,2.8,5.8,6,0x68605a,0,0,s*.25);
    for(let i=0;i<3;i++)g.prim(cone,s*1.45,1.5,i*2.9-2.9,.43,2,.47,0xffc77a,0,0,-s*.27);
  }
  return g.prim(ico,0,3.7,0,5,2.6,6,0x66713f);
}

type Pine=Valley['fallen'][number];
export class ValleyView {
  readonly root=new T.Group();
  private valley:Valley;
  private slots=new Map<Pine,[T.InstancedMesh,number]>();
  private nearPine=pine().build();
  private farPine=new GeoAcc().prim(cyl,0,4,0,.7,9,.7,0x623f2b)
    .prim(cone,0,9,0,6.3,10,6.3,0x315738).build();
  private groves:T.InstancedMesh[]=[];
  private body:T.InstancedMesh;
  private head:T.InstancedMesh;
  private legs:T.InstancedMesh;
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
    const geo=this.nearPine;
    for(const group of chunks.values()){
      const batch=this.batch(geo,group.length);
      this.groves.push(batch);
      group.forEach((tree,i)=>{
        this.slots.set(tree,[batch,i]);
        this.placeTree(tree);
        batch.setColorAt(i,new T.Color().setScalar(.76+.08*tree.yaw));
      });
    }
    const rocks=this.batch(granite().build(),v.rocks.length);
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
    const body=new GeoAcc(),head=new GeoAcc(),jaw=new GeoAcc();
    beastTorso(body,'thornback');beastHead(head,'thornback');beastEyes(head,'thornback');
    beastCrown(head,'thornback');beastJaw(jaw,'thornback');
    head.add(jaw.build(),new T.Matrix4().makeTranslation(0,-.55,-.63),0x603424);
    const count=v.herd.length+4*v.caves.length;
    this.body=this.batch(body.build(),count);
    this.head=this.batch(head.build(),count);
    this.legs=this.batch(new GeoAcc().prim(cyl,0,-1.2,0,.91,2.6,.88,0x4b3028)
      .prim(ico,0,-2.44,-.1,1.1,.9,1.35,0x2f2424).build(),4*count);
    for(const mesh of [this.body,this.head,this.legs,this.caves])mesh.frustumCulled=false;
    this.shield.scale.set(2.9,3.2,5.45);
    this.root.add(this.shield);
    scene.add(this.root);
    this.update();
  }
  private placeTree(t:Pine){
    const [mesh,i]=this.slots.get(t)!,o=this.tmp;
    o.position.copy(t.pos);o.scale.setScalar(t.size);
    o.rotation.set(-(Math.max(0,t.fall)**2)*1.57,t.yaw,0,'YXZ');
    o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.instanceMatrix.needsUpdate=true;
    if(t.fall===1)this.slots.delete(t);
  }
  update(){
    const {m,valley:v,tmp:o}=this,b=m.hunt!,time=m.time;
    for(const batch of this.groves){
      if(!batch.boundingSphere)batch.computeBoundingSphere();
      const range=batch.boundingSphere!.center.distanceTo(m.player.pos);
      batch.geometry=range<140?this.nearPine:this.farPine;
      batch.visible=range<330;
    }
    this.shield.visible=b.deflecting;
    this.shield.position.copy(b.pos).y+=2.9;
    this.shield.rotation.y=b.yaw;
    this.shield.material.opacity=.2+.075*Math.sin(time*6);
    for(const tree of v.fallen)if(this.slots.has(tree))this.placeTree(tree);
    v.caves.forEach((a,i)=>this.caves.setMatrixAt(i,new T.Matrix4().makeScale(1,a.hp?1:.26,1).setPosition(a.pos)));
    let n=0;
    const local=new T.Matrix4(),tint=new T.Color();
    for(const a of v.herd){
      if(!a.hp||a.cave||a.pos.distanceToSquared(m.player.pos)>115**2)continue;
      const scale=a.leader?.66:.27,run=a.speed>0,cycle=time*(run?11:2)+n;
      o.position.copy(a.pos);o.position.y+=scale*(3+(run?.17:.045)*Math.sin(cycle));
      o.rotation.set(0,a.yaw,0);o.scale.setScalar(scale);o.updateMatrix();
      tint.setHex(a.leader?0xffa053:0xffffff);
      this.body.setColorAt(n,tint);this.head.setColorAt(n,tint);
      this.body.setMatrixAt(n,o.matrix);
      local.makeRotationX(run?0:-.48+.18*Math.sin(cycle)).setPosition(0,run?.5:-.3,-2.52);
      this.head.setMatrixAt(n,local.premultiply(o.matrix));
      for(let i=0;i<4;i++){
        const stride=run?.48*Math.sin(cycle)*(i===0||i===3?1:-1):0;
        local.makeRotationX(stride).setPosition(i%2?1:-1,-.18,i<2?-1.45:1.65);
        this.legs.setMatrixAt(n*4+i,local.premultiply(o.matrix));
      }
      n++;
    }
    this.body.count=this.head.count=n;this.legs.count=4*n;
    for(const mesh of [this.body,this.head,this.legs,this.caves]){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  dispose(){
    this.root.removeFromParent();
    const geos=new Set<T.BufferGeometry>([this.nearPine,this.farPine]);
    for(const mesh of this.root.children){
      if(mesh instanceof T.InstancedMesh)mesh.dispose();
      if(mesh instanceof T.Mesh)geos.add(mesh.geometry);
    }
    geos.forEach(g=>g.dispose());
    this.shield.material.dispose();
  }
}
