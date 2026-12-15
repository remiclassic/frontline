// Pilot a sortie with the real controller, including a timed aerial trip.
// --live <revision> tests the published build. --production uses dist.
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { createServer, preview } from 'vite';
import { chromium } from 'playwright-core';

const touch=process.argv.includes('--touch'),prod=process.argv.includes('--production');
const live=process.argv.includes('--live') && process.argv[process.argv.indexOf('--live')+1];
const config={host:'127.0.0.1',port:touch?5694:5693};
const server=live?null:prod?await preview({preview:config}):await createServer({
  cacheDir:'node_modules/.flight-check/cache',server:{...config,hmr:false,watch:null},logLevel:'error'});
if(server && !prod)await server.listen();
const dir='node_modules/.flight-check/'+(live?'live-':prod?'prod-':'')+(touch?'touch':'desktop');
mkdirSync(dir,{recursive:true});
let browser,page;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},
    hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(35000);
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,220));});
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',
    JSON.stringify({quality:'low',autoQuality:false,dynRes:false,hints:false,master:0})));
  const url=live?'https://remiclassic.github.io/frontline/play.html?release='+encodeURIComponent(live):
    server.resolvedUrls.local[0]+'play.html?nowarm&'+(process.argv.includes('--gpu')?'':'webgl&')+(touch?'touch':'notouch');
  const res=await page.goto(url,{waitUntil:'domcontentloaded'});
  console.log(res.status(),url);
  assert.equal(res.status(),200);
  const play=page.locator('[data-camp="march-play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>window.__game?.match?.time>.1 && window.__game.state==='playing');
  console.log(await page.evaluate(()=>{
    const g=window.__game,t=g.match.colossus.assault.turrets;
    if(!g.touch)g.input.windowed=true;
    window.sky=t;
    window.kite=t.flight;
    return [g.gr.backend,g.pc.prompt,performance.getEntriesByType('resource').find(r=>r.name.includes('/assets/Game-') && r.name.endsWith('.js'))?.name];
  }));
  const snap=async name=>{
    await page.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res))));
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:91});
    console.log(name,await page.evaluate(()=>{
      const g=window.__game,t=window.sky,f=t.flight;
      return [f.phase,t.aimed?.label,t.raid.kills,t.trips,Math.round(t.orbit*180),g.gr.frameCalls,g.gr.frameTris];
    }));
  };
  const use=async()=>touch?page.locator('[data-tb="ctx-E"]:visible,[data-tb="use"]:visible').first().tap():page.keyboard.press('e');
  await use();
  await page.waitForFunction(()=>window.sky.seated);
  await snap('seat');
  if(touch)await page.locator('.skyLaunch').tap();
  else await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.kite.phase==='flying' && window.sky.aimed?.kind==='trip');
  await snap('launch');
  if(touch)await page.locator('.skyCable').tap();
  else { await page.mouse.down({button:'right'});await page.mouse.up({button:'right'}); }
  await page.waitForFunction(()=>window.kite.circle);
  const finger=touch?await page.context().newCDPSession(page):null;
  const gesture=(type,...touchPoints)=>finger.send('Input.dispatchTouchEvent',{type,touchPoints});
  if(touch){
    await gesture('touchStart',{x:107,y:270});
    await gesture('touchMove',{x:172,y:270});
  }else await page.keyboard.down('d');
  await page.waitForFunction(()=>window.sky.orbit>.32);
  await snap('wrap');
  await page.waitForFunction(()=>window.sky.airTrips===1);
  if(touch)await gesture('touchEnd');else await page.keyboard.up('d');
  await page.waitForFunction(()=>window.sky.rival.fall>.93);
  await snap('down');
  assert.equal(await page.evaluate(()=>window.sky.raid.incoming),0);
  if(touch){
    const a=await page.locator('.skyBoost').boundingBox(),b=await page.locator('.skyRise').boundingBox();
    await gesture('touchStart',{id:1,x:a.x+a.width/2,y:a.y+a.height/2},{id:2,x:b.x+b.width/2,y:b.y+b.height/2});
  }else {
    await page.keyboard.down('Shift');await page.keyboard.down('Space');
  }
  await page.waitForFunction(()=>window.kite.boosting && window.kite.speed>16);
  if(touch)await gesture('touchEnd');
  else { await page.keyboard.up('Shift');await page.keyboard.up('Space'); }
  const stats=await page.evaluate(async()=>{
    const g=window.__game,frame=()=>new Promise(requestAnimationFrame);
    const start=await frame();
    let prev=start,count=0;
    while(prev-start<2300 && g.state==='playing'){prev=await frame();count++;}
    return {fps:Math.round(count*1000/(prev-start)),frames:count,online:g.match.colossus.units[0].active};
  });
  console.log(stats);
  // Follow a moving target with the sight. Only the real held fire input
  // may damage it. This also gives the escort time to finish waking up.
  await page.waitForFunction(()=>window.sky.raid.incoming>0);
  await page.evaluate(()=>{
    const t=window.sky,f=t.flight;
    function track(){
      if(!f.active || t.raid.kills)return;
      const target=t.raid.craft.find(x=>!x.falling && x.firedAt===-Infinity);
      if(target){
        const v=target.pos.clone().sub(t.eye);
        f.aimYaw=Math.atan2(-v.x,-v.z);
        f.aimPitch=Math.atan2(v.y,Math.hypot(v.x,v.z));
      }
      requestAnimationFrame(track);
    }
    track();
  });
  await page.waitForFunction(()=>!!window.sky.locked);
  if(touch){
    const rect=await page.locator('[data-tb="fire"]:visible').first().boundingBox();
    await gesture('touchStart',{x:rect.x+rect.width/2,y:rect.y+rect.height/2});
  }else await page.mouse.down();
  await page.waitForFunction(()=>window.sky.raid.kills>0);
  if(touch)await gesture('touchEnd');else await page.mouse.up();
  await snap('intercept');
  await page.waitForFunction(()=>window.__game.match.colossus.units[0].active);
  if(touch)await page.locator('.skyLand').tap();
  else await use();
  await page.waitForFunction(()=>!window.kite.active && window.sky.seated);
  await snap('land');
  await use();
  await page.waitForFunction(()=>!window.sky.seated && !document.querySelector('#hud.skyMounted'));
  assert.deepEqual(errors,[]);
  console.log('Launch, cable wrap, takedown, boost, interception, wake, recall and exit passed.');
}catch(e){
  if(page){
    await page.screenshot({path:dir+'/error.jpg'}).catch(()=>{});
    console.error(await page.evaluate(()=>[window.__game?.state,window.kite?.phase,window.sky?.orbit,window.sky?.airTrips,
      document.querySelector('.skyOrder')?.innerText,document.querySelector('.skyAction')?.innerText]).catch(()=>null));
  }
  throw e;
}finally{await browser?.close();await server?.close();}
