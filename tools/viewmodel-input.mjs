import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const browser=await chromium.launch({channel:'chrome',headless:true});
const base=process.env.VITE_URL||'http://localhost:5173/';
mkdirSync('node_modules/viewmodel',{recursive:true});
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch});
    page.setDefaultTimeout(60000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    page.on('console',m=>{if(/GPUValidationError|Post-processing failed|shader error/i.test(m.text()))errors.push(m.text().slice(0,140))});
    await page.routeWebSocket('**/*',()=>{});
    await page.goto(base+'review.html?scene=play&size=6&nowarm&hud&quality='+(touch?'low&touch&webgl':'high'));
    await page.waitForFunction(()=>window.review?.game?.vm?.root.visible&&window.review.game.pc.switchT<=0);
    const state=()=>page.evaluate(()=>{
      const {game:g}=window.review;
      return [g.gr.backend,g.state,g.vm.cur,g.match.player.slot.def.id,g.pc.switchT,g.vm.root.visible];
    });
    const start=await state();console.log('initial',start);
    if(touch)await page.locator('#touch [aria-label="SWAP"]').tap();
    else await page.keyboard.press('2');
    await page.waitForFunction(before=>{
      const {game:g}=window.review;
      return g.vm.cur!==before&&g.vm.cur===g.match.player.slot.def.id&&g.pc.switchT<=0;
    },start[2]);
    console.log('switched',await state());
    if(!touch){
      await page.keyboard.press('1');
      await page.waitForFunction(()=>window.review.game.match.player.cur===0&&window.review.game.pc.switchT<=0);
      await page.keyboard.press('i');
      await page.waitForFunction(()=>window.review.game.vm.motion.inspect>0);
      await page.mouse.down({button:'right'});
      await page.waitForFunction(()=>window.review.game.pc.ads>.95);
      await page.mouse.up({button:'right'});
      await page.waitForFunction(()=>window.review.game.pc.ads<.05);
    }
    await page.screenshot({path:'node_modules/viewmodel/'+(touch?'touch':'desktop-input')+'.png'});
    assert.deepEqual(errors,[]);
    console.log(await page.evaluate(()=>{
      const {game:g}=window.review;
      const t=performance.now();
      for(let i=0;i<1000;i++)g.vm.update(.016,g.pc,g.match);
      return {msPerUpdate:(performance.now()-t)/1000,draws:g.gr.frameCalls,triangles:g.gr.frameTris};
    }));
    await page.close();
  }
}finally{await browser.close()}
