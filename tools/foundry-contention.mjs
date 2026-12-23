import {startLoad} from './foundry-load.mjs';
// Long single-rig WebGL2 street trace. Run from the repository root.
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/foundry/v3';
const compare=process.argv.includes('--compare');
const short=!process.argv.includes('--queries');
const tag=process.env.FOUNDRY_RUN;
if(!tag||!/^[a-z0-9_-]+$/i.test(tag))throw Error('Set FOUNDRY_RUN to a local run name');
const mode=process.argv[2],mobile=mode==='touch';
if(!['gl','touch'].includes(mode))throw Error('Expected gl or touch');
const server=await createServer({configFile:false,plugins:[{
 name:'control-scheduling',enforce:'pre',transform(src,id){
  if(id.endsWith('/ui/GLContrastTile.ts'))return src.replace('g.flush();','if(!this.control)g.flush();').replace('setTimeout(resolve, 1)','setTimeout(resolve, this.control?8:1)');
 }
}],cacheDir:'node_modules/.foundry-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5694,headers:{'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'credentialless'}}});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
let sampler,competitor;
try{
 const errors=[];const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:{width:1152,height:648},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('Block'))console.log(m.text().slice(0,250))});
 await page.addInitScript(()=>{
  window.copies=[];
  const copy=window.createImageBitmap;
  window.createImageBitmap=function(...args){
   const start=performance.now(),p=copy.apply(window,args);
   if(args[0] instanceof HTMLCanvasElement){
    const row=[start,performance.now()];copies.push(row);
    p.then(()=>row.push(performance.now()),()=>row.push(-1));
   }
   return p;
  };
  localStorage.setItem('frontline.warcamp.arrival.v1','1');
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':'medium',dynRes:false}));
 });
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm'+(short?'':'&gpu')+(mobile?'':'&notouch')+'&webgl',{timeout:180000});
 await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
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
 const passes=Number(process.env.GPU_LOAD||0);
 const workload=passes?await startLoad(competitor=await chromium.launch({channel:'chrome'}),passes):null;
 const report=await page.evaluate(async ({mobile,n,compare,size})=>{
  const g=__game,r=g.gr,c=r.camera,gl=g.canvas.getContext('webgl2');
  const b=g.terrain.heightAt(36.2,-24.5),mesh=r.scene.getObjectByName('Ironwild Foundry');
  const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
  function camera(){
   c.clearViewOffset();c.near=.1;c.fov=62;
   c.position.set(39,b+1.7,-14.5);c.lookAt(37.2,b+4,-24.5);
   c.updateProjectionMatrix();c.updateMatrixWorld();
  }
  const rig=g.camp.foundry,tick=rig.tick.bind(rig),frame=g.frame.bind(g),draw=r.render.bind(r);
  const tasks=[],data=[],samples=[],waits=[];
  for(const key of ['isFramebuffer','getParameter','getContextAttributes','getBufferSubData','clientWaitSync','blitFramebuffer','readPixels','flush','fenceSync','getSyncParameter']){
   const call=gl[key].bind(gl);
   gl[key]=(...args)=>{
    const a=performance.now(),result=call(...args),dt=performance.now()-a;
    if(dt>2)waits.push([a,key,dt]);
    return result;
   };
  }
  const contrast=g.contrast,sample=contrast.sample.bind(contrast);
  contrast.sample=async (...args)=>{
   const entry=[performance.now(),contrast.bitmapOnly];
   if(contrast.glTile)contrast.glTile.control=contrast.control;
   if(contrast.control&&contrast.glTile?.w)gl.isFramebuffer(contrast.glTile.tile);
   samples.push(entry);
   await sample(...args);
   entry.push(performance.now(),contrast.failures,contrast.history.size);
  };
  new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push([e.startTime,e.duration])}).observe({type:'longtask'});
  let row,fence,heartbeat=0;
  const channel=new MessageChannel();
  channel.port1.onmessage=()=>{heartbeat=performance.now()};
  rig.tick=dt=>{camera();tick(dt)};
  r.render=(...args)=>{
   camera();
   adjustDetail(mesh.geometry,c.position,(mobile?20:30)*Math.max(1,c.projectionMatrix.elements[5]),mobile);
   row.push(performance.now());
   draw(...args);
   row.push(performance.now());
  };
  await new Promise(resolve=>{
   g.frame=t=>{
    // Counterbalance the sampler every 150 frames without switching rigs.
    const block=Math.floor((data.length-180)/size);
    const candidate=block>=0&&[false,true,true,false,true,false,false,true][block%8];
    const start=performance.now();
    const ready=fence?gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED:true;
    if(fence)gl.deleteSync(fence);
    // Reproduce the previous validity check only on control frames.
    contrast.control=!candidate;
    row=[start,t,ready,heartbeat];frame(t);
    row.push(performance.now(),r.frameCalls,r.frameTris,mesh.geometry.drawRange.count/3,document.hidden);

    data.push(row);
    channel.port2.postMessage(0);
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(data.length%600===0)console.log('Block',data.length,Math.round(start));
    if(data.length===n+181){g.frame=frame;resolve()}
   };
  });
  return {origin:performance.timeOrigin,backend:r.backend,gpu:r.gpuName,queries:r.gpuTiming,quality:g.settings.data.quality,canvas:[g.canvas.width,g.canvas.height],tasks,samples,waits,compare,size,copies,data:data.slice(180)};
 },{mobile,compare,size:Number(process.env.BLOCK_SIZE||150),n:Number(process.env.STALL_FRAMES||3600)});
 if(workload)report.load={passes,...await workload.evaluate(()=>window.stats)};
 if(errors.length)throw Error(errors[0]);
 if(report.data.some(r=>r.length!==11||r[9]!==37168||r[10]||r[8]<500000))throw Error('Invalid scene '+JSON.stringify(report.data.find(r=>r.length!==11||r[9]!==37168||r[10]||r[8]<500000)));
 report.engine=engine.join('').trim().split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x));
 writeFileSync(dir+'/contention/'+tag+'-'+mode+(short?'':'-queries')+'.json',JSON.stringify(report));
 console.log('Passed',mode,short);
}finally{sampler?.kill();await competitor?.close();await browser.close();await server.close()}
