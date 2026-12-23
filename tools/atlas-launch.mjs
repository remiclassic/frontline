// Run after npm run build. This uses a disposable profile and the actual setup buttons.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const server=await preview({preview:{host:'127.0.0.1',port:5613},logLevel:'error'});
let browser;
try{
  browser=await chromium.launch({channel:'chrome'});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror',e=>console.error(e.message));
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false}));
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?field=glacier&nowarm&webgl&notouch',{waitUntil:'commit'});
  await page.waitForFunction(()=>window.__game?.bootMs>0||document.querySelector('[role=alert]'),null,{timeout:90000});
  assert.equal(await page.locator('[role=alert]').count(),0);
  const setup=page.locator('#modal');
  await setup.getByText('Solo',{exact:true}).click({timeout:12000});
  assert.equal(await page.evaluate(()=>__game.battle.teamSize),1);
  await page.evaluate(()=>{__game.autoDeploy=true});
  await setup.locator('[data-act=bstart]').click();
  await page.waitForFunction(()=>__game.state==='playing'&&__game.match?.time>2,null,{timeout:50000});
  const state=await page.evaluate(()=>[__game.mapId,__game.match.soldiers.length,__game.match.player.state,__game.match.over]);
  console.log('Solo field',state);
  assert.deepEqual(state,['glacier',1,'alive',false]);
  await page.evaluate(()=>__game.quit());
  await page.waitForFunction(()=>__game.camp&&!__game.match,null,{timeout:45000});
  await page.evaluate(()=>__game.ui.openModal('battle'));
  await setup.locator('[data-act=map-filter][data-v=new]').click();
  for(const id of ['meridian','oathstone','ledger','sounding','vermilion']){
    await setup.locator('[data-k=map][data-v='+id+']').click();
    await page.waitForFunction(id=>__game.battle.map===id&&document.querySelector('.fieldPhoto')?.naturalWidth>0,id);
    console.log(await page.evaluate(()=>[__game.battle.map,__game.battle.mode,__game.battle.teamSize]));
  }
}finally{await browser?.close();await server.close()}
