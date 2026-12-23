import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync,readFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/warcamp-trees/'
const b=await chromium.launch({channel:'chrome'})
try{
{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 let errors=0
 p.on('pageerror',e=>{if(errors++<4)console.log(e.message.slice(0,480))})
 p.on('console',e=>{if(e.type()==='error'&&errors++<4)console.log(e.text().slice(0,380))})
 const params='&webgl&notouch&quality=high'
 await p.goto('http://127.0.0.1:5796/play.html?camp&debug&nowarm'+params,{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__game?.bootMs,null,{timeout:120000})
 const stats=await p.evaluate(async()=>{
  const {gr,world,camp}=window.__game
  await gr.renderer.setAnimationLoop(null)
  camp.walker.skip();camp.close()
  const groups=world.veg.groups.filter(g=>g.meshes.length===5)
  function fingerprint(values){
   let h=2166136261
   for(const x of values)h=Math.imul(h^x,16777619)
   return h>>>0
  }
  const bounds=world.col.all.flatMap(c=>[c.kind,c.x,c.z,c.hx,c.hz,c.c,c.s,c.r,c.y0,c.y1,c.mat])
  return {colliders:world.col.all.length,geometry:fingerprint(new Uint8Array(new Float64Array(bounds).buffer)),blocked:fingerprint(world.nav.blocked),cost:fingerprint(new Uint8Array(world.nav.cost.buffer)),backend:gr.renderer.backend.constructor.name,trees:groups.map(g=>[g.meshes[0].userData.veg,g.n,Array.from(g.xz)])}
 })


 console.log('Booted')
 const audit=await p.evaluate(async()=>{
  const {world,col,terrain,camp}=window.__game
  const {CAMP_MAP}=await import('/src/warcamp/Settlement')
  const trees={},roads=[]
  for(const g of world.veg.groups.filter(g=>g.meshes.length===5)){
   const m=g.meshes[0],id=m.userData.veg
   if(['broad','birch','lilac'].includes(id)&&m.userData.botanical!==id)throw Error('Legacy '+id)
   const label=m.userData.botanical||m.userData.autumnMaple&&'Autumn Maple'||m.userData.ironwood&&'Ironwood'||m.userData.pinkWisteria&&'Wisteria'||id
   trees[label]=(trees[label]||0)+g.n
  }
  for(const road of CAMP_MAP.roads){
   let points=0,prior=0,added=0,center=0
   for(let j=1;j<road.length;j++){
    const [x,z]=road[j-1],[a,b]=road[j],len=Math.hypot(a-x,b-z)
    if(!len)continue
    for(let i=0;i<len*4;i++)for(const shift of [-1,0,1]){
     const u=x+(a-x)*i/(4*len)+(z-b)*shift/len,v=z+(b-z)*i/(4*len)+(a-x)*shift/len
     if(Math.max(Math.abs(u),Math.abs(v))>145)continue
     const q={x:u,z:v},h=terrain.heightAt(u,v),y=Math.max(h,col.groundTop(u,v,h))
     points++
     if(col.resolveCircle(q,.34,y,1.76,.4)){prior++;continue}
     if(col.mapleBlocked(q,y)){added++;if(!shift)center++}
    }
   }
   roads.push({points,prior,added,center})
  }
  return {trees,roads,cells:col.mapleGrid.size}
 })
 console.log(audit)
 writeFileSync(dir+'audit.json',JSON.stringify(audit,null,2))
 const probes=JSON.parse(readFileSync('docs/maple-night/probes.json'))
 const mask=await p.evaluate(rows=>{
  const {world,col}=window.__game
  const transforms=world.veg.groups.filter(g=>g.meshes[0].userData.veg==='maple').flatMap(g=>Array.from({length:g.n},(_,i)=>Array.from(g.mats.slice(i*16,i*16+16))))
  if(JSON.stringify(rows.map(t=>t.mat))!==JSON.stringify(transforms))throw Error('Tree transforms changed')
  return rows.map(t=>t.paths.flat().filter(p=>p[1]>=-.32).map(([x,y,z])=>Number(!col.mapleBlocked({x,z},y))).join(''))
 },probes)
 writeFileSync(dir+'mask.json',JSON.stringify(mask))
 const {out:strides,blocked,shifted}=await p.evaluate(()=>{
  const {world,terrain,col,camp}=window.__game
  const w=camp.walker,out=[],blocked=[],shifted=[]
  for(const g of world.veg.groups.filter(g=>g.meshes[0].userData.veg==='maple')){
   for(let i=0;i<g.n;i++){
    const x=g.mats[16*i+12],z=g.mats[16*i+14],paths=[]
    out.push(paths)
    if(Math.max(Math.abs(x),Math.abs(z))>149)continue
    for(let j=0;j<32;j++){
     const a=j*Math.PI/16,dx=Math.cos(a),dz=Math.sin(a),start={x:x+4*dx,z:z+4*dz}
     if(Math.max(Math.abs(start.x),Math.abs(start.z))>145)continue
     const h=terrain.heightAt(start.x,start.z)
     if(h<-.32||col.resolveCircle(start,.34,h,1.76,.4))continue
     if(col.mapleBlocked(start,Math.max(h,col.groundTop(start.x,start.z,h)))){
      blocked.push([out.length-1,j])
      let found=false
      for(let dist=4.25;dist<=9;dist+=.25){
       start.x=x+dist*dx;start.z=z+dist*dz
       const height=terrain.heightAt(start.x,start.z)
       if(Math.max(Math.abs(start.x),Math.abs(start.z))>145||height<-.32||col.resolveCircle(start,.34,height,1.76,.4)||col.mapleBlocked(start,Math.max(height,col.groundTop(start.x,start.z,height))))continue
       found=true;shifted.push([out.length-1,j,dist]);break
      }
      if(!found)continue
     }
     w.teleport(start.x,start.z,0)
     const path=[]
     for(let k=0;k<Math.ceil(Math.hypot(start.x-x,start.z-z)*60/4.6)+1;k++){
      w.advance(1/60,-dx*4.6/60,-dz*4.6/60)
      path.push([w.x,w.y,w.z])
     }
     paths.push(path)
    }
   }
  }
  return {out,blocked,shifted}
 })
 writeFileSync(dir+"starts.json",JSON.stringify({blocked,shifted}))
 writeFileSync(dir+'strides.json',JSON.stringify(strides))
 console.log(strides.filter(a=>a.length).length,strides.flat().length)
 for(const [name,x,z,a,d,h,aim] of [
  ['gate',-45.6,48,-.18,21,9,5],['road',-45.6,48,1.82,12,1.62,.33],
  ['grove',-92.3,-16.7,1.45,32,16,6],['garden',12.74,15.47,-1.54,10,5,3],['birch',...stats.trees.filter(g=>g[0]==='birch').flatMap(g=>g[2]).slice(0,2),.27,16,7,5]
 ]){
  for(const hour of [12,23]){
   const data=await p.evaluate(async([x,z,a,d,h,aim,hour])=>{
    const {camp,world,gr,terrain}=window.__game,c=gr.camera
    camp.alpine.set(hour,'clear')
    c.fov=h<2?65:46;c.position.set(x+d*Math.sin(a),terrain.heightAt(x,z)+h,z+d*Math.cos(a))
    c.lookAt(x,terrain.heightAt(x,z)+aim,z);c.updateProjectionMatrix();c.updateMatrixWorld()
    for(let i=0;i<3;i++){
     world.veg.update(.5,c.position,true);gr.render()
     if(i===2)return gr.renderer.domElement.toDataURL('image/webp',.95).split(',')[1]
     await new Promise(ok=>setTimeout(ok,120))
    }
   },[x,z,a,d,h,aim,hour])
   writeFileSync(dir+name+hour+'.webp',Buffer.from(data,'base64'))
  }
 }
 if(errors)throw Error(errors+' console issues')
} }finally{await b.close()}
