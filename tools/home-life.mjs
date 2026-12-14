// The apartment loop in a fresh, disposable browser. No player saves are touched.
import {chromium} from 'playwright-core';
import {createServer,preview} from 'vite';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=resolve(process.env.FRONTLINE_SOURCE||'.');
const mobile=process.argv.includes('--touch'),prod=process.argv.includes('--production'),portrait=process.argv.includes('--portrait');
const live=process.argv.includes('--live'),host='127.0.0.1',port=5490+Number(mobile)+Number(portrait);
const app=live?null:prod?await preview({root,preview:{host,port}}):await createServer({root,server:{host,port,hmr:false,watch:null}});
if(!live&&!prod)await app.listen();
const base=live?'https://remiclassic.github.io/frontline/':app.resolvedUrls.local[0];
const direct=process.argv.includes('--direct');
const url=base+'play.html?housing'+(direct?'=201':'')+'&debug&nowarm&'+(mobile?'touch&webgl':'notouch');
const out=resolve('node_modules/.home-life/'+(portrait?'portrait':mobile?'touch':'desktop'));
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:portrait?{width:390,height:844}:mobile?{width:844,height:390}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile});
const errors=[];
page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error'||/validationerror|shader_error|context_lost/i.test(m.text())){errors.push(m.text().slice(0,300));console.log(errors.at(-1))}});
page.on('response',r=>{if(r.url().includes('assets/Game-'))console.log(r.status(),r.url())});
page.setDefaultTimeout(15000);
const shot=async(name,ms=300)=>{
  await page.waitForTimeout(ms);
  await page.screenshot({path:out+'/'+name+'.jpg',quality:92});
};
const button=id=>page.locator('button[data-camp="'+id+'"]:visible').first();
const click=async id=>{
  await button(id)[mobile?'tap':'click']();
  await page.evaluate(()=>navigator.locks?.request('frontline.warcamp.housing',()=>{}));
};
const act=id=>click('life:'+id);
const data=()=>page.evaluate(()=>__game.camp.hearth.data);
const enter=async()=>{
  await page.goto(url,{timeout:90000});
  await page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:90000});
  console.log('Renderer',await page.evaluate(()=>__game.gr.backend));
  await page.waitForTimeout(800);
  if(direct){await button('life:sleep').waitFor();return;}
  if(portrait)await page.locator('.rotate-camp').tap();
  else if(mobile)await click('quick');else await page.keyboard.press('q');
  await click('homes');await click('home:go:201');
  if(!portrait){if(mobile)await click('action');else await page.keyboard.press('e');}
  await button('life:sleep').waitFor();
};
try {
  await enter();await shot('overview');
  const start=await data();
  await act('sleep');await shot('bed',550);await act('back');
  await act('sit');await shot('chair');
  await act('library');await shot('shelf');await act('book:moth');await shot('book');
  await act('page:1');await shot('book2');await act('back');
  assert.equal((await data()).housing.life.marks.moth,1);
  await act('library');await act('book:moth');
  while(await button('life:finish').count()===0)
    await act('page:'+((await data()).housing.life.marks.moth+1));
  await act('finish');await shot('read');
  const afterRead=await data();assert.deepEqual(afterRead.housing.life.finished,['moth']);
  await act('back');await act('garden');await shot('garden');await act('water');await shot('watered',1300);
  assert.equal((await data()).crowns,start.crowns+1);
  await act('back');await act('sleep');await act('wake:0');await shot('awake',1500);
  assert.ok(await page.evaluate(()=>Math.abs(__game.gr.hour-7)<.3));
  assert.equal((await data()).housing.life.harvests,1);
  await act('back');await act('pairs');await shot('game');
  const board=await page.evaluate(()=>__game.camp.residence.life.board.tiles);
  for(const value of new Set(board)){
    for(const [i,t] of board.entries())if(value===t)await act('flip:'+i);
  }
  await shot('won');assert.equal((await data()).housing.life.best,4);
  await act('back');await act('letter');await shot('letters');await act('back');
  await click('home:invite');await click('fox:guest:0');await click('fox:admit');
  await page.keyboard.press('Escape');
  await act('letter');await act('pick:0');await shot('writing');
  const bond=(await data()).members[0].bond;
  await act('post');await shot('reply');
  assert.equal((await data()).members[0].bond,bond+2);
  await act('back');await shot('complete');
  const saved=await data();
  assert.equal(saved.crowns,start.crowns+1);
  assert.equal(saved.housing.life.done.length,5);
  await enter();
  assert.deepEqual(await data(),saved);
  await act('sleep');await act('wake:1');await act('back');
  assert.deepEqual(await data(),saved);
  await act('sit');await act('quiet');await shot('quiet');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>__game.camp.residence.life.active),false);
  assert.deepEqual(errors,[]);
  console.log('PASS',saved.housing.life);
} catch(e) {
  await shot('failure');
  console.log(await page.evaluate(()=>document.querySelector('#wc-panel')?.innerText?.slice(0,500)));
  throw e;
} finally {await browser.close();await app?.close()}
