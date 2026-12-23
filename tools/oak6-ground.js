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
  if(i%8)continue
  const y=.14+h
  for(let j=0;j<5;j++){
   const b=j*1.257
   piece(bud,i%3?0xffedd4:0xfffdfa,x+.09*Math.cos(b),y+.052*Math.sin(b),z+.07*Math.sin(b),.084,.036,.062,.54,b,.25)
  }
  piece(bud,0xffb636,x,y+.042,z+.04,.047,.04,.052,0,0,0)
 }
 for(let i=0;i<7*importance;i++){
  const x=-1.65-.52*rand(),z=.75+rand()*.55
  for(let j=0;j<11;j++)piece(bud,j%2?0x9954d6:0xc68bff,x+j*.017,.34+j*.071+rand()*.06,z+.08*Math.sin(j*2),.086-.004*j,.08,.078,0,j,0)
 }
 const cap=new T.SphereGeometry(1,8,4,0,Math.PI*2,0,Math.PI/2)
 for(let i=0;i<9*importance;i++){
  const a=i*2.4,x=2.2*Math.cos(a),z=2.2*Math.sin(a)
  for(let j=0;j<5;j++){
   const b=a+j*1.21
   for(let k=1;k<7;k++){
    const d=.115*k,y=.16+.13*k-.014*k*k
    for(const sign of [-1,1])piece(bud,biome==='forest'?0x447839:0x81ab3d,x+d*Math.cos(b),y,z+d*Math.sin(b),.16-.012*k,.022,.05,-.2,-b+sign*.77,.26)
   }
  }
  if(i%3===0)for(let j=0;j<3;j++){
   const u=x+.22*j,v=z+.38,h=.36-.045*j
   piece(bud,0xefe0b2,u,h-.11,v,.048,.15,.048,0,0,.08)
   piece(cap,0xbf5121,u,h,v,.155,.112,.155,0,0,-.18)
  }
  for(let j=0;j<6;j++)piece(bud,j%2?0xd2932f:0x9d5124,x+rand()-.5,.036,z+.94*rand(),.15,.026,.074,.03,rand()*6,.08)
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
