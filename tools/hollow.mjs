// Repeatable Frostfall camera survey and district smoke test. Use --before
// with a Phase A build, or --gpu / --touch with the current production build.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const has=k=>process.argv.includes('--'+k);
const before=has('before'),touch=has('touch'),gpu=has('gpu'),art=has('art')||before;
const dir='node_modules/.frostfall/'+(before?'before':art?'after':gpu?'hollow-gpu':touch?'hollow-touch':'hollow');
mkdirSync(dir,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:5764+Number(gpu)+Number(touch)*2},build:{outDir:process.env.FROSTFALL_DIST||'dist'}});
let browser;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const viewport=touch?{width:844,height:390}:{width:1366,height:768};
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,240))}});
  page.setDefaultTimeout(45000);
  const click=async selector=>{
    const el=page.locator(selector+':visible').first();
    await (touch?el.tap():el.click());
  };
  const snap=async name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:92,timeout:30000});
  await page.addInitScript(high=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:high?'high':'low',autoQuality:false,dynRes:false,showFps:false})),art);
  const url=server.resolvedUrls.local[0]+'play.html?nowarm&'+(gpu?'':'webgl&')+(touch?'touch':'notouch')+'&frostfall';
  await page.goto(url);
  await page.waitForSelector('[data-act=frost-play]');
  const info=await page.evaluate(()=>[__game.gr.backend,__game.gr.gpuName]);
  console.log({info,viewport});
  assert.equal(info[0],gpu?'WebGPU':'WebGL 2');
  const deploy=async()=>{
    await click('[data-act=frost-play]');
    await page.waitForFunction(()=>__game.state==='playing'&&__game.match?.time>.26);
    console.log('World ms',await page.evaluate(()=>__game.loadMs));
  };
  if(art){
    await deploy();
    await page.evaluate(()=>{
      const g=__game;
      g.pause();
      g.gr.renderer.setAnimationLoop(null);
      g.gr.camera.fov=65;
      g.gr.camera.updateProjectionMatrix();
      document.getElementById('ui').style.visibility='hidden';
    });
    for(const [name,x,y,z,tx,ty,tz] of [
      ['approach',0,10,-61,0,15,-135],['yard',-3,10,119,3,12,98],
      ['finch',-24,10,83,-25,10,70],['street',39,10,50,-38,15,50],
      ...before?[]:[['crossing',0,10,-88,0,13,-128],['canal',.7,4.7,-138,0,5,-188],
      ['alley',-47,10,-145,-51,14,-181],['refuge',-69,10,-152,-76,14,-176],
      ['roofs',-24,41,-162,0,24,-219],['tenements',100,10,-146,67,17,-150],
      ['gate',7,10,-94,-32,19,-122],['hollow',0,10,-183,0,17,-250]]]){
      const metrics=await page.evaluate(async v=>{
        const g=__game,c=g.gr.camera;
        c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.updateMatrixWorld();
        for(let i=0;i<4;i++){
          g.gr.render();
          await new Promise(r=>requestAnimationFrame(r));
        }
        return [g.gr.frameCalls,g.gr.frameTris,g.gr.renderer.info.memory.geometries];
      },[x,y,z,tx,ty,tz]);
      await snap(name);
      console.log(name,...metrics);
    }
  }else{
    const button=(act,v)=>'[data-act=frost-'+act+'][data-v="'+v+'"]';
    await snap('outer');
    await click(button('district','north'));
    await snap('prep');
    assert.equal(await page.locator(button('entry',2)).getAttribute('aria-pressed'),'true');
    await click(button('mission','undercurrent'));
    await click(button('pin','hs-pump'));
    await snap('rail');
    await click(button('mission','bells'));
    await deploy();
    const use=()=>touch?click('[data-tb=ctx-E]'):page.keyboard.press('e');
    const chart=()=>touch?click('[data-tb=map]'):page.keyboard.press('m');
    const move=async (x,y,z,yaw=0,pitch=-.14)=>{
      await page.evaluate(v=>{
        const g=__game;
        g.match.player.pos.set(...v.slice(0,3));g.pc.yaw=v[3];g.pc.pitch=v[4];
      },[x,y,z,yaw,pitch]);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    };
    const search=async (x,y,z,stage)=>{
      await move(x,y,z);
      await page.waitForFunction(()=>__game.pc.prompt.includes('Search'));
      await use();
      await page.waitForFunction(n=>__game.frost.ledger.run?.stage===n,stage);
    };
    const session=await page.evaluate(()=>__game.frost.ledger.run.id);
    await snap('gate');
    if(!touch){
      // Traverse the playable district boundary without relocating or reloading.
      const cross=async (yaw,dir)=>{
        await page.evaluate(a=>{__game.pc.yaw=a},yaw);
        await page.keyboard.down('w');
        await page.waitForFunction(dir=>dir<0?__game.match.player.pos.z< -106:__game.match.player.pos.z> -95,dir,{timeout:12000});
        await page.keyboard.up('w');
        assert.equal(await page.evaluate(()=>__game.frost.ledger.run.id),session);
      };
      await cross(0,-1);
      await snap('crossing');
      await cross(Math.PI,1);
      await cross(0,-1);
      console.log('Walked both ways across North Gate');
    }
    await search(25,16,-123,1);
    await chart();
    await click(button('district','south'));
    await click(button('layer','rail'));
    await click(button('pin','exit2'));
    assert.equal(await page.evaluate(()=>__game.frost.target.id),'exit2');
    await click(button('district','north'));
    await click('[data-act=frost-goal]');
    await snap('chart');
    await click('footer [data-act=frost-return]');
    await search(-75,8,-173,2);
    assert.ok(await page.evaluate(()=>__game.match.frostfall.safe(__game.match.player.pos)));
    await page.evaluate(()=>__game.pause());
    await click('#pause [data-act=quit]');
    await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp);
    await page.goto(url);
    await page.waitForSelector('[data-act=frost-play]');
    await snap('resume');
    await deploy();
    assert.deepEqual(await page.evaluate(()=>{
      const r=__game.frost.ledger.run;
      return [r.id,r.stage,r.bag.length,Math.round(__game.match.player.pos.z)];
    }),[session,2,2,-173]);
    const profile=await page.evaluate(async n=>{
      const g=__game,start=performance.now(),memory=g.gr.renderer.info.memory;
      let calls=0,tris=0;
      for(let i=0;i<n;i++){
        await new Promise(r=>requestAnimationFrame(r));
        calls+=g.gr.frameCalls;tris+=g.gr.frameTris;
      }
      return {frames:n,ms:Math.round(performance.now()-start),calls:Math.round(calls/n),triangles:Math.round(tris/n),
        geometries:memory.geometries,textures:memory.textures};
    },touch?90:240);
    console.log('Bellflower sample',profile);
    await snap('shelter');
    await move(100,8,-250,0,.035);
    await page.waitForFunction(()=>__game.pc.prompt.includes('Last Bell'));
    await snap('bell');
    await use();
    await page.waitForFunction(()=>__game.frost.escape.index===3||__game.match.over);
    await page.waitForSelector('#results.ffReport.show');
    await snap('report');
    const r=await page.evaluate(()=>__game.frost.ledger.state.report);
    assert.ok(r.completed&&r.result==='extracted'&&r.secured.length===2);
    await click('#results [data-act=quit]');
    await page.waitForFunction(()=>__game.state==='menu'&&!!__game.camp&&!__game.frost);
    console.log('Hollow Streets extraction verified');
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  await server.close();
}
