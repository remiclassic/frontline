// Repeatable Frostfall camera survey and district smoke test. Use --before
// with a Phase A build, or --gpu / --touch with the current production build.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const has=k=>process.argv.includes('--'+k);
const before=has('before'),touch=has('touch'),gpu=has('gpu'),art=has('art')||before;
const dir='node_modules/.frostfall/'+(has('night')?(art?has('prior')?'earlyNight':'night':'watch'+(touch?'-touch':gpu?'-gpu':'')):before?'before':art?'after':has('survivors')?'survivors'+(touch?'-touch':gpu?'-gpu':''):has('people')?'people'+(touch?'-touch':gpu?'-gpu':''):has('life')?'life'+(touch?'-touch':gpu?'-gpu':''):gpu?'hollow-gpu':touch?'hollow-touch':'hollow');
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
  page.setDefaultTimeout(has('night')||has('rescue')?120000:45000);
  const click=async selector=>{
    const el=page.locator(selector+':visible').first();
    await (touch?el.tap():el.click());
  };
  const snap=async name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:92,timeout:30000});
  await page.addInitScript(high=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:high?'high':'low',autoQuality:false,dynRes:false,showFps:false})),art);
  const url=server.resolvedUrls.local[0]+'play.html?nowarm&'+(gpu?'':'webgl&')+(touch?'touch':'notouch')+'&frostfall';
  await page.goto(url);
  await page.waitForSelector('[data-act=frost-play]');
  if(art&&has('night')&&has('postcards'))await click('[data-act=frost-shift][data-v=night]');
  const info=await page.evaluate(()=>[__game.gr.backend,__game.gr.gpuName]);
  console.log({info,viewport});
  assert.equal(info[0],gpu?'WebGPU':'WebGL 2');
  const deploy=async()=>{
    await click('[data-act=frost-play]');
    await page.waitForFunction(()=>__game.state==='playing'&&__game.match?.time>.26);
    console.log('World ms',await page.evaluate(()=>__game.loadMs));
  };
  if(has('rescue')){
    const {rescue}=await import('./frostrescue.mjs');
    await rescue({page,touch,click,deploy,url,art,dir,has});
  }else if(has('night')&&!art){
    const {watch}=await import('./frostnight.mjs');
    await watch({page,touch,click,snap,deploy,url});
  }else if(has('survivors')){
    const {oldWorld}=await import('./frostrooms.mjs');
    await oldWorld({page,touch,click,snap,deploy,url});
  }else if(art&&has('postcards')){
    await deploy();
    // Keep the comparison cameras independent of player movement. For
    // the portrait views move the actual player first and let the party
    // and camera settle in a live match before taking the photograph.
    await page.evaluate(()=>{document.getElementById('ui').style.visibility='hidden'});
    for(const [name,x,z,ex,ey,ez,tx,ty,tz] of has('night')?[
        ['midnight',49.14,-114,49.96,9.81,-111.26,49.71,10.61,-125.5],
        ['argentnight',-244.85,60,-243.7,9.8,63,-244,11.25,49],
        ['crossingnight',-.8,-61,0,9.95,-58,0,11.7,-75],
        ['midtram',36,50.9,38.7,9.84,50.32,22,11,50],
      ]:has('rooms')?[
        ['infirmary',-25.4,81.25,-24.59,9.74,83.81,-24.91,9.62,75],
        ['attendance',24.72,31.89,25.61,9.57,34.31,24.9,9.54,26],
        ['concierge',-25.52,-167.8,-24.77,9.63,-165.15,-24.6,9.83,-177.4],
        ['accounts',-265.68,-16.5,-264.82,9.59,-14.31,-265.57,9.65,-26],
        ['passage',-222.85,82,-222,9.68,84.61,-222.4,9.64,73],
        ['depot',-265.6,32,-264.75,9.77,34.17,-265.2,9.62,21],
      ]:[
        ['promenade',49.12,-114,49.94,9.84,-111.3,49.8,10.5,-125],
        ['outskirts',-.8,-61,0,9.95,-58,0,11.7,-75],
        ['argent',-244.85,60,-243.7,9.8,63,-244,11.25,49],
      ]){
        await page.evaluate(async([x,z,ex,ey,ez,tx,ty,tz])=>{
          const g=__game,c=g.gr.camera;
          g.frost.waypoint='exit0';
          g.match.player.pos.set(x,8,z);g.pc.yaw=ex>x+2?Math.PI/2:0;g.pc.pitch=-.045;
          const start=g.match.time;
          while(g.match.time<start+.55&&!g.match.over)await new Promise(r=>requestAnimationFrame(r));
          g.pause();c.position.set(ex,ey,ez);c.lookAt(tx,ty,tz);
          c.fov=62;c.updateProjectionMatrix();c.updateMatrixWorld();
          g.frost.view.atmosphere.draw(false);
          g.frost.city.rooms?.draw(c,0,false,g.frost.ledger.state);
          for(let i=0;i<5;i++){g.gr.render();await new Promise(r=>requestAnimationFrame(r))}
        },[x,z,ex,ey,ez,tx,ty,tz]);
        await snap(name);
        await page.evaluate(()=>__game.resume());
    }
  }else if(art){
    await deploy();
    await page.evaluate(night=>{
      const g=__game;
      g.pause();
      if(night){
        g.applyEnv('night','rain');
        g.match.battle.time='night';
        g.frost.waypoint='exit0';
      }
      g.gr.renderer.setAnimationLoop(null);
      g.gr.camera.fov=65;
      g.gr.camera.updateProjectionMatrix();
      document.getElementById('ui').style.visibility='hidden';
    },has('night'));
    const views=has('night')?[
      ['patrol',39,10,50,-38,15,50],['southern',0,10.1,99,0,15.4,34],
      ['northgate',0,10,-61,0,16,-135],['embers',-3,10,119,3,12,98],
      ['bazaar',50,10,-104,49,15,-160],['tenement',-47,10,-145,-51,15,-179],
      ['belltower',100,10,-219,100,17,-265],['gloaming',-37,22,-115,-28,29,-187],
      ['argos',-244,10,64,-240,17,-26],['broker',-244,10,-1,-245,19,-81],
      ['tram',-200,10,56,-202,13,-43],['westward',-166,10,52,-250,18,48],
      ['newmoon',-30,28,-91,-35,31,-165],['crossroads',-100,10,42,-85,14,52],
      ['sundown',-151,12,-84,-27,19,-100],['sheltered',-24.2,9.68,82.9,-25.6,9.92,72],
    ]:has('rooms')?[
      ['teacher',25,9.47,32.65,25,9.61,21.5],
      ['nightdesk',-25,13.47,-167.4,-25,13.66,-177],
      ['seamstress',-222,9.37,82.6,-222,9.57,71],
      ['refugees',-75.2,13.41,-167.45,-74.9,13.8,-178],
      ['triage',-24.2,9.68,82.9,-25.6,9.92,72],
      ['intake',-25.6,9.57,68,-22,9.76,82],
      ['matinee',-81,9.6,30,-85.8,10.3,19],
      ['mercy',19,9.7,31,14,9.9,18],
      ['orchard',-24.8,13.62,33,-25.8,13.75,19],
      ['archive',-23.86,9.74,-17.6,-26,10,-26],
      ['bellflower',-73.9,9.72,-165.9,-76.4,9.75,-180],
      ['hartswell',-24.8,9.67,-165,-25.8,9.88,-178],
      ['suite',-18.8,21.7,-165.2,-19,21.8,-180],
      ['exchange',24,9.66,-166,25.8,9.6,-176],
      ['dye',74,13.7,-117,76.5,13.65,-130],
      ['pantry',-124.78,9.6,-115.2,-125.6,9.7,-128],
      ['salon',-221.9,9.62,36,-223.8,9.68,22],
      ['gilt',-270,9.65,-17,-275,9.95,-31],
      ['freight',-264.8,9.63,34.7,-266.2,9.78,19],
      ['opaline',-221.3,17.74,-65,-223,17.57,-77],
      ['crown',-221.1,9.71,-16,-222.9,9.7,-30],
      ['outfitter',-221.67,9.68,84.7,-224,9.71,70],
    ]:[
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
    const benchmark=new Set(has('night')?['patrol','northgate','embers','bazaar','tenement','belltower','argos','broker']:has('rooms')?['triage','mercy','orchard','hartswell','pantry','gilt','salon','opaline']:['approach','yard','finch','market','platform','west','garage']);
    for(const [name,x,y,z,tx,ty,tz] of views){
      if(has('profile')&&!benchmark.has(name))continue;
      const metrics=await page.evaluate(async v=>{
        const g=__game,c=g.gr.camera;
        c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.updateMatrixWorld();
        g.frost.view.atmosphere?.draw(false);
        g.frost.city.rooms?.draw(c,0,false);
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
            __game.frost.city.rooms?.draw(c,0,false);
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
