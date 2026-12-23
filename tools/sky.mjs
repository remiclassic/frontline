// Browser checks for turret input, a live interception, two-ankle trip, zip
// and a staged chain rescue. Aim at moving objects without relying on pixels.
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { createServer, preview } from 'vite';
import { chromium } from 'playwright-core';

const touch=process.argv.includes('--touch'),prod=process.argv.includes('--production');
const config={host:'127.0.0.1',port:5681};
const server=prod?await preview({preview:config}):await createServer({
  cacheDir:'node_modules/.sky-check/cache',server:{...config,hmr:false,watch:null},logLevel:'error'});
if(!prod)await server.listen();
const dir='node_modules/.sky-check/'+(touch?'touch':'desktop');
mkdirSync(dir,{recursive:true});
let browser;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},
    hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(60000);
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,220));});
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',
    JSON.stringify({quality:'low',autoQuality:false,dynRes:false,hints:false,master:0})));
  await page.goto(server.resolvedUrls.local[0]+'play.html?nowarm&'+
    (process.argv.includes('--gpu')?'':'webgl&')+(touch?'touch':'notouch'));
  const play=page.locator('[data-camp="march-play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>window.__game?.match?.time>.1 && window.__game.state==='playing');
  const snap=async name=>{
    await page.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res))));
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:92});
    console.log(name,await page.evaluate(()=>{
      const g=window.__game,t=g.match.colossus.assault.turrets;
      return [g.gr.backend,g.pc.prompt,t.aimed?.label,t.raid.kills,t.trips,g.gr.frameCalls,g.gr.frameTris];
    }));
  };
  const use=async()=>touch?page.locator('[data-tb="ctx-E"]:visible,[data-tb="use"]:visible').first().tap():page.keyboard.press('e');
  const cable=async()=>{
    if(touch)return page.locator('.skyCable:visible').tap();
    await page.mouse.down({button:'right'});
    await page.mouse.up({button:'right'});
  };
  await page.evaluate(()=>{
    const g=window.__game,m=g.match,t=m.colossus.assault.turrets;
    if(!g.touch)g.input.windowed=true;
    window.sky=t;
    window.sight=pos=>{
      const d=pos.clone().sub(t.eye);
      t.station.yaw=Math.atan2(-d.x,-d.z);
      t.station.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
    };
  });
  await snap('opening');
  assert.ok(await page.evaluate(()=>!!window.sky.near()));
  await use();
  await page.waitForFunction(()=>window.sky.seated && window.sky.raid.incoming);
  await snap('seat');
  await page.evaluate(()=>{
    const t=window.sky;
    function track(){
      const f=t.raid.craft.find(f=>!f.falling);
      if(t.raid.kills || !f || !t.seated)return;
      window.sight(f.pos);
      requestAnimationFrame(track);
    }
    track();
  });
  await page.waitForFunction(()=>window.sky.locked);
  let finger;
  if(touch){
    const rect=await page.locator('[data-tb="fire"]:visible').first().boundingBox();
    finger=await page.context().newCDPSession(page);
    await finger.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
  } else await page.mouse.down();
  await page.waitForFunction(()=>window.sky.raid.kills>0);
  if(touch)await finger.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  else await page.mouse.up();
  await snap('intercept');
  const hook=async label=>{
    await page.evaluate(label=>window.sight(window.sky.targets.find(t=>t.label===label).pos),label);
    await page.waitForFunction(label=>window.sky.aimed?.label===label,label);
    await cable();
    console.log('Cast',label);
  };
  await hook('Front ankle');
  await page.waitForFunction(()=>window.sky.tripLeft>0);
  await snap('snare');
  await hook('Rear ankle');
  await page.waitForFunction(()=>window.sky.trips===1 && window.sky.rival.fall>.95);
  await snap('toppled');
  await hook('Board deck');
  await page.waitForFunction(()=>window.sky.boarding);
  await page.waitForFunction(()=>!window.sky.seated);
  await snap('deck');
  assert.equal(await page.evaluate(()=>window.sky.near()?.deck),true);
  await use();
  await page.waitForFunction(()=>window.sky.station?.deck);
  await snap('mounted');
  await page.evaluate(()=>{
    const m=window.__game.match,c=m.colossus,u=c.units[0];
    u.active=true;u.kneel=0;u.target=1;u.trip=u.order=u.operation=undefined;
    u.pos.set(-464,32,-38);u.deck.set(-464,74,-38);
    m.objectives[0].owner=0;m.objectives[0].control=-1;
    for(let i=0;i<290;i++){m.time+=1/60;c.update(1/60);}
  });
  await page.waitForFunction(()=>window.sky.targets.some(t=>t.kind==='free'));
  await hook('Free shield');
  await snap('rescue');
  await page.waitForFunction(()=>window.__game.match.colossus.assault.chains.phase==='resolved');
  await use();
  await page.waitForFunction(()=>!window.sky.seated && !document.querySelector('#hud.skyMounted'));
  assert.deepEqual(errors,[]);
  console.log('Passed interception, trip, grapple, arm rescue and exit.');
} finally { await browser?.close();await server.close(); }
