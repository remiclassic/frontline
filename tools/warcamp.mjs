// Local end-to-end run. Uses Chrome and the optional Playwright installation used by realms-check.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {writeFileSync,mkdirSync} from 'node:fs';
import {createServer,preview} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2),gl=opts.includes('--webgl');
const matrix=opts.includes('--matrix');
const out='docs/warcamp/'+(opts.find(arg=>!arg.startsWith('--'))||(matrix?(gl?'matrix-gl':'matrix'):'core'))+'/';
mkdirSync(out,{recursive:true});
const server=opts.includes('--production')?await preview({preview:{port:5274,host:'127.0.0.1'}}):await createServer({server:{watch:null,hmr:false,port:5273,host:'127.0.0.1'},logLevel:'error'});
if(!opts.includes('--production'))await server.listen();
const browser=await chromium.launch({channel:'chrome'});
const errors=[],report={errors};

// node tools/warcamp.mjs [output-folder] --matrix [--production] [--webgl]
// Each case starts in a fresh browser context with its preset selected before
// boot. Use the same camera and light and close each page before the next run.
async function profileMatrix() {
  report.matrix=[];
  report.build=opts.includes('--production')?'production':'development';
  report.requestedBackend=gl?'WebGL 2':'auto';
  report.browserVersion=browser.version();
  for(const name of ['high','medium','low','mobile']) {
    const mobile=name==='mobile',quality=mobile?'medium':name;
    const viewport=mobile?{width:844,height:390}:{width:1366,height:768};
    const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
    const fail=msg=>{errors.push(name+' · '+msg.slice(0,500));console.error(errors.at(-1))};
    page.on('pageerror',e=>fail(e.message));
    page.on('console',m=>{if(m.type()==='error'||/validationerror|shader_error|context_lost|post-processing failed/i.test(m.text()))fail(m.text())});
    try {
      await page.addInitScript(quality=>{
        localStorage.setItem('frontline.settings.v1',JSON.stringify({quality,dynRes:false}));
      },quality);
      const url=server.resolvedUrls.local[0]+'play.html?camp&gpu'+(gl?'&webgl':'')+(mobile?'&touch':'&notouch');
      await page.goto(url,{timeout:90000});
      await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:90000});
      const metrics=await page.evaluate(async()=>{
        const g=window.__game,r=g.gr;
        g.camp.walker.skip();
        g.camp.alpine.set(17.65,'clear');
        const raf=()=>new Promise(requestAnimationFrame);
        const frames=150,warmupFrames=55;
        for(let i=0;i<warmupFrames;i++)await raf();
        const heap=()=>performance.memory?.usedJSHeapSize/1048576||null;
        const round=n=>Math.round(n*1000)/1000;
        const summary=values=>{
          if(!values.length)return null;
          const sorted=values.slice().sort((a,b)=>a-b);
          const p=q=>round(sorted[Math.ceil(q*sorted.length)-1]);
          return {mean:round(values.reduce((sum,x)=>sum+x,0)/values.length),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
        };
        const intervals=[],cpu=[],render=[],npc=[],animation=[],ui=[],calls=[],tris=[];
        const heapBeforeMiB=heap(),resourcesBefore={...r.renderer.info.memory};
        let last=await raf();
        const first=last,gpuStart=r.gpuSamples.length;
        for(let i=0;i<frames;i++) {
          const t=await raf();
          if(document.hidden||!g.camp||g.state!=='menu')throw Error('Interrupted Warcamp sample');
          intervals.push(round(t-last));last=t;
          cpu.push(g.frameMs);render.push(g.renderMs);animation.push(g.animMs);
          npc.push(g.camp.npcMs);ui.push(g.uiMs);
          calls.push(r.frameCalls);tris.push(r.frameTris);
        }
        // Timestamp queries resolve asynchronously. Count results that actually
        // arrived within this sample and leave unavailable timings null.
        const gpu=r.gpuSamples.slice(gpuStart);
        const nav=performance.getEntriesByType('navigation')[0];
        return {
          backend:r.backend,gpu:r.gpuName,quality:g.settings.data.quality,post:r.postActive,
          viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,resolution:r.renderSize(),
          touch:!!g.touch&&g.input.touchMode,dynamicResolution:g.settings.data.dynRes,
          bootMs:g.bootMs,loadMs:nav?.loadEventEnd||null,domReadyMs:nav?.domContentLoadedEventEnd||null,
          warmupFrames,frames,elapsedMs:round(last-first),fps:round(frames*1000/(last-first)),
          pacingMs:summary(intervals),over16_7ms:intervals.filter(dt=>dt>16.7).length,
          over33_4ms:intervals.filter(dt=>dt>33.4).length,frameIntervalsMs:intervals.map(round),
          cpuMs:summary(cpu),renderSubmitMs:summary(render),npcMs:summary(npc),animationMs:summary(animation),uiMs:summary(ui),
          gpuTiming:r.gpuTiming,gpuSampleCount:gpu.length,gpuMs:summary(gpu),
          draws:summary(calls),triangles:summary(tris),
          heapBeforeMiB,heapAfterMiB:heap(),resourcesBefore,resourcesAfter:{...r.renderer.info.memory}
        };
      });
      const screenshot=name+'.jpg';
      await page.screenshot({path:out+screenshot,quality:92});
      report.matrix.push({name,screenshot,...metrics});
      console.log(name,metrics.backend,metrics.resolution,metrics.fps,'fps · CPU',metrics.cpuMs.mean,
        '· GPU',metrics.gpuMs?.mean??'unavailable','· NPC',metrics.npcMs.mean,'· p95',metrics.pacingMs.p95);
      assert.equal(metrics.quality,quality);
      assert.equal(metrics.touch,mobile);
      if(gl)assert.equal(metrics.backend,'WebGL 2');
      assert(metrics.draws.mean>0&&metrics.triangles.mean>0&&metrics.frames>=110);
      if(mobile) {
        const tap=async id=>page.locator('[data-camp="'+id+'"]:visible').first().tap();
        await tap('quick');await tap('social');await tap('track:Lieutenant Reed');
        await page.waitForFunction(()=>document.getElementById('wc-way').textContent.includes('Reed'));
        await tap('map');await tap('pin:gate');await tap('go:gate');
        await tap('action');
        assert.equal(await page.locator('#wc-title').textContent(),'Lieutenant Reed');
        await tap('reply:ask');
        await page.waitForTimeout(350);
        await page.screenshot({path:out+'touch-talk.jpg',quality:90});
        await tap('greet');
        assert(await page.locator('#wc-hud').isVisible());
        report.touchTalk=true;
        await page.setViewportSize({width:390,height:844});
        await page.locator('#rotate .rotate-camp').tap();
        await tap('nav:tailor');
        await tap('fit:look-woodland');
        await tap('fit:revert');
        await tap('nav:map');
        await page.locator('.wc-index [data-camp="pin:gate"]').tap();
        assert.equal(await page.locator('#wc-panel [data-camp="pin:gate"][aria-pressed=true]').count(),2);
        await tap('nav:hub');
        await tap('close');
        await page.waitForSelector('#rotate.show');
        await page.setViewportSize(viewport);
        await page.waitForSelector('#rotate.show',{state:'hidden'});
        report.portraitCamp=true;
      }
    } finally {
      await page.close();
    }
  }
}

