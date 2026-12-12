// Start Vite on port 5173 first. Use an isolated, visible Chrome window.
import {writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const preset=process.argv[2]??'medium';
if(!['medium','low'].includes(preset))throw Error('Choose medium or low');
const base='http://localhost:5173/';
const browser=await chromium.launch({channel:'chrome',headless:false});
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const rows=[];
 for(const size of [6,12,20,32,50]){
 await page.goto(base+'review.html?scene=play&map=oakheart&castle&siege&fires&stress&quality='+preset+'&hud&gpu&nowarm&size='+size);
 await page.waitForFunction(()=>!!window.review?.game?.match,null,{timeout:60000});
 await page.waitForTimeout(2300);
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
    if(t-first>=4000)resolve();else requestAnimationFrame(sample);
   }
   requestAnimationFrame(sample);
  });
  const avg=a=>a.length?+(a.reduce((t,n)=>t+n,0)/a.length).toFixed(3):null;
  const gpu=g.gr.gpuSamples.slice(gpu0);
  gaps.sort((a,b)=>a-b);
  const pct=p=>+gaps[Math.ceil(gaps.length*p)-1].toFixed(2);
  const good=visible&&focused&&played&&g.match.time>waiting;
  return {...report(),visible,focused,played,intervals:gaps.length,elapsedMs:Math.round(last-first),fps:good?+(1000*gaps.length/(last-first)).toFixed(1):null,
  p50:good?pct(.5):null,p95:good?pct(.95):null,p99:good?pct(.99):null,cpuMs:avg(cpu),gpuMs:avg(gpu),gpuSamples:gpu.length,heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576)};
 });
 const adapter=await page.evaluate(async()=>{
  const a=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'});
  return a?[a.info.vendor,a.info.architecture]:null;
 });
 rows.push({...row,adapter,chrome:browser.version()});
 console.log(row.size,row.backend,row.width,row.height,row.visible,row.focused,row.fps,row.p95);
 writeFileSync('docs/phase9b/'+preset+'.json',JSON.stringify(rows,null,2)+'\n');
 }
}finally{await browser.close()}
