import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const name='mobile',mobile=name.startsWith('mobile'),out='output/ironwild-rc/',base=name.includes('old'),server={resolvedUrls:{local:['http://127.0.0.1:54989/']}}
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await p.addInitScript(m=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:m?'medium':'high',dynRes:false,autoQuality:false})),mobile)
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&touch&webgl')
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
const data=await p.evaluate(()=>{
 const {camp,world,gr}=__game
 const runs=world.scenery.children.filter(o=>o.userData.survey)
 camp.walker.teleport(4,24,Math.PI);camp.open('gate');camp.open('command')
 return {backend:gr.backend,light:gr.artWarcamp,runs:runs.length,bays:runs.reduce((a,o)=>a+o.userData.survey.count,0)}
})
data.pages=[]
for(const label of ['Quick Play','Live & party','Conquest']){
 await p.locator('.mc-list button').filter({hasText:label}).first().tap({timeout:12000})
 await p.locator('.mc-detail h3').filter({hasText:label}).waitFor({timeout:4000})
 data.pages.push(await p.locator('.mc-detail [data-camp]').getAttribute('data-camp'))
}
await p.screenshot({path:out+'table.jpg',quality:92})
console.log(data);fs.writeFileSync(out+'preview.json',JSON.stringify(data))
}finally{await browser.close()}