try{
  if(matrix)await profileMatrix();
  else {
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='error'||/validationerror|shader_error|context_lost|post-processing failed/i.test(m.text())){errors.push(m.text().slice(0,500));console.log(errors.at(-1))}});
  const url=server.resolvedUrls.local[0]+'play.html?camp&'+(gl?'webgl':'');
  const snap=async name=>{await page.waitForTimeout(300);await page.screenshot({path:out+name+'.jpg',quality:90})};
  const click=async id=>page.locator('button[data-camp="'+id+'"]:visible').first().click({timeout:12000});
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
  if(opts.includes('--social')){
    await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({dynRes:false})));
  }
  await page.goto(url);await ready();console.log('booted');
  await snap('arrival');
  await key('Enter');await snap('plaza');
  if(!opts.includes('--social')){report.camp=await measure();console.log(report.camp);}
  if(opts.includes('--social')){
    await page.waitForSelector('.wt-character');
    await click('barracks');
    await click('fit:class-engineer');
    assert.equal(await page.evaluate(()=>__game.choice.cls),'leader');
    await snap('character');
    await click('fit:choose');
    await key('Escape');
    assert.match(await page.locator('.wt-character').innerText(),/Rivet/);
    await snap('main');
    await click('emotes');
    await snap('wheel');
    await key('4');
    const action=()=>page.evaluate(()=>__game.camp.walker.actor.emoteName);
    assert.equal(await action(),'dance');
    await page.waitForSelector('#wc-visitors span:visible');
    await page.waitForFunction(()=>__game.camp.visitors.players.some(p=>p.actor.emoteName==='dance'));
    await snap('visitors');
    await key('g');
    await click('emote:idle');
    assert.equal(await action(),'idle');
    // A gamepad confirmation must not leak the jump input into the pose.
    await page.evaluate(async()=>{
      const buttons=Array.from({length:17},()=>({pressed:false,value:0}));
      const axes=[0,0,0,0], frame=()=>new Promise(requestAnimationFrame);
      navigator.getGamepads=()=>[{connected:true,mapping:'standard',axes,buttons}];
      async function press(i){
        if(i==='right')axes[0]=.9;else buttons[i].pressed=true;
        await frame();await frame();
        if(i==='right')axes[0]=0;else buttons[i].pressed=false;
        await frame();await frame();
      }
      await press(4);await press('right');await press('right');await press(0);
    });
    assert.equal(await action(),'clap');
    await key('g');await key('Escape');
    await click('social');
    await page.locator('#wc-panel summary').first().click();
    await snap('directory');
    const handles=await page.evaluate(()=>__game.camp.visitors.players.map(p=>p.name));
    assert.equal(new Set(handles).size,8);
    await click('track:'+handles[0]);
    await page.waitForFunction(name=>document.getElementById('wc-way').textContent.includes(name),handles[0]);
    await page.setViewportSize({width:844,height:390});
    await snap('landscape');
    await click('emotes');
    await snap('wheel-phone');
    await page.locator('[data-camp="emote:sit"]>span').click();
    assert.equal(await action(),'sit');
    await hold('w',350);
    assert.equal(await action(),'idle');
    await page.reload();await ready();
    report.main=await page.evaluate(()=>__game.camp.walker.actor.root.userData.species);
    assert.equal(report.main,'otter');
    await page.waitForSelector('.wt-character');
    await snap('saved');
    await key('b');
    await click('fit:class-medic');
    await snap('preview-phone');
    await click('fit:choose');
    await key('Escape');
    await click('play');
    await page.waitForFunction(()=>__game.state==='playing');
    report.deployed=await page.evaluate(()=>__game.match.player.cls);
    assert.equal(report.deployed,'medic');
    console.log('Social controls, visitors, saved main and deployment passed');
  }else if(opts.includes('--people')){
    // Vary our approach around each moving or stationary actor. The public
    // keyboard prompt must select the resident from a walkable spot.
    report.people=[];
    const cast=await page.evaluate(()=>__game.camp.residents.people);
    assert.equal(cast.length,41);
    assert.equal(cast.filter(p=>p.place==='mechs').length,2);
    for(const {name,place,reply} of cast) {
      const reached=await page.evaluate(async name=>{
        const {camp:c}=__game,q=c.residents.locate(name);
        for(const turn of [0,1,-1,2,-2,3,-3,4]){
          const yaw=q.yaw+Math.PI+turn*Math.PI/4;
          const x=q.x+1.85*Math.sin(yaw),z=q.z+1.85*Math.cos(yaw);
          c.walker.teleport(x,z,yaw);
          await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
          if(Math.hypot(c.walker.x-x,c.walker.z-z)<.21&&c.contact()?.name===name)return true;
        }
        return false;
      },name);
      assert(reached,'No clear approach to '+name);
      await key('e');assert.equal(await page.locator('#wc-title').textContent(),name);
      await click('reply:ask');assert.equal(await page.locator('blockquote').innerText(),'“'+reply+'”');
      if(['Pip','Filbert','Tuck','Marshal Rowan','Sergeant Hazel','Needle','Archivist Elm'].includes(name))await snap('talk-'+place);
      await click(place);
      assert.equal(await page.locator('#wc-panel').getAttribute('data-page'),place);
      if(name==='Pip'){
        await click('dice');assert.match(await page.locator('#wc-dice').innerText(),/You rolled/);
      }
      await click('back');await click('greet');
      report.people.push({name,place});console.log(name,place);
    }
    await key('m');await click('pin:gate');await click('go:gate');
    await key('h');
    assert.match(await page.locator('#wc-status').textContent(),/Reed waves back/);
    report.waveBack=true;
    await page.evaluate(()=>{
      const buttons=Array.from({length:17},()=>({pressed:false,value:0}));
      navigator.getGamepads=()=>[{connected:true,mapping:'standard',axes:[0,0,0,0],buttons}];
      window.pad=async index=>{
        buttons[index].pressed=true;
        await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
        buttons[index].pressed=false;
        await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
      };
    });
    await page.evaluate(()=>pad(3));
    assert.equal(await page.locator('#wc-title').textContent(),'Lieutenant Reed');
    await page.evaluate(()=>pad(1));
    assert(await page.locator('#wc-hud').isVisible());
    report.controllerTalk=true;
  }else if(opts.includes('--art')){
    await key('F2');await snap('hero');
    const vista=async(name,x,z,yaw,pitch,hour=17.65)=>{
      await page.evaluate(([x,z,yaw,pitch,hour])=>{
        const c=__game.camp;c.walker.teleport(x,z,yaw);c.walker.pitch=pitch;c.alpine.set(hour,'clear');
      },[x,z,yaw,pitch,hour]);
      if(hour===23)await page.waitForTimeout(4400);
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
    // Click an actual projected torso, without dispatching a synthetic game action.
    const clickPerson=async name=>{
      const [x,y]=await page.evaluate(name=>{
        const {camp,gr}=__game,q=camp.residents.locate(name);
        const point=q.actor.root.position.clone();
        point.y+=1.2;
        point.project(gr.camera);
        return [innerWidth*(point.x+1)/2,innerHeight*(1-point.y)/2];
      },name);
      await page.mouse.click(x,y);
      await page.waitForFunction(n=>document.getElementById('wc-title')?.textContent===n,name,{timeout:4000});
    };
    await clickPerson('Lieutenant Reed');await snap('welcome');
    await click('gate');assert.equal(await page.locator('#wc-title').textContent(),'Crown Gate');
    await click('back');await click('greet');
    await key('t');await snap('directory');await click('track:Sorrel');
    await page.waitForFunction(()=>document.getElementById('wc-way').textContent.includes('Sorrel'));
    await page.evaluate(()=>{
      const c=__game.camp,q=c.residents.locate('Sorrel');
      c.walker.teleport(q.x,q.z+2,0);
    });
    await page.waitForTimeout(125);await clickPerson('Sorrel');
    const position=()=>page.evaluate(()=>{
      const q=__game.camp.residents.locate('Sorrel');return [q.x,q.z];
    });
    const still=await position();
    await click('reply:ask');await snap('herbalist');
    assert.match(await page.locator('blockquote').innerText(),/Tea for the night patrol/);
    assert.deepEqual(await position(),still);
    await click('greet');
    assert.equal(await page.evaluate(()=>__game.camp.walker.actor.emoteName),'wave');
    await page.waitForFunction(([x,z])=>{
      const q=__game.camp.residents.locate('Sorrel');return Math.hypot(q.x-x,q.z-z)>.12;
    },still,{timeout:10000});
    report.clickTalk=report.patrolResumed=true;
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
  assert(await page.evaluate(()=>!__game.gr.viewmodel?.root.visible));
  await key('f');await page.waitForSelector('#wc-glass:visible');
  await snap('binoculars');
  assert.equal(await page.locator('#wc-power').textContent(),'4×');
  await key('r');await page.waitForFunction(()=>document.getElementById('wc-power').textContent==='6×');
  await key('f');await page.waitForFunction(()=>__game.gr.camera.fov===__game.settings.data.fov&&!__game.gr.viewmodel?.root.visible);
  assert(await page.evaluate(()=>__game.camp.walker.first));
  await key('v');await key('m');await snap('map');
  await click('pin:command');await click('go:command');await snap('table');
  await key('e');await snap('orders');
  assert.equal(await page.locator('#wc-title').textContent(),'Grand War Table');
  const rail=page.locator('#wc-rail');
  const positions=()=>rail.locator('button').evaluateAll(buttons=>buttons.map(b=>b.getBoundingClientRect().toJSON()));
  const initial=await positions();
  assert.equal(initial.length,7);
  for(const section of ['hub','board','play','hearth','market','tailor','map','hub']){
    await click('nav:'+section);
    assert.equal(await rail.locator('[aria-current="page"]').getAttribute('data-camp'),'nav:'+section);
    assert.deepEqual(await positions(),initial);
  }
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
  }
  assert(!errors.length,errors[0]);
}finally{
  writeFileSync(out+'report.json',JSON.stringify(report,null,2));
  await browser.close();await server.close();
}
