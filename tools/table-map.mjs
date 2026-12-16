import {preview} from 'vite';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const server=await preview({preview:{host:'127.0.0.1',port:5602}});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1200,height:800}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,reducedMotion:false})));
 await p.goto(server.resolvedUrls.local[0]+'play.html?webgl&nowarm&notouch');
 await p.locator('.march-play').first().waitFor({timeout:60000});
 await p.evaluate(()=>{const c=window.__game.camp;c.close();c.walker.skip();c.walker.teleport(0,-26,0);c.walker.pitch=-.32;});
 await p.waitForTimeout(1500);
 const prepared=await p.evaluateHandle(()=>window.__game.worldMap.cached);
 assert.ok(await p.evaluate(globe=>!!globe?.showFrame&&globe.size.width>0,prepared),'Warcamp rendered the atlas before opening');
 const prompt=p.locator('#wc-use');
 assert.match(await prompt.innerText(),/World Map/);

 const key=k=>p.keyboard.press(k);
 const point=await p.evaluate(()=>{const g=window.__game;const pt=g.gr.camera.position.clone().set(0,8.82,-29.35).project(g.gr.camera);return [(pt.x+1)*innerWidth/2,(1-pt.y)*innerHeight/2]});

 for(const [label,act] of [['table',()=>p.mouse.click(...point)],['E',()=>key('e')],['prompt',()=>prompt.click()]]){
 const start=Date.now();await act();
 await p.locator('#world-map[open] .atlas-stage canvas#game').waitFor({timeout:30000});
 const elapsed=Date.now()-start;
 assert.ok(await p.evaluate(globe=>window.__game.worldMap.atlas.globe===globe,prepared),'reused the prepared scene');
 assert.ok(await p.evaluate(()=>!!window.__game.worldMap.flight?.still));
 assert.equal(await p.locator('#world-map [role=status]').count(),0);
 await p.waitForTimeout(450);
 console.log(label,elapsed,'ms including camera travel');
 if(label==='E'){
   await p.locator('.atlas-bar [data-atlas=valen]').click();
   await p.locator('.atlas-label[data-place=oakheart]').waitFor();
 }
 await key('Escape');await p.locator('#world-map').waitFor({state:'detached'});
 await p.waitForTimeout(350);
 assert.ok(await p.evaluate(globe=>window.__game.worldMap.cached===globe,prepared));
 }
 await key('e');
 await p.locator('#world-map > canvas#game').waitFor();
 await key('Escape');
 await p.locator('#world-map').waitFor({state:'detached'});
 await prompt.waitFor();
 assert.equal(await p.locator('#game').count(),1);
 await key('p');await p.locator('.wt-quick').first().waitFor({timeout:4000});console.log('Command menu OK');
 assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close()}
