// Run from the repository root. One live yard, two batches, three shader/mesh combinations.
// Keep all non-batch geometry (including signage) common to all blocks.
import {createInterface} from 'node:readline';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/foundry/v3';
const server=await createServer({configFile:false,cacheDir:'node_modules/.foundry-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5687},plugins:[{
 name:'compare-foundries',enforce:'pre',load(id){
  if(id.endsWith('/Foundry.ts?v2'))return readFileSync(dir+'/v2/Foundry.ts.txt','utf8').replace('./FoundryForge','./FoundryForge?v2');
  if(id.endsWith('/FoundryForge.ts?v2'))return readFileSync(dir+'/v2/FoundryForge.ts.txt','utf8');
  if(id.endsWith('/warcamp/Foundry.ts'))return readFileSync(id,'utf8').replace('const kit=forgeV3','if(!w.miniature)window.floorY=y; const kit=forgeV3');
  if(id.endsWith('/IronwildArchitecture.ts?original'))return readFileSync(dir+'/webgpu/original.ts.txt','utf8')+'\nexport {illustrated};';
 }
}]});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
const telemetry=[];
const monitor=process.argv.includes('--clocks')?spawn('nvidia-smi',[
 '--query-gpu=clocks.gr,clocks.mem,pstate,utilization.gpu','--format=csv,noheader,nounits','-lms','500'
],{windowsHide:true}):null;
if(monitor)createInterface({input:monitor.stdout}).on('line',line=>telemetry.push([Date.now(),line.trim()]));
monitor?.on('error',e=>console.warn(e.message));
try{
 const page=await browser.newPage({viewport:{width:1152,height:648},deviceScaleFactor:1});
 page.on('pageerror',e=>console.error(e));
 page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('Block'))console.log(m.text().slice(0,250))});
 await page.addInitScript(()=>{
  localStorage.setItem('frontline.warcamp.arrival.v1','1');
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false}));
 });
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm&notouch',{timeout:180000});
 await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
 const report=await page.evaluate(async reverse=>{
  const {foundry}=await import('/src/warcamp/Foundry.ts?v2');
  const {illustrated}=await import('/src/warcamp/IronwildArchitecture.ts?original');
  const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
  const g=__game,r=g.gr,c=r.camera,v3=r.scene.getObjectByName('Ironwild Foundry');
  if(!r.gpuTiming||r.backend!=='WebGPU'||!Number.isFinite(window.floorY))throw Error('Missing GPU queries or yard floor');
  let v2;
  const noop=()=>{};
  foundry({frame:()=>({y0:window.floorY,box:noop,cyl:noop,beam:noop}),col:{addBox:noop},world:{scenery:{add:m=>v2=m},smokers:[]},paths:[]},noop);
  v3.parent.add(v2);
  const current=v3.material,original=illustrated(false,false,true);
  const tags=v3.geometry.attributes.streetDetail.array;
  if(tags.some(t=>t>0))throw Error('Plant motion in Foundry');
  const result={gpu:r.gpuName,backend:r.backend,canvas:[g.canvas.width,g.canvas.height],quality:g.settings.data.quality,cloth:tags.filter(t=>t<0).length,blocks:[]};
  console.log('Block setup '+JSON.stringify(result));
  const draw=r.render.bind(r);
  let version='v2',frames=[],view='front';
  g.camp.alpine.set(14,'clear');
  r.render=(...args)=>{
   const start=performance.now(),b=g.terrain.heightAt(36.2,-24.5);
   const front=view==='front';
   c.clearViewOffset();c.near=front?7:.1;c.fov=front?45:62;
   c.position.set(front?39.5:39,b+(front?7:1.7),front?-3.5:-14.5);
   c.lookAt(front?39.5:37.2,b+(front?4.65:4),-24.5);
   c.updateProjectionMatrix();c.updateMatrixWorld();
   v2.visible=version==='v2';v3.visible=!v2.visible;
   v3.material=version==='original'?original:current;
   const mesh=v2.visible?v2:v3;
   adjustDetail(mesh.geometry,c.position,30*Math.max(1,c.projectionMatrix.elements[5]),false);
   g.camp.foundry.tick(0);
   draw(...args);
   frames.push([start,performance.now()-start,r.frameCalls,r.frameTris,mesh.geometry.drawRange.count/3]);
  };
  const wait=async n=>{
   const until=performance.now()+30000;
   while(frames.length<n){
    if(performance.now()>until)throw Error('No frames');
    await new Promise(requestAnimationFrame);
   }
  };
  const order=['v2','original','v3','v3','original','v2','original','v3','v2','v2','v3','original','v3','v2','original','original','v2','v3'];
  if(reverse)order.reverse();
  for(view of ['front','street']){
   for(version of ['v2','original','v3']){frames=[];await wait(80)}
   for(version of order){
    frames=[];await wait(35);
    frames=[];r.gpuSamples.length=0;const start=Date.now();
    await wait(160);
    const gpu=r.gpuSamples.slice(2);
    if(gpu.length<10)throw Error('Insufficient GPU timestamps');
    const med=a=>a.slice().sort((a,b)=>a-b)[a.length>>1];
    console.log('Block '+[view,version,gpu.length,med(gpu),med(frames.map(f=>f[4]))].join(' '));
    result.blocks.push({view,version,gpu,frames,start,end:Date.now()});
   }
  }
  // Freeze simulation between draws. Compare the same full WebGPU scene and
  // camera with only the material switched, outside the measured windows.
  const canvas=document.createElement('canvas');
  canvas.width=g.canvas.width;canvas.height=g.canvas.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  function read(material){
   v2.visible=false;v3.visible=true;v3.material=material;
   r.renderer.render(r.scene,c);
   ctx.drawImage(g.canvas,0,0);
   return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  }
  result.checks=[];
  for(view of ['front','street']){
   version='v3';frames=[];await wait(8);
   const a=read(original),b=read(current);
   let changed=0,peak=0;
   for(let i=0;i<a.length;i+=4){
    const d=Math.max(...[0,1,2].map(j=>Math.abs(a[i+j]-b[i+j])));
    if(d)changed++;
    peak=Math.max(peak,d);
   }
   const levels=new Set(a).size;
   if(levels<16)throw Error('Blank readback');
   result.checks.push({view,changed,peak,levels});
  }
  return result;
 },process.argv.includes('--reverse'));
 report.telemetry=telemetry;console.log(report.checks);
 writeFileSync(dir+'/webgpu/'+(process.argv.includes('--reverse')?'reverse':'forward')+'.json',JSON.stringify(report));
}finally{monitor?.kill();await browser.close();await server.close()}


