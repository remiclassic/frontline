// Side-on orthographic masks, constant scale and azimuth. Exclude trunk pixels.
import {uv} from 'three/tsl'
const {T,r,scene,crownpine,crownpineMaterial}=window.benchContext
const camera=new T.OrthographicCamera(-6,6,6,-6,.1,60)
const target=new T.RenderTarget(600,600)
const rows=[]
scene.background=new T.Color(0)
for(const v4 of [false,true]){
 const material=new T.MeshBasicNodeMaterial({color:0xffffff})
 material.maskNode=crownpineMaterial(0,v4).maskNode.and(uv().x.greaterThan(1.5))
 for(const level of [0,1,2]){
  const counts=[],interior=[],bounds=[]
  const geo=crownpine(level,{v4,seed:66})
  scene.clear();scene.add(new T.Mesh(geo,material))
  for(let j=0;j<8;j++){
   const a=Math.PI*j/8
   camera.position.set(20*Math.sin(a),5.6,20*Math.cos(a))
   camera.lookAt(0,5.6,0)
   r.setRenderTarget(target);r.render(scene,camera);r.setRenderTarget(null)
   const pixels=await r.readRenderTargetPixelsAsync(target,0,0,600,600)
   let sum=0,inside=0,envelope=0
   for(let y=0;y<600;y++){
    let left=600,right=-1
    for(let x=0;x<600;x++)if(pixels[4*(y*600+x)]>128){
      sum++;if(x>=262&&x<338)inside++
      left=Math.min(left,x);right=x
    }
    envelope+=Math.max(0,right-left+1)
   }
   counts.push(sum);interior.push(inside);bounds.push(envelope)
  }
  const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
  rows.push({version:v4?4:3,level,counts,mean:avg(counts),centralStrip:avg(interior),fill:avg(counts)/avg(bounds)})
  geo.dispose()
 }
 material.dispose()
}
target.dispose()
window.results={rows}
