import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./tmp/iwdeps','./node_modules/.phase8-tools',process.cwd()]}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const errors=[],dir='docs/ironwild/v10/fullrate/';
fs.mkdirSync(dir,{recursive:true});
try{
const page=await browser.newPage();
page.on('pageerror',e=>{console.log(e.stack.slice(0,400));errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))});

await page.setViewportSize({width:1152,height:940});


await page.routeWebSocket('**/*',()=>{});
await page.route('**/IronwildCrowdLab.js*', async r=>{const res=await r.fetch(); await r.fulfill({response:res,body:await res.text()+'\nwindow.probe={pool,renderer,scene};'})})
await page.goto('http://127.0.0.1:5298/ironwild.html?crowd='+process.argv[2])
await page.waitForFunction(()=>window.probe)

await page.waitForTimeout(2400)
const tag=process.argv[2].includes('webgl')?'gl':'gpu'
const report={};
for(const view of ['all','close']){
 await page.click('#'+view)
 await page.waitForTimeout(900)
 report[view]=await page.evaluate(()=>new Promise(resolve=>{
 const {renderer,pool}=probe;
 const gpu=renderer.backend.isWebGPUBackend;
 const startSim=pool.map(pair=>pair.d.elapsed);
 const startWall=performance.now();
 let start,prev;const times=[]
 async function frame(t){
  if(!start)start=t;else times.push(t-prev)
  prev=t;
  if(t-start<12000)return requestAnimationFrame(frame);
  times.sort((a,b)=>a-b)
  if(gpu)await renderer.backend.device.queue.onSubmittedWorkDone();
  else renderer.backend.gl.finish();
  const duration=performance.now()-startWall;
  const simulated=pool.map((pair,i)=>pair.d.elapsed-startSim[i]);
  const visible=pool.filter(pair=>pair.d.lod.visible);
  resolve({backend:gpu?'WebGPU':'WebGL2',duration,frames:times.length,visiblePairs:visible.length,
   secondsPerPair:Math.min(...simulated),throughput:1000*times.length/duration,fps:1000*times.length/(t-start),p95:times[Math.floor(times.length*.95)],stats:document.querySelector('#stats').textContent,calls:probe.renderer.info.render.drawCalls,tris:probe.renderer.info.render.triangles})
 }
 requestAnimationFrame(frame)
 }))
 console.log(view,report[view])
 await page.locator('canvas').screenshot({path:dir+tag+view+'.jpg'})
}
fs.writeFileSync(dir+tag+'.json',JSON.stringify({report,errors},null,2))
if(errors.length||report.all.visiblePairs!==50||Object.values(report).some(r=>r.throughput<60||r.secondsPerPair<11.8))process.exitCode=1;
}finally{await browser.close()}
