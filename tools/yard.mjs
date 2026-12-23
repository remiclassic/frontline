// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const archive='docs/warcamp/yard';
const out=process.env.WARCAMP_CAPTURES||archive;
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5438;
const old=opts[0].startsWith('yardOld');
const previous={name:'prior',enforce:'pre',load(id){
 if(!opts.includes('--current')&&id.endsWith('/warcamp/Settlement.ts')){
 const src=readFileSync(archive+'/before/Settlement.ts.txt','utf8');
 if(!old)return "import {engineersYard} from './EngineersYard';\n"+src.slice(0,src.indexOf("  const yard=site"))+"  const med=site('infirmary'); engineersYard(w,sign);\n"+src.slice(src.indexOf("  world.tent(med.x"));
 return opts.includes('--mass')?src.replace('const bench=lodge(w,yard','const buf=acc(yard.x,yard.z),offset=buf.vertexCount;const bench=lodge(w,yard').replace('world.tent(med.x','if(!w.miniature)window.rawHall=buf.pos.slice(offset*3);world.tent(med.x'):src;
 }
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.yard-shots',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
if(!production)await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
for(const label of [opts[0]]){
 for(const [pass,mobile] of opts.includes('--pair')?[[label,false],[label+'Mobile',true]]:[[label,opts.includes('--mobile')||label.endsWith('Mobile')]]){
 console.log('CAPTURE',pass);
const page=await browser.newPage({deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:opts.includes('--hd')?{width:1920,height:1080}:{width:1152,height:648}});
page.setDefaultTimeout(30000);
const errors=[];
const log=message=>{errors.push(message);console.error(message);};
page.on('pageerror',error=>log(error.stack));
page.on('console',m=>{if(/Warcamp unavailable|failed to|uncaught/i.test(m.text())||m.type()==='error'||/validationerror|shader_error|context_lost/i.test(m.text()))log(m.text().slice(0,500));});
const button=id=>page.locator('[data-camp="'+id+'"]:visible').first();
const click=id=>button(id).click();

const snap=async name=>{
  await page.waitForTimeout(450);
  await page.screenshot({path:out+'/'+name+'.jpg',quality:94,timeout:120000});
  console.log(name);
};
try{
  await page.addInitScript(hd=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':hd?'high':'medium',dynRes:false}));
  },opts.includes('--hd'));
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm&legacyFir'+(mobile?'':'&notouch')+''+(gl?'&webgl':''),{timeout:180000});
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
  console.log(await page.evaluate(()=>__game.gr.backend));

 if(opts.includes('--visit')){
  await page.waitForTimeout(1600);
  if(opts.includes('--services')){
    await page.evaluate(()=>{
      const g=__game,r=g.gr,render=r.render.bind(r),y=g.terrain.heightAt(14,-21);
      const geo=r.scene.getObjectByName('Ironwild Engineers Yard').geometry,prior=geo.drawRange.count;
      const style=document.createElement('style');
      style.textContent='body *:not(canvas):not(:has(canvas)){visibility:hidden!important}';
      document.head.append(style);
      window.unpose=()=>{style.remove();r.render=render;geo.setDrawRange(0,prior)};
      g.camp.alpine.set(14,'clear');
      r.render=(...args)=>{
        const c=r.camera;
        c.clearViewOffset();c.position.set(15.81,y+1.875,-23.51);c.lookAt(14.84,y+2.82,-25.86);
        c.fov=43;c.near=.08;c.updateProjectionMatrix();c.updateMatrixWorld();geo.setDrawRange(0,geo.userData.ranges[2]);render(...args);
      };
    });
    await snap(pass+'-hook');
    await page.evaluate(()=>unpose());
  }
  console.log(await page.evaluate(([x,z])=>{const c=__game.camp;c.walker.skip();c.close();c.walker.x=x;c.walker.z=z;c.key('KeyE');return [c.page,x,z]},[15.45,-22.65]));
  await snap(pass+'-visit');
  await click('workshop');await snap(pass+'-workshop');
  if(opts.includes('--services')){
    const options=await page.locator('[data-camp]:visible').evaluateAll(es=>es.map(e=>e.dataset.camp));
    for(const id of ['locker:forge','locker:forge:skill','drill:engineer','drill:logistics','trailnotes:salvage','bench:smith','bench:tailor','works:build'])
      if(!options.includes(id))throw Error('Missing '+id);
    for(const [id,key] of [['trailnotes:salvage','salvage'],['bench:smith','smith'],['bench:tailor','tailor'],['works:build','construction']]){
      await page.evaluate(()=>__game.camp.open('workshop',true));
      await click(id);
      await snap(pass+'-'+key);
      console.log(id,await page.evaluate(()=>[__game.camp.page,document.body.innerText.slice(-120)]));
    }
    if(errors.length)throw Error(errors[0]);
  }
  console.log(await page.evaluate(()=>document.body.innerText.slice(-460)));
  continue;
 }
 await page.evaluate(v=>window.farTest=v,opts.includes('--far'));
 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(async()=>{
 const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
 let lodge=__game.gr.scene.getObjectByName('Ironwild Engineers Yard')?.geometry;
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.animationCost=[0,0];window.shadowCost=[0,0];
 if(lodge){
  const shell=r.scene.getObjectByName('Ironwild Engineers Yard'),shadow=shell.onBeforeShadow;
  shell.onBeforeShadow=function(...args){shadow.apply(this,args);shadowCost[0]++;shadowCost[1]+=lodge.drawRange.count/3};
  for(const n of [8,16]){
   const wheel=r.scene.getObjectByName('Yard shaft '+n),turn=wheel.onBeforeRender;
   wheel.onBeforeRender=function(...args){
     const t=performance.now();turn.apply(this,args);
     animationCost[0]++;animationCost[1]+=performance.now()-t;
   };
  }
 }
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(14,-21);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(14+x,b+y,-21+z);c.lookAt(14+u,b+h,-21+d);c.updateProjectionMatrix();c.updateMatrixWorld();
 if(window.forceLevel!=null)lodge.setDrawRange(0,[lodge.userData.skyline,...lodge.userData.ranges][window.forceLevel]);else if(lodge)adjustDetail(lodge,c.position,window.farTest?1:({low:20,medium:30,high:40,ultra:55}[g.settings.data.quality]||30)*Math.max(1,c.projectionMatrix.elements[5]),g.settings.data.quality==='low');
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 if(opts.includes('--mass')){
 const images=await page.evaluate(async()=>{
   const T=await import('/node_modules/three/build/three.module.js');
   const r=new T.WebGLRenderer({antialias:true});
   r.setSize(1152,648);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,16/9,.08,80);
   const base=__game.terrain.heightAt(14,-21);
   camera.position.set(14,base+2.35,-10);camera.lookAt(14,base+3.15,-23);
   const g=new T.BufferGeometry(),src=__game.gr.scene.getObjectByName('Ironwild Engineers Yard')?.geometry;
   g.setAttribute('position',new T.Float32BufferAttribute(src?src.attributes.position.array:window.rawHall,3));
   if(src)g.setIndex(new T.BufferAttribute(src.index.array,1));
   g.computeVertexNormals();
   const light=new T.DirectionalLight(0xfff5eb,2.6);light.position.set(-4,8,-5);
   scene.add(light,new T.HemisphereLight(0xf0f4ff,0x574b4c,1.36));
   scene.background=new T.Color(0xd2d6e1);
   const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb5a9a0,side:T.DoubleSide}));
   scene.add(mesh);
   const shot=()=>{r.render(scene,camera);return r.domElement.toDataURL('image/jpeg',.96).split(',')[1]};
   const clay=shot();
   mesh.material=new T.MeshBasicMaterial({color:0x191622,side:T.DoubleSide});
   return {clay,silhouette:shot()};
 });
 for(const [name,data] of Object.entries(images))writeFileSync(out+'/'+pass+'-'+name+'.jpg',Buffer.from(data,'base64'));
 }

const front=[0,2.35,11,3.15,-2,0,38];
const views={front,inside:[0,1.55,-1.6,1.68,-6,0,73],machine:[1.08,1.87,-4.9,1.85,-7,2.16,54],street:[-3,1.64,6,2.6,-2,0,54],night:front,
hero:[0,1.731,8.595,3.275,-1.011,0,44],roof:[-3.8,8.91,6,3.65,-4.5,0,47],angle:[-6.46,3.11,10.2,3.19,-3,0,39],full:front,left:[-16,3,-5,3,-5,0,41],rear:[0,3,-21,3,-8,0,41],right:[16,3,-5,3,-5,0,41],
desk:[-1,2.45,-4.75,1.55,-7,-2.22,52],tools:[-.3,1.68,-3.7,1.4,-4.45,-2.2,58],hoist:[0,1.78,-2,2.81,-5,.6,51],board:[-3.1,1.56,2.5,1.1,-.25,-3.489,42]};
for(const [name,p] of Object.entries(views)){
 const bench=['front','inside','machine','street','night'].includes(name);
 if(opts.includes('--bench')&&!bench)continue;
 await page.evaluate(([p,name])=>{pose=p;window.lens=p[6];window.cut=({full:7,front:7,night:7,angle:8.81,hero:5,roof:7.5,street:2.4,left:11.35,right:11.35,rear:11.28})[name];__game.camp.alpine.set(name==='night'?22:14,'clear');window.samples=[]},[p,name]);
 await snap(pass+'-'+name);
 if(!old&&name==='full'&&opts.includes('--mass')){
 for(const l of [0,1,2,3]){
 await page.evaluate(i=>window.forceLevel=i,l);await snap(pass+'-lod'+l);
 }
 await page.evaluate(()=>window.forceLevel=null);
 }
 if(name==='machine'&&opts.includes('--video')){
   const frames=[];
   const start=Date.now();
   do{
     frames.push({time:Date.now()-start,name:'gear'+frames.length+'.jpg'});
     await page.screenshot({path:'tmp/'+frames.at(-1).name,quality:93});
   }while(Date.now()-start<6500);
   writeFileSync('tmp/yardFrames.txt',frames.map((f,i)=>'file '+f.name+'\nduration '+(((frames[i+1]?.time??6500)-f.time)/1000)).join('\n'));
 }
 if(!bench||opts.includes('--art'))continue;
 const order=[1,1,1];
 for(const [run,version] of order.entries()){
 await page.waitForFunction(()=>samples.length>=30,null,{timeout:120000});
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=130,null,{timeout:120000});
 const stats=await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 let sceneBytes=0;
 const seen=new Set();
 r.scene.traverse(o=>{const g=o.geometry;if(g&&!seen.has(g)){seen.add(g);for(const a of [g.index,...Object.values(g.attributes)])sceneBytes+=a?.array?.byteLength??0;}});
 const geom=r.scene.getObjectByName('Ironwild Engineers Yard')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 const mesh=r.scene.getObjectByName('Ironwild Engineers Yard');
 return {animationCost,shadowCost,boot:__game.bootMs,active:geom?.drawRange.count,sceneBytes,interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Engineers Yard')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 });console.log('RESULT',JSON.stringify({pass,name,run,version,...stats}));
 }
 }
 if(!opts.includes('--art')){
   await hidden.evaluate(el=>el.remove());
   await page.evaluate(()=>{restore();const c=__game.camp;c.walker.skip();c.close();c.walker.x=15.45;c.walker.z=-22.65;c.key('KeyE')});
   await snap(pass+'-talk');
   await click('workshop');
   await snap(pass+'-service');
   await page.evaluate(()=>{
     const r=__game.gr,render=r.render.bind(r);window.samples=[];
     r.render=(...args)=>{const t=performance.now();render(...args);samples.push([t,performance.now()-t,r.gpuMs])};
   });
   for(let j=0;j<3;j++){
     await page.evaluate(()=>window.samples=[]);
     await page.waitForFunction(()=>samples.length>=130);
     console.log('SERVICE_COST',JSON.stringify(await page.evaluate(()=>{
       const r=__game.gr;
       return {frameCalls:r.frameCalls,frameTris:r.frameTris,gpu:r.gpuTiming,samples:samples.slice(20,130)};
     })));
   }
   console.log('SERVICE',await page.evaluate(()=>document.body.innerText.slice(-400)));
   await click('locker:forge');
   await snap(pass+'-forge');
 }
 console.log('Errors',errors.length);
}finally{await page.close()}
}}}finally{await browser.close();await server.close()}


