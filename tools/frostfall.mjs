// Run with node tools/frostfall.mjs [--gpu | --touch | --walk] [--built].
// New browser profiles only. Skip the walk between locations but use the real
// UI, interaction prompts, timers, record/loot writes and return to Warcamp.
import {createServer,preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const has=name=>process.argv.includes('--'+name);
const touch=has('touch'),gpu=has('gpu'),built=has('built'),walk=has('walk');
const dir='node_modules/.frostfall/'+(walk?'walk':touch?'touch':gpu?'gpu':'gl');
mkdirSync(dir,{recursive:true});
const address={host:'127.0.0.1',port:5645+Number(touch)+Number(gpu)*2};
const server=built?await preview({preview:address,build:{outDir:process.env.FROSTFALL_DIST||'dist'}}):
  await createServer({server:{...address,hmr:false,watch:null},cacheDir:dir+'/vite',logLevel:'error'});
if(!built)await server.listen();
let browser;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const viewport=touch?{width:844,height:390}:{width:1366,height:768};
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,240))}});
  page.setDefaultTimeout(60000);
  const click=async selector=>{
    const el=page.locator(selector+':visible').first();
    await (touch?el.tap():el.click());
  };
  const snap=async name=>{
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:90,timeout:35000});
    console.log(name,await page.evaluate(()=>[__game.state,__game.match?.time,document.querySelector('#ffHud')?.innerText]));
  };
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false,showFps:false})));
  const url=server.resolvedUrls.local[0]+'play.html?'+(walk?'webgl&notouch&frostfall':
    'nowarm&'+(gpu?'':'webgl&')+(touch?'touch&frostfall':gpu?'notouch&frostfall':'notouch&camp'));
  await page.goto(url);
  await page.waitForFunction(()=>window.__game?.state==='menu'||document.querySelector('[role=alert]'));
  const info=await page.evaluate(()=>[__game.gr.backend,__game.gr.gpuName]);
  console.log({info,viewport});
  assert.equal(info[0],gpu?'WebGPU':'WebGL 2');
  if(!touch&&!gpu&&!walk){
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-camp="modal:frostfall"]');
    await snap('table');
    await click('[data-camp="modal:frostfall"]');
  }
  await page.waitForSelector('[data-act="frost-play"]');
  await snap('prep');
  assert.equal(await page.locator('[data-act=frost-pin]').count(),29);
  await click('[data-act=frost-mission][data-v=aurora]');
  assert.equal(await page.locator('[data-act=frost-pin][data-v=tram]').count(),1);
  await click('[data-act=frost-mission][data-v=watch]');
  const deploy=async()=>{
    await click('[data-act=frost-play]');
    await page.waitForFunction(()=>window.__game?.state==='playing'&&__game.match?.time>.15);
  };
  await deploy();
  await snap('yard');
  const status=await page.evaluate(()=>[__game.match.player.pos.toArray(),__game.input.active,__game.loadMs,__game.match.frostfall.wild.beasts.length]);
  console.log('spawn / active / map build ms / beasts',status);
  if(!status[1])await page.mouse.click(viewport.width/2,viewport.height/2);
  if(touch){
    const stick=await page.locator('#touch .t-stick').boundingBox();
    assert.ok(stick);
    const x=stick.x+stick.width/2,y=stick.y+stick.height/2;
    const session=await page.context().newCDPSession(page);
    const swipe=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    await swipe('touchStart',[{x,y}]);
    await swipe('touchMove',[{x,y:y-stick.height*.6}]);
    await page.waitForFunction(()=>__game.match.player.pos.z<111,null,{timeout:8000});
    await swipe('touchEnd',[]);
    await session.detach();
    console.log('Verified movement using the touch stick');
  }
  const chart=()=>touch?click('[data-tb=map]'):page.keyboard.press('m');
  const use=()=>touch?click('[data-tb=ctx-E]'):page.keyboard.press('e');
  const move=async(x,y,z,yaw=0,pitch=-.16)=>{
    await page.evaluate(([x,y,z,yaw,pitch])=>{
      const g=__game;
      g.match.player.pos.set(x,y,z);
      g.pc.yaw=yaw;
      g.pc.pitch=pitch;
    },[x,y,z,yaw,pitch]);
    await page.waitForFunction(([x,z])=>Math.hypot(__game.match.player.pos.x-x,__game.match.player.pos.z-z)<1,[x,z]);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  };
  const follow=async route=>{
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    for(const [x,z] of route){
      await page.waitForFunction(([x,z])=>{
        const g=__game,p=g.match.player.pos;
        g.pc.yaw=Math.atan2(p.x-x,p.z-z);
        return Math.hypot(p.x-x,p.z-z)<1;
      },[x,z],{timeout:18000});
      if(walk)console.log('escort / m from player',x,z,await page.evaluate(()=>{
        const m=__game.match;
        return m.squad.slice(1).map(s=>Math.round(s.pos.distanceTo(m.player.pos)));
      }));
    }
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
  };
  if(!touch&&!gpu){
    // Walk out of the protected yard, turn at the crossing and enter Finch.
    await follow([[0,95],[-25,95],[-25,77]]);
    await page.evaluate(()=>{__game.pc.pitch=-.25});
  }else await move(-25,8,77,0,-.4);
  await page.waitForFunction(()=>__game.pc.prompt.includes('Search'));
  await snap('clinic');
  await use();
  await page.waitForFunction(()=>__game.frost.ledger.run.bag.length===1);
  await chart();
  await page.waitForSelector('#modalBox[data-page=frostChart] .ffAtlas');
  if(!walk)await click('[data-act=frost-layer][data-v=rail]');
  const routeId=walk?'exit0':'exit2';
  await click('[data-act=frost-pin][data-v='+routeId+']');
  assert.equal(await page.evaluate(()=>__game.frost.waypoint),routeId);
  await snap('chart');
  await click('footer [data-act=frost-return]');
  if(!touch&&!gpu&&!walk){
    await page.evaluate(()=>__game.pause());
    await click('#pause [data-act=quit]');
    await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp);
    await page.goto(server.resolvedUrls.local[0]+'play.html?webgl&notouch&nowarm&frostfall');
    await page.waitForSelector('[data-act=frost-play]');
    await snap('resume');
    await deploy();
    assert.equal(await page.evaluate(()=>__game.frost.ledger.run.bag.length),1);
    assert.equal(await page.evaluate(()=>__game.frost.target.id),'exit2');
  }
  const sample=n=>page.evaluate(async n=>{
    const g=__game;
    const t=performance.now();
    let calls=0,tris=0;
    for(let i=0;i<n;i++){
      await new Promise(r=>requestAnimationFrame(r));
      calls+=g.gr.frameCalls;
      tris+=g.gr.frameTris;
    }
    return {frames:n,ms:Math.round(performance.now()-t),calls:Math.round(calls/n),triangles:Math.round(tris/n)};
  },n);
  console.log('clinic sample',await sample(touch?90:240));
  if(walk){
    await page.evaluate(()=>{__game.pc.pitch=-.1});
    await follow([[-25,94],[0,94],[14,100],[100,100]]);
    console.log('Walked from Lantern Yard through the clinic to the convoy');
  }else if(!touch&&!gpu){
    await page.waitForFunction(()=>__game.match.time>3.3);
    await move(-25,16,75,-.75,-.22);
    await snap('roof');
    await move(40,8,50,Math.PI/2,-.08);
    await snap('street');
    console.log('street sample',await sample(120));
  }
  if(!walk)await move(0,3,-33);
  await page.waitForFunction(text=>__game.pc.prompt.includes(text),walk?'Call convoy':'quietly');
  await snap('exit');
  await use();
  await page.waitForFunction(exit=>__game.frost.escape.index===exit||__game.match.over,walk?0:2);
  await page.waitForSelector('#results.ffReport.show');
  await snap('report');
  const report=await page.evaluate(()=>__game.frost.ledger.state.report);
  assert.ok(report.completed&&report.result==='extracted'&&report.secured.length===1);
  await click('#results [data-act=locker]');
  await page.waitForSelector('#locker .lk-frost');
  const find=report.secured[0];
  assert.ok((await page.locator('#locker .lk-right').innerText()).includes(find.name));
  await snap('locker');
  if(find.gear){
    await click('#locker .lk-row .lk-link');
    assert.ok((await page.locator('#locker .lk-right h2').first().innerText()).includes(find.name));
  }
  await click('#locker .lk-close');
  await page.waitForSelector('#results.ffReport.show');
  if(!touch&&!gpu&&!walk){
    await click('#results [data-act=frost-open]');
    await click('[data-act=frost-team][data-v=solo]');
    await deploy();
    await move(-25,8,77);
    await use();
    await page.waitForFunction(()=>__game.frost.ledger.run.bag.length===1);
    const id=await page.evaluate(()=>{
      const g=__game,m=g.match;
      const id=g.frost.ledger.run.bag[0].id;
      m.kill(m.player);
      return id;
    });
    await page.waitForSelector('#results.ffReport.show');
    await snap('defeat');
    await click('#results [data-act=frost-open]');
    await deploy();
    await move(-25,8,77);
    await page.waitForFunction(()=>__game.pc.prompt.includes('Recover'));
    await use();
    await page.waitForFunction(()=>__game.frost.ledger.run.bag.length===1);
    assert.deepEqual(await page.evaluate(()=>[__game.frost.ledger.run.bag[0].id,!!__game.frost.ledger.state.death]),[id,false]);
    await move(0,8,112);
    await use();
    await page.waitForFunction(()=>__game.frost.ledger.run.secured.length===1);
    await move(100,8,100,Math.PI,-.14);
    await use();
    await page.waitForFunction(()=>__game.frost.escape.index===0);
    await page.waitForSelector('#results.ffReport.show');
    assert.deepEqual(await page.evaluate(()=>__game.frost.ledger.state.report.secured.map(i=>i.id)),[id]);
    console.log('Verified second trip, death, recovery, courier and convoy verdict');
  }
  await click('#results [data-act=quit]');
  await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp&&!__game.frost);
  if(touch){
    await page.evaluate(()=>__game.startTraining('parkour'));
    await page.waitForFunction(()=>__game.state==='playing'&&__game.match?.time>.25);
    assert.ok(await page.evaluate(()=>__game.training&&!__game.match.frostfall&&__game.mapId!=='frostfall'&&
      !document.querySelector('#ffHud, #ui.frostfall')));
    console.log('Verified return to regular training');
  }
  assert.deepEqual(errors,[]);
  console.log('Passed',info[0]);
}finally{
  await browser?.close();
  await server.close();
}
