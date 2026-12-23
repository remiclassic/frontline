// Add one UNORM step per front-facing fragment without depth rejection.
// Saturation at 255 makes this a lower bound in exceptionally deep pixels.
export async function coverage(meshes,masked=false){
 const {T,r,scene,cam}=window.benchContext
 const target=new T.RenderTarget(800,450)
 const brushes=new Map()
 function brush(material){
  if(brushes.has(material))return brushes.get(material)
  const ink=new T.MeshBasicNodeMaterial({color:new T.Color().setRGB(1/255,0,0),transparent:true,
    side:material.side,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,toneMapped:false})
  ink.forceSinglePass=true
  if(masked)ink.maskNode=material.maskNode
  brushes.set(material,ink)
  return ink
 }
 const saved=meshes.map(m=>m.material),bg=scene.background
 scene.background=new T.Color(0)
 meshes.forEach(m=>{m.material=brush(m.material);m.castShadow=false})
 r.setRenderTarget(target)
 r.render(scene,cam)
 r.setRenderTarget(null)
 const pixels=await r.readRenderTargetPixelsAsync(target,0,0,800,450)
 let covered=0,fragments=0,peak=0
 for(let i=0;i<pixels.length;i+=4){
   const value=pixels[i]
   if(value)covered++
   fragments+=value
   peak=Math.max(peak,value)
 }
 meshes.forEach((m,i)=>m.material=saved[i])
 scene.background=bg
 target.dispose();brushes.forEach(m=>m.dispose())
 return {covered,fragments,peak,overdraw:fragments/covered}
}
