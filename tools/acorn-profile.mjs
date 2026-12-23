import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const label=process.argv[2];
assert(/^[a-z0-9-]+$/.test(label));
// The control keeps the same game revision, but bypasses batching and wall occlusion.
const baseline=process.argv.includes('--baseline');
const paired=process.argv.includes('--paired');
assert(!(paired&&baseline));
const trace=process.argv.includes('--trace')||process.argv.includes('--nvidia');
const preset=!process.argv.includes('--late-preset');
const overlap=process.argv.includes('--overlap');
const cold=process.argv.includes('--nowarm');
const lazyAudio=process.argv.includes('--lazy-audio');
const lazyInput=process.argv.includes('--lazy-input');
// Sample before opening Chrome so the game cannot account for this load.
async function backgroundLoad(){
 const {execFileSync}=await import('node:child_process');
 const samples=[];
 for(let i=0;i<3;i++){
   if(i)await new Promise(resolve=>setTimeout(resolve,550));
   const value=Number(execFileSync('nvidia-smi',['--query-gpu=utilization.gpu','--format=csv,noheader,nounits','-i','0'],{windowsHide:true,encoding:'utf8'}).trim());
   assert(Number.isFinite(value));
   samples.push(value);
 }
 console.log('Pre-launch GPU utilization (%)',samples);
 if(process.argv.includes('--require-idle'))assert(Math.max(...samples)<20,'GPU busy before launch. Retry when idle.');
 return samples;
}
const preLaunchGpu=process.argv.includes('--nvidia')||process.argv.includes('--require-idle')?await backgroundLoad():undefined;
const dir='docs/warcamp/acorn/webgl/'+label;
mkdirSync(dir,{recursive:true});
const server=await createServer({configFile:false,plugins:[{
 name:'acorn-control',enforce:'pre',
 transform(code,id){
   if(lazyInput&&id.endsWith('/src/Game.ts')){
     const prepare='if (prepareInput) {';
     assert(code.includes(prepare));
     return code.replace(prepare,'if (false) {');
   }
   if(lazyAudio&&id.endsWith('/src/Game.ts')){
     const prepare='this.audio.init(true);';
     assert(code.includes(prepare));
     return code.replace(prepare,'');
   }
   if(!baseline||!id.endsWith('/warcamp/Warcamp.ts'))return;
   const target='new OffDuty(g,this.walker,tavernCrowd)';
   assert(code.includes(target));
   const install='renderer.drawingPipeline=pipeline;';
   assert(code.includes(install));
   return code.replace(target,'new OffDuty(g,this.walker)').replace(install,'');
 }
}],cacheDir:'node_modules/.acorn-profile',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5389}});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
let other;
const telemetry=[];
let monitor;
if(process.argv.includes('--nvidia')){
 const {spawn}=await import('node:child_process');
 monitor=spawn('nvidia-smi',['--query-gpu=utilization.gpu,clocks.gr,power.draw,temperature.gpu','--format=csv,noheader,nounits','-lms','500'],{windowsHide:true});
 monitor.stdout.setEncoding('utf8');
 let buffer='';
 monitor.stdout.on('data',s=>{
   const lines=(buffer+s).split('\n');
   buffer=lines.pop();
   for(const row of lines){
     const values=row.trim().split(',').map(Number);
     if(values.length===4&&values.every(Number.isFinite))telemetry.push([Date.now(),...values]);
   }
 });
 monitor.on('error',err=>console.warn(err.message));
}
try{
 const page=await browser.newPage({viewport:{width:1152,height:648}});
 // Let the game warm the measured preset, not the GPU's auto-detected preset.
 if(preset)await page.addInitScript(()=>{
   localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',autoQuality:false,dynRes:false,renderScale:1}));
 });
 const errors=[];
 if(trace)await page.addInitScript(()=>{
   const stats=window.glStats={compiles:0,links:0};
   for(const [name,key] of [['compileShader','compiles'],['linkProgram','links']]){
     const old=WebGL2RenderingContext.prototype[name];
     WebGL2RenderingContext.prototype[name]=function(...args){
       stats[key]++;
       return old.apply(this,args);
     };
   }
 });
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&webgl&notouch'+(cold?'&nowarm':''));
 await page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:180000});
 const config=await page.evaluate(preset=>{
   const g=__game,c=g.camp,r=g.gr,w=c.walker;
   const initialQuality=g.settings.data.quality;
   if(!preset){
     g.settings.chooseQuality('medium');g.settings.set('dynRes',false);g.settings.set('renderScale',1);
   }
   if(g.settings.data.quality!=='medium'||g.settings.data.autoQuality||g.settings.data.dynRes||g.settings.data.renderScale!==1)throw Error('Unexpected graphics settings');
   c.alpine.set(14,'clear');w.skip();w.poseFirst(true);w.teleport(15.45,9,-Math.PI/2);
   if(window.glStats){
     const init=g.audio.init;
     window.audioInitMs=0;
     g.audio.init=function(...args){
       const t=performance.now();
       try{return init.apply(this,args)}
       finally{window.audioInitMs+=performance.now()-t}
     };
     window.pipelines=[];
     const b=r.renderer.backend,build=b.createRenderPipeline;
     b.createRenderPipeline=function(ro,...args){
       const o=ro.object,m=ro.material;
       let path=[];
       for(let n=o;n;n=n.parent)if(n.name)path.push(n.name);
       pipelines.push({frame:window.frames.length,x:+w.x.toFixed(2),path,kind:o?.type,material:m?.name||m?.type,vertices:o?.geometry?.attributes.position?.count});
       return build.call(this,ro,...args);
     };
   }
   const draw=r.render.bind(r);
   window.frames=[];
   window.startup={bootMs:g.bootMs,first:performance.now(),audio:g.audio.ctx?.state??'uninitialized',...window.glStats};
   r.render=(...a)=>{
     const t=performance.now();
     draw(...a);
     frames.push([t,w.x,r.frameCalls,r.frameTris,performance.now()-t,r.gpuMs,window.glStats?.compiles,window.glStats?.links]);
   };
   return {initialQuality,backend:r.backend,gpu:r.gpuName,quality:g.settings.data.quality,width:g.canvas.width,height:g.canvas.height};
 },preset);
 Object.assign(config,{baseline,cold,paired,preset,preLaunchGpu,lazyAudio,lazyInput});
 console.log(config);
 assert.equal(config.backend,'WebGL 2');
 await page.bringToFront();
 await page.waitForFunction(()=>frames.length>=40,null,{timeout:120000});
 const batched=await page.evaluate(()=>!!__game.camp.offDuty.room.crowdLayer);
 assert.equal(batched,!baseline);
 if(trace){
   const startup=await page.evaluate(()=>({...startup,frame40:frames[39][0],programsAt40:{...glStats},maxFirst40:Math.max(...frames.slice(1,40).map((f,i)=>f[0]-frames[i][0]))}));
   Object.assign(config,{startup,overlap});
   console.log(startup);
 }
 const runs=[];
 // In paired mode both paths use the same browser, scene, shader cache and
 // driver. Change only the room's parent and rigid-part ownership. Leave
 // cloth, seating, hero appearance and all animated transforms intact.
 if(paired)await page.evaluate(()=>{
   const g=__game,c=g.camp,room=c.offDuty.room,batch=c.crowdBatch;
   const pipeline=g.gr.renderer.drawingPipeline;
   const parts=[];
   room.scene.traverse(o=>{if(batch.proxies.has(o))parts.push([o,o.layers.mask])});
   const StandardDrawingPipeline=Object.getPrototypeOf(pipeline.constructor);
   const normal=new StandardDrawingPipeline();
   if(!parts.length)throw Error('No guest parts found');
   window.setControl=control=>{
     if(control){
       batch.release(room.scene);
       for(const [mesh] of parts)mesh.layers.set(0);
       g.gr.scene.add(room.scene);
     }else{
       c.crowd.add(room.scene);
       for(const [mesh,mask] of parts){
         mesh.layers.mask=mask;
         batch.adopt(mesh);
       }
     }
     g.gr.renderer.drawingPipeline=control?normal:pipeline;
   };
 });
 const order=paired?[true,false,false,true,false,true,true,false]:Array(overlap?6:4).fill(baseline);
 for(const control of order){
   if(overlap&&runs.length===2){
     other=await chromium.launch({channel:'chrome'});
     const lodge=await other.newPage({viewport:{width:1152,height:648}});
     await lodge.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm&legacyFir&notouch');
     await lodge.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:180000});
     config.competitor=await lodge.evaluate(()=>{
       const g=__game,r=g.gr,draw=r.render.bind(r);
       g.settings.chooseQuality('medium');g.settings.set('dynRes',false);
       r.render=(...args)=>{
         const y=g.terrain.heightAt(19,-18);
         r.camera.position.set(7,y+4,-18);r.camera.lookAt(22,y+3,-18);
         r.camera.updateProjectionMatrix();draw(...args);
       };
       return r.backend;
     });
     console.log('Concurrent lodge',config.competitor);
     await page.bringToFront();
   }
   if(overlap&&runs.length===4){
     await other.close();other=undefined;
     await page.bringToFront();
     await page.waitForTimeout(1500);
   }
   if(paired){
     await page.evaluate(b=>{setControl(b);frames.length=0},control);
     await page.waitForFunction(()=>frames.length>=20,null,{timeout:90000});
   }
   await page.evaluate(()=>{
     __game.camp.walker.teleport(15.45,9,-Math.PI/2);
     window.initialStats={...window.glStats};frames.length=0;if(window.pipelines)pipelines.length=0;
   });
   for(const key of ['w','s']){
     await page.keyboard.down(key);
     try{await page.waitForFunction(k=>k==='w'?__game.camp.walker.x>22.55:__game.camp.walker.x<16,key,{timeout:90000})}
     finally{await page.keyboard.up(key)}
   }
   const run=await page.evaluate(()=>{
     const c=__game.camp,stage=c.offDuty.room;
     const times=frames.slice(1).map((f,j)=>f[0]-frames[j][0]).sort((a,b)=>a-b);
     const avg=k=>Math.round(frames.reduce((s,f)=>s+f[k],0)*10/frames.length)/10;
     const ms=Math.round(frames.at(-1)[0]-frames[0][0]);
     return {ms,fps:+(1000*times.length/ms).toFixed(1),p95:+times[Math.floor(times.length*.95)].toFixed(1),calls:avg(2),tris:avg(3),submitMs:avg(4),gpuMs:avg(5),guests:stage.guests.filter(q=>q.root.visible).length,furthest:Math.max(...frames.map(f=>f[1])),end:c.walker.x};
   });
   if(trace)Object.assign(run,await page.evaluate(()=>({
     start:Math.round(performance.timeOrigin+frames[0][0]),frames:frames.length,
     audio:__game.audio.ctx?.state,audioInitMs:Math.round(audioInitMs),
     compiles:glStats.compiles-initialStats.compiles,links:glStats.links-initialStats.links,
     maxMs:Math.round(Math.max(...frames.slice(1).map((f,i)=>f[0]-frames[i][0]))),
     stalls:frames.slice(1).flatMap((f,i)=>f[0]-frames[i][0]>100?[{frame:i,x:frames[i][1],interval:Math.round(f[0]-frames[i][0]),drawMs:Math.round(frames[i][4])}]:[]),
     pipelines,shaderEvents:frames.flatMap((f,i)=>f[7]>(i?frames[i-1][7]:initialStats.links)?[{x:+f[1].toFixed(2),frame:i,drawMs:+f[4].toFixed(1),links:f[7]}]:[]),
     names:__game.camp.offDuty.room.guests.filter(q=>q.root.visible).map(q=>q.root.name)
   })));
   run.control=control;
   if(overlap)run.concurrent=!!other;
   if(monitor&&trace){
     const samples=telemetry.filter(([t])=>t>=run.start&&t<=run.start+run.ms);
     run.gpuSamples=samples.length;
     if(samples.length){
       run.gpuLoadMHzWattsC=[1,2,3,4].map(k=>+(samples.reduce((a,b)=>a+b[k],0)/samples.length).toFixed(1));
       if(run.gpuLoadMHzWattsC[0]>=90)console.warn('High system GPU load during walk. Check concurrent workloads before comparing launches.');
     }
   }
   console.log(run);assert.equal(run.guests,10);runs.push(run);
   writeFileSync(dir+'/runs.json',JSON.stringify({config,runs},null,2));
 }
 await page.evaluate(()=>__game.camp.walker.teleport(18.5,9,-Math.PI/2));
 await page.waitForTimeout(700);
 await page.screenshot({path:dir+'/aisle.jpg',quality:90});
 await page.evaluate(()=>__game.camp.walker.teleport(21.69,7.79,-Math.PI/2));
 await page.keyboard.press('e');
 await page.waitForFunction(()=>__game.camp.offDuty.view==='poker');
 await page.waitForTimeout(800);
 await page.screenshot({path:dir+'/poker.jpg',quality:90});
 assert.deepEqual(errors,[]);
}finally{monitor?.kill();await other?.close();await browser.close();await server.close()}
