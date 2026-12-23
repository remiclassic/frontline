// Run from the repository root. One live yard, three variants, alternating CPU and frame measurements.
// Keep scenery and signs common. Switch the matching rig along with each static batch.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/foundry/v3';
const short=!process.argv.includes('--queries');
const mode=process.argv[2],gl=mode!=='gpu',out=dir+'/street/'+mode+(short?'':'-timer');
if(!['gpu','gl'].includes(mode))throw Error('Expected gpu or gl');
const server=await createServer({configFile:false,cacheDir:'node_modules/.foundry-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5697,headers:{'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'credentialless'}},plugins:[{
 name:'compare-foundries',enforce:'pre',load(id){
  if(id.endsWith('/FoundryView.ts?prior'))return readFileSync(dir+'/street/prior.ts.txt','utf8');
  if(id.endsWith('/FoundryView.ts?baseline'))return readFileSync(dir+'/cpu/FoundryView.ts.txt','utf8');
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
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':'medium',dynRes:false}));
 });
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm'+(short?'':'&gpu')+'&notouch'+(gl?'&webgl':''),{timeout:180000});
 await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
 const report=await page.evaluate(async ({gl,short})=>{
  const {foundry}=await import('/src/warcamp/Foundry.ts?v2');
  const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
  const g=__game,r=g.gr,c=r.camera,v3=r.scene.getObjectByName('Ironwild Foundry');
  if(r.backend!==(gl?'WebGL 2':'WebGPU')||!Number.isFinite(window.floorY))throw Error('Wrong backend or yard floor');
  let v2;
  const noop=()=>{};
  foundry({frame:()=>({y0:window.floorY,box:noop,cyl:noop,beam:noop}),col:{addBox:noop},world:{scenery:{add:m=>v2=m},smokers:[]},paths:[]},noop);
  v3.parent.add(v2);
  const report={gpu:r.gpuName,backend:r.backend,quality:g.settings.data.quality,canvas:[g.canvas.width,g.canvas.height],
    isolated:crossOriginIsolated,queries:r.gpuTiming,touch:navigator.maxTouchPoints,views:{}};
  console.log('Block setup '+JSON.stringify(report));
  let view='front',rows=[],i=0;
  const draw=r.render.bind(r),backend=r.renderer;
  // Force the review camera before the normal rig tick so it animates once per simulation frame.
  const {FoundryView}=await import('/src/warcamp/FoundryView.ts?baseline');
  const oldRig=new FoundryView(g);
  const prior=new (await import('/src/warcamp/FoundryView.ts?prior')).FoundryView(g);
  const rig=g.camp.foundry,tick=rig.tick.bind(rig);
  const b=g.terrain.heightAt(36.2,-24.5);
  function camera(){
   const front=view==='front';
   c.clearViewOffset();c.near=front?7:.1;c.fov=front?45:62;
   c.position.set(front?39.5:39,b+(front?7:1.7),front?-3.5:-14.5);
   c.lookAt(front?39.5:37.2,b+(front?4.65:4),-24.5);
   c.updateProjectionMatrix();c.updateMatrixWorld();
  }
  const rigs=[oldRig,prior,rig],ticks=[dt=>oldRig.tick(dt),dt=>prior.tick(dt),tick],times=[0,0,0];
  let version=2;
  rig.tick=dt=>{
   camera();
   for(let j=0;j<3;j++){
    const k=(i+j)%3,t=performance.now();
    ticks[k](dt);times[k]=performance.now()-t;
   }
   i++;
  };
  function select(k){
   for(let j=0;j<3;j++)rigs[j].gantry.root.visible=k===j;
   v2.visible=k===0;v3.visible=!v2.visible;
   const mesh=k===0?v2:v3;
   adjustDetail(mesh.geometry,c.position,30*Math.max(1,c.projectionMatrix.elements[5]),false);
   return mesh;
  }
  r.render=(...args)=>{
   camera();
   const mesh=select(version);
   const t=performance.now();
   draw(...args);
   if(rows.length<4000)rows.push([t,performance.now()-t,r.frameCalls,r.frameTris,mesh.geometry.drawRange.count/3,times[version]]);
  };
  async function wait(n){
   rows=[];const t=performance.now();
   while(rows.length<n){
    await new Promise(requestAnimationFrame);
    if(performance.now()-t>90000)throw Error('Frame timeout');
   }
  }
  const images={},canvas=document.createElement('canvas');
  canvas.width=g.canvas.width;canvas.height=g.canvas.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  function snap(k){
   select(k);
   backend.render(r.scene,c);
   ctx.drawImage(g.canvas,0,0);
   images[view+'-'+k]=canvas.toDataURL('image/png').split(',')[1];
   return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  }
  for(view of short?['street','front']:['street']){
   const order=[0,1,2,2,1,0,1,2,0,0,2,1,2,0,1,1,0,2];
   const count=view==='street'?2160:864;
   const entry=report.views[view]={};
   for(version of [0,1,2])await wait(60);
   if(!short){
    if(!r.gpuTiming)throw Error('GPU queries unavailable');
    entry.blocks=[];
    for(version of order.reverse()){
     await wait(24);
     r.gpuSamples.length=0;
     await wait(97);
     const frames=rows.slice(0,97),gpu=r.gpuSamples.slice(2);
     if(!gpu.length||frames.some(row=>row[4]!==[38996,37168,37168][version]||row[3]<500000))throw Error('Invalid timer sample');
     entry.blocks.push({version:['V2','prior','new'][version],frames,gpu});
    }
    console.log('Block timer '+view);
    continue;
   }
   const a=snap(1),b=snap(2);
   let changed=0,peak=0,total=0,over=0;
   for(let j=0;j<a.length;j+=4){
    const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]));
    if(d)changed++;if(d>8)over++;total+=d;peak=Math.max(d,peak);
   }
   entry.diff={changed,peak,total,over};
   console.log('Block image '+view+JSON.stringify(entry.diff));
   await wait(60);
   const saved=r.render;
   rows=[];
   await new Promise(resolve=>{
    r.render=(...args)=>{
     version=order[Math.floor(rows.length/12)%order.length];
     saved(...args);
     if(rows.length===count+1){r.render=saved;resolve()}
    };
   });
   entry.blocks=[];
   for(let j=0;j<count;j+=12){
    const k=order[j/12%order.length],frames=rows.slice(j,j+13);
    if(frames.slice(0,-1).some(row=>row[4]!==[38996,37168,37168][k]||row[3]<500000))throw Error('LOD or scene mismatch');
    entry.blocks.push({version:['V2','prior','new'][k],frames});
   }
   console.log('Block done '+view);
  }
  report.batchBytes=[...rig.gantry.armor.values()].map(({mesh})=>Object.values(mesh.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0));
  return {report,images};
 },{gl,short});
 if(errors.length)throw Error(errors[0]);
 for(const [key,value] of Object.entries(report.images))writeFileSync(out+'-'+key+'.png',Buffer.from(value,'base64'));
 writeFileSync(out+'.json',JSON.stringify(report.report));
}finally{await browser.close();await server.close()}
