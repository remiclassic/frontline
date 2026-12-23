// Mobile battlefield regression. Run with Chrome and playwright-core available.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const webgpu = process.argv.includes('--webgpu');
const config = { configFile:false, logLevel:'error', build:{outDir:'node_modules/.graphics-recovery'+(webgpu?'-gpu':''),rollupOptions:{input:'play.html'}} };
await build(config);
const server=await preview({...config,preview:{host:'127.0.0.1',port:5601}});
let browser;
try {
  browser = await chromium.launch({ channel:'chrome', args:['--enable-unsafe-swiftshader','--mute-audio',...(webgpu?['--enable-unsafe-webgpu']:[])] });
  const context = await browser.newContext({ viewport:{width:780,height:360}, isMobile:true, hasTouch:true });
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', e=>{console.error(e.stack); errors.push(e.message)});
  page.on('console', m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,360))});
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,reducedMotion:true,renderScale:0.6})));
  console.log('Loading battle');
  await page.goto(server.resolvedUrls.local[0]+'play.html?map=oakheart&nowarm&touch'+(webgpu?'':'&webgl'));
  await page.waitForFunction(()=>window.__game?.state==='menu');
  assert.equal(await page.evaluate(()=>window.__game.gr.backend),webgpu?'WebGPU':'WebGL 2');
  console.log('Starting match');
  await page.evaluate(()=>{
    const g=window.__game;
    Object.assign(g.battle,{map:'oakheart',mode:'conquest',teamSize:4});
    g.startMatch(false,true);
  });
  await page.waitForFunction(()=>window.__game.state==='deploy');
  await page.evaluate(()=>{
    const g=window.__game;
    g.deploy();
    window.matchBefore=g.match;
    g.match.kill(g.match.player);
    g.deathT=.01;
  });
  await page.waitForFunction(()=>window.__game.state==='deploy');
  await page.evaluate(()=>window.__game.worldMap.open());
  await page.locator('#world-map .atlas-stage canvas#game').waitFor();
  await page.evaluate(()=>{
    const g=window.__game;
    g.worldMap.close();
    g.match.player.respawnT=0;
    g.deploy();
  });
  const check=async label=>{
    const stats=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const g=window.__game, c=document.createElement('canvas');
      c.width=32;c.height=16;
      const ctx=c.getContext('2d');
      ctx.drawImage(g.canvas,0,0,32,16);
      const pixels=ctx.getImageData(0,0,32,16).data;
      resolve({state:g.state, same:g.match===window.matchBefore, calls:g.gr.frameCalls, colors:new Set(new Uint32Array(pixels.buffer)).size, attached:document.body.contains(g.canvas)});
    }))));
    console.log(label,stats);
    assert.equal(stats.state,'playing');
    assert.ok(stats.attached && stats.same && stats.calls>0 && stats.colors>16);
  };
  await check('After respawn');
  const loseAndRestore=async()=>{
    await page.evaluate(()=>{
      const r=window.oldRenderer=window.__game.gr.renderer;
      if(r.backend.isWebGPUBackend){
        // Three ignores deliberate destruction, so deliver its device loss callback too.
        r.backend.device.destroy();
        r.onDeviceLost({api:'WebGPU',message:'Regression test',reason:null});
      }else{
        window.ext=r.backend.gl.getExtension('WEBGL_lose_context');
        window.ext.loseContext();
      }
    });
    if(!webgpu){
      await page.waitForFunction(()=>window.__game.gr.recovering);
      await page.evaluate(()=>window.ext.restoreContext());
    }
    await page.waitForFunction(()=>window.__game.gr.renderer!==window.oldRenderer&&!window.__game.gr.recovering);
  };
  await loseAndRestore();
  await check('After context restore');
  const other=await page.context().newPage();
  await other.bringToFront();
  await page.bringToFront();
  await other.close();
  await page.evaluate(()=>window.__game.resume());
  await check('After switching tabs');
  await page.evaluate(()=>window.__game.worldMap.open());
  await page.locator('#world-map .atlas-stage canvas#game').waitFor();
  await loseAndRestore();
  await page.waitForFunction(()=>window.__game.gr.renderer.info.render.drawCalls>0);
  await page.evaluate(()=>window.__game.worldMap.close());
  await check('After loss with the world map open');
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
