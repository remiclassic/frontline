// Run after building. Fresh Chrome profiles only. Hold the same in-game keys
// on a fixed clock so slow graphics drivers never affect the pilot test.
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {preview} from 'vite';
import {chromium} from 'playwright-core';

const live=process.env.BANK_URL;
const server=live?undefined:await preview({build:{outDir:process.env.BANK_DIST||'dist'},preview:{host:'127.0.0.1',port:5494,strictPort:false},logLevel:'error'});
const base=(live||server.resolvedUrls.local[0]+'play.html')+'?debug&nowarm'+(process.env.BANK_GPU?'':'&webgl');
const browser=await chromium.launch({channel:'chrome'});
const shots=process.env.BANK_SHOTS,errors=[];
if(shots)mkdirSync(shots,{recursive:true});
try{
  for(const route of ['alongside','beacon']){
    const pilot=route==='alongside',cape=pilot?'tidekeeper':'dawnfire';
    const page=await browser.newPage({viewport:pilot?{width:1280,height:720}:{width:844,height:390},hasTouch:!pilot});
    page.setDefaultTimeout(110000);
    const url=base+(pilot?'':'&touch');
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,240))});
    page.on('console',m=>{
      if(m.type()==='error'||m.text().includes('Using still captions')){
        errors.push(m.text());console.log(m.text().slice(0,160));
      }
    });
    const click=id=>page.locator('[data-quest="'+id+'"]').click();
    const mode=id=>page.locator('#gull-quay[data-mode="'+id+'"]').waitFor();
    const skip=()=>page.locator('[data-quay-film=skip]').click();
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.warcamp.hearth.v1')));
    const data=()=>page.evaluate(()=>{const q=window.__game.camp.quay;return [q.mode,q.run.phase,q.run.route]});
    const snap=async id=>{
      console.log(route,id);
      if(!shots)return;
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await page.screenshot({path:join(shots,route+'-'+id+'.jpg'),quality:89});
    };
    const drive=(until='end',right=false)=>page.evaluate(({until,right})=>{
      const {input,camp:{quay:q}}=window.__game;
      input.press('KeyW');if(right)input.press('KeyD');
      for(let i=0;i<4400&&q.mode==='play';i++){
        q.advance(1/30);
        if(until==='midway'&&q.run.checkpoint===1)break;
        if(q.run.phase===until)break;
      }
      input.release('KeyW');if(right)input.release('KeyD');
      return q.mode;
    },{until,right});
    await page.goto(url+'&bank');
    await mode('book');
    assert.equal(await page.locator('[data-bank=start]').count(),0);
    await click('first');await mode('book');await click('start');await skip();await click('help');
    assert.equal(await drive(),'film');
    await skip();await click(route);
    assert.equal(await drive(),'film');
    await skip();await click('sign');await click('wear');
    const before=await read();
    assert.equal(before.quay.route,route);
    await click('bank');await mode('book');await snap('book');
    assert.equal((await data())[2],route);
    await click('start');await mode('film');await snap('summons');await skip();
    assert.equal((await read()).quay.bank.look.scarf,'wake');
    await mode('brief');await snap('brief');await click('help');
    assert.deepEqual(await data(),['play',pilot?'inlet':'climb',route]);
    await snap('start');
    if(!pilot){
      const pad=await page.locator('[data-helm=forward]').boundingBox();
      await page.mouse.move(pad.x+12,pad.y+12);await page.mouse.down();
      await page.waitForFunction(()=>window.__game.camp.quay.run.walk>1);
      await page.mouse.up();
    }
    assert.equal(await drive('midway'),'play');
    assert.equal((await read()).quay.bank.stage,'midway');
    await snap('midway');await click('pause');await click('leave');
    await page.goto(url+'&bank');await mode('book');await click('start');await click('help');
    assert.deepEqual(await data(),['play',pilot?'inlet':'signal',route]);
    assert.equal(await drive('landing'),'play');await snap('landing');
    assert.equal(await drive(),'film');await snap('passage');await skip();
    await click('help');await snap('walk');
    assert.equal(await drive('end',!pilot),'talk');await snap('talk');await click('ask');
    await click('listen');
    assert.equal((await read()).quay.bank.first,pilot?'baker':'porter');
    assert.equal(await drive(),'talk');await click('listen');
    await mode('film');await snap('letters');await skip();await mode('notice');await snap('notice');
    await click('post');await skip();await mode('claim');
    assert.equal((await read()).quay.bank.stage,'home');
    await click('claim');await mode('complete');await snap('complete');
    await click('wear');await click('place');await snap('worn');
    const receipt=await read(),{bank,...first}=receipt.quay;
    assert.equal(bank.stage,'complete');
    assert.deepEqual(first,before.quay);assert.equal(receipt.crowns,before.crowns);
    assert.equal(receipt.housing.owned.pilotlamp,1);
    assert.equal(receipt.housing.rooms[201].items.filter(p=>p.id==='pilotlamp'&&p.on).length,1);
    assert.equal(await page.evaluate(()=>window.__game.career.data.look.cape),cape);
    await click('place');await click('watch-home');await skip();
    if(pilot){
      await click('other');await click('start');await skip();await click('help');
      assert.equal((await data())[1],'climb');
      assert.equal(await drive(),'film');await skip();await click('help');
      assert.equal(await drive('end',true),'talk');await click('listen');
      assert.equal(await drive(),'talk');await click('listen');
      await skip();await click('post');await skip();await mode('complete');
    }
    assert.deepEqual(await read(),receipt);
    await click('visit');await page.waitForFunction(()=>!window.__game.camp.quay);await snap('post');
    await page.goto(url+'&bank');await mode('complete');
    assert.equal(await page.evaluate(()=>window.__game.career.data.look.cape),cape);
    assert.deepEqual(await read(),receipt);
    await page.close();
    if(!pilot){
      // Moving from a preview to the public site must import only the
      // signed first chapter, even if the source camp has already continued.
      const fresh=await browser.newPage();
      fresh.setDefaultTimeout(110000);
      await fresh.goto(url+'&bank');
      await fresh.locator('[data-bank=transfer]').click();
      const pending=fresh.waitForEvent('filechooser');
      await fresh.locator('[data-bank=file]').click();
      const backup={app:'frontline',data:{'frontline.warcamp.hearth.v1':JSON.stringify(receipt)}};
      await (await pending).setFiles({name:'camp.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
      await fresh.locator('[data-bank=import]').click();
      await fresh.locator('[data-bank=start]').waitFor();
      const imported=await fresh.evaluate(()=>JSON.parse(localStorage.getItem('frontline.warcamp.hearth.v1')));
      assert.deepEqual(imported.quay,before.quay);
      assert.equal(imported.housing?.owned?.pilotlamp,undefined);
      assert.equal(imported.crowns,before.crowns);
      await fresh.close();
      console.log('Signed notice transfer passed.');
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Both chapters and duties, both conversation orders, checkpoint, capes, lamp, notice, practice and refresh passed.');
}finally{await browser.close();await server?.close()}
