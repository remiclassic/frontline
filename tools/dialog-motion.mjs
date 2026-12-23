// Run with Node 24 and the same Chrome/Playwright install as desktop-review.mjs.
import { createRequire, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/tmp/mobile-tools']}));
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage();
  const css=readFileSync('play.html','utf8').match(/<link rel="stylesheet".*?>/g).join('');
  await page.route('**/*', route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:css+'<button id="trigger">Open</button>'});
    if(/^\/[\w-]+\.css$/.test(path))return route.fulfill({path:'public'+path,contentType:'text/css'});
    return route.abort();
  });
  await page.goto('http://localhost/');
  for(const file of ['ui/locker','ui/sectorChoice','warcamp/captainSelect','warcamp/captain','warcamp/correspondence']){
    await page.addStyleTag({path:'src/'+file+'.css'});
  }
  await page.addScriptTag({type:'module',content:stripTypeScriptTypes(readFileSync('src/ui/ScreenExit.ts','utf8'))+'\nwindow.make=gameDialog;'});
  await page.waitForFunction(()=>window.make);
  const reusableIds=['matchShop','fa-letters','live-party','sectorChoice','mobile-playtest'];
  const ids=['captain-select','captain-creator','cs-delete','account-entry','cloud-panel','pc-hud-editor','locker','world-map','combat-layout','camp-layout','opening','magic-picker',...reusableIds];
  const review=async (id,reusable=false)=>page.evaluate(async ({id,reusable})=>{
    const trigger=document.querySelector('#trigger');
    trigger.focus();
    const dialog=window.make(id,reusable);
    if(id.startsWith('captain-'))dialog.className='cs-roster';
    dialog.innerHTML='<button>Close</button>';
    document.body.append(dialog);
    const fade=()=>dialog.getAnimations().find(a=>a.transitionProperty==='opacity'&&!a.effect.pseudoElement);
    dialog.showModal();
    const enter=fade();
    await enter?.finished;
    const width=dialog.offsetWidth;
    dialog.close();
    const exit=fade();
    const released=!dialog.open&&document.activeElement===trigger;
    const stable=width===dialog.offsetWidth;
    await exit?.finished;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const clean=reusable?dialog.isConnected&&!dialog.hasAttribute('data-exiting')&&dialog.offsetWidth===0:!dialog.isConnected;
    dialog.remove();
    return {enter:!!enter,exit:!!exit,released,stable,clean};
  },{id,reusable});
  for(const id of ids) {
    const state=await review(id,reusableIds.includes(id));
    assert.ok(Object.values(state).every(Boolean),id+' '+JSON.stringify(state));
  }
  for(const reusable of [false,true]){
    const reopened=await page.evaluate(async reusable=>{
      const first=window.make('test-dialog',reusable);
      document.body.append(first);
      first.showModal();
      await Promise.all(first.getAnimations().map(a=>a.finished));
      first.close();
      const next=reusable?first:window.make('test-dialog');
      if(!reusable)document.body.append(next);
      next.showModal();
      await new Promise(resolve=>setTimeout(resolve,220));
      const ok=next.open&&next.isConnected&&!next.hasAttribute('data-exiting')&&document.querySelectorAll('#test-dialog').length===1;
      next.remove();
      return ok;
    },reusable);
    assert.ok(reopened,'rapid reopen');
  }
  for(const mode of ['calm','reduce']){
    await page.evaluate(mode=>document.body.classList.toggle('calm',mode==='calm'),mode);
    if(mode==='reduce')await page.emulateMedia({reducedMotion:'reduce'});
    const state=await review('pc-hud-editor');
    assert.ok(!state.enter&&!state.exit&&state.released&&state.clean,mode+' '+JSON.stringify(state));
  }
  console.log('Passed '+ids.length+' dialog fixtures and both reduced-motion settings');
}finally{await browser.close()}
