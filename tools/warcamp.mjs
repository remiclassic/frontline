// Local end-to-end run. Uses Chrome and the optional Playwright installation used by realms-check.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {writeFileSync,mkdirSync} from 'node:fs';
import {createServer,preview} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2),gl=opts.includes('--webgl');
const out='docs/warcamp/'+(opts[0]||'core')+'/';
mkdirSync(out,{recursive:true});
const server=opts.includes('--production')?await preview({preview:{port:5274,host:'127.0.0.1'}}):await createServer({server:{watch:null,hmr:false,port:5273,host:'127.0.0.1'},logLevel:'error'});
if(!opts.includes('--production'))await server.listen();
const browser=await chromium.launch({channel:'chrome'});
const errors=[],report={errors};
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='error'||/validationerror|shader_error|context_lost|post-processing failed/i.test(m.text())){errors.push(m.text().slice(0,500));console.log(errors.at(-1))}});
  const url=server.resolvedUrls.local[0]+'play.html?'+(gl?'webgl':'');
  const snap=async name=>{await page.waitForTimeout(300);await page.screenshot({path:out+name+'.jpg',quality:90})};
  const click=async id=>page.locator('[data-camp="'+id+'"]:visible').first().click();
  const key=k=>page.keyboard.press(k);
  const hold=async (k,ms)=>{await page.keyboard.down(k);await page.waitForTimeout(ms);await page.keyboard.up(k)};
  const ready=()=>page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu',null,{timeout:65000});
  const measure=()=>page.evaluate(async()=>{
    const g=__game, frames=[],calls=[],tris=[];
    for(let i=0;i<110;i++){
      frames.push(await new Promise(requestAnimationFrame));
      calls.push(g.gr.frameCalls);tris.push(g.gr.frameTris);
    }
    const times=frames.slice(1).map((n,i)=>n-frames[i]).sort((a,b)=>a-b);
    const mean=a=>+(a.reduce((s,n)=>s+n,0)/a.length).toFixed(2);
    return {backend:g.gr.backend,gpu:g.gr.gpuName,quality:g.settings.data.quality,resolution:[g.gr.renderer.domElement.width,g.gr.renderer.domElement.height],meanMs:mean(times),p95Ms:times[Math.floor(times.length*.95)],draws:mean(calls),triangles:mean(tris),heapMB:performance.memory?.usedJSHeapSize/1048576,...g.gr.renderer.info.memory};
  });
  await page.goto(url);await ready();console.log('booted');
  await snap('arrival');
  await key('Enter');await snap('plaza');
  report.camp=await measure();console.log(report.camp);
  if(opts.includes('--art')){
    await key('F2');await snap('hero');
    const vista=async(name,x,z,yaw,pitch,hour=17.65)=>{
      await page.evaluate(([x,z,yaw,pitch,hour])=>{
        const c=__game.camp;c.walker.teleport(x,z,yaw);c.walker.pitch=pitch;c.alpine.set(hour,'clear');
      },[x,z,yaw,pitch,hour]);
      await snap(name);
    };
    await vista('court',0,7,0,.17);
    await vista('market',4,12,-2.3,-.1);
    await vista('barracks',-4,10,1.5,-.11);
    await vista('stairs',0,-12,0,.15);
    await vista('table',0,-26,0,-.23);
    await vista('night',0,24,0,-.11,23);
    await vista('sunrise',-2,-10,Math.PI,-.1,6.1);
    await vista('river',101,-40,-1.57,-.08,12);
    await vista('gallery',-13,5,-.39,.15);
    await vista('home',0,27,0,-.125);
    await key('F2');
    for(const [station,name] of [['gate','Lieutenant Reed'],['market','Fern'],['motor','Cog'],['gate','Lieutenant Reed']]){
      await key('m');await click('pin:'+station);await click('go:'+station);
      await snap(station+'-prompt');
      console.log(station,await page.locator('#wc-use').innerText());
      await key('e');await snap(station+'-npc');
      assert.equal(await page.locator('#wc-title').textContent(),name);
      await click('reply:ask');await snap(station+'-voice');
      await click('reply:post');await snap(station+'-delivery');
      await click('greet');
    }
    assert(await page.evaluate(()=>__game.camp.conversations.complete));
    await page.reload();await ready();
    assert(await page.evaluate(()=>__game.camp.conversations.complete));
    report.courier=true;
  } else {
  await hold('w',640);
  assert(await page.evaluate(()=>__game.camp.walker.z<26));
  await key('v');await page.waitForFunction(()=>__game.camp.walker.first);await snap('first');
  await key('v');await key('m');await snap('map');
  await click('pin:command');await click('go:command');await snap('table');
  await key('e');await snap('orders');
  assert.equal(await page.locator('#wc-title').textContent(),'Grand War Table');
  await key('Escape');await key('q');await snap('quick');
  await click('armory');await snap('armory');
  await key('Escape');await key('Escape');await key('m');
  await click('pin:training');await click('go:training');await key('e');await click('practice:range');
  await snap('range');
  await page.mouse.click(683,384);await page.waitForTimeout(300);await page.mouse.click(683,384);
  await page.waitForFunction(()=>document.getElementById('wc-activity').textContent.includes('pts'));
  report.practice=await page.locator('#wc-activity').innerText();
  await page.evaluate(()=>__game.input.press('Escape'));await page.evaluate(()=>__game.input.release('Escape'));
  await page.waitForFunction(()=>!__game.camp.practice.active);
  console.log('range',report.practice);
  assert.match(report.practice,/15 pts/);
  await page.evaluate(()=>document.exitPointerLock());
  await key('b');await click('fit:class-medic');await click('fit:choose');await click('fit:save-1');
  await snap('barracks');
  await key('Escape');await key('i');await click('fit:kit-aid');await click('fit:equip');
  await snap('kit');
  await key('Escape');await key('q');await click('tailor');await click('fit:look-woodland');await snap('tailor');
  await key('Escape');await click('motor');await snap('garage');
  await click('car:1');await click('car:0');await click('drive');await hold('w',1050);await snap('drive');
  report.motor=await page.evaluate(()=>__game.camp.motor.vehicle?.pos.z);
  assert(report.motor<9);await key('r');await key('e');
  await page.reload();await ready();
  assert.equal(await page.evaluate(()=>__game.choice.cls),'medic');
  await key('p');await click('modal:realm');await snap('campaign');
  await key('Escape');await click('mode:siege');
  await page.waitForFunction(()=>__game.state==='deploy');await snap('deploy');
  assert.equal(await page.evaluate(()=>__game.match.battle.mode),'siege');
  await page.click('[data-act=dep-menu]');await ready();
  await key('q');await click('play');
  await page.waitForFunction(()=>__game.state==='playing');
  await snap('battle');
  report.deployed=await page.evaluate(()=>({cls:__game.match.player.cls,kit:__game.match.player.kit}));
  assert.deepEqual(report.deployed,{cls:'medic',kit:'aid'});
  report.battle=await measure();
  await page.evaluate(()=>__game.pause());
  await page.click('[data-act=quit]');await ready();await snap('return');
  console.log('deployment',report.deployed);
  }
  assert(!errors.length,errors[0]);
}finally{
  writeFileSync(out+'report.json',JSON.stringify(report,null,2));
  await browser.close();await server.close();
}
