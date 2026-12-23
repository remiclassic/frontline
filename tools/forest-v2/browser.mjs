import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
export const root='http://127.0.0.1:5197/'
export const launch=()=>chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disk-cache-size=1048576','--disable-gpu-shader-disk-cache','--disable-application-cache','--incognito']})
export async function enter(browser,mode,flags='webgl&notouch&quality=high',width=1152,height=768,live=false){
 const page=await browser.newPage({viewport:{width,height},hasTouch:flags.includes('&touch'),isMobile:flags.includes('&touch')})
 page.on('pageerror',e=>console.log(e.message.slice(0,160)))
 await page.addInitScript(()=>{
  localStorage.setItem('frontline.warcamp.arrival.v1','1')
  let n=34831;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 })
 await page.goto(root+'play.html?camp&debug&nowarm&grove='+mode+'&'+flags,{waitUntil:'commit'})
 await page.waitForFunction(()=>window.__game?.bootMs&&window.__game.camp,null,{timeout:120000})
 if(live)return page
 await page.evaluate(async()=>{
  const {camp,gr,world,terrain}=__game
  await gr.renderer.setAnimationLoop(null)
  camp.close();camp.walker.actor.root.visible=false
  const c=gr.camera
  window.pose=(x,z,yaw,pitch=0,h=1.54,fov=65)=>{
    c.fov=fov;c.position.set(x,terrain.heightAt(x,z)+h,z)
    c.lookAt(x-Math.sin(yaw),c.position.y+pitch,z-Math.cos(yaw));c.updateProjectionMatrix();c.updateMatrixWorld()
    world.veg.update(.1,c.position,true)
  }
  window.frame=()=>{gr.renderer._nodes.nodeFrame.update();gr.render()}
  window.settle=async()=>{for(let i=0;i<5;i++){frame();await new Promise(ok=>setTimeout(ok,80))}}
 })
 return page
}
