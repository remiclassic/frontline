import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/foundry/v3';
const [mode,version]=process.argv.slice(2);
if(!['gpu','gl','touch'].includes(mode)||!['v2','v3'].includes(version))throw Error('Expected gpu, gl or touch followed by v2 or v3');
const mobile=mode==='touch',gl=mode!=='gpu';
const server=await createServer({configFile:false,cacheDir:'node_modules/.foundry-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5695,headers:{'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'credentialless'}},plugins:[{
 name:'isolated-foundry',enforce:'pre',load(id){
  if(version==='v2'){
   if(id.endsWith('/warcamp/FoundryView.ts'))return readFileSync(dir+'/cpu/FoundryView.ts.txt','utf8');
   if(/\/warcamp\/(Foundry|FoundryForge)\.ts$/.test(id))return readFileSync(dir+'/v2/'+id.split('/').pop()+'.txt','utf8');
  }
 }
}]});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:{width:1152,height:648},deviceScaleFactor:1});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>{
  localStorage.setItem('frontline.warcamp.arrival.v1','1');
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':'medium',dynRes:false}));
 });
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm'+(mobile?'':'&notouch')+(gl?'&webgl':''),{timeout:180000});
 await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
 const data=await page.evaluate(async ({version,mobile,gl})=>{
  const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
  const g=__game,r=g.gr,c=r.camera,rig=g.camp.foundry,tick=rig.tick.bind(rig);
  if(r.backend!==(gl?'WebGL 2':'WebGPU')||g.settings.data.quality!==(mobile?'low':'medium'))throw Error('Wrong preset');
  const b=g.terrain.heightAt(36.2,-24.5);
  g.camp.alpine.set(14,'clear');
  g.mech.frame='assault';
  window.framesSeen=0;
  function pose(){
   c.clearViewOffset();c.near=.1;c.fov=62;
   c.position.set(39,b+1.7,-14.5);c.lookAt(37.2,b+4,-24.5);
   c.updateProjectionMatrix();c.updateMatrixWorld();
  }
  rig.tick=dt=>{pose();tick(dt)};
  const draw=r.render.bind(r);
  const geo=r.scene.getObjectByName('Ironwild Foundry').geometry;
  r.render=(...args)=>{pose();adjustDetail(geo,c.position,(mobile?20:30)*Math.max(1,c.projectionMatrix.elements[5]),mobile);draw(...args);window.framesSeen++};
  window.inventory=()=>{
   const staticMesh=r.scene.getObjectByName('Ironwild Foundry'),root=rig.gantry.root;
   if(!root.visible||staticMesh.geometry.drawRange.count/3!==(version==='v2'?38996:37168))throw Error('Unexpected street detail');
   const seen=new Set(),gpu=new Set();
   let bytes=0,resident=0,batches=0,batchBytes=0,matrixBytes=0;
   function scan(obj){
    const backend=r.renderer.backend;
    obj.traverse(o=>{
     if(!o.geometry)return;
     if(o.name==='Foundry armor'){
      batches++;
      for(const t of [o._matricesTexture,o._indirectTexture])matrixBytes+=t?.image?.data?.byteLength||0;
     }
     for(const attr of [...Object.values(o.geometry.attributes),o.geometry.index,o.instanceMatrix,o.instanceColor]){
      if(!attr)continue;
      const a=attr.isInterleavedBufferAttribute?attr.data:attr;
      if(!seen.has(a.array.buffer)){
       seen.add(a.array.buffer);bytes+=a.array.buffer.byteLength;
       if(o.name==='Foundry armor')batchBytes+=a.array.buffer.byteLength;
      }
      if(!backend.has(a))continue;
      const info=backend.get(a),buffer=info.buffer||info.bufferGPU;
      if(buffer&&!gpu.has(buffer)){gpu.add(buffer);resident+=buffer.size??info.byteLength??a.array.byteLength}
     }
    });
   }
   scan(staticMesh);
   const staticBytes=bytes;
   scan(root);
   if(version==='v3'&&mobile&&rig.gantry.direct.size!==2)throw Error('Missing touch armor');
   if(batches!==(version==='v3'&&!mobile?2:0))throw Error('Batch count '+batches);
   return {frame:g.mech.frame,rendered:window.framesSeen,staticBytes,rigBytes:bytes-staticBytes,bytes,resident,batches,batchBytes,matrixBytes,memory:{...r.renderer.info.memory}};
  };
  return {version,backend:r.backend,quality:g.settings.data.quality,gpu:r.gpuName,canvas:[g.canvas.width,g.canvas.height],samples:[]};
 },{version,mobile,gl});
 const cdp=await page.context().newCDPSession(page);
 for(const [index,frame] of ['assault','siege','support','scout','assault','siege','support','scout','assault'].entries()){
  const start=await page.evaluate(frame=>{__game.mech.frame=frame;return window.framesSeen},frame);
  await page.waitForFunction(n=>window.framesSeen>=n,start+(index===0?120:20),{timeout:90000});
  if(frame==='assault')await cdp.send('HeapProfiler.collectGarbage');
  const row=await page.evaluate(()=>window.inventory());
  if(frame==='assault')row.heap=await cdp.send('Runtime.getHeapUsage');
  data.samples.push(row);
 }
 if(errors.length)throw Error(errors[0]);
 writeFileSync(dir+'/armor/'+mode+'-'+version+'-memory.json',JSON.stringify(data,null,2));
 console.log('MEMORY',mode,version,data.samples.map(s=>s.memory.total));
}finally{await browser.close();await server.close()}

