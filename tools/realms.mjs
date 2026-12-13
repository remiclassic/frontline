// Deterministic camera checks and a separate real-clock match sample.
// node tools/realms.mjs <label> [camp,play,...] [--webgl] [--measure] [--original | --bundle] [--stress]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { build, createServer, preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const [label='latest', filter] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(label)) throw Error('Invalid capture label');
const option = name => process.argv.includes('--'+name);
const dir = 'docs/realms/'+label;
mkdirSync(dir,{recursive:true});
const scenes = [
  ['camp','valley',[-266,2.12,9.15,1.66,0.036]],
  ['play','valley',null],
  ['aerial','valley',[-153,90,-86,-2.1,-0.42]],
  ['hall','oakheart',[141,5.3,0,-1.57,.28]],
  ['citadel','oakheart',[63,53,-61,-2.173,-.355]],
  ['forest','valley',[-143,2,118,-2.31,.25]],
  ['farm','valley',[-203,3.2,-56,-1.965,.15]],
  ['mill','valley',[71,5.2,-86,-2.658,.149]],
  ['falls','valley',[82,8,-225,0,.065]],
  ['road','valley',[-211,2,-21,-1.21,-.14]],
  ['broad','valley',[-160,39,-56,1.48,.09]],
  ['hearth','valley',[-270,1.72,-2,2.18,-.12],'time=sunset'],
  ['village','valley',[-57,6,10,-1.12,0.06]],
  ['river','valley',[64,4,-77,-.82,-.07]],
  ['tower','valley',[-235,2.7,37,.78,.2]],
  ['night','valley',[-266,2.12,9.15,1.66,0.036],'time=night'],
  ['mist','valley',[-57,6,10,-1.12,0.06],'time=morning&weather=fog'],
  ['keep','oakheart',[-112,4.6,0,-1.57,.035]],
  ['snow','frostwatch',[-111,3.6,-30,-1.57,.05]],
  ['desert','sunstone',[-111,4,-52,-1.57,.045]],
  ['shore','medcoast',[92,23,178,-.55,-.16]],
  ['peaks','alpine',[-160,16,-55,.52,.04],'time=sunset'],
  ['jungle','jungle',[-140,42,40,-1.28,-.26],'time=morning'],
  ['rain','iron',[-115,14,60,-1.1,-.16],'weather=rain'],
  ['station','iron',[-151.5,2.25,-74,1.823,.15]],
  ['court','oakheart',[-52,2.8,7,1.33,.085]],
  ['lane','valley',[-245,1.82,-19,-1.04,.02]],
  ['camp-view','valley',null,'campview'],
  ['coast','coast',[-124,61,-24,-1.76,-.31]],
  ['capital','capital',[-133,39,58,-1.16,-.24]],
  ['dust','dust',[-150,22,-62,-1.88,-.12]],
  ['reactor','reactor',[156,52,70,1.15,-.22]],
  ['frost','frost',[-140,27,38,-1.29,-.14],'weather=rain'],
];
const host = '127.0.0.1';
const bundled = option('original') || option('bundle');
const outDir = 'node_modules/.realms-' + (option('original')?'original':'current');
if(option('bundle') && !option('original')){
  await build({configFile:false,logLevel:'error',base:'./',define:{'import.meta.env.DEV':'true'},
    build:{target:'es2022',outDir,rollupOptions:{input:'review.html'}}});
}
const server = bundled
  ? await preview({configFile:false,build:{outDir},preview:{port:5234,host}})
  : await createServer({cacheDir:'node_modules/.vite-realms',server:{watch:null,hmr:false,port:5234,host},logLevel:'error'});
