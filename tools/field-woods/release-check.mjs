import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const root='output/field-release/', paths=new Set(JSON.parse(readFileSync(root+'files.json')))
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache','--disk-cache-size=1048576','--disable-component-update']})
const cache=new Map()
try{for(const map of process.argv.slice(2)){
 const p=await browser.newPage({viewport:{width:960,height:540}})
 let errors=0
 p.on('pageerror',e=>{if(errors++<3)console.log(e.stack?.slice(0,420))})
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('previous field'))console.log(m.text().slice(0,130))})
 await p.route('**/*',route=>{
 const url=new URL(route.request().url()),path=decodeURIComponent(url.pathname.slice(1))
 if(url.hostname!=='127.0.0.1'||!path||path.includes('..'))return route.abort()
 try{
 if(!cache.has(path))cache.set(path,paths.has(path)?readFileSync(root+path):execFileSync('git',['show','origin/gh-pages:'+path],{maxBuffer:20000000,stdio:['ignore','pipe','ignore']}))
 return route.fulfill({body:cache.get(path),contentType:({js:'application/javascript',css:'text/css',html:'text/html',json:'application/json',webp:'image/webp',png:'image/png',woff2:'font/woff2'})[path.split('.').pop()]||'application/octet-stream'})
 }catch{console.log('missing',path.slice(0,95));return route.fulfill({status:404})}
 })
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'high',autoQuality:false,dynRes:false})))
 await p.goto('http://127.0.0.1/play.html?debug&nowarm&webgl&notouch&'+(map==='camp'?'camp':'map='+map),{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__game?.bootMs&&__game.gr.frameCalls>5,undefined,{timeout:47000})
 const data=await p.evaluate(()=>{const g=window.__game,v=g.world.veg,trees={};for(const group of v.groups){const u=group.meshes[0].userData;const id=u.veg+'-'+(u.ironwood?'oak8':u.autumnMaple?'maple':u.botanical?'botanical':'base');trees[id]=(trees[id]||0)+group.n}return [g.mapId,v.viewCulling,trees,g.gr.frameCalls]})
 console.log(map,JSON.stringify(data),errors)
 if(errors||!map.includes('legacy')&&map!=='camp'&&(!data[1]||!Object.keys(data[2]).some(k=>!k.endsWith('base'))))throw Error('runtime check failed')
 await p.close()
}}finally{await browser.close()}
