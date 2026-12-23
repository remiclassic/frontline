import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const name='mobile',mobile=name.startsWith('mobile'),out='output/ironwild/',base=name.includes('old'),server={resolvedUrls:{local:['http://127.0.0.1:54987/']}}
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await p.addInitScript(m=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:m?'medium':'high',dynRes:false,autoQuality:false})),mobile)
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&gpu'+'&fort&ironwild=B'+(base?'':'&perimeter')+(mobile?'&touch':'&notouch')+(mobile?'&webgl':''))
console.log("loaded");await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:220000})

await p.evaluate(()=>{const c=__game.camp;c.walker.skip();c.close();c.walker.teleport(0,18,Math.PI)})
await p.waitForTimeout(900)
const cd=await p.context().newCDPSession(p)
const stick=await p.locator('#wc-stick').boundingBox()
const read=()=>p.evaluate(()=>{const w=__game.camp.walker;return {x:w.x,z:w.z,page:__game.camp.page}})
const before=await read()
console.log(stick,before)
if(stick){
 const move=(type,dy)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:stick.x+stick.width/2,y:stick.y+stick.height/2+dy}]})
 await move('touchStart',0);await move('touchMove',-40)
 await p.waitForTimeout(1250)
 const active=await read()
 await p.screenshot({path:out+'controls.jpg'})
 await move('touchEnd',0)
 await p.waitForTimeout(500)
 const after=await read()
 console.log(active,after)
 fs.writeFileSync(out+'controls.json',JSON.stringify({before,active,after}))
}
}finally{await browser.close()}