if(!bundled) await server.listen();
const browser = await chromium.launch({channel:'chrome',headless:true});
const results = option('refresh') ? JSON.parse(readFileSync(dir+'/report.json','utf8')) : [];
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  await page.addInitScript(()=>{
    let n=31;
    Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false}));
    localStorage.setItem('frontline.battle.v1',JSON.stringify({seed:93}));
  });
  let fault;
  page.on('pageerror',e=>{fault=e.message;console.error(e)});
  page.on('console',m=>{
    if(m.type()==='error'||/GPUValidationError|post-processing failed|invalid shader|destroyed texture/i.test(m.text())){
      console.error(m.text().slice(0,700)); fault=m.text();
    }
  });
  const quality = process.env.REALMS_QUALITY || 'medium';
  for (const [name,map,view,extra=''] of scenes) {
    if(filter && !filter.startsWith('--') && !filter.split(',').includes(name)) continue;
    const params = new URLSearchParams({scene:view?'camp':'play',map,quality,size:option('stress')?'50':process.env.REALMS_SIZE||'12',frames:'12',nowarm:'',hud:''});
    if(name==='camp-view')params.set('frames','100'); // let the player's deployment animation finish
    if(view)params.set('view',view.join(','));
    if(option('webgl'))params.set('webgl','');
    const url=server.resolvedUrls.local[0]+'review.html?'+params+'&'+extra;
    await page.goto(url+'&step');
    await page.waitForFunction(()=>!!window.review && document.querySelector('canvas + img')?.complete,null,{timeout:60000});
    if(fault)throw Error(fault.slice(0,900));
    const row={name,view,...await page.evaluate(()=>window.review.report())};
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:94});
    console.log(name,row.backend,row.calls,row.triangles);
    if(option('measure') && ['play','aerial','keep'].includes(name)) {
      await page.goto(url.replace('scene=camp','scene=play')+'&gpu'+(map==='oakheart'?'&siege':''));
      await page.waitForFunction(()=>window.review?.game?.match != null,null,{timeout:60000});
      await page.evaluate(view=>{
        if(!view)return;
        const g=window.review.game,[x,h,z,yaw,pitch]=view;
        g.fixedCam={x,y:g.terrain.heightAt(x,z)+h,z,yaw,pitch};
      },view);
      await page.waitForTimeout(option('stress')?4000:1400);
      row.live=await page.evaluate(async duration=>{
        const {game:g,report}=window.review, gaps=[], cpu=[],calls=[],tris=[];
        const start=g.match.time, index=g.gr.gpuSamples.length;
        let first,last,valid=true;
        await new Promise(resolve=>requestAnimationFrame(function sample(t){
          valid &&= document.visibilityState==='visible' && g.state==='playing';
          if(first===undefined)first=t;
          else gaps.push(t-last);
          last=t; cpu.push(g.frameMs);calls.push(g.gr.frameCalls);tris.push(g.gr.frameTris);
          if(t-first>=duration)resolve();else requestAnimationFrame(sample);
        }));
        gaps.sort((a,b)=>a-b);
        const mean=a=>a.length?+(a.reduce((s,v)=>s+v,0)/a.length).toFixed(2):null;
        return {...report(),seed:g.match.battle.seed,adapter:g.gr.gpuName,elapsed:last-first,intervals:gaps.length,
          fps:valid && g.match.time>start ? +(1000/mean(gaps)).toFixed(1):null,p95:gaps[Math.ceil(gaps.length*.95)-1],
          cpuMs:mean(cpu),gpuMs:mean(g.gr.gpuSamples.slice(index)),avgCalls:mean(calls),avgTris:mean(tris),heapMiB:Math.round(performance.memory?.usedJSHeapSize/1048576)};
      },option('stress')?12000:3600);
      if(fault)throw Error(fault.slice(0,900));
      console.log('live',name,row.live.fps,row.live.cpuMs,row.live.gpuMs);
    }
    const old=results.findIndex(x=>x.name===name);
    if(old>=0)results[old]=row;
    else results.push(row);
    writeFileSync(dir+'/report.json',JSON.stringify(results,null,2)+'\n');
  }
} finally {await browser.close();await server.close()}
