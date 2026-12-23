import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
import {createServer} from 'vite';
// Wall-clock soak. Headless samples are diagnostic timings only.
const minutes=Number(process.argv[2]||60);
const out='docs/phase10b/';mkdirSync(out,{recursive:true});
const server=await createServer({cacheDir:'node_modules/.vite-long10b',server:{host:'127.0.0.1',port:5197,hmr:false,watch:null},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
const observations=[],errors=[];
try{
 const page=await browser.newPage({viewport:{width:960,height:540}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GPUValidationError|Destroyed texture/i.test(m.text()))errors.push(m.text().slice(0,130))});
 await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',master:0})));
 await page.goto(server.resolvedUrls.local[0]+'review.html?scene=play&map=oakheart&quality=medium&nowarm&clean&size=12');
 await page.waitForFunction(()=>!!window.review?.game?.match,null,{timeout:90000});
 await page.evaluate(()=>{
  const g=window.review.game;
  window.progress={round:0,dt:[],elapsed:0,last:0};
  const tick=t=>{
   const p=window.progress;
   if(p.last>0&&p.dt.length<4096)p.dt.push(t-p.last);
   p.last=t;
   requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // Leave the review setup and run the ordinary match loop.
  g.quit();
 });
 const cdp=await page.context().newCDPSession(page);
 const start=Date.now();
 let elapsed=0;
 while(elapsed<minutes*60){
   const r=await page.evaluate(()=>{
    const {game:g,report}=window.review,p=window.progress;
    if(!g.match||g.match.over||g.state==='results'){
      if(g.match)g.quit();
      const castle=p.round%2===0;
      g.fixedCam=null;
      g.startMatch(false,false,{...g.battle,map:castle?'oakheart':'valley',mode:castle?'siege':'conquest',
        minutes:10,vehicles:true,hazards:true,teamSize:12,transport:'recovery',seed:50+(p.round++)});
      g.input.fakeLock=true;
    }
    const m=g.match;
    if(g.state==='deploy'&&m.player.respawnT<=0&&!m.over)g.deploy();
    if(g.state==='paused')g.resume();
    const mats=new Set();g.gr.scene.traverse(o=>{if(o.material)mats.add(o.material)});
    const d=p.dt.sort((a,b)=>a-b);p.dt=[];
    return {...report(),round:p.round,clock:m.time,state:g.state,materials:mats.size,
      textures:g.gr.renderer.info.memory.textures,colliders:g.col.all.length,jobs:m.tasks.jobs.size,
      pending:m.nav.pending,grenades:m.grenades.length,vehicles:m.vehicles.length,
      heap:performance.memory.usedJSHeapSize/1048576,gapP95:d[Math.floor(.95*d.length)]||null};
   });
   elapsed=(Date.now()-start)/1000;
   if(observations.length%12===0){
     await cdp.send('HeapProfiler.collectGarbage');
     r.retained=(await cdp.send('Runtime.getHeapUsage')).usedSize/1048576;
   }
   observations.push({elapsed,...r});
   writeFileSync(out+'active.json',JSON.stringify({minutes,elapsed,errors:errors.slice(0,12),observations},null,2));
   if(errors.length)throw Error(errors[0]);
   if(elapsed>=minutes*60)break;
   await page.waitForTimeout(10000);
 }
 console.log(elapsed,observations.length,errors.length);
}finally{await browser.close();await server.close()}
