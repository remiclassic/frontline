// Run from the repository root. One live yard, two batches, alternating CPU and frame measurements.
// Keep scenery and signs common. Switch the matching rig along with each static batch.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/foundry/v3';
const tandem=process.argv.includes('--tandem');
const short=process.argv.includes("--short");
const tag=process.env.FOUNDRY_RUN;
if(tandem&&(!tag||short||process.argv[2]!=='touch'))throw Error('Tandem needs a tagged touch run');
if(tag&&!/^[a-z0-9_-]+$/i.test(tag))throw Error('Invalid run tag');
const mode=process.argv[2],mobile=mode==='touch',gl=mode!=='gpu',out=dir+(tag?'/pacing/'+tag+'-':process.env.ARMOR_CHECK?'/armor/':'/final/')+mode+(short?'-short':tandem?'-tandem':'')+(process.argv.includes('--repeat')?'-repeat':'');
if(!['gpu','gl','touch'].includes(mode))throw Error('Expected gpu, gl or touch');
const server=await createServer({configFile:false,cacheDir:'node_modules/.foundry-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5694,headers:{'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'credentialless'}},plugins:[{
 name:'compare-foundries',enforce:'pre',load(id){
  if(id.endsWith('/FoundryView.ts?baseline'))return readFileSync(dir+'/cpu/FoundryView.ts.txt','utf8');
  if(id.endsWith('/Foundry.ts?v2'))return readFileSync(dir+'/v2/Foundry.ts.txt','utf8').replace('./FoundryForge','./FoundryForge?v2');
  if(id.endsWith('/FoundryForge.ts?v2'))return readFileSync(dir+'/v2/FoundryForge.ts.txt','utf8');
  if(id.endsWith('/warcamp/Foundry.ts'))return readFileSync(id,'utf8').replace('const kit=forgeV3','if(!w.miniature)window.floorY=y; const kit=forgeV3');
 }
}]});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
 const errors=[];const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:{width:1152,height:648},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('Block'))console.log(m.text().slice(0,250))});
 await page.addInitScript(()=>{
  localStorage.setItem('frontline.warcamp.arrival.v1','1');
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':'medium',dynRes:false}));
 });
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm'+(short||tandem?'':'&gpu')+(mobile?'':'&notouch')+(gl?'&webgl':''),{timeout:180000});
 await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
 const report=await page.evaluate(async ({mobile,gl,short,armorCheck,profile,paired,tandem})=>{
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
  let view='front',rows=[],i=0,newer=true;
  const draw=r.render.bind(r),backend=r.renderer;
  let rigTime=0,frameStart=0,sample;
  if(profile){
   // Append pre-submit, post-submit and synchronous HUD sampling times.
   // The remaining interval is time between game callbacks.
   const frame=g.frame.bind(g),contrast=g.contrast.update.bind(g.contrast);
   g.frame=(...args)=>{
    frameStart=performance.now();sample=null;
    frame(...args);
    if(sample)sample[7]=performance.now()-sample[0]-sample[1];
   };
   g.contrast.update=(...args)=>{
    const t=performance.now();
    contrast(...args);
    if(sample)sample[8]=performance.now()-t;
   };
  }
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

  if(report.quality!==(mobile?'low':'medium')||!!report.touch!==mobile)throw Error('Preset mismatch');
  r.render=(...args)=>{
   camera();
   rig.gantry.root.visible=newer;oldRig.gantry.root.visible=!newer;
   v2.visible=!newer;v3.visible=newer;
   const mesh=newer?v3:v2;
   adjustDetail(mesh.geometry,c.position,(mobile?20:30)*Math.max(1,c.projectionMatrix.elements[5]),mobile);
   const t=performance.now();
   draw(...args);
   const end=performance.now();
   if(rows.length<256)rows.push([t,end-t,r.frameCalls,r.frameTris,mesh.geometry.drawRange.count/3,newer?rigTime:oldTime]);
   if(profile&&rows.length<256){sample=rows.at(-1);sample[6]=t-frameStart;}
   i++;
  };
  async function wait(n){
   rows=[];const t=performance.now();
   while(rows.length<n){
    await new Promise(requestAnimationFrame);
    if(performance.now()-t>90000)throw Error('Frame timeout');
   }
  }
  const images={};
  for(view of short&&!mobile?['street','front']:['front','street']){
   const blocks=report.views[view]=[];
   for(newer of [false,true])await wait(80);
   const order=[false,true,true,false,true,false,false,true];
   if(view==='street')order.reverse();
   if(tandem){
    // Alternate AB and BA pairs in adjacent animation callbacks.
    // Use separate timer queries and only poll completed results later.
    const ctx=g.canvas.getContext('webgl2');
    const ext=ctx.getExtension('EXT_disjoint_timer_query_webgl2');
    if(!ext||r.gpuTiming)throw Error('Need exclusive GL timestamps');
    const original=r.render, pending=[];
    function collect(){
     if(ctx.getParameter(ext.GPU_DISJOINT_EXT))throw Error('Disjoint GPU timer');
     while(pending.length&&ctx.getQueryParameter(pending[0].q,ctx.QUERY_RESULT_AVAILABLE)){
      const {q,entry}=pending.shift();
      entry.ms=ctx.getQueryParameter(q,ctx.QUERY_RESULT)/1e6;
      ctx.deleteQuery(q);
     }
    }
    let index=0,pair=[];
    rows=[];
    await new Promise((resolve,reject)=>{
     r.render=(...args)=>{
      try{
       collect();
       newer=index%4===0||index%4===3;
       const q=ctx.createQuery();
       ctx.beginQuery(ext.TIME_ELAPSED_EXT,q);
       original(...args);
       ctx.endQuery(ext.TIME_ELAPSED_EXT);
       const frame=rows.pop();
       const mesh=newer?v3:v2;
       if(frame[2]<50||frame[3]<500000)throw Error('Incomplete paired draw');
       if(frame[4]!==mesh.geometry.userData.ranges[view==='front'?1:2]/3)throw Error('Wrong detail');
       const entry={version:newer?'V3':'V2',calls:frame[2],tris:frame[3],static:frame[4]};
       pair.push(entry);
       pending.push({q,entry});
       if(pair.length===2){if(index>=80)blocks.push(pair);pair=[]}
       if(++index===1040){r.render=original;resolve()}
      }catch(e){r.render=original;reject(e)}
     };
    });
    for(let i=0;pending.length&&i<120;i++){await wait(1);collect()}
    if(pending.length)throw Error('Missing GPU timings');
    continue;
   }
   if(short){
    order.reverse();
    await wait(60);
    // Collect continuous short blocks. The extra frame closes the last interval.
    const data=[];
    const saved=r.render;
    let index=0;
    rows=[];
    await new Promise(resolve=>{
     r.render=(...args)=>{
      newer=order[Math.floor(index/12)%8];
      saved(...args);data.push(rows.pop());
      if(++index===1153){r.render=saved;resolve()}
     };
    });
    for(let start=0;start<1152;start+=12){
     const frames=data.slice(start,start+13);
     if(frames.some(f=>f[2]<50||f[3]<100000))throw Error('Incomplete short block');
     blocks.push({version:order[start/12%8]?'V3':'V2',frames,gpu:[]});
    }
    for(const block of blocks){
     const mesh=block.version==='V2'?v2:v3;
     const expected=mesh.geometry.userData.ranges[mobile&&view==='front'?1:2]/3;
     if(block.frames.slice(0,-1).some(f=>f[4]!==expected))throw Error('Unexpected LOD '+view+' '+block.version);
    }
    console.log('Block short '+view+' '+blocks.length);
    continue;
   }
   // Shorter timestamp blocks limit clock drift between successive builds.
   const count=paired?40:120;
   for(newer of paired?[...order,...order,...order]:order){
    await wait(paired?16:30);
    r.gpuSamples.length=0;
    await wait(count+1);
    const frames=rows.slice(0,count+1),gpu=r.gpuSamples.slice(2);
    if(frames.some(a=>a[2]<50||a[3]<100000)||!rig.gantry.personal||!oldRig.gantry.spare)throw Error('Incomplete scene');
    blocks.push({version:newer?'V3':'V2',frames,gpu});
    console.log('Block '+[view,newer,frames[0].slice(2,5),gpu.length].join(' '));
   }
   for(newer of [false,true]){
    await wait(10);
    const key=view+(newer?'-v3':'-v2');
    // Copy the presentation canvas in the same task as a fresh render.
    const canvas=document.createElement('canvas');
    canvas.width=g.canvas.width;canvas.height=g.canvas.height;
    const ctx=canvas.getContext('2d');
    const previous=r.render;
    await new Promise(resolve=>{r.render=(...args)=>{previous(...args);ctx.drawImage(g.canvas,0,0);r.render=previous;resolve()}});
    images[key]=canvas.toDataURL('image/jpeg',.96).split(',')[1];
   }
  }
  if(armorCheck&&!short){
   // Compare only the moving rigs with the same static V3 yard and simulation time.
   const canvas=document.createElement('canvas');
   canvas.width=g.canvas.width;canvas.height=g.canvas.height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   if((mobile?rig.gantry.direct:rig.gantry.armor)?.size!==2)throw Error('Both armor sets required');
   v2.visible=false;v3.visible=true;
   function read(batched){
    rig.gantry.root.visible=batched;oldRig.gantry.root.visible=!batched;
    r.renderer.render(r.scene,c);
    ctx.drawImage(g.canvas,0,0);
    return ctx.getImageData(0,0,canvas.width,canvas.height).data;
   }
   const a=read(false),b=read(true);
   if(new Set(b).size<32)throw Error('Blank canvas');
   let changed=0,peak=0,over8=0;
   for(let p=0;p<a.length;p+=4){
    const d=Math.max(Math.abs(a[p]-b[p]),Math.abs(a[p+1]-b[p+1]),Math.abs(a[p+2]-b[p+2]));
    if(d)changed++;if(d>8)over8++;peak=Math.max(peak,d);
   }
   report.rigDifference={changed,peak,over8,pixels:a.length/4};
  }
  if(profile){
   report.order=[v2.renderOrder,v3.renderOrder];
   report.armor=[...rig.gantry.armor.values()].map(({mesh})=>({
    order:mesh.renderOrder,vertices:mesh.geometry.attributes.position.count,
    indices:mesh.geometry.index?.count??0
   }));
  }
  rig.tick=tick;r.render=draw;v2.removeFromParent();oldRig.dispose();v3.visible=true;rig.gantry.root.visible=true;c.near=.06;
  return {report,images};
 },{mobile,gl,short,tandem,paired:process.argv.includes("--paired"),profile:!!process.env.FOUNDRY_RUN,armorCheck:!!process.env.ARMOR_CHECK});
 if(errors.length)throw Error(errors[0]);
 for(const [key,value] of Object.entries(report.images))writeFileSync(out+'-'+key+'.jpg',Buffer.from(value,'base64'));
 writeFileSync(out+'.json',JSON.stringify(report.report));
 if(!short&&!tandem){
 await page.evaluate(()=>{const c=__game.camp;c.walker.skip();c.close();c.walker.x=39;c.walker.z=-15;c.key('KeyE')});
 await page.waitForFunction(()=>__game.camp.page==='mechs');
 for(const i of [0,1,2,0]){
  await page.locator('[data-camp="lens:'+i+'"]:visible').first().click();
  await page.waitForTimeout(500);
  await page.screenshot({path:out+'-lens'+i+'.jpg',quality:94});
 }
 await page.evaluate(()=>__game.camp.alpine.set(22,'clear'));
 await page.waitForTimeout(900);
 await page.screenshot({path:out+'-night.jpg',quality:94});
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>__game.camp.walker.visible&&!__game.gr.camera.view?.enabled&&__game.camp.page!=='mechs');
 if(errors.length)throw Error(errors[0]);
 writeFileSync(out+'-visit.txt','Station opened via KeyE. Yard, Assembly, Stride Trials, Yard, night, Escape. Walker restored and view offset disabled. No browser errors.');
 }
 console.log('Passed',mode,short);
}finally{await browser.close();await server.close()}
