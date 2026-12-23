// Run from the project root with Chrome and the optional Playwright Core install.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl');
const out=process.env.WARCAMP_CAPTURES||'docs/warcamp/motor';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5391;
// Use the preserved procedural source in memory, leaving the workspace untouched.
const previous={name:'garage-control',enforce:'pre',load(id){
 if(!id.endsWith('/warcamp/Settlement.ts')||opts.includes('--live'))return;
 const src=readFileSync(out+'/Settlement.ts.txt','utf8');
 if(opts.includes('--old')&&opts.includes('--clay'))return src.replace('  const garage=frame',`
   const oldAdd=GeoAcc.prototype.add,record=new GeoAcc();
   GeoAcc.prototype.add=function(...args){oldAdd.apply(record,args);return oldAdd.apply(this,args)};
   const garage=frame`).replace('  w.paths.push([38,13,7,5]);',`
   GeoAcc.prototype.add=oldAdd;
   if(record.vertexCount)window.legacyGarage=record.build();
   w.paths.push([38,13,7,5]);`);
 return opts.includes('--old')?src:"import {motorGarage} from './MotorGarage';\n"+src.replace(/  \/\/ The covered repair bay[^]*?w.paths.push\(\[38,13,7,5\]\);/,'  motorGarage(w,sign);');
}};
const server=await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.motor-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
for(const label of [opts[0]]){
 for(const [pass,mobile] of opts.includes('--pair')?[[label,false],[label+'Mobile',true]]:[[label,opts.includes('--mobile')||label.endsWith('Mobile')]]){
 console.log('CAPTURE',pass);
const page=await browser.newPage({deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:opts.includes('--hd')?{width:1920,height:1080}:{width:1152,height:648}});
page.setDefaultTimeout(150000);
const errors=[];
const log=message=>{errors.push(message);console.error(message);};
page.on('pageerror',error=>log(error.stack));
page.on('console',m=>{if(/Warcamp unavailable|failed to|uncaught/i.test(m.text())||m.type()==='error'||/validationerror|shader_error|context_lost/i.test(m.text()))log(m.text().slice(0,500));});


const snap=async name=>{
  await page.waitForTimeout(350);
  await page.screenshot({path:out+'/'+name+'.jpg',quality:94,timeout:120000});
  console.log(name);
};
try{
  await page.addInitScript(hd=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':hd?'high':'medium',dynRes:false}));
  },opts.includes('--hd'));
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm'+(mobile?'':'&notouch')+''+(gl?'&webgl':''),{timeout:180000});
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
  console.log(await page.evaluate(()=>__game.gr.backend));

 await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(async()=>{
 const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
 const g=__game,r=g.gr,draw=r.render.bind(r),garage=r.scene.getObjectByName('Motor Pool');
 const {near,fov}=r.camera;
 window.restore=()=>{r.render=draw;r.camera.near=near;r.camera.fov=fov;r.camera.updateProjectionMatrix()};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d,u=0,l=50,k=.1]=pose,c=r.camera;
 c.clearViewOffset();c.near=k;c.fov=l;c.position.set(38-x,4+y,13-z);c.lookAt(38-u,4+h,13-d);c.updateProjectionMatrix();c.updateMatrixWorld();
 const geo=garage?.geometry;
 if(geo)adjustDetail(geo,c.position,g.world.veg.r.near*(z>30?1.41:Math.max(1,c.projectionMatrix.elements[5])),!!navigator.maxTouchPoints);
 if(window.control){
   garage.visible=control!=='noGarage';
   garage.castShadow=control!=='noShadow';
   g.camp.motor.parked.root.visible=control!=='noTruck';
 }
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries({front:[0,3,19,4,4,0,45,10],angle:[-12,6,17,3,1,0,49,7],inside:[0,2,6,1.9,0,0,75],rear:[0,5,-18,3,-3,0,45,10],side:[-18,5,0,3,0,0,46,9],roof:[-7,12,10,6,2,0,48],badge:[0,7,10,6.8,6,0,48],bench:[-4,2.1,0,1.25,-4,-4.6,53],plans:[4,2.2,5,2,1,5,54],gears:[4,1.6,8,1,4,5,46],day:[0,3,19,4,4,0,45,10],sunset:[0,3,19,4,4,0,45,10],night:[0,3,19,4,4,0,45,10],street:[0,1.8,14,3,4,0,68],medium:[0,4,53,4,0,0,13,45],far:[0,7,98,4,0,0,7,90],skyline:[0,9,174,4,0,0,4,166]})){
 if((mobile||gl||opts.includes('--old')||opts.includes('--profile'))&&!['front','angle','inside'].includes(name))continue;
 await page.evaluate(([p,name])=>{window.pose=p;window.samples=[];__game.camp.alpine.set(({night:23,day:13,sunset:18.5})[name]||15,'clear')},[p,name]);
 await page.waitForFunction(()=>samples.length>=8);
 await snap(pass+'-'+name);

 console.log(name,await page.evaluate(()=>__game.gr.scene.getObjectByName('Motor Pool')?.geometry.drawRange.count));
 if(name==='front'||name==='inside')for(let run=0;run<2;run++){
 await page.waitForFunction(()=>samples.length>=75);
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=100);

 console.log(await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 const geom=r.scene.getObjectByName('Motor Pool')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Motor Pool')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),boot:__game.bootMs}
 }))
 }
 if(name==='front'&&opts.includes('--profile'))await isolateCosts(page);
 if(name==='front'&&opts.includes('--clay'))await geometry(page,pass);
 }
 if(opts.includes('--live')||opts.includes('--profile')){
   await page.evaluate(()=>{restore();__game.camp.go('motor')});
   await page.waitForTimeout(500);
   console.log('Station',await page.evaluate(()=>[__game.camp.contact()?.name,document.querySelector('#wc-use')?.textContent]));
   await page.evaluate(()=>__game.camp.walker.teleport(36.06,11.6,0));
   await page.waitForTimeout(500);
   console.log('Garage',await page.evaluate(()=>[__game.camp.contact()?.name,document.querySelector('#wc-use')?.textContent]));
 }
 console.log(await page.evaluate(async()=>{
    const {Box3}=await import('/node_modules/three/build/three.webgpu.js');
    const m=__game.camp.motor;
    const box=root=>{root.updateMatrixWorld(true);const b=new Box3().setFromObject(root,true);return [b.min.toArray(),b.max.toArray()]};
    const parked=box(m.parked.root),models=[];
    for(let i=0;i<14;i++){
      m.select('car',String(i));
      const {root,v}=m.model;
      models.push([v.type,v.variant,root.visible,...box(root)].flat(2).join(' '));
    }
    m.select('car','2');restore();m.start();
    if(!m.active||m.vehicle.pos.x!==55||m.vehicle.pos.z!==10)throw Error('spawn');
    return {parked,models};
  }));
 if(opts.includes('--profile'))await page.evaluate(()=>{
   const stream=__game.canvas.captureStream(30),record=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6000000});
   const chunks=[];
   record.ondataavailable=e=>chunks.push(e.data);
   window.endDrive=()=>new Promise(resolve=>{
     record.onstop=()=>{
       const reader=new FileReader();
       reader.onload=()=>resolve(reader.result.split(',')[1]);
       reader.readAsDataURL(new Blob(chunks));
       stream.getTracks().forEach(t=>t.stop());
     };
     record.stop();
   });
   record.start();
 });
 await snap(pass+'-spawn');
 await page.keyboard.down('KeyW');await page.waitForTimeout(opts.includes('--profile')?1450:650);await snap(pass+'-drive');await page.keyboard.up('KeyW');
 if(opts.includes('--profile')){
   await page.keyboard.down('Space');await page.waitForTimeout(1000);await page.keyboard.up('Space');
   writeFileSync(out+'/course.webm',Buffer.from(await page.evaluate(()=>endDrive()),'base64'));
 }
 console.log(await page.evaluate(()=>{const m=__game.camp.motor,v=m.model.v;const pos=v.pos.toArray();if(pos[2]>=10)throw Error('drive');m.reset();if(v.pos.z!==10)throw Error('reset');m.stop();if(m.active||!m.walker.visible)throw Error('stop');return {pos,active:m.active}}));
 }finally{await page.close()}
 }}
}finally{await browser.close();await server.close()}
async function geometry(page,pass){
 const pics=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1.6,.08,70);
  r.setSize(960,600);
  const light=new T.DirectionalLight(0xfff7ed,2.6);
  light.position.set(6,8,-5);
  scene.add(light,new T.HemisphereLight(0xe5eeff,0x877b77,1.55));
  const g=__game.gr.scene.getObjectByName('Motor Pool')?.geometry.clone()||window.legacyGarage;
  g.setDrawRange(0,Infinity);
  const m=new T.Mesh(g);scene.add(m);
  const pics={};
  for(const [name,x,y,z,u,v,d,fov,near] of [
   ['black',0,3,21,0,4,2,39,.1],['clay',0,3,21,0,4,2,39,.1],['quarter',-14,8,18,0,3,0,40,.1],
   ['tools',-4.27,2.3,-.6,-4.27,1.4,-3.6,43,.1],['transmission',4.45,2.1,7,5,.93,4,39,.1],
   ['drawing',3.33,2.45,4,5.84,1.6,1.46,51,.1],['trolley',-4.81,1.83,4.53,-5.75,.93,2.14,46,.1],
   ['rack',-3.29,1.87,.82,-6.21,1,-.37,39,.1],['pulley',1,4.35,3.1,.85,4.85,.19,41,.1]]){
    if(window.legacyGarage&&!['black','clay','quarter'].includes(name))continue;
    cam.position.set(38-x,4+y,13-z);cam.lookAt(38-u,4+v,13-d);cam.fov=fov;cam.near=near;cam.updateProjectionMatrix();
    const black=name==='black';
    scene.background=new T.Color(black?0xffffff:0xced1da);
    m.material=black?new T.MeshBasicMaterial({color:0}):new T.MeshStandardMaterial({color:0xababab});
    r.render(scene,cam);pics[name]=r.domElement.toDataURL().split(',')[1];m.material.dispose();
   }
   r.dispose();return pics;
 });
 for(const [name,data] of Object.entries(pics))writeFileSync(out+'/'+pass+'-'+name+'.png',Buffer.from(data,'base64'));
}

// Interleave controls to distinguish large scene-wide variance from the cost
// of drawing one more batch. Never persist these toggles in the game.
async function isolateCosts(page){
 for(const mode of ['full','noShadow','noGarage','noTruck','full','noTruck','noGarage','noShadow','full']){
  await page.evaluate(mode=>{
   window.control=mode;
   window.samples=[];
  },mode);
  await page.waitForFunction(()=>samples.length>=100);
  console.log('isolate',mode,JSON.stringify(await page.evaluate(()=>{
   const r=__game.gr;
   const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
   const frames=samples.slice(20,100);
   return [median(frames.map(([t],i)=>t-samples[i+19][0])),median(frames.map(x=>x[1])),
    r.gpuTiming?median(frames.map(x=>x[2])):null,r.frameCalls,r.frameTris].map(x=>x==null?null:+x.toFixed(3));
  })));
 }
}
