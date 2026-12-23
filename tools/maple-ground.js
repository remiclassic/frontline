// Optional landmark patch. Call once per selected site and retain the returned group.
export function dressOak(T,scene,{seed=122,biome='camp',importance=1}={}){
 const patch=new T.Group()
 let s=seed
 const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 const batches=new Map(),pose=new T.Object3D()
 function piece(geo,col,x,y,z,w,h,d,rx,ry,rz){
  pose.scale.set(w,h,d);pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz);pose.updateMatrix()
  if(!batches.has(geo))batches.set(geo,[])
  batches.get(geo).push([pose.matrix.clone(),new T.Color(col)])
 }
 const stone=new T.DodecahedronGeometry(1),blade=new T.ConeGeometry(1,1,4),bud=new T.IcosahedronGeometry(1)
 const earth=new T.CylinderGeometry(3.02,3.22,.28,23)
 piece(earth,0x595234,0,-.09,0,1,1,1,0,0,0)
 for(let i=0;i<29;i++){
  const a=6.28*i/29,r=2.59+.43*rand(),x=r*Math.cos(a),z=r*Math.sin(a)
  const h=.14+rand()*(x<-.8?.69:.3)
  piece(stone,[0x74605c,0x948475,0x89746c,0x504952][i%4],x,h*.36,z,.32+rand()*.29,h,.41,rand()*.43,a,rand()*.42)
 }
 for(let i=0;i<210*importance;i++){
  const a=rand()*6.28,r=1.3+rand()*1.42,x=r*Math.cos(a),z=r*Math.sin(a)
  piece(stone,i%2?0x68802b:0x465b28,x,.1,z,.29,.06+rand()*.11,.25,0,a,0)
  const h=rand()*.34+.15
  piece(blade,i%3?0x80a72b:0xbed13e,x,.15+h*.4,z,.055,h,.07,.54*rand(),a,.71*rand())
 }
 // Creased five-lobed leaves over the moss and around the edge of the rocks.
 const rim=[[0,1],[.18,.41],[.62,.69],[.5,.2],[.89,.17],[.39,-.25],[.49,-.43],[0,-.32],[-.43,-.48],[-.4,-.23],[-.87,.16],[-.47,.22],[-.64,.72],[-.17,.42]]
 const pts=[]
 rim.forEach(([x,z],i)=>{
  const [u,v]=rim[(i+1)%rim.length]
  pts.push(0,.18,0,x,0,z,u,0,v)
 })
 const leaf=new T.BufferGeometry()
 leaf.setAttribute('position',new T.Float32BufferAttribute(pts,3));leaf.computeVertexNormals()
 for(let i=0;i<124;i++){
  const a=rand()*6.28,r=i<93?.85+1.64*rand():3.14+rand()*.67
  const size=.12+.23*rand()
  piece(leaf,[0xfa5510,0xec2811,0xffb119,0xb6330c,0xff8115][i%5],r*Math.cos(a),i<93?.22+.08*rand():.015,r*Math.sin(a),size,size,size,.25*rand(),rand()*6,.13*rand())
 }
 const mat=new T.MeshStandardMaterial({roughness:1,flatShading:true})
 for(const [geo,items] of batches){
  const m=new T.InstancedMesh(geo,mat,items.length)
  items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
  m.receiveShadow=true;patch.add(m)
 }
 scene.add(patch)
 return patch
}
