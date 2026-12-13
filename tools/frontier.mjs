// Local integration smoke test. Isolated Chrome profile, no user saves.
// Use --touch, --gpu (permit WebGPU), --evidence or --record.
// --walk uses keyboard travel and a live clock instead of staging check-ins.
// --tour runs a short staged deployment in each variant and a campaign delivery.
import { createRequire } from 'node:module';
import { mkdirSync,writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const arg=k=>process.argv.includes('--'+k),touch=arg('touch'),gpu=arg('gpu');
const walk=arg('walk');
const server=await createServer({cacheDir:'node_modules/.vite-frontier'+(touch?'t':gpu?'g':''),
  server:{port:touch?5545:gpu?5546:5544,host:'127.0.0.1',watch:null,hmr:false},logLevel:'error'});
await server.listen();
const dir=arg('evidence')?'docs/frontiers':'node_modules/.frontier';
const temp='node_modules/.frontier/frames';
mkdirSync(dir,{recursive:true});
mkdirSync(temp,{recursive:true});
const prefix=touch?'touch-':gpu?'gpu-':'';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
page.setDefaultTimeout(75000);
const errors=[];
page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,300))}});
const click=async sel=>{
  const el=page.locator(sel+':visible').first();
  await (touch?el.tap():el.click());
};
const snap=async name=>{
  await page.waitForTimeout(400);
  await page.screenshot({path:dir+'/'+prefix+name+'.jpg',quality:91});
  console.log(name);
};
const use=async()=>touch?click('[data-tb="ctx-E"]'):page.keyboard.press('e');
let filming=false,recorded;
async function recordRoute(){
  const frames=[];
  while(filming&&frames.length<700){
    const t=Date.now(),path='walk-'+frames.length+'.jpg';
    await page.screenshot({path:temp+'/'+path,quality:86});
    frames.push({path,t});
    if(Date.now()-t<80)await page.waitForTimeout(80-(Date.now()-t));
  }
  writeFileSync(temp+'/walk.txt',frames.map(({path,t},i)=>
    "file '"+path+"'\nduration "+(((frames[i+1]?.t??t+100)-t)/1000)).join('\n'));
  const encode=spawnSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i',temp+'/walk.txt',
    '-vf','fps=24','-c:v','libx264','-pix_fmt','yuv420p','-crf','23','-movflags','+faststart',dir+'/sortie.mp4']);
  assert.equal(encode.status,0,encode.stderr?.toString());
}
const advance=seconds=>page.evaluate(t=>{
  const m=__game.match;
  for(let i=0;i<t*30&&!m.over;i++)m.update(1/30);
},seconds);
async function walkTo(goal){
  const arrival=await page.evaluate(goal=>{
    const g=__game,m=g.match,p=m.player,f=m.frontier;
    const dest=goal==='exit'?f.exits[0]:f.sites.find(q=>q.good===goal&&q.count);
    const dx=dest.pos.x-p.pos.x,dz=dest.pos.z-p.pos.z;
    g.pc.yaw=Math.atan2(-dx,-dz);g.pc.pitch=-.16;
    return [dest.pos.x,dest.pos.z,goal==='exit'?5:2.9];
  },goal);
  await page.keyboard.down('Shift');await page.keyboard.down('w');
  try{
    await page.waitForFunction(([x,z,range])=>{
      const g=__game,p=g.match.player.pos;
      g.pc.yaw=Math.atan2(p.x-x,p.z-z);
      return Math.hypot(p.x-x,p.z-z)<range;
    },arrival,{timeout:18000});
  }finally{
    await page.keyboard.up('w');await page.keyboard.up('Shift');
    console.log(goal,arrival,await page.evaluate(()=>[__game.match.player.pos.toArray(),__game.pc.prompt,__game.match.time]));
  }
}
const move=async goal=>walk?walkTo(goal):page.evaluate(goal=>{
  const g=__game,m=g.match,p=m.player,f=m.frontier;
  const dest=goal==='exit'?f.exits[0]:f.sites.find(q=>q.good===goal&&q.count);
  const pos=dest.pos.clone();
  if(goal!=='exit')pos.x-=2;
  pos.y=m.terrain.heightAt(pos.x,pos.z);
  p.pos.copy(pos);g.pc.yaw=p.yaw=-Math.PI/2;g.pc.pitch=p.pitch=goal==='exit'?.1:-.23;
},goal);
try{
  await page.addInitScript(walk=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:walk?'medium':'low',autoQuality:false,dynRes:false,hints:false}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
  },walk);
  await page.goto(server.resolvedUrls.local[0]+'play.html?nowarm&'+(gpu?'':'webgl&')+(touch?'touch':'notouch'));
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0);
  console.log(await page.evaluate(()=>[__game.gr.backend,__game.gr.gpuName]));
  await snap('warcamp');
  await click('[data-camp="modal:frontier"]');
  await snap('mission');
  await click('[data-act="frontier-threat"][data-v="0"]');
  // Repeat the same encounter layout on both backends.
  await page.evaluate(()=>{const g=__game,start=g.startMatch.bind(g);
    g.startMatch=(training,custom,b,...rest)=>start(training,custom,{...b,seed:5241},...rest);
  });
  await click('[data-act="frontier-start"]');
  await page.waitForFunction(()=>__game.state==='playing');
  await page.waitForFunction(()=>__game.match.time>.2);
  if(walk&&arg('record')){filming=true;recorded=recordRoute();}
  await snap('arrival');
  const perf=await page.evaluate(async()=>{
    const g=__game,data=[];
    for(let i=0;i<45;i++){
      await new Promise(requestAnimationFrame);
      if(i>=5)data.push([g.simMs,g.renderMs,g.animMs,g.frameMs,g.match.frontier.wild.beasts.length]);
    }
    return data[0].map((_,i)=>+(data.reduce((a,d)=>a+d[i],0)/data.length).toFixed(2));
  });
  console.log('mean frame sample [sim, render submission, animation, total CPU, beasts]',perf);
  await move('supplies');
  await page.waitForFunction(()=>__game.pc.prompt.includes('Gather'));
  await snap('harvest');
  await use();
  await page.waitForFunction(()=>__game.match.frontier.load(__game.match.player)>0);
  await move('exit');
  await page.waitForFunction(()=>__game.match.frontier.progress(__game.match.player)>.12);
  await snap('extraction');
  if(!walk)await advance(4.5);
  await page.waitForFunction(()=>__game.match.frontier.personal>0);
  if(!touch){
    await page.keyboard.press('m');
    await page.waitForFunction(()=>__game.ui.mapOpen);
    await snap('map');
    await page.keyboard.press('m');
    await page.waitForFunction(()=>!__game.ui.mapOpen);
  }
  await page.waitForFunction(()=>__game.pc.prompt.includes('Call final'));
  await use();
  await page.waitForFunction(()=>__game.match.frontier.evac);
  await page.evaluate(()=>{
    const g=__game,m=g.match,b=m.frontier.wild.beasts.find(b=>b.id==='stonemaw');
    if(b)g.pc.yaw=Math.atan2(m.player.pos.x-b.pos.x,m.player.pos.z-b.pos.z);
    g.pc.pitch=.08;
  });
  await snap('titan');
  if(walk){
    await page.waitForFunction(()=>__game.match.frontier.boarding>.37||__game.match.over);
    await snap('hover');
  }
  if(arg('record')&&!walk){
    for(let i=0;i<90;i++){
      await page.screenshot({path:temp+'/'+i+'.jpg',quality:87});
    }
    const encode=spawnSync('ffmpeg',['-loglevel','error','-y','-framerate','12','-i',temp+'/%d.jpg','-frames:v','90','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',dir+'/last-ride.mp4']);
    assert.equal(encode.status,0,encode.stderr?.toString());
  }
  if(walk)await page.waitForFunction(()=>__game.match.over);
  else await advance(16);
  console.log(await page.evaluate(()=>[__game.match.player.state,__game.match.time,__game.match.endReason,__game.match.frontier.personal]));
  if(!await page.evaluate(()=>__game.match.over))await advance(60);
  await page.waitForFunction(()=>__game.state==='results');
  await snap('results');
  if(recorded){filming=false;await recorded;}
  await click('#results [data-act=lodge-open]');
  await page.waitForSelector('.flLodge');
  await snap('craft');
  await click('[data-act=lodge-bench][data-v=field]');
  await click('[data-act=lodge-select][data-v=sling]');
  await click('[data-act=lodge-make][data-v=sling]');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.hunter.v1')).frontier);
  assert.equal((await saved()).upgrades.pack,1);
  await click('[data-act=lodge-tab][data-v=bestiary]');
  await snap('bestiary');
  await click('[data-act=frontier-open]');
  await click('[data-act=frontier-start]');
  await page.waitForFunction(()=>__game.state==='playing');
  assert.equal(await page.evaluate(()=>__game.match.frontier.capacity(__game.match.player)),24);
  assert.equal(await page.locator('#wfHud').count(),1);
  await page.evaluate(()=>__game.quit());
  assert.equal(await page.locator('#wfHud').count(),0);
  if(arg('tour')){
    await click('[data-camp="modal:frontier"]');
    const field=page.locator('[data-wild="mode"]');
    const modes=await field.locator('option').evaluateAll(opts=>opts.map(o=>o.value));
    assert.equal(modes.length,12);
    for(const mode of modes.slice(1)){
      await field.selectOption(mode);
      await click('[data-act="frontier-start"]');
      await page.waitForFunction(()=>__game.state==='playing');
      const order=await page.evaluate(()=>{
        const m=__game.match;
        m.time=m.duration*.45;
        return m.frontier.order;
      });
      assert.equal(order.mode,mode);
      await page.waitForFunction(()=>__game.match.frontier.phase===2);
      console.log(mode,order.map);
      if(mode==='night'||mode==='hold')await snap(mode);
      await page.evaluate(()=>{const m=__game.match;m.time=m.duration-1;});
      await page.waitForFunction(()=>__game.match.frontier.evac);
      await page.waitForFunction(()=>__game.state==='results');
      await click('#results [data-act=frontier-open]');
      assert.equal(await page.locator('#wfHud').count(),0);
    }
    await page.evaluate(()=>__game.ui.openModal('realm'));
    await page.locator('#realmDifficulty').selectOption('casual');
    await page.locator('#realmSeed').fill('5');
    await click('[data-act="realm-new"]');
    await page.locator('[data-act="realm-relief"]').scrollIntoViewIfNeeded();
    await snap('relief');
    await click('[data-act="realm-relief"]');
    await page.waitForFunction(()=>__game.state==='playing');
    await move('crystal');
    await page.waitForFunction(()=>__game.pc.prompt.includes('Gather'));
    await use();
    await page.waitForFunction(()=>__game.match.frontier.load(__game.match.player)>=150);
    await move('exit');await advance(5);
    await page.waitForFunction(()=>__game.pc.prompt.includes('Call final'));
    await use();
    await page.waitForFunction(()=>__game.match.frontier.evac);
    await advance(17);
    await page.waitForFunction(()=>__game.state==='results');
    await snap('relief-report');
    assert.match(await page.locator('#results').innerText(),/Relief delivered/);
    await click('#results [data-act=realm-relief-return]');
    await page.waitForSelector('.realmSections');
    assert.equal(await page.locator('[data-act="realm-relief"]').count(),0);
  }
  assert.deepEqual(errors,[]);
  console.log('Frontier smoke passed');
} catch(e){
  await snap('error');
  console.log((await page.locator('body').innerText()).slice(-800));
  throw e;
} finally{filming=false;await recorded;await browser.close();await server.close()}
