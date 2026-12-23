import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disk-cache-size=1048576','--disable-gpu-shader-disk-cache']})
try{
 const page=await browser.newPage()
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
 page.on('requestfailed',r=>console.log(r.url(),r.failure()))
 page.on('pageerror',e=>console.error(e.message))
 await page.goto((process.argv[2]??'http://127.0.0.1:5197')+'/tools/grove/')
 await page.waitForSelector('section button')
 for(const family of await page.locator('#families button').all()){
  await family.click()
  console.log(await family.innerText(),await page.locator('section button').count())
 }
 await page.getByText('Timber',{exact:true}).click()
 await page.getByText('Bracket colony',{exact:true}).click()
 await page.locator('#compare').click()
 await page.evaluate(()=>scrollTo(0,0))
 await page.screenshot({path:'output/west-wood/gallery.jpg'})
 await page.waitForFunction(()=>[...document.querySelectorAll('article img')].every(i=>i.naturalWidth>0)&&[...document.querySelectorAll('video')].every(v=>v.duration>0))
 const url=await page.locator('#play a').nth(2).evaluate(a=>a.href)
 await page.goto(url+'&debug&nowarm&webgl',{waitUntil:'commit'})
 await page.waitForFunction(()=>window.__game?.bootMs&&window.__game.camp,null,{timeout:180000})
 const start=await page.evaluate(()=>[__game.camp.walker.x,__game.camp.walker.z,__game.world.veg.cover.filter(f=>f.meshes[0].userData.veg.startsWith('grove/')).length])
 console.log('Playable start',start)
 if(Math.abs(start[0]+80.4)>1||!start[2])throw Error('Grove was not active')
}finally{await browser.close()}
