// Review scenery only. Does not enter the atlas, gameplay batches or benchmark.
export function dressOak(T,scene){
 let s=122
 const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 const mats=new Map()
 function piece(geo,col,x,y,z,w,h,d,rx,ry,rz){
  if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col,roughness:1,flatShading:true}))
  const m=new T.Mesh(geo,mats.get(col))
  m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.set(rx,ry,rz)
  m.castShadow=m.receiveShadow=true;scene.add(m)
 }
 const stone=new T.DodecahedronGeometry(1),blade=new T.ConeGeometry(1,1,4),bud=new T.IcosahedronGeometry(1)
 const earth=new T.CylinderGeometry(3.02,3.22,.28,23)
 piece(earth,0x595234,0,-.09,0,1,1,1,0,0,0)
 for(let i=0;i<29;i++){
  const a=6.28*i/29,r=2.59+.43*rand(),x=r*Math.cos(a),z=r*Math.sin(a)
  const h=.14+rand()*(x<-.8?.69:.3)
  piece(stone,[0x74605c,0x948475,0x89746c,0x504952][i%4],x,h*.36,z,.32+rand()*.29,h,.41,rand()*.43,a,rand()*.42)
 }
 for(let i=0;i<260;i++){
  const a=rand()*6.28,r=1.3+rand()*1.42,x=r*Math.cos(a),z=r*Math.sin(a)
  piece(stone,i%2?0x68802b:0x465b28,x,.1,z,.29,.06+rand()*.11,.25,0,a,0)
  const h=rand()*.34+.15
  piece(blade,i%3?0x80a72b:0xbed13e,x,.15+h*.4,z,.055,h,.07,.54*rand(),a,.71*rand())
  if(i%8)continue
  const y=.14+h
  for(let j=0;j<5;j++){
   const b=j*1.257
   piece(bud,i%3?0xffedd4:0xff91ad,x+.09*Math.cos(b),y+.052*Math.sin(b),z+.07*Math.sin(b),.084,.036,.062,.54,b,.25)
  }
  piece(bud,0xffb636,x,y+.042,z+.04,.047,.04,.052,0,0,0)
 }
 for(let i=0;i<7;i++){
  const x=-1.65-.52*rand(),z=.75+rand()*.55
  for(let j=0;j<11;j++)piece(bud,j%2?0x9954d6:0xc68bff,x+j*.017,.34+j*.071+rand()*.06,z+.08*Math.sin(j*2),.086-.004*j,.08,.078,0,j,0)
 }
}
