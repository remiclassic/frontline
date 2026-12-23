import {launch,enter} from '../forest-v2/browser.mjs'
import {writeFileSync} from 'node:fs'
const b=await launch()
try{
 const page=await enter(b,'V3','webgl&notouch&quality=high&stone=C',1320,888)
 await page.evaluate(async()=>{
  const {camp,gr,terrain}=__game
  const {site,study}=await import('/src/world/WestWood.ts')
  const {outcrop}=await import('/src/world/Outcrop.ts')
  const [,d,r,,k]=study.find(v=>v[0]==='tor')
  const [x,z]=site(d,r)
  const meshes=[]
  gr.scene.traverse(m=>{if(m.userData.veg?.startsWith('study/tor'))meshes.push(m)})
  if(meshes.length!==2)throw Error('Missing boulder LODs')
  const pairs=meshes.map(m=>[m.geometry,outcrop('tor','V4',m.userData.vegLevel>0)])
  window.compare=async(view,version)=>{
   meshes.forEach((m,i)=>m.geometry=pairs[i][version])
   if(view==='clearing'){
    camp.alpine.set(19.23,'clear')
    pose(-79.29,-9.11,1.54,.14,1.76,65)
   }else{
    camp.alpine.set(view==='detail'?16.2:19.23,'clear')
    const X=x+Math.sin(1.09)*3.7*k,Z=z+Math.cos(1.09)*3.7*k
    pose(X,Z,1.09,(.5-1.09)/3.7,terrain.heightAt(x,z)-terrain.heightAt(X,Z)+1.09*k,33)
   }
   await settle();frame()
   return [gr.camera.matrixWorld.toArray(),meshes.map(m=>[m.count,m.geometry.index.count/3]),gr.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]]
  }
 })
 for(const view of ['detail','dusk','clearing']){
  let camera
  for(const v of [0,1]){
   const [matrix,stats,data]=await page.evaluate(([a,b])=>compare(a,b),[view,v])
   if(v&&camera!==JSON.stringify(matrix))throw Error('Camera moved')
   camera=JSON.stringify(matrix)
   if(data.length<20000)throw Error("Empty capture")
   console.log(view,v,stats)
   writeFileSync('output/forest-v4/'+view+'-V'+(3+v)+'.jpg',Buffer.from(data,'base64'))
  }
 }
}finally{await b.close()}
