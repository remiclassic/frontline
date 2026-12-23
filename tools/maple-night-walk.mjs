import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/maple-night/'
const b=await chromium.launch({channel:'chrome'})
try{
{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 let errors=0
 p.on('pageerror',e=>{if(errors++<4)console.log(e.message.slice(0,480))})
 p.on('console',e=>{if(e.type()==='error'&&errors++<4)console.log(e.text().slice(0,380))})
 const params='&webgl&notouch&quality=high'
 await p.goto('http://127.0.0.1:5793/play.html?camp&debug&nowarm'+params,{waitUntil:'commit'})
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


 const strides=await p.evaluate(()=>{
  const {world,terrain,col,camp}=window.__game
  const w=camp.walker,out=[]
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
     w.teleport(start.x,start.z,0)
     const path=[]
     for(let k=0;k<54;k++){
      w.advance(1/60,-dx*4.6/60,-dz*4.6/60)
      path.push([w.x,w.y,w.z])
     }
     paths.push(path)
    }
   }
  }
  return out
 })
 writeFileSync(dir+'strides.json',JSON.stringify(strides))
 console.log(strides.filter(a=>a.length).length,strides.flat().length)
 if(errors)throw Error(errors+' console issues')
} }finally{await b.close()}
