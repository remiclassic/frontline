// Run from the repository root. One live yard, two batches, alternating CPU and frame measurements.
// Keep scenery and signs common. Switch the matching rig along with each static batch.
import {createRequire} from 'node:module';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/foundry/v3';
const server=await createServer({configFile:false,cacheDir:'node_modules/.foundry-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5691,headers:{'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'credentialless'}},plugins:[{
 name:'compare-foundries',enforce:'pre',load(id){
  if(id.endsWith('/FoundryView.ts?baseline'))return readFileSync(dir+'/cpu/FoundryView.ts.txt','utf8');
  if(!process.argv.includes('--live')&&id.endsWith('/warcamp/IronwildArchitecture.ts'))
   return readFileSync(dir+'/webgpu/original.ts.txt','utf8').replace('streetMotion(garage)','streetMotion(garage||forge)');
  if(!process.argv.includes('--live')&&id.includes('/src/warcamp/')&&id.endsWith('.ts')&&!/\/(Foundry|FoundryForge|FoundryView|IndustrialLantern)\.ts$/.test(id)){
   const path='tmp/v3-pinned/'+id.split('/src/warcamp/')[1];
   if(existsSync(path))return readFileSync(path,'utf8');
  }
  if(id.endsWith('/Foundry.ts?v2'))return readFileSync(dir+'/v2/Foundry.ts.txt','utf8').replace('./FoundryForge','./FoundryForge?v2');
  if(id.endsWith('/FoundryForge.ts?v2'))return readFileSync(dir+'/v2/FoundryForge.ts.txt','utf8');
  if(id.endsWith('/warcamp/Foundry.ts'))return readFileSync(id,'utf8').replace('const kit=forgeV3','if(!w.miniature)window.floorY=y; const kit=forgeV3');
 }
}]});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
 const errors=[];const page=await browser.newPage({viewport:{width:1152,height:648},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('Block'))console.log(m.text().slice(0,250))});
 await page.addInitScript(()=>{
  localStorage.setItem('frontline.warcamp.arrival.v1','1');
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false}));
 });
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&notouch',{timeout:180000});
 await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
 const report=await page.evaluate(async ({reverse,profile})=>{
  const {foundry}=await import('/src/warcamp/Foundry.ts?v2');
  const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
  const g=__game,r=g.gr,c=r.camera,v3=r.scene.getObjectByName('Ironwild Foundry');
  if(r.backend!=='WebGPU'||!Number.isFinite(window.floorY))throw Error('Missing WebGPU or yard floor');
  let v2;
  const noop=()=>{};
  foundry({frame:()=>({y0:window.floorY,box:noop,cyl:noop,beam:noop}),col:{addBox:noop},world:{scenery:{add:m=>v2=m},smokers:[]},paths:[]},noop);
  v3.parent.add(v2);
  const report={gpu:r.gpuName,backend:r.backend,quality:g.settings.data.quality,canvas:[g.canvas.width,g.canvas.height],
    isolated:crossOriginIsolated,queries:r.gpuTiming,profile,reverse,views:{}};
  console.log('Block setup '+JSON.stringify(report));
  let view='front',rows=[],i=0,active=false,paired=false;
  const draw=r.render.bind(r),backend=r.renderer,renderObject=backend.renderObject;
  let batchTime=0,batchDraws=0,rigTime=0;
  // Force the review camera before the normal rig tick so it animates once per simulation frame.
  const {FoundryView}=await import('/src/warcamp/FoundryView.ts?baseline');
  const oldRig=new FoundryView(g);
  const rig=g.camp.foundry,tick=rig.tick.bind(rig);
  const b=g.terrain.heightAt(36.2,-24.5);
  function camera(){
   const front=view==='front';
   c.clearViewOffset();c.near=front?7:.1;c.fov=front?45:62;
   c.position.set(front?39.5:39,b+(front?7:1.7),front?-3.5:-14.5);
   c.lookAt(front?39.5:37.2,b+(front?4.65:4),-24.5);
   c.updateProjectionMatrix();c.updateMatrixWorld();
  }
  let oldTime=0;
  rig.tick=dt=>{
   camera();
   const t=performance.now();if(i%2)tick(dt);else oldRig.tick(dt);const mid=performance.now();
   if(i%2)oldRig.tick(dt);else tick(dt);const end=performance.now();
   oldTime=i%2?end-mid:mid-t;rigTime=i%2?mid-t:end-mid;
  };
  if(profile)backend.renderObject=function(object,...args){
   if(object!==v2&&object!==v3)return renderObject.call(this,object,...args);
   const t=performance.now();
   const result=renderObject.call(this,object,...args);
   batchTime+=performance.now()-t;batchDraws++;
   return result;
  };
  g.camp.alpine.set(14,'clear');
  function submit(newer,args){
   rig.gantry.root.visible=newer;oldRig.gantry.root.visible=!newer;
   v2.visible=!newer;v3.visible=newer;
   const mesh=newer?v3:v2;
   adjustDetail(mesh.geometry,c.position,30*Math.max(1,c.projectionMatrix.elements[5]),false);
   batchTime=0;batchDraws=0;
   const t=performance.now();
   if(paired){
    // The post pipeline caches its scene texture within an animation frame.
    // Direct scene renders force both members of a pair to submit geometry.
    backend.info.reset();backend.render(r.scene,c);
   }else draw(...args);
   const end=performance.now();
   if(active)rows.push([+newer,t,end-t,backend.info.render.drawCalls,backend.info.render.triangles,mesh.geometry.drawRange.count/3,newer?rigTime:oldTime,batchTime,batchDraws]);
  }
  r.render=(...args)=>{
   camera();
   // A B B A then B A A B. Each version follows itself and the other.
   const n=paired?i%2:Math.floor(i/12)%8;
   const first=reverse!== (paired?n===1:[1,2,4,7].includes(n));
   if(paired){
    // Prepare shadows once outside timing. Both timed scene draws reuse
    // the same shadow map. The live test includes shadows and post.
    const record=active;active=false;submit(first,args);active=record;
   }
   submit(first,args);
   if(paired)submit(!first,args);
   i++;
  };
  async function run(count,measure){
   rows=[];i=0;active=measure;
   const start=performance.now();
   while(i<count){
    await new Promise(requestAnimationFrame);
    if(performance.now()-start>120000)throw Error('Frame timeout');
   }
   active=false;
   const bad=rows.find(row=>row[3]<(paired?140:300)||row[4]<(paired?350000:950000));
   if(bad)throw Error('Incomplete render '+JSON.stringify(bad));
   if(!rig.gantry&&!oldRig.gantry)throw Error('Missing rig');
   return rows.slice(0,count*(paired?2:1));
  }
  const canvas=document.createElement('canvas');
  canvas.width=g.canvas.width;canvas.height=g.canvas.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  function capture(newer){
   rig.gantry.root.visible=newer;oldRig.gantry.root.visible=!newer;
   v2.visible=false;v3.visible=true;
   
   backend.render(r.scene,c);
   ctx.drawImage(g.canvas,0,0);
   return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  }
  for(view of reverse?['street','front']:['front','street']){
   const entry=report.views[view]={};
   paired=true;
   await run(80,false);
   entry.pairs=await run(profile?200:320,true);
   console.log('Block paired '+view+' '+JSON.stringify(entry.pairs.slice(-2)));
   paired=false;
   await run(96,false);
   entry.live=await run(96*(profile?5:15)+1,true);
   const a=capture(false),b=capture(true);
   if(new Set(a).size<32)throw Error('Blank image');
   let changed=0,peak=0,absolute=0;
   for(let k=0;k<a.length;k+=4){
    const d=Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]));
    if(d)changed++;
    peak=Math.max(peak,d);absolute+=d;
   }
   entry.image={changed,peak,absolute};
   console.log('Block live '+view+' '+entry.live.length+' '+JSON.stringify(entry.image));
  }
  return report;
 },{reverse:process.argv.includes('--reverse'),profile:process.argv.includes('--profile')});
 if(errors.length)throw Error(errors[0]);
 const name=process.argv[2];
 if(!/^[a-z0-9-]+$/.test(name))throw Error('Supply a result name');
 writeFileSync(dir+'/cpu/'+name+'.json',JSON.stringify(report));
}finally{await browser.close();await server.close()}
