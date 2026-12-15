import { strict as assert } from 'node:assert';
import { createServer, preview } from 'vite';
import { chromium } from 'playwright-core';

const config={host:'127.0.0.1',port:5597};
const production=process.argv.includes('--production');
const server=production?await preview({preview:config}):await createServer({server:{...config,hmr:false,watch:null},logLevel:'error'});
if(!production)await server.listen();
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300));});
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false})));
  await page.goto(server.resolvedUrls.local[0]+'play.html?webgl&nowarm&notouch');
  const action=id=>page.locator('[data-camp="'+id+'"]');
  await action('march-play').waitFor().catch(async err=>{
    console.error(await page.evaluate(()=>document.body.innerText.slice(0,500)));
    throw err;
  });
  const snap=name=>page.screenshot({path:'node_modules/.march-check/'+name+'.jpg',quality:85});
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all(['.march-landscape','.march-art'].map(selector=>{
      const photo=new Image();
      photo.src=getComputedStyle(document.querySelector(selector)).backgroundImage.match(/url\("([^"]+)"\)/)[1];
      return photo.decode();
    }));
    await Promise.all(document.querySelector('.march-brief').getAnimations({subtree:true})
      .filter(a=>Number.isFinite(a.effect.getTiming().iterations)).map(a=>a.finished));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  assert.deepEqual(await page.locator('.march-art').evaluateAll(art=>art.map(el=>getComputedStyle(el).backgroundPositionX)),['0%','50%','100%']);
  const landscape=page.locator('.march-landscape');
  assert.equal(await page.locator('.march-scene video').count(),0);
  await snap('brief');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.march-landscape')).transform==='none');
  await snap('reduced');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>document.querySelector('.march-landscape').getAnimations().length>0);
  await page.evaluate(()=>Promise.all(document.querySelector('.march-brief').getAnimations({subtree:true})
    .filter(a=>Number.isFinite(a.effect.getTiming().iterations)).map(a=>a.finished)));
  for(const [width,height] of [[844,390],[390,844],[320,568],[667,375],[768,1024],[1280,720]]){
    await page.setViewportSize({width,height});
    const checks=await landscape.evaluate(el=>{
      const a=el.getAnimations()[0], duration=a.effect.getTiming().duration;
      a.pause();
      const positions=[];
      for(let i=0;i<=40;i++){
        a.currentTime=duration*i/40;
        const rect=el.getBoundingClientRect();
        if(rect.left>0 || rect.top>0 || rect.bottom<innerHeight || rect.right<innerWidth)
          throw Error('Exposed backdrop edge');
        const menu=document.querySelector('.march-brief').getBoundingClientRect();
        positions.push([rect.x,rect.y,rect.width,menu.x,menu.y]);
      }
      a.play();
      return positions;
    });
    assert.deepEqual(checks.at(-1),checks[0]);
    assert.notEqual(checks[10][2],checks[0][2]);
    assert.ok(checks.every(row=>row[3]===checks[0][3] && row[4]===checks[0][4]));
    await snap(width===844?'compact':'brief-'+width);
    const overflow=await page.locator('#wc-panel').evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth]);
    console.log('Opening overflow',width,height,overflow);
    assert.deepEqual(overflow,[0,0]);
  }
  await page.setViewportSize({width:1280,height:720});
  await action('all-modes').click();
  assert.equal(await landscape.count(),0);
  await action('march-menu').click();
  for (const role of ['rifleman','leader','medic']) {
    await action('march-role:'+role).click();
    assert.equal(await page.locator('.march-roles [aria-pressed=true]').getAttribute('data-camp'),'march-role:'+role);
  }
  await action('march-play').click();
  await page.waitForFunction(()=>window.__game.state==='playing');
  const result=await page.evaluate(()=>{
    const m=window.__game.match;
    return [m.battle.flagship,m.player.cls,m.player.team,m.squad.length,m.duration];
  });
  console.log(result);
  assert.deepEqual(result,[true,'medic',0,3,900]);
  await snap('opening');
  await page.evaluate(()=>{
    const m=window.__game.match;
    const a=m.objectives[0];
    m.player.pos.set(a.def.x,m.terrain.heightAt(a.def.x,a.def.z),a.def.z);
  });
  await page.locator('#sectorChoice[open]').waitFor();
  await page.evaluate(async()=>{
    const art=new Image();
    art.src=getComputedStyle(document.querySelector('#sectorChoice')).getPropertyValue('--heroes').split('"')[1];
    await art.decode();
    await Promise.all(document.querySelector('#sectorChoice').getAnimations({subtree:true}).map(a=>a.finished));
  });
  await snap('reward');
  for(const [width,height] of [[844,390],[390,844],[1280,720]]){
    await page.setViewportSize({width,height});
    const overflow=await page.locator('#sectorChoice').evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth]);
    console.log('Upgrade overflow',width,height,overflow);
    if(width!==1280)await snap('reward-'+width);
  }
  await page.keyboard.press('2');
  await page.waitForFunction(()=>window.__game.match.rewards.ranks.Commander===1);
  // Skip the intervening sectors to exercise the last stand and replay flow.
  await page.evaluate(()=>{
    const m=window.__game.match;
    const g=m.objectives.at(-1);
    for(const o of m.objectives){o.owner=0;o.control=-1;}
    m.player.pos.set(g.def.x,m.terrain.heightAt(g.def.x,g.def.z),g.def.z);
    const u=m.colossus.units[0];
    u.active=true;
    u.target=g.idx;
    u.pos.set(582,59,-15);
    m.ev.emit('capture',{obj:g,team:0});
    m.mode.tick(m,11.25);
    m.colossus.assault.chains.tick(3);
    if(!m.colossus.assault.chains.release(1,'hit'))throw Error('Wrist did not latch');
    m.mode.tick(m,13);
  });
  await page.locator('[data-act=again]:visible').first().waitFor();
  assert.equal(await page.evaluate(()=>window.__game.match.winner),0);
  await snap('victory');
  await page.locator('[data-act=again]:visible').first().click();
  await page.waitForFunction(()=>window.__game.state==='playing');
  assert.deepEqual(await page.evaluate(()=>{
    const m=window.__game.match;
    return [m.player.cls,m.squad.length,m.rewards.ranks.Commander,m.objectives[0].owner];
  }),['medic',3,0,-1]);
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
