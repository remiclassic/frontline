// Run with Node, Playwright Core and Chrome. All saves live in an isolated test profile.
import {chromium} from 'playwright-core';
import {createServer,preview} from 'vite';
import {mkdirSync,mkdtempSync} from 'node:fs';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';
const flags=process.argv.slice(2), before=flags.includes('--before'),touch=flags.includes('--touch'),gl=flags.includes('--webgl');
const root=resolve(process.env.FRONTLINE_SOURCE||'.'),out=resolve('docs/warcamp/housing');
mkdirSync(out,{recursive:true});
const host='127.0.0.1',port=5394+(touch?1:0)+(gl?2:0);
const dev=!flags.includes('--production');
const server=dev?await createServer({root,server:{host,port,hmr:false,watch:null}}):await preview({root,preview:{host,port}});
if(dev)await server.listen();
let browser;
const persistent=flags.includes('--restart');
const profile=persistent?mkdtempSync(resolve('node_modules/.fox-profile-')):'';
try{
 const viewport=touch?{width:844,height:390}:{width:1366,height:768};
 const settings={channel:'chrome',headless:true};
 const context={viewport,hasTouch:touch,isMobile:touch};
 const launch=()=>persistent?chromium.launchPersistentContext(profile,{...settings,...context}):chromium.launch(settings);
 browser=await launch();
 const page=persistent?await browser.newPage():await browser.newPage(context);
 page.setDefaultTimeout(20000);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 page.on('console',m=>{if(m.type()==='error'||/validationerror|shader_error|context_lost/i.test(m.text())){errors.push(m.text().slice(0,600));console.error(errors.at(-1))}});
 const shot=async name=>{await page.waitForTimeout(420);await page.screenshot({path:out+'/'+(touch?'mobile-':'')+name+'.jpg',quality:91})};
 const url=server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&'+(touch?'touch':'notouch')+(gl?'&webgl':'');
 await page.addInitScript(()=>{
   localStorage.setItem('frontline.warcamp.arrival.v1','1');
   localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false,thirdPerson:true}));
 });
 const ready=()=>page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:90000});
 await page.goto(url,{timeout:90000});
 await ready();
 console.log('Renderer',await page.evaluate(()=>__game.gr.backend));
 const place=(x,z,yaw=0,y,pitch=-.125)=>page.evaluate(([x,z,yaw,y,pitch])=>{
   const c=__game.camp,w=c.walker;c.close();c.arriving=false;c.tracking='';w.teleport(x,z,yaw,y);w.pitch=pitch;w.tick(0,0,0,0,0,false,false);
 },[x,z,yaw,y,pitch]);
 await place(-60.5,41,0,undefined,.175);
 await page.evaluate(()=>{const c=__game.camp;c.hidden=true;c.alpine.set(17.65,'clear',true);c.walker.poseFirst(true)});
 await shot(before?'before':'after');
 await page.evaluate(()=>{const c=__game.camp;c.hidden=false;c.walker.poseFirst(false)});
 if(!before){
   const btn=id=>page.locator('button[data-camp="'+id+'"]:visible').first();
   const click=async id=>{
     try{
       await btn(id)[touch?'tap':'click']({timeout:12000});
       // A button may queue a cross-tab save. Wait for its turn before reading the ledger.
       await page.evaluate(()=>navigator.locks?.request('frontline.warcamp.housing',()=>{}));
     }
     catch(e){await shot('failure');console.log(await page.evaluate(()=>[__game.camp.page,__game.camp.residence.local,document.querySelector('#wc-panel').innerText.slice(0,500)]));throw e}
   };
   const use=()=>touch?click('action'):page.keyboard.press('e');
   const state=()=>page.evaluate(()=>__game.camp.residence.store.home);
   const walk=async points=>page.evaluate(points=>{
     const c=__game.camp,w=c.walker;w.yaw=0;
     for(const [x,z] of points){
       for(let k=0;k<250;k++){
         const dx=x-w.x,dz=z-w.z,d=Math.hypot(dx,dz);
         if(d<.09)break;
         const divisor=Math.max(d,.56);
         w.tick(1/30,dx/divisor,-dz/divisor,0,0,false,false);
         if(k===249)throw Error('Path blocked to '+[x,z]+' at '+[w.x,w.y,w.z]);
       }
     }
     return [w.x,w.y,w.z];
   },points);
   const measure=async name=>{
     if(!flags.includes('--measure'))return;
     await page.waitForTimeout(750);
     const values=await page.evaluate(async()=>{
       const g=__game,frames=[],calls=[],tris=[];
       for(let i=0;i<100;i++){
         frames.push(await new Promise(requestAnimationFrame));
         calls.push(g.gr.frameCalls);tris.push(g.gr.frameTris);
       }
       const times=frames.slice(1).map((n,i)=>n-frames[i]).sort((a,b)=>a-b);
       const mean=a=>+(a.reduce((s,n)=>s+n,0)/a.length).toFixed(2);
       return {backend:g.gr.backend,gpu:g.gr.gpuName,quality:g.settings.data.quality,resolution:[g.gr.renderer.domElement.width,g.gr.renderer.domElement.height],meanMs:mean(times),p95Ms:times[94],draws:mean(calls),triangles:mean(tris),heapMB:performance.memory?.usedJSHeapSize/1048576,...g.gr.renderer.info.memory};
     });console.log(name,JSON.stringify(values));
   };
   await place(0,27);
   await page.evaluate(()=>__game.camp.open('command'));await shot('arrival');
   await click('homes');await shot('directory');
   await click('home:preview:302');await shot('suite');await click('decor:done');
   await click('home:track');
   console.log('West gate',await walk([[0,1],[-3.6,4.4],[-8,5.3],[-12.4,4.4],[-14,1],[-34,1]]));
   console.log('Terrace',await walk([[-42,3],[-41,14],[-34,22],[-39,26],[-47,33],[-61,33]]));
   await shot('terrace');
   console.log('Restaurant',await walk([[-61,27],[-61,24]]));
   await shot('dining');await measure('dining');
   await use();await shot('menu');await click('fox:buy:stew');
   await page.waitForFunction(()=>__game.camp.hearth.data.crowns===5);
   assert.equal(await page.evaluate(()=>__game.camp.hearth.data.crowns),5);
   await use();await click('fox:invite');await click('fox:guest:0');await click('fox:talk');
   await shot('guest');await click('fox:join');await shot('supper');
   const seat=await page.evaluate(()=>__game.camp.residence.local);
   console.log('Seated',seat);
   await walk([[-61+seat.x,25],[-61,27],[-72,27],[-72,21],[-70,21],[-70,27],[-65.25,27],[-65.25,25.5]]);
   await shot('landing');await use();
   await page.waitForTimeout(400);
   console.log('Home',await walk([[-65.25,21]]));
   await shot('bedroom');await measure('home');
   await use();await shot('overview');
   await click('home:edit:201');await shot('editor');
   const beforeCount=(await state()).rooms[201].items.length;
   await click('decor:item:chair');await shot('detail');await click('decor:place');
   await click('decor:rotate');await click('decor:dye:2');await shot('placing');
   await click('decor:confirm');
   assert.equal((await state()).rooms[201].items.at(-1).turn,1);
   assert.equal((await state()).rooms[201].items.at(-1).dye,2);
   await click('decor:undo');assert.equal((await state()).rooms[201].items.length,beforeCount);
   await click('decor:redo');assert.equal((await state()).rooms[201].items.length,beforeCount+1);
   await click('decor:item:study');await click('decor:place');await click('decor:confirm');
   if(flags.includes('--awards')){
     // Model a returning hunter in the disposable profile, never in a player's session.
     await page.evaluate(()=>{
       const h=__game.camp.residence.store.hunter;
       Object.assign(h.records.thornback,{attempts:1,wins:1,best:42});
       h.inventory.Timber=2;
       localStorage.setItem('frontline.hunter.v1',JSON.stringify(h));
     });
     await page.locator('#hf-search').fill('Thornback');
     await click('decor:item:thornback');await click('decor:buy');await click('decor:place');
     await shot('trophy');await click('decor:confirm');
     assert.equal((await state()).rooms[201].items.at(-1).id,'thornback');
     await page.locator('#hf-search').fill('Ladderback');
     await click('decor:item:chair');await click('decor:craft');
     assert.equal(await page.evaluate(()=>__game.camp.residence.store.hunter.inventory.Timber),0);
     await click('decor:cancel');
   }
   await click('decor:finishes');await click('decor:wall:2');await click('decor:floor:1');
   await shot('finishes');await click('decor:camera');await shot('first-person');
   await click('decor:camera');await click('decor:camera');await click('decor:done');
   await click('home:invite');await click('fox:guest:0');await click('fox:admit');await click('fox:decor');
   await shot('home-guest');await click('fox:join');
   await walk([[-65.25,18.6],[-66.55,18.6]]);
   await page.evaluate(()=>__game.camp.walker.yaw=Math.PI/2);
   await use();await click('home:use');await shot('storage');
   assert.equal(await page.evaluate(()=>__game.camp.page),'stores');
   await page.evaluate(()=>__game.camp.close());
   await walk([[-66.55,16.9]]);await page.evaluate(()=>__game.camp.walker.yaw=Math.PI/2);await use();await click('home:use');
   assert.equal(await page.evaluate(()=>__game.camp.residence.life.active),true);await shot('rest');
   await click('life:wake:0');await click('life:back');await click('back');
   await walk([[-65.25,16.9],[-65.25,27],[-70,27],[-70,21],[-72,21],[-72,27],[-61,27],[-61,33]]);
   const saved=await state();
   console.log('After décor',saved.rooms[201].items.map(p=>p.id));
   if(!touch){
     await page.evaluate(()=>__game.quickPlay());
     await page.waitForFunction(()=>__game.state==='playing',null,{timeout:80000});
     await page.evaluate(()=>__game.quit());await ready();assert.deepEqual(await state(),saved);
   }
   await page.reload({timeout:90000});await ready();assert.deepEqual(await state(),saved);
   if(!await btn('homes').isVisible()){
     if(touch)await click('quick');
     else await page.keyboard.press('q');
   }
   await click('homes');await click('home:go:201');await shot('reloaded');
   assert.equal(await page.evaluate(()=>__game.camp.residence.here?.id),201);
   await use();await click('homes');await click('home:offer:202');await click('home:buy:202');
   await page.waitForFunction(()=>!!__game.camp.residence.store.home.rooms[202]);
   assert.equal(await page.evaluate(()=>__game.camp.hearth.data.crowns),0);
   assert.ok((await state()).rooms[202]);
   if(flags.includes('--stress')){
     const counters=await page.evaluate(async()=>{
       const g=__game,c=g.camp,r=c.residence,frame=()=>new Promise(requestAnimationFrame);
       const sample=()=>({colliders:g.col.count,geometries:g.gr.renderer.info.memory.geometries,
         textures:g.gr.renderer.info.memory.textures,heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576)});
       c.close();
       const cycles=async n=>{
         for(let i=0;i<n;i++){
           c.act('home:go:201');await frame();
           c.act('home:edit:201');c.act('decor:item:chair');c.act('decor:place');await frame();
           if(!document.querySelector('[data-camp="decor:confirm"]'))throw Error('Missing preview');
           c.act('decor:cancel');c.close();r.visit();await frame();
         }
         return sample();
       };
       // Give the reloaded camp time to populate the inn and surrounding streets.
       r.visit();for(let i=0;i<240;i++)await frame();
       return [await cycles(5),await cycles(25),await cycles(25),await cycles(25),await cycles(25)];
     });
     console.log('Entry and preview cycles',counters);
     assert.equal(counters.at(-1).colliders,counters[0].colliders);
     assert.equal(counters.at(-1).textures,counters[0].textures);
     assert.ok(counters.at(-1).geometries<=counters[1].geometries+2);
   }
   if(persistent){
     const data=await state();
     const inventory=await page.evaluate(()=>__game.camp.residence.store.stock());
     await browser.close();browser=await launch();
     const p=await browser.newPage();
     await p.goto(url,{timeout:90000});
     await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:90000});
     assert.deepEqual(await p.evaluate(()=>__game.camp.residence.store.home),data);
     assert.deepEqual(await p.evaluate(()=>__game.camp.residence.store.stock()),inventory);
     console.log('Browser restart preserved both homes, placements and inventory');
   }
   console.log('Passed');
 }
 assert.deepEqual(errors,[]);
}finally{await browser?.close();await server.close()}
