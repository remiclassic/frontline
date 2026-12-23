// Start Vite on port 5173 first. Use an isolated, visible Chrome window.
import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
import {createServer} from 'vite';
const repeat=process.argv.includes('--repeat');
const isolated=repeat?await createServer({cacheDir:'node_modules/.vite-perf10',server:{host:'127.0.0.1',port:5196,hmr:false,watch:null},logLevel:'error'}):null;
if(isolated)await isolated.listen();
const tag=process.argv[2]||'after',base=isolated?.resolvedUrls.local[0]??'http://localhost:'+(tag==='before'?5193:Number(process.env.FL_PORT||5173))+'/';
const out='docs/phase10b/'+tag+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:false});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 const rows=[];
 let errors=0;
 page.on('console',m=>{if(/GPUValidationError|destroyed texture/i.test(m.text()))errors++});
 await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium'})));
 await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1',JSON.stringify({minutes:3,seed:93})));
 for(const backend of repeat?['gpu','gpu','gpu']:['gpu','webgl'])for(const size of repeat?[50]:[12,20,50]){
 const start=Date.now();
 await page.goto(base+'review.html?scene=play&map=oakheart&castle&siege&fires&stress&quality=medium&hud&gpu&nowarm&size='+size+'&'+backend);
 await page.waitForFunction(()=>!!window.review?.game?.match,null,{timeout:60000});
 const loadMs=Date.now()-start;
 for(const phase of [0,.48,.78]){
 const ok=await page.evaluate(phase=>{
   const g=window.review.game,m=g.match;
   const [x,h,z,yaw,pitch]=phase===0?[-112,4.6,0,-1.57,.035]:phase<.6?[-52,2.8,7,1.33,.085]:[-86,9,-7,-1.46,-.33];
   g.fixedCam={x,y:g.terrain.heightAt(x,z)+h,z,yaw,pitch};
   while(!m.over&&m.time<m.duration*phase)m.update(.05);
   if(m.over)return false;
   if(!m.player.alive)m.spawn(m.player,'hq');
   if(g.state==='deploy')g.deploy();
   return true;
 },phase);
 if(!ok)break;
 await page.waitForTimeout(650);
 const row=await page.evaluate(async()=>{
  const {game:g,report}=window.review;
  const gaps=[],cpu=[],gpu0=g.gr.gpuSamples.length,waiting=g.match.time;
  let visible=true,focused=true,first=0,last=0,played=true;
  await new Promise(resolve=>{
   function sample(t){
    if(document.visibilityState!=='visible')visible=false;
    if(!document.hasFocus())focused=false;
    if(g.state!=='playing')played=false;
    if(!first)first=t;else gaps.push(t-last);
    last=t;cpu.push(g.frameMs);
    if(t-first>=2100)resolve();else requestAnimationFrame(sample);
   }
   requestAnimationFrame(sample);
  });
  const avg=a=>a.length?+(a.reduce((t,n)=>t+n,0)/a.length).toFixed(3):null;
  const gpu=g.gr.gpuSamples.slice(gpu0);
  gaps.sort((a,b)=>a-b);
  const pct=p=>+gaps[Math.ceil(gaps.length*p)-1].toFixed(2);
  const good=visible&&focused&&played&&g.match.time>waiting;
  const near=g.match.soldiers.filter(s=>s.spawnCount&&s.state==='alive'&&Math.hypot(s.pos.x-g.fixedCam.x,s.pos.z-g.fixedCam.z)<g.match.scale.rigRange).length;
  return {...report(),near,parts:g.views?.batch?.shown,startSeconds:waiting,duration:g.match.duration,seed:g.match.battle.seed,visible,focused,played,intervals:gaps.length,elapsedMs:Math.round(last-first),fps:good?+(1000*gaps.length/(last-first)).toFixed(1):null,
  p50:good?pct(.5):null,p95:good?pct(.95):null,p99:good?pct(.99):null,cpuMs:avg(cpu),gpuMs:avg(gpu),gpuSamples:gpu.length,heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576)};
 });
 const adapter=await page.evaluate(async()=>{
  const a=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'});
  return a?[a.info.vendor,a.info.architecture]:null;
 });
 rows.push({errors,phase,loadMs,...row,adapter,chrome:browser.version()});
 console.log(errors,row.size,row.backend,row.width,row.height,row.visible,row.focused,row.fps,row.p95);
 writeFileSync(out+(repeat?'repeat.json':'pacing.json'),JSON.stringify(rows,null,2)+'\n');
 }
}
}finally{await browser.close();await isolated?.close()}
