// Local smoke test. Run from the repo root with Chrome and playwright-core installed.
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const out=process.env.ARENA_CAPTURES||'node_modules/.arena-review';
const touch=process.argv.includes('--touch');
const webgl=process.argv.includes('--webgl');
mkdirSync(out,{recursive:true});
const server=await createServer({server:{port:5325,host:'127.0.0.1',watch:null,hmr:false}});
await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch});
const errors=[];
page.on('pageerror',error=>{console.error(error);errors.push(error.message);});
page.on('console',m=>{
  if(m.type()==='error'||/validationerror|shader_error|context_lost/i.test(m.text())){
    const msg=m.text().slice(0,550);
    console.error(msg);
    errors.push(msg);
  }
});
const arena=id=>page.locator(`[data-arena="${id}"]:visible`);
const camp=id=>page.locator(`[data-camp="${id}"]:visible`).first();
const snap=async name=>{
  await page.waitForTimeout(220);
  await page.screenshot({path:out+'/'+(touch?'touch-':'')+name+'.jpg',quality:91});
  console.log(name,await page.evaluate(()=>[__game.gr.frameCalls,__game.gr.frameTris,__game.camp?.arena?.mode]));
};
try{
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false}));
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?'+(touch?'arena&touch':'camp&notouch')+(webgl?'&webgl':''),{timeout:90000});
  await page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:90000});
  console.log(await page.evaluate(()=>__game.gr.backend));
  if(!touch){
    await camp('arena').waitFor();
    await snap('table');
    await camp('arena').click();
  }
  await arena('fight').waitFor();
  await snap('loadout');
  await arena('help').click();
  await snap('help');
  await arena('rack').click();
  for(const id of ['axe','maul','sabre','none','kite','longsword']){
    const shield=id==='none'||id==='kite';
    await arena((shield?'shield:':'pick:')+id).click();
    if(shield){
      assert.equal(await arena('pick:sabre').getAttribute('aria-pressed'),'true');
      assert.equal(await page.evaluate(()=>__game.camp.arena.match.player.shield),id);
    }
    if(id==='sabre')assert.equal(await arena('shield:buckler').getAttribute('aria-pressed'),'true');
    assert.equal(await arena((shield?'shield:':'pick:')+id).getAttribute('aria-pressed'),'true');
    if(id!=='longsword')await snap(id);
    await arena('demo').click();
    if(touch){
      await arena('demo').click();
    }else{
      if(id==='kite'||id==='sabre')await page.waitForFunction(()=>__game.camp.arena.match.player.bashing);
      await page.waitForFunction(()=>__game.camp.arena.match.player.combo===3);
      await page.waitForFunction(()=>!__game.camp.arena.demo);
    }
    assert.equal(await arena('demo').innerText(),'Preview combo');
    assert.equal(await page.evaluate(()=>__game.camp.arena.match.player.stamina),100);
  }
  await arena('practice').click();
  await page.waitForFunction(()=>__game.camp.arena.match.phase==='fight');
  assert.deepEqual(await page.evaluate(()=>{
    const a=__game.camp.arena,m=a.match;
    return [m.practice,m.alive(0),m.alive(1),a.controls.target?.id];
  }),[true,1,1,5]);
  await snap('duel');
  if(touch)await arena('pause').tap();
  else await page.keyboard.press('Escape');
  await arena('rack').click();
  await arena('watch').click();
  await page.waitForFunction(()=>__game.camp.arena.match.phase==='fight'&&__game.camp.arena.match.time<72.5);
  await snap('seated');
  if(!touch){
    await page.keyboard.press('F2');
    assert.equal(await arena('next').count(),0);
    await snap('gallery');
    await page.keyboard.press('F2');
  }
  await arena('next').click();
  await arena('zoom').click();
  await snap('zoom');
  assert.equal(await page.evaluate(()=>__game.camp.arena.stage.seatIndex),1);
  await arena('rack').click();
  await arena('shield:kite').click();
  await arena('fight').click();
  await snap('ready');
  await page.waitForFunction(()=>__game.camp.arena.match.phase==='fight');
  if(touch){
    await page.locator('[data-pad="ArenaBash"]').tap();
    await arena('view').tap();
  }else{
    await page.mouse.down({button:'right'});
    await page.mouse.down();
    await page.mouse.up();
  }
  await page.waitForFunction(()=>__game.camp.arena.match.player.bashing);
  if(!touch)await page.mouse.up({button:'right'});
  await snap('bash');
  if(!touch){
    await page.keyboard.press('f');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>__game.camp.arena.match.player.z<2);
    await page.keyboard.up('w');
    await page.mouse.down({button:'right'});
    await page.waitForFunction(()=>__game.camp.arena.match.player.phase==='guard');
    await snap('guard');
    await page.mouse.up({button:'right'});
    await page.keyboard.press('v');
    await snap('pov');
    await page.mouse.down();
    await page.mouse.up();
  }
  await snap('first');
  assert(await page.evaluate(()=>__game.camp.arena.stage.first));
  if(touch)await arena('pause').tap();
  else await page.keyboard.press('Escape');
  await arena('resume').waitFor();
  await snap('pause');
  await arena('resume').click();
  await page.waitForFunction(()=>__game.camp.arena.mode==='play');
  // Advance only the test match clock without waiting out several full rounds.
  await page.evaluate(()=>{
    const a=__game.camp.arena;
    for(let i=0;i<500&&a.match.phase!=='over';i++)a.tick(.5);
  });
  await page.locator('.ar-final').waitFor();
  await snap('result');
  await arena('fight').click();
  assert.equal(await page.evaluate(()=>__game.camp.arena.match.player.hp),100);
  assert.equal(await page.evaluate(()=>__game.camp.arena.match.player.shield),'kite');
  if(touch)await arena('pause').tap();
  else await page.keyboard.press('Escape');
  await arena('camp').click();
  await camp('arena').waitFor();
  assert.equal(await page.locator('#crown-arena').count(),0);
  await camp('quick').click();
  await camp('arena').click();
  await arena('camp').click();
  assert.equal(await page.locator('#wc-panel').getAttribute('data-page'),'quick');
  await camp('training').click();
  await camp('arena').click();
  await arena('camp').click();
  assert.equal(await page.locator('#wc-panel').getAttribute('data-page'),'training');
  assert.deepEqual(errors,[]);
  console.log('Arena smoke passed');
}finally{
  await browser.close();
  await server.close();
}
