import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const name='desktop',mobile=name.startsWith('mobile'),out='output/ironwild/',base=name.includes('old'),server={resolvedUrls:{local:['http://127.0.0.1:54987/']}}
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await p.addInitScript(m=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:m?'medium':'high',dynRes:false,autoQuality:false})),mobile)
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&gpu'+'&fort&ironwild=B'+(base?'':'&perimeter')+(mobile?'&touch':'&notouch')+(mobile?'&webgl':''))
console.log("loaded");await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:220000})
await p.evaluate(()=>{
const {camp,gr,terrain,world}=__game
camp.walker.skip();camp.close();camp.alpine.set(15,'clear')
window.view=([x,h,z,u=0,v=6,d=35.45,f=49])=>{
 const c=gr.camera,y=terrain.heightAt(0,35.45)
 c.position.set(x,y+h,z);c.lookAt(u,y+v,d);c.fov=f;c.updateProjectionMatrix();c.updateMatrixWorld()
 if(!window.fixed)world.veg.update(.5,c.position,true)
}
window.front=[0,3.45,54,0,6.28,35.45,49]
window.raf=()=>new Promise(requestAnimationFrame)
for(let i=0;i<3;i++){view(front);gr.render()}
})


await p.evaluate(async()=>{
 const g=__game.gr
 await g.renderer.setAnimationLoop(null)
 window.frame=(pos)=>{
  if(pos)view(pos)
  g.sun.shadow.needsUpdate=true
  g.render()
  return g.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]
 }
})
async function capture(k,pos){
 const data=await p.evaluate(pos=>frame(pos),pos)
 fs.writeFileSync(out+k+'.jpg',Buffer.from(data,'base64'))
}
const views={
 turn:[36,8,35,29,4,30,62],turn2:[-37,9,36,-28,5,31,61],turn3:[-34,5,26,-28,5,32,72],
 tower:[-24,4,41,-27,6,32,67],deck:[-22,5,24,-27,3,29,63],deck2:[-26,6,24,-27,3,29,65],deck3:[26,6,24,27,3,29,65],
 range:[-42,12,-23,-42,3,-33,64],range2:[-42,10,-38,-42,4,-30,64],range3:[-42,6,-12,-42,3,-31,52],
 annex:[-60,3,-23,-56,1.5,-20,68],annex2:[-52,2,-21,-56,1.5,-25,60],interior:[-19,4,27,-17,2.7,32,70],
 north:[-26,8,-21,-30,2,-30,50],east2:[36,3,0,30,3,.5,77],cornerTop:[-27,19,34,-27,0,30,51],
 full:[-11,90,47,-11,1,-2,54],fires:[-10,3,38,-5,3,38,61]
}
for(const [k,pos] of Object.entries(views))await capture(k,pos)
console.log('views')
const cuts={
 patrol:[
 [[-10,75,45,-9,0,0,55],[-14,57,47,-8,1,6,58]],
 [[0,3.4,56,0,6,35,49],[0,2,47,0,5,35,60]],
 [[-15,5,42,-19,3,32,52],[-21,4,41,-24,4,32,61]],
 [[-37,10,37,-28,5,31,60],[-36,8,32,-28,5,31,60]],
 [[-22,5,24,-27,3,29,63],[-25,5,24,-27,3,29,63]],
 [[42,2,.5,30,2.7,.5,58],[35,2,.5,30,2.3,.5,70]],
 [[-42,4,-20,-42,5,-32,65],[-42,6,-24,-42,5,-32,68]],
 [[0,3.4,17,0,6,35,49],[0,3.4,22,0,5,35,60]]
 ],
 light:[
 [[0,3.4,54,0,6,35,49],[1,3,52,0,6,35,50]],
 [[-42,4,6,-42,5,-13,57],[-42,3,3,-42,5,-13,57]],
 [[39,4,-6,39,5,-19,62],[38,4,-7,39,5,-19,62]],
 [[12,4,-17,24,4,-18,62],[13,4,-17,24,4,-18,62]],
 [[-52,5,-6,-63,8,-18,58],[-53,5,-7,-63,8,-18,58]],
 [[0,2,26,0,4,0,62],[0,2,23,0,4,0,62]],
 [[0,3.4,54,0,6,35,49],[-2,3.4,53,0,6,35,49]]
 ],
 lod:[[[18,7,59,18,3,32,32],[18,11,84,18,3,32,32]]]
}
const {spawn}=await import('node:child_process'),{once}=await import('node:events')
async function film(file,draw){
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','3','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+file+'.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(ff,'close')
 try{await draw(async data=>{if(!ff.stdin.write(Buffer.from(data,'base64')))await once(ff.stdin,'drain')})}
 finally{ff.stdin.end();if((await done)[0])throw Error(file)}
 console.log(file)
}
for(const [k,segments] of Object.entries(cuts)){
 await film(k,async write=>{
 for(const [j,[a,b]] of segments.entries()){
 const count=k==='lod'?96:42
 await p.evaluate(h=>{__game.camp.alpine.set(h,'clear')},k==='light'?[8,10,13,15,18,19,23][j]:15)
 for(let i=0;i<count;i++){
  const t=i/(count-1),pos=a.map((v,n)=>v+(b[n]-v)*t)
  const data=await p.evaluate(pos=>frame(pos),pos)
  await write(data)
  if(k==='lod'&&[0,48,95].includes(i))fs.writeFileSync(out+'lod'+i+'.jpg',Buffer.from(data,'base64'))
 }
 }
 })
}
await film('walk',async write=>{
 for(const first of [true,false]){
 await p.evaluate(first=>{
  const w=__game.camp.walker
  w.teleport(0,18,Math.PI);w.poseFirst(first);w.pitch=first?.22:.17
  for(let i=0;i<14;i++)w.tick(1/60,0,0,0,0,false,false)
 },first)
 for(let i=0;i<100;i++)await write(await p.evaluate(()=>{
  const w=__game.camp.walker
  for(let i=0;i<3;i++)w.tick(1/72,0,1,0,0,false,false)
  __game.gr.camera.updateMatrixWorld()
  return frame(null)
 }))
 console.log('walker z',await p.evaluate(()=>__game.camp.walker.z))
 }
})
const slope=await p.evaluate(async()=>{
 const {world,terrain}=__game
 const profiles=[]
 for(const [x,z] of [[-7,87],[16,85],[-12,78],[-99,87],[-104,-110],[40,61]]){
  const a=Array.from({length:7},(_,i)=>terrain.heightAt(x-9+i*3,z))
  profiles.push({x,z,a})
 }
 return profiles
})
console.log(slope)
for(const [j,{x,z,a}] of slope.entries()){
 const data=await p.evaluate(async([x,z,h])=>{
  const {world,terrain}=__game
  const {timberDistrict}=await import('/src/warcamp/TimberDistrict.ts')
  const {timberMaterials}=await import('/src/warcamp/Fortifications.ts')
  const kit=window.slopeKit??=timberMaterials()
  const {GeoAcc}=await import('/src/world/Geo.ts')
  const ground=new GeoAcc()
  const w={world,acc:()=>ground,frame:(x,z)=>({y0:terrain.heightAt(x,z),w:u=>[x+u,z]})}
  timberDistrict(w,kit.mesh).line({x,z,yaw:0,length:18})
  const obj=world.scenery.children.at(-1)
  const jpg=frame([x+2,h+1,z+15,x,h-1,z,52])
  obj.removeFromParent()
  return jpg
 },[x,z,a[3]])
 fs.writeFileSync(out+'grade'+j+'.jpg',Buffer.from(data,'base64'))
}
fs.writeFileSync(out+'grade.json',JSON.stringify(slope))
}finally{await browser.close()}

