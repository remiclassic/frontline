// Repeatable Frostfall camera survey and district smoke test. Use --before
// with a Phase A build, or --gpu / --touch with the current production build.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const has=k=>process.argv.includes('--'+k);
const before=has('before'),touch=has('touch'),gpu=has('gpu'),art=has('art')||before;
const dir='node_modules/.frostfall/'+(before?'before':art?'after':has('people')?'people'+(touch?'-touch':gpu?'-gpu':''):has('life')?'life'+(touch?'-touch':gpu?'-gpu':''):gpu?'hollow-gpu':touch?'hollow-touch':'hollow');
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
  if(art&&has('postcards')){
    await deploy();
    // Keep the comparison cameras independent of player movement. For
    // the portrait views move the actual player first and let the party
    // and camera settle in a live match before taking the photograph.
    await page.evaluate(()=>{document.getElementById('ui').style.visibility='hidden'});
    for(const [name,x,z,ex,ey,ez,tx,ty,tz] of [
        ['promenade',49.12,-114,49.94,9.84,-111.3,49.8,10.5,-125],
        ['outskirts',-.8,-61,0,9.95,-58,0,11.7,-75],
        ['argent',-244.85,60,-243.7,9.8,63,-244,11.25,49],
      ]){
        await page.evaluate(async([x,z,ex,ey,ez,tx,ty,tz])=>{
          const g=__game,c=g.gr.camera;
          g.match.player.pos.set(x,8,z);g.pc.yaw=0;g.pc.pitch=-.045;
          const start=g.match.time;
          while(g.match.time<start+.55&&!g.match.over)await new Promise(r=>requestAnimationFrame(r));
          g.pause();c.position.set(ex,ey,ez);c.lookAt(tx,ty,tz);
          c.fov=62;c.updateProjectionMatrix();c.updateMatrixWorld();
          g.frost.view.atmosphere.draw(false);
          for(let i=0;i<5;i++){g.gr.render();await new Promise(r=>requestAnimationFrame(r))}
        },[x,z,ex,ey,ez,tx,ty,tz]);
        await snap(name);
        await page.evaluate(()=>__game.resume());
    }
  }else if(art){
    await deploy();
    await page.evaluate(()=>{
      const g=__game;
      g.pause();
      g.gr.renderer.setAnimationLoop(null);
      g.gr.camera.fov=65;
      g.gr.camera.updateProjectionMatrix();
      document.getElementById('ui').style.visibility='hidden';
    });
    const views=[
      ['approach',0,10,-61,0,15,-135],['yard',-3,10,119,3,12,98],
      ['finch',-24,10,83,-25,10,70],['street',39,10,50,-38,15,50],
      ...before?[]:[['crossing',0,10,-88,0,13,-128],['canal',.7,4.7,-138,0,5,-188],
      ['alley',-47,10,-145,-51,14,-181],['refuge',-69,10,-152,-76,14,-176],
      ['roofs',-24,48,-182,0,29,-239],['tenements',100,10,-146,67,17,-150],
      ['market',50,10,-104,49,14,-154],['wreck',-100,10,-154,-97,11,-179],
      ['lastbell',100,10,-230,100,15,-265],['aerial',35,79,-21,-4,12,-156],
      ['gate',7,10,-94,-32,19,-122],['hollow',0,10,-183,0,17,-250]],
      ...has('life')?[
        ['south',1.6,9.7,119,-3,10.6,128],['cinema',-86,9.65,30,-85,10,17],
        ['bank',-35.8,9.65,-23,-28,10,-32],['hotel',-25,9.65,-169,-18,10,-179],
        ['service',-9,4.7,-36,-31,5,-36],['lab',-25,4.65,-75,-36,4.9,-75],
        ['platform',8.9,4.55,23,12.8,4.8,13],['undercroft',-10,4.6,-157,-14,4.5,-171],
        ['gallery',8,4.7,-85,8,5,-127],['tower',-206,10,103,-223,26,47],
        ['west',-244,10,64,-240,17,-26],['garage',-265,4.7,52,-261,4.6,14],
        ['stalls',49.7,9.6,-110,50,10,-128],['porter',-200,9.65,78,-204,10.5,60],
        ['stove',-1,9.7,114,-8,10,108],['vigil',-53,9.7,-151,-77,12,-150]
      ]:[]];
    const benchmark=new Set(['approach','yard','finch','market','platform','west','garage']);
    for(const [name,x,y,z,tx,ty,tz] of views){
      if(has('profile')&&!benchmark.has(name))continue;
      const metrics=await page.evaluate(async v=>{
        const g=__game,c=g.gr.camera;
        c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.updateMatrixWorld();
        g.frost.view.atmosphere?.draw(false);
        // The simulation is paused and the normal weather pass doesn't run.
        // Follow the survey camera when hiding local snow below a street.
        g.gr.weatherField.mesh.visible=c.position.y>=6 && !g.match.dyn.indoor.at(c.position.x,c.position.z,c.position.y);
        for(let i=0;i<4;i++){
          g.gr.render();
          await new Promise(r=>requestAnimationFrame(r));
        }
        return [g.gr.frameCalls,g.gr.frameTris,g.gr.renderer.info.memory.geometries];
      },[x,y,z,tx,ty,tz]);
      if(has('profile')){
        const sample=await page.evaluate(async()=>{
          const {gr}=__game,times=[];
          let last=performance.now();
          for(let i=0;i<70;i++){
            gr.render();
            await new Promise(r=>requestAnimationFrame(r));
            const now=performance.now();
            if(i>=10)times.push(now-last);
            last=now;
          }
          times.sort((a,b)=>a-b);
          return [times[30],times[56]].map(ms=>+ms.toFixed(2));
        });
        console.log('Frame ms median/p95',name,...sample);
      }else await snap(name);
      console.log(name,...metrics);
    }
    if(has('repeat')){
      // Repeat the same journey so the same rooms are resident at each
      // sample. This measures renderer resources, not process memory.
      const counts=await page.evaluate(async views=>{
        const {gr}=__game,c=gr.camera,memory=gr.renderer.info.memory;
        const samples=[];
        for(let lap=0;lap<5;lap++){
          for(const [,x,y,z,tx,ty,tz] of views){
            c.position.set(x,y,z);c.lookAt(tx,ty,tz);c.updateMatrixWorld();
            __game.frost.view.atmosphere?.draw(false);
            gr.render();
            await new Promise(r=>requestAnimationFrame(r));
          }
          samples.push([memory.geometries,memory.textures]);
        }
        return samples;
      },views);
      console.log('Repeated loops [geometries,textures]',JSON.stringify(counts));
    }
  }else if(has('people')){
    const {postRun}=await import('./frostpost.mjs');
    await postRun({page,touch,click,snap,deploy,url});
  }else if(has('life')){
    const {playCity}=await import('./frostlife.mjs');
    await playCity({page,touch,click,snap,deploy,url});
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
