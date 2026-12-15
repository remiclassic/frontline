// Build first. Requires local Chrome and playwright-core. Uses a fresh local profile.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {strict as assert} from 'node:assert';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';

const server=await preview({build:{outDir:process.env.QUAY_DIST||'dist'},preview:{host:'127.0.0.1',port:5487,strictPort:false},logLevel:'error'});
const base=server.resolvedUrls.local[0]+'play.html?debug&nowarm'+(process.env.QUAY_GPU?'':'&webgl');
const browser=await chromium.launch({channel:'chrome'});
const shots=process.env.QUAY_SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const errors=[];
try{
  for (const route of ['alongside','beacon']){
    const mobile=route==='beacon';
    const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},hasTouch:mobile});
    page.setDefaultTimeout(65000);
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,240))});
    page.on('console',m=>{
      if(m.type()==='error'||m.text().includes('Using still captions for Gull Quay')){
        errors.push(m.text());console.log(m.text().slice(0,160));
      }
    });
    const click=async id=>page.locator('[data-quest="'+id+'"]').click();
    const mode=async state=>page.locator('#gull-quay[data-mode="'+state+'"]').waitFor();
    const phase=async name=>page.waitForFunction(n=>window.__game.camp.quay?.run.phase===n,name);
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.warcamp.hearth.v1')));
    const skip=()=>page.locator('[data-quay-film=skip]').click();
    const snap=async name=>{
      console.log(route,name);
      if(!shots)return;
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await page.screenshot({path:join(shots,route+'-'+name+'.jpg'),quality:90});
    };
    await page.goto(base+(mobile?'&quay&touch':''));
    if(!mobile){
      await page.locator('.march-links [data-camp=blackwake]').waitFor();await snap('march');
      await page.locator('.march-links [data-camp=blackwake]').click();
      await page.locator('[data-wake=first]').click();
    }
    await mode('book');await snap('book');
    await click('start');await mode('film');await snap('intro');
    await skip();await mode('race');await snap('brief');
    const crowns=(await read()).crowns;
    await click('help');await mode('play');await snap('race');
    const hold=async()=>{
      if(!mobile)return page.keyboard.down('w');
      const pad=await page.locator('[data-helm=forward]').boundingBox();
      await page.mouse.move(pad.x+15,pad.y+15);await page.mouse.down();
    };
    const release=()=>mobile?page.mouse.up():page.keyboard.up('w');
    await hold();
    await page.waitForFunction(()=>window.__game.camp.quay.run.gate===1);
    await snap('running');await mode('film');await release();await snap('turn');
    await skip();await mode('choice');await snap('decision');
    assert.equal((await read()).quay.stage,'decision');
    await click('watch-turn');await skip();await mode('choice');
    await click(route);await mode('play');assert.equal((await read()).quay.route,route);
    await snap('rescue');
    await click('pause');await click('leave');
    await page.goto(base+'&quay'+(mobile?'&touch':''));
    await mode('book');await click('start');await mode('play');
    await click('guide');await hold();
    if(mobile){
      await phase('walk');await snap('stairs');await phase('light');await snap('beacon');
    }else{
      await page.waitForFunction(()=>window.__game.camp.quay.run.phase==='boarding'&&window.__game.camp.quay.run.travel>1.22);
      await snap('boarding');await phase('return');await snap('passengers');
    }
    await phase('arrival');await snap('arrival');
    await mode('film');await release();await snap('pier');
    if(!mobile){
      await page.locator('[data-quay-film=auto]').click();
      await page.locator('[data-quay-film=next]').click();
      await page.locator('[data-quay-film=next]').click();
      await snap('photo');
      await page.locator('[data-quay-film=back]').click();
      await page.locator('[data-quay-film=auto]').click();
    }
    await skip();await mode('notice');await snap('notice');
    assert.equal((await read()).crowns,crowns);
    await click('sign');await mode('complete');await snap('reward');
    const record=await read();
    assert.equal(record.crowns,crowns+2);assert.equal(record.quay.gold,false);
    assert.equal(record.quay.stage,'complete');assert.equal(record.quay.route,route);
    await click('wear');await snap('worn');
    assert.equal(await page.evaluate(()=>window.__game.career.data.look.scarf),'wake');
    await click('watch-pier');await skip();await mode('complete');
    await click('visit');await page.waitForFunction(()=>!window.__game.camp.quay);
    await snap('east-bridge');
    await page.goto(base+'&quay');
    await mode('complete');
    assert.deepEqual(await read(),record);
    assert.equal(await page.evaluate(()=>window.__game.career.data.look.scarf),'wake');
    // Run the optional modes on a fixed clock so steering accuracy doesn't
    // depend on the test runner's GPU. Only the game's input keys are driven.
    if(!mobile){
      await click('alternate');await click('guide');
      const practice=await page.evaluate(()=>{
        const {input,camp:{quay:q}}=window.__game;
        input.press('KeyW');
        for(let i=0;i<1800&&q.mode==='play';i++)q.advance(1/30);
        input.release('KeyW');
        return [q.run.route,q.run.lit,q.mode];
      });
      assert.deepEqual(practice,['beacon',2,'film']);
      await skip();await mode('complete');
      assert.deepEqual(await read(),record);
      await click('trial');await click('go');
      const finish=await page.evaluate(()=>{
        const {input,camp:{quay:q}}=window.__game;
        function steer(key,seconds,gate){
          if(key)input.press(key);
          for(let i=0;i<Math.round(seconds*120)&&q.mode==='play'&&q.run.gate!==gate;i++)q.advance(1/120);
          if(key)input.release(key);
        }
        input.press('KeyW');
        steer('',10,1);steer('KeyA',.37);steer('',8,2);steer('KeyD',.8);steer('',8,3);
        input.release('KeyW');
        return [q.mode,q.run.gate,q.run.assisted];
      });
      assert.deepEqual(finish,['result',3,false]);
      await snap('trial');
      const improved=await read();
      assert.ok(improved.quay.best>0&&improved.quay.best<20);
      assert.deepEqual(improved,{...record,quay:{...record.quay,best:improved.quay.best,gold:true}});
      await click('book');await click('wear');await snap('gold');
      await page.goto(base+'&quay');await mode('complete');
      assert.deepEqual(await read(),improved);
      assert.equal(await page.evaluate(()=>window.__game.career.data.look.scarf),'wakegold');
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Both routes, practice, time trial, reload, films, once-only crowns and both equipped scarves passed.');
}finally{await browser.close();await server.close()}
