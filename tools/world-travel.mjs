// Production smoke test using a disposable profile and the public map controls.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const server=await preview({preview:{host:'127.0.0.1',port:5728},logLevel:'error'});
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1420,height:860}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,220))});
 await page.addInitScript(()=>{
   localStorage.setItem('frontline.warcamp.arrival.v1','1');
   localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,reducedMotion:true}));
 });
 await page.goto(server.resolvedUrls.local[0]+'play.html?world&nowarm&webgl&notouch',{waitUntil:'commit'});
 const root=page.locator('#world-map');
 const wait=()=>page.waitForSelector('[data-level]',{timeout:90000,state:'attached'});
 await wait();
 const all=await page.locator('[data-level]').evaluateAll(rows=>rows.map(b=>b.dataset.level));
 console.log('Total destinations',all.length);
 assert.equal(new Set(all).size,all.length);
 assert.equal(all.length,59);
 await root.screenshot({path:'node_modules/world-home.jpg'});
 const result=await page.evaluate(async()=>{
   const rows=[...document.querySelectorAll('[data-level]')];
   const checked=[];
   for(const b of rows){
     b.click();
     const d=document.querySelector('[data-field]');
     if(d?.dataset.field!==b.dataset.level||!d.querySelector('[data-voy=play]:enabled')||!d.querySelector('option'))throw Error('Invalid '+b.dataset.level);
     checked.push(d.querySelector('img').decode().catch(()=>{throw Error('Missing preview '+b.dataset.level)}));
     document.querySelector('[data-atlas=index]').click();
   }
   await Promise.all(checked);
   return checked.length;
 });
 console.log('Verified cards',result);
 const filter=root.locator('select[aria-label="Show levels"]');
 for(const [name,count] of [['New environments',22],['Resources',9],['Hunts',3],['Unvisited',59]]){
   await filter.selectOption({label:name});
   assert.equal(await root.locator('[data-level]').count(),count);
 }
 await filter.selectOption({label:'All levels'});
 await root.locator('input').fill('glacier');
 await root.locator('[data-level=glacier]').click();
 await root.locator('[data-voy=star]').click();
 await root.locator('[data-voy=track]').first().click();
 assert.match(await root.locator('[data-field]').innerText(),/tracking/i);
 await root.locator('[data-atlas=index]').click();
 await root.locator('.voy-target').click();
 await root.screenshot({path:'node_modules/world-glacier.jpg'});
 await page.setViewportSize({width:390,height:844});
 await root.screenshot({path:'node_modules/world-mobile.jpg'});
 await page.setViewportSize({width:1420,height:860});
 await root.locator('[data-atlas=index]').click();
 await root.locator('input').fill('');
 for(const id of (process.env.WORLD_IDS?.split(',')??(process.env.ALL_FIELDS?all:['glacier','shatterpeaks','big-valley','ember-pass','frostfall','amber','rimeworks','oakheart','reedlight']))){
   await root.locator('[data-level="'+id+'"]').click();
   await root.locator('[data-voy='+(id==='glacier'?'solo':'play')+']').click();
   await page.waitForFunction(id=>__game.mapId===id&&__game.state==='playing'&&__game.match.time>.1,id,{timeout:60000});
   const state=await page.evaluate(()=>[__game.mapId,__game.match.player.state,__game.active.mode,__game.match.soldiers.length]);
   console.log('Playing',state);
   if(id==='glacier')assert.equal(state[3],1);
   await page.evaluate(()=>__game.quit());
   await page.waitForFunction(()=>__game.state==='menu'&&!__game.match);
   await page.keyboard.press('Shift+m');
   await wait();
   if(id==='glacier'){
     assert.match(await root.locator('[data-level=glacier]').innerText(),/★.*Visited/);
   }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close()}

