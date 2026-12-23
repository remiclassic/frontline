async function contactCheck(){
 const {Ray,Box3,Vector3}=await import('/node_modules/three/build/three.webgpu.js')
 const ray=new Ray(),hit=new Vector3(),box=new Box3()
 function crosses(a,b){
  for(let i=0;i<3;i++){
   ray.origin.copy(a[i]);ray.direction.subVectors(a[(i+1)%3],a[i])
   const len=ray.direction.lengthSq()
   if(len>1e-14&&ray.intersectTriangle(...b,false,hit)&&ray.origin.distanceToSquared(hit)<=len)return true
  }
  return false
 }
 function triangles(mesh,region){
  const g=mesh.geometry,index=g.index,verts=[],result=[]
  function v(i){
   if(index)i=index.getX(i)
   return verts[i]??=mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)
  }
  for(let i=0,n=index?.count??g.attributes.position.count;i<n;i+=3){
   const t=[v(i),v(i+1),v(i+2)]
   if(box.setFromPoints(t).intersectsBox(region))result.push([box.clone(),t])
  }
  return result
 }
 return function check(root,weapon){
  if(!weapon?.visible||!weapon.parent)return []
  const bounds=new Box3().setFromObject(weapon),hits=[]
  root.traverseVisible(m=>{
   if(!m.isMesh||!m.layers.mask)return
   const b=new Box3().setFromObject(m,true)
   if(!b.intersectsBox(bounds))return
   const ww=triangles(weapon,b)
   if(!ww.length)return
   for(const [bb,t] of triangles(m,bounds)){
    if(ww.some(([wb,u])=>bb.intersectsBox(wb)&&(crosses(t,u)||crosses(u,t)))){
     hits.push(m.name||'unnamed');break
    }
   }
  })
  return hits
 }
}
