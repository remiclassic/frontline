import {startLoad} from './foundry-load.mjs';
// Isolate browser scheduling with a WebGL2 color clear and no game code.
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/foundry/v3';
const browser=await chromium.launch({channel:'chrome'});
let sampler,competitor;
try{
 const errors=[];const page=await browser.newPage({viewport:{width:1152,height:648},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('Block'))console.log(m.text().slice(0,250))});
 await page.setContent('<style>body{margin:0}</style><canvas width="1152" height="648"></canvas>');
 const engine=[];
 if(process.platform==='win32'){
  const session=await browser.newBrowserCDPSession();
  const gpu=(await session.send('SystemInfo.getProcessInfo')).processInfo.find(p=>p.type==='GPU');
  await session.detach();
  if(gpu){
   sampler=spawn('python',['tools/foundry-engine.py',String(gpu.id),'900'],{windowsHide:true});
   sampler.stdout.on('data',chunk=>engine.push(chunk.toString()));
   sampler.stderr.pipe(process.stderr);
  }
 }
 const chunk=0;
 const passes=96;
 const workload=passes?await startLoad(competitor=await chromium.launch({channel:'chrome'}),passes,chunk):null;
 const trace=await browser.newBrowserCDPSession(),events=[],counts={};
 trace.on('Tracing.dataCollected',({value})=>{
  for(const {name,ts,ph} of value){
   if(/Frame|Swap|Present/.test(name)){
    counts[name]=(counts[name]||0)+1;
    if(/SwapBuffers|DidPresent|PresentationFeedback|FramePresented|DrawAndSwap|FrameDisplayed|^frame-marker$/.test(name)&&ph!=='E')events.push([name,ts]);
   }
   if(name==='frame-marker')events.push([name,ts]);
  }
 });
 await trace.send('Tracing.start',{categories:'viz,benchmark,blink.user_timing',transferMode:'ReportEvents'});
 const report=await page.evaluate(async()=>{
  const gl=document.querySelector('canvas').getContext('webgl2',{antialias:false});
  const data=[];
  await new Promise(resolve=>{
   function frame(){
    if(data.length===180)performance.mark('frame-marker');
    const start=performance.now();
    gl.clearColor((data.length%120)/120,0.25,0.65,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    data.push([start,performance.now()]);
    if(data.length===1781)resolve();else requestAnimationFrame(frame);
   }
   requestAnimationFrame(frame);
  });
  return {context:gl.getContextAttributes(),data:data.slice(180),origin:performance.timeOrigin};
 });
 const stopped=new Promise(resolve=>trace.once('Tracing.tracingComplete',resolve));
 await trace.send('Tracing.end');await stopped;await trace.detach();
 report.events=events;report.counts=counts;
 if(workload)report.load={passes,chunk,...await workload.evaluate(()=>window.stats)};
 if(errors.length)throw Error(errors[0]);
 report.engine=engine.join('').trim().split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x));
 writeFileSync(dir+'/saturation/clear-control.json',JSON.stringify(report));
 console.log('Passed clear control');
}finally{sampler?.kill();await competitor?.close();await browser.close();await server.close()}
