import * as T from 'three/webgpu';

// Each column in a formation uses the same two costumes. Match parts by
// hierarchy path (including invisible siblings), never by visibility order.
export class FormationBatch {
 constructor(scene,capacity){
  this.scene=scene;
  this.capacity=capacity;
  this.parts=new Map();
  this.paint=new T.MeshLambertMaterial({vertexColors:true});
 }
 bind(pair){
  const refs=pair.refs=[];
  const visit=(o,path)=>{
   if(o.isMesh){
    let batch=this.parts.get(path);
    if(!batch){
     // The original rigs may be disposed when a drill repeats.
     const geo=o.geometry.clone();
     const mat=o.name==='Ground contact'?o.material.clone():this.paint;
     batch=new T.InstancedMesh(geo,mat,this.capacity);
     batch.frustumCulled=false;
     batch.count=0;
     batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
     this.parts.set(path,batch);
     this.scene.add(batch);
    }
    refs.push({o,batch});
   }
   o.children.forEach((child,i)=>visit(child,path+'/'+i));
  };
  visit(pair.group,'');
 }
 sync(pool){
  for(const mesh of this.parts.values())mesh.count=0;
  for(const pair of pool){
   if(!pair.d.lod.visible||!pair.d.lod.batched)continue;
   if(!pair.refs)this.bind(pair);
   for(const {o,batch} of pair.refs){
    let ancestor=o;
    while(ancestor!==pair.group&&ancestor.visible)ancestor=ancestor.parent;
    if(ancestor===pair.group)batch.setMatrixAt(batch.count++,o.matrixWorld);
   }
  }
  for(const mesh of this.parts.values()){
   mesh.visible=mesh.count>0;
   if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
  }
 }
}
