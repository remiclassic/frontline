// Run from project root. Only one game loop advances at a time. The other
// page retains its compiled pipelines, so switches don't include loading.
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const [label='desktop',mode='gpu',rounds='4']=process.argv.slice(2);
const out='docs/warcamp/motor/profile/',mobile=mode==='touch',gl=mode==='gl',visual=mode==='visual';
const read=f=>readFileSync(out+f,'utf8');
// Optional fixed source snapshot for a series on a busy development tree.
const snapshot=process.env.MOTOR_SOURCE;
const root=resolve('src').replaceAll('\\','/')+'/';
const plugin={name:'motor-pair',enforce:'pre',load(id){
 if(id.endsWith('/warcamp/MotorGaragePrior.ts'))return read('MotorGarage.ts.txt').replace('a.mesh(true)','a.mesh()').replace("'./MotorRanges'","'./MotorRangesPrior'");
 if(id.endsWith('/warcamp/MotorRangesPrior.ts'))return read('MotorRanges.ts.txt');
 if(snapshot&&id.startsWith(root)&&id.endsWith('.ts'))return readFileSync(resolve(snapshot,id.slice(root.length)),'utf8');
},resolveId(id,importer){
 if(id==='./MotorGaragePrior'||id==='./MotorRangesPrior')return importer.slice(0,importer.lastIndexOf('/')+1)+id.slice(2)+'.ts';
},transform(code,id){
 if(id.endsWith('/warcamp/Settlement.ts')){
   if(!code.includes('motorGarage(w,sign);'))throw Error('Missing garage');
   return "import {stores} from '../world/CampDetails';import {motorGarage as prior} from './MotorGaragePrior';\n"+
    code.replace('motorGarage(w,sign);',"if(window.variant==='original'){const pine=0x326058;\n"+read('../legacy.txt')+"\n}else if(window.variant==='prior')prior(w,sign);else motorGarage(w,sign);");
 }
 if(id.endsWith('/warcamp/MotorPool.ts'))return code.replace('batchDisplay(this.parked.root,this.bayLight);',`
if(window.variant!=='original')batchDisplay(this.parked.root,this.bayLight);`);
}};
const server=await createServer({plugins:[plugin],configFile:false,cacheDir:'node_modules/.motor-pair',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5394}});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
let renderError;
const result={label,mode,chrome:browser.version(),runs:[]},pages={};
try{
const profile=label.startsWith('probe');
const pair=profile?['optimized']:[visual?'prior':'original','optimized'];
if(process.argv.includes('--reverse'))pair.reverse();
for(const variant of pair){
 const page=pages[variant]=await browser.newPage({deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:{width:1152,height:648}});
 page.on('pageerror',e=>console.error(e.stack));
 page.on('console',m=>{
   if(/GPUValidationError|pipeline creation failed|shader error/i.test(m.text()))renderError=m.text().slice(0,500);
   if(m.type()==='error')console.error(m.text().slice(0,280))});
 await page.addInitScript(([v,profiling])=>{
   window.profiling=profiling;
   window.variant=v;
   localStorage.setItem('frontline.warcamp.arrival.v1','1');
   localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':'medium',dynRes:false}));
 },[variant,profile]);
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm'+(mobile?'':'&notouch')+(gl?'&webgl':''),{timeout:180000});
 await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:150000});
 await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 result[variant]=await page.evaluate(async()=>{
  const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
  const g=__game,r=g.gr,mesh=r.scene.getObjectByName('Motor Pool'),geo=mesh?.geometry;
  if(!!geo!==(variant!=='original'))throw Error('Incorrect version');
  const frame=g.frame.bind(g),render=r.render.bind(r);
  window.paused=true;window.frames=[];
  g.frame=t=>{if(!paused)frame(t)};
  let submitted=0;
  if(mesh&&window.profiling){
    const {worldMat}=await import('/src/render/Look.ts');
    const base=mesh.material,cast=mesh.castShadow;
    window.probe=v=>{
      window.hideGarage=v==='hidden';
      mesh.renderOrder=v==='standard'?0:-1;
      mesh.material=v==='simple'?(worldMat??base):base;
      mesh.castShadow=cast&&v!=='unshadowed';
    };
  }
  if(mesh){
    const before=mesh.onBeforeRender;
    mesh.onBeforeRender=function(...args){
      before.apply(this,args);
      if(args[2]===r.camera)submitted=geo.drawRange.count/3;
    };
  }
  r.render=(...args)=>{
    const [x,y,z,h,d,u=0,l=50,k=.1]=pose,c=r.camera;
    c.clearViewOffset();c.near=k;c.fov=l;c.position.set(38-x,4+y,13-z);c.lookAt(38-u,4+h,13-d);c.updateProjectionMatrix();c.updateMatrixWorld();
    if(geo)adjustDetail(geo,c.position,g.world.veg.r.near*(z>30?1.41:Math.max(1,c.projectionMatrix.elements[5])),!!navigator.maxTouchPoints);
    if(window.hideGarage){mesh.visible=false;submitted=0;}
    const t=performance.now();render(...args);
    if(window.hideGarage)mesh.visible=true;
    frames.push([t,performance.now()-t,r.gpuTiming?r.gpuMs:null,r.frameCalls,r.frameTris,submitted]);
    if(frames.length>=limit)window.paused=true;
  };
  let truckParts=0;
  g.camp.motor.parked.root.traverseVisible(o=>{if(o.isMesh)truckParts++});
  return {backend:r.backend,resolution:[g.canvas.width,g.canvas.height],quality:g.settings.data.quality,boot:g.bootMs,truckParts,
    baked:geo?.userData.baked,bytes:geo&&[geo.index,...Object.values(geo.attributes)].reduce((n,a)=>n+a.array.byteLength,0),ranges:geo?.userData.ranges,skyline:geo?.userData.skyline};
 });
 console.log(variant,result[variant]);
 if(variant==='optimized'&&!result[variant].baked){
   const actual=await page.evaluate(()=>{
     const g=__game.gr.scene.getObjectByName('Motor Pool').geometry;
     return Array.from(g.index.array.slice(0,g.userData.ranges[2])).flatMap(i=>Array.from(g.attributes.position.array.slice(i*3,i*3+3)));
   });
   writeFileSync('node_modules/.browser-positions',new Float32Array(actual));
   throw Error('Visibility bake did not match');
 }
}
const views={front:[0,3,19,4,4,0,45,10],inside:[0,2,6,1.9,0,0,75]};
if(visual)Object.assign(views,{night:views.front,angle:[-12,6,17,3,1,0,49,7],roof:[-7,12,10,6,2,0,48],rear:[0,5,-18,3,-3,0,45,10],bench:[-4,2.1,0,1.25,-4,-4.6,53],medium:[0,4,53,4,0,0,13,45],far:[0,7,98,4,0,0,7,90]});
for(const [view,pose] of Object.entries(views)){
 for(let run=0;run<Number(rounds);run++)for(const variant of profile?(run%2?['unshadowed','simple','standard','hidden','full']:['full','hidden','standard','simple','unshadowed']):run%2?[...pair].reverse():pair){
  const page=pages[profile?'optimized':variant];
  if(profile)await page.evaluate(v=>probe(v),variant);
  await page.bringToFront();
  const warm=run===0?100:40;
  await page.evaluate(([p,name,count])=>{
    window.pose=p;window.frames=[];window.limit=count;
    __game.camp.alpine.set(name==='night'?23:15,'clear');window.paused=false;
  },[pose,view,visual?35:warm+181]);
  await page.waitForFunction(()=>window.paused,null,{timeout:120000,polling:100});
  const row=await page.evaluate(warm=>{
    const a=frames.slice(warm),m=__game.gr.renderer.info.memory;
    const dist=xs=>{xs.sort((a,b)=>a-b);return [.5,.95,.99].map(q=>xs[Math.floor(q*xs.length)]??null)};
    const samples=a.slice(1);
    return {frame:dist(samples.map(([t],i)=>+(t-a[i][0]).toFixed(3))),
      cpu:dist(samples.map(f=>+f[1].toFixed(3))),gpu:dist(samples.map(f=>f[2]===null?null:+f[2].toFixed(4))),
      calls:dist(samples.map(f=>f[3]))[0],triangles:dist(samples.map(f=>f[4]))[0],garage:frames.at(-1)[5],
      mesh:m.attributesSize+m.indexAttributesSize,textures:m.texturesSize};
  },visual?5:warm);
  if(renderError)throw Error(renderError);
  console.log(view,run,variant,JSON.stringify(row));
  result.runs.push({view,run,variant,...row});
  if(visual&&!run)await page.screenshot({path:out+label+'-'+variant+'-'+view+'.png'});
  writeFileSync(out+label+'.json',JSON.stringify(result,null,2));
 }
}
}finally{await browser.close();await server.close()}
