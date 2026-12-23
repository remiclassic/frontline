import {createRequire} from 'node:module'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}))
const args=process.argv.slice(2),old=args.includes('before')
const server=await createServer({configFile:false,cacheDir:'node_modules/.range-review',optimizeDeps:{entries:['play.html']},server:{host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
console.log(server.resolvedUrls.local)
let failures=0
const browser=await chromium.launch({channel:'chrome'})
try{
for(const mobile of args.includes("desktop")?[false]:[false,true]){
 const dir='output/academy/'+(args.includes('baseline')?'pass-two':(args.includes('gl')?'gl-':'')+(old?'before':'after')+(mobile?'-mobile':''))
 mkdirSync(dir,{recursive:true})
 const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1440,height:810},hasTouch:mobile,isMobile:mobile})
 p.on('pageerror',e=>{failures++;console.error(e.stack)})
 p.on('console',m=>{if(m.type()==='error'){failures++;console.error(m.text().slice(0,350))}})
 await p.addInitScript(()=>{localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':'high',dynRes:false}))})
 await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm'+(mobile?'':'&notouch')+(old?'':'&academy')+(args.includes('gl')?'&webgl':''),{timeout:180000})
 await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:180000})
 if(!old&&!args.includes('baseline')){
   const check=await p.evaluate(()=>{
     const g=__game,t=g.terrain
     const samples=[[-42.5,-2.5],[-42,-7],[-42,-10],[-45,-7.5],[-52.5,-22.5]]
     return {floor:samples.map(([x,z])=>t.heightAt(x,z)),deck:g.col.groundTop(-48.69,-31.64,8.92)}
   })
   console.log('Survey',check)
   if(Math.abs(check.deck-8.92)>.002||Math.abs(check.floor[0]-3.845)>.002)throw Error('Incorrect elevation')
 }
 const hidden=await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'})
 await p.evaluate(()=>{
 const g=__game,r=g.gr,w=g.camp.walker,draw=r.render.bind(r)
 w.skip();w.teleport(-42,-1,0);w.poseFirst(false);w.pitch=.08;g.camp.alpine.set(14,'clear')
 window.framesMs=[]
 r.render=(...args)=>{
 if(window.view){const [x,y,z,u,v,d,f]=view,c=r.camera;c.clearViewOffset();c.position.set(x-42,y+4,z);c.lookAt(u-42,v+4,d);c.fov=f;c.updateProjectionMatrix();c.updateMatrixWorld()}
 draw(...args);framesMs.push(performance.now())
 }
 })
 for(const [name,pose] of Object.entries({third:null,first:null,approach:[0,1.64,2.86,0,3.12,-8,48],path:[1.68,.96,1.1,-.49,.16,-5.3,51],left:[-7.6,2.6,-2,-4,2,-8,61],right:[8,2.67,-2,4.73,1.96,-8,60],reverse:[-.5,2.6,-15,0,3,-7,61],inspection:[-3,15,-1,0,0,-7,53],entry:[0,2,2,0,3,-8,45],facade:[0,2.3,3.3,0,3.8,-8,44],overview:[12,21,4,0,0,-17,53],range:[0,2,-12,0,2.4,-25,50],court:[-3,3,-10,-9,1,-16,52],course:[-6,3,-19,-10,1,-26,55],detail:[2,2,-4,5,2,-8,49],stone:[1.4,1.54,-4.6,4.77,1.96,-7.5,46],timber:[2.4,3.61,-4,4.43,4.61,-7.73,43],trench:[-7.6,1.18,-19.95,-10.2,.41,-24,57],house:[-12,2.67,-30,-11.95,1.84,-25,64]})){
 if((old||mobile)&&!['entry','first','third','overview','range'].includes(name))continue
 await p.evaluate(([n,a])=>{window.view=a;if(n==='first')__game.camp.walker.poseFirst(true)},[name,pose])
 await p.waitForTimeout(900)
 if(name==='entry'){
 await p.evaluate(()=>framesMs.length=0)
 await p.waitForFunction(()=>framesMs.length>=91,null,{timeout:120000})
 const stats=await p.evaluate(()=>{const r=__game.gr,gaps=framesMs.slice(1).map((v,i)=>v-framesMs[i]).sort((a,b)=>a-b)
 return {size:[__game.canvas.width,__game.canvas.height],backend:r.backend,quality:__game.settings.data.quality,median:gaps[45],p95:gaps[85],calls:r.frameCalls,triangles:r.frameTris,heap:performance.memory.usedJSHeapSize,memory:r.renderer.info.memory}})
 console.log(dir,stats);writeFileSync(dir+'/stats.json',JSON.stringify(stats,null,2))
 }
 await p.screenshot({path:dir+'/'+name+'.jpg',quality:95})
 }
 if(!old&&!args.includes("baseline")&&!args.includes("art")){
   await p.evaluate(()=>{window.view=null;const w=__game.camp.walker;w.teleport(-48.69,-28.78,0);w.poseFirst(true)})
   await p.waitForTimeout(300)
   await p.keyboard.press('e')
   await p.waitForTimeout(420)
   const height=await p.evaluate(()=>__game.camp.walker.y)
   if(Math.abs(height-8.92)>.12)throw Error('Deck height '+height)
   await p.evaluate(()=>__game.camp.walker.pitch=-.33)
   await p.waitForTimeout(380)
   await p.screenshot({path:dir+'/deck.jpg',quality:95})
   const cut=await p.evaluate(()=>__game.terrain.heightAt(-52.5,-22.5))
   if(Math.abs(cut-2.92)>.05)throw Error('Trench height '+cut)
   await p.keyboard.press('e')
   await p.waitForTimeout(330)
   if(await p.evaluate(()=>__game.camp.walker.y>4.3))throw Error('Cannot descend')
   console.log('Tower OK',height)
   await hidden.evaluate(e=>e.remove())
   await p.evaluate(()=>{window.view=null;__game.camp.walker.teleport(-52,-12,0)})
   for(const [label,x,z] of [['sabre',-52,-12],['rifle',-51.6,-20.2]]){
     await p.evaluate(([x,z])=>{const w=__game.camp.walker;w.teleport(x,z,0);w.pitch=-.04},[x,z])
     await p.waitForTimeout(280)
     await p.keyboard.press('e')
     await p.waitForTimeout(450)
     const state=await p.evaluate(()=>[__game.camp.practice.drills?.mode,__game.camp.walker.item])
     if(state.some(v=>v!==label))throw Error('Drill failed '+label+' '+state)
     console.log('exercise',label,state)
     await p.keyboard.press('e')
     await p.screenshot({path:dir+'/'+label+'.jpg',quality:95})
     await p.keyboard.press('Escape')
   }
   await p.evaluate(()=>__game.camp.walker.teleport(-54.5,-12.83,0))
   await p.waitForTimeout(250)
   await p.keyboard.press('e')
   await p.waitForTimeout(480)
   const duel=p.locator('[data-camp="academy:duel"]:visible').first()
   await duel.waitFor({timeout:4500})
   await p.screenshot({path:dir+'/orders.jpg',quality:95})
   await duel.click()
   await p.waitForTimeout(850)
   if(!await p.evaluate(()=>__game.camp.practice.drills.spar.active))throw Error('Bout failed')
   await p.screenshot({path:dir+'/bout.jpg',quality:95})
   await p.waitForFunction(()=>__game.camp.practice.drills.time%2.4>1.92)
   await p.keyboard.press('f')
   await p.waitForTimeout(115)
   await p.screenshot({path:dir+'/guard.jpg',quality:95})
   await p.keyboard.press('e')
   await p.waitForTimeout(150)
   console.log('Counter',await p.evaluate(()=>__game.camp.practice.drills.points))
   await p.keyboard.press('Escape')
   await p.evaluate(()=>__game.camp.open('training'))
   await p.locator('[data-camp="academy-board"]:visible').first().click()
   await p.locator('[data-camp="academy:daily"]:visible').first().click()
   await p.waitForTimeout(350)
   const daily=await p.evaluate(()=>__game.camp.practice.drills.daily)
   if(!daily)throw Error('No daily order')
   console.log('Order OK',daily)
   await p.keyboard.press('Escape')
 }
 await p.close()
}
}finally{await browser.close();await server.close()}
if(failures)throw Error(failures+' browser errors')

