// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const archive='docs/warcamp/foundry';
const out=process.env.WARCAMP_CAPTURES||archive+'/v3';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5685;
const old=opts[0].startsWith('before');
const previous={name:'baseline',enforce:'pre',load(id){
 if(opts.includes('--snapshot')&&id.endsWith('/warcamp/Settlement.ts'))return readFileSync('docs/warcamp/motor/Settlement.ts.txt','utf8');
 if(opts[0].startsWith('v1'))for(const file of ['Foundry','FoundryView','IronwildMachinery'])if(id.endsWith('/warcamp/'+file+'.ts'))return readFileSync(archive+'/v2/v1/'+file+'.ts.txt','utf8');
 if(old&&id.endsWith('/warcamp/Foundry.ts'))return readFileSync(archive+'/before/Foundry.ts.txt','utf8').replace('w.paths.push','const start=a.pos.length; w.paths.push').replace(/}\s*$/, 'if(!w.miniature)window.rawHall=a.pos.slice(start); }');
 if(old&&id.endsWith('/warcamp/FoundryView.ts'))return readFileSync(archive+'/before/FoundryView.ts.txt','utf8');
 if(opts[0].startsWith('v2')&&/\/(Foundry|FoundryForge)\.ts$/.test(id))return readFileSync(archive+'/v3/v2/'+id.split('/').pop()+'.txt','utf8');
 if(opts[0]==='isolation'&&id.endsWith('/warcamp/Foundry.ts'))return readFileSync(archive+'/v3/v2/Foundry.ts.txt','utf8').replace('new Architecture()','new Architecture(false,true)').replace('kit.shade();','');
 if(opts[0]==='isolation'&&id.endsWith('/warcamp/FoundryForge.ts'))return readFileSync(archive+'/v3/v2/FoundryForge.ts.txt','utf8');
 if(opts.includes('--pin')&&!/\/(Foundry|FoundryForge|IronwildArchitecture|IndustrialLantern)\.ts$/.test(id)&&id.includes('/src/warcamp/')&&id.endsWith('.ts')){
   const file='tmp/v3-pinned/'+id.split('/src/warcamp/')[1];
   if(existsSync(file))return readFileSync(file,'utf8');
 }
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.foundry-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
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
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm'+(opts.includes('--legacy')?'&legacyFir':'')+(mobile?'':'&notouch')+''+(gl?'&webgl':''),{timeout:180000});
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
  console.log(await page.evaluate(()=>__game.gr.backend));

 await page.evaluate(v=>window.benchmark=v,opts.includes('--bench'));
 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(async()=>{
 const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
 let facility=__game.gr.scene.getObjectByName('Ironwild Foundry')?.geometry;
 const g=__game,r=g.gr,draw=r.render.bind(r);window.initialFrame=g.mech.frame;
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(36.2,-24.5);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(36.2+x,b+y,-24.5+z);c.lookAt(36.2+u,b+h,-24.5+d);c.updateProjectionMatrix();c.updateMatrixWorld();
 if(window.forceLevel!=null)facility.setDrawRange(0,[facility.userData.skyline,...facility.userData.ranges][window.forceLevel]);else if(facility)adjustDetail(facility,c.position,({low:20,medium:30,high:40,ultra:55}[g.settings.data.quality]||30)*Math.max(1,c.projectionMatrix.elements[5]),g.settings.data.quality==='low');
 if(window.effectLights)for(const light of window.effectLights){
   light.castShadow=false;
   if(window.dark)light.visible=false;
 }
 const t=performance.now();
 g.camp.foundry.tick(0);
 window.anim=performance.now()-t;
 const rig=g.camp.foundry.gantry;
 if(rig){
   if(window.bare)rig.root.visible=false;
   if(window.clock!=null){rig.time=window.clock;rig.tick(0,window.trial)}
 }
 draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuSamples.length,window.anim]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 if(opts.includes('--mass')){
 const images=await page.evaluate(async()=>{
   const T=await import('/node_modules/three/build/three.module.js');
   const r=new T.WebGLRenderer({antialias:true});
   r.setSize(1152,648);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,16/9,.08,80);
   const base=__game.terrain.heightAt(36.2,-24.5);
   camera.position.set(39.5,base+7,-3.5);camera.lookAt(39.5,base+5.036,-24.5);
   const g=new T.BufferGeometry(),src=__game.gr.scene.getObjectByName('Ironwild Foundry')?.geometry;
   g.setAttribute('position',new T.Float32BufferAttribute(src?src.attributes.position.array:window.rawHall,3));
   if(src)g.setIndex(new T.BufferAttribute(src.index.array,1));
   g.computeVertexNormals();
   const light=new T.DirectionalLight(0xffffff,2.6);light.position.set(-4,8,6);
   scene.add(light,new T.HemisphereLight(0xf0f4ff,0x574b4c,1.36));
   scene.background=new T.Color(0xd2d6e1);
   const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb5a9a0,side:T.DoubleSide}));
   scene.add(mesh);
   const shot=()=>{r.render(scene,camera);return r.domElement.toDataURL('image/jpeg',.96).split(',')[1]};
   const clay=shot(),props={};
   for(const [key,x,y,z,u,h,v] of [
     ['roofStudy',30,base+13,-14,35.6,base+9.65,-24.5],
     ['pavingStudy',37.42,base+3.495,-15.78,37.2,base+.036,-19.31],
     ['lampStudy',45.03,base+3.16,-16.27,46.14,base+2.72,-18.28],
     ['hookStudy',37.23,base+5.64,-17.06,37.8,base+5.655,-20.93],
     ['dial',35,base+2,-18.5,33.97,base+1,-20.5],
     ['drive',35,base+5,-23,34.4,base+5.6,-27],
     ['deck',36,base+4,-19.5,36.2,base+.3,-24.5],
     ['rail',41,base+3,-16,40.6,base+1.6,-18.3],
     ['vent',36,base+1.8,-23,36,base+1.35,-27],
     ['piston',39,base+3,-23,38.5,base+3.4,-27]]){
     camera.position.set(x,y,z);camera.lookAt(u,h,v);props[key]=shot();
   }
   camera.position.set(39.5,base+7,-3.5);camera.lookAt(39.5,base+5.036,-24.5);
   mesh.material=new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide});
   return {...props,clay,silhouette:shot()};
 });
 for(const [name,data] of Object.entries(images))writeFileSync(out+'/'+pass+'-'+name+'.jpg',Buffer.from(data,'base64'));
 }

const front=[3.3,7,21,4.65,0,3.3,45];
const views={front,lamp:[8.83,3.16,8.23,2.72,6.22,9.94,34],paving:[1.22,3.495,8.72,.036,5.19,1,49],hero:[3.3,7.6,22,5.02,0,3.3,46],concept:[3.45,6.76,19.35,5.182,0,3.22,51],roof:[-6,13,10,9,0,-.6,32],joint:[-6,6,8,7,3,-3,39],board:[-4.3,2.525,6.54,2.392,3.924,-3.62,53],angle:[-9,8,18,4,0,3,41],overview:[7,18,16,3.8,0,3,52],street:[2.8,1.7,10,4,0,1,62],night:front,sunset:front,table:[.5,4,5,.3,0,0,47],track:[7,7,12,.45,1,7,58],wall:[0,3.6,2.986,3.84,-2.5,0,72],gear:[-1,5,1,5.8,-3,-2,43],desk:[-1.3,2,6,1,4,-2.23,48],hoist:[1.033,5.646,7.44,5.655,3.57,1.6,62],full:front};
if(opts.includes('--effects')){views.noCaster=front;views.noShadows=front;views.noLights=front}
for(const [name,p] of Object.entries(views)){
 if(name==='noCaster')await page.evaluate(()=>{__game.gr.scene.getObjectByName('Ironwild Foundry').castShadow=false});
 if(name==='noShadows')await page.evaluate(()=>{
   window.effectLights=[];
   __game.gr.scene.traverseVisible(o=>{if(o.isLight)effectLights.push(o)});
 });
 if(name==='noLights')await page.evaluate(()=>window.dark=true);
 if(opts.includes('--rig'))break;
 if(opts.includes('--trees')&&!['hero','angle','street'].includes(name))continue;
 if(opts.includes('--sample')&&!['hero','joint','roof','paving','wall','table','track','lamp','night'].includes(name))continue;
 if(opts.includes('--history')&&!['hero','concept','front','roof','angle','overview'].includes(name))continue;
 const bench=(opts.includes('--cases')?['front','street','desk','table','track']:['front','noCaster','noShadows','noLights']).includes(name);
 if(opts.includes('--bench')&&!bench)continue;
 await page.evaluate(([p,name])=>{pose=p;window.lens=p[6];window.bare=!window.benchmark&&['concept','table','gear','wall','track','full','overview'].includes(name);window.cut=({hero:7,concept:6,full:7,front:7,noCaster:7,noLights:7,noShadows:7,night:7,angle:7,left:10,right:10,rear:10})[name];__game.camp.alpine.set(name==='night'?22:name==='sunset'?18:14,'clear');window.samples=[]},[p,name]);
 await snap(pass+'-'+name);
 if(!old&&name==='full'&&(opts.includes('--mass')||opts.includes('--lod'))){
 for(const l of [0,1,2,3]){
 await page.evaluate(i=>window.forceLevel=i,l);await snap(pass+'-lod'+l);
 }
 await page.evaluate(()=>window.forceLevel=null);
 }
 if(!bench||opts.includes('--art'))continue;
 const order=[1,1,1];
 for(const [run,version] of order.entries()){
 await page.waitForFunction(()=>samples.length>=30,null,{timeout:120000});
 await page.evaluate(()=>{window.samples=[];__game.gr.gpuSamples.length=0});
 await page.waitForFunction(()=>samples.length>=130,null,{timeout:120000});
 const stats=await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 // A query may complete only every few frames. Use each resolution once.
 const gpu=r.gpuSamples.slice(samples[20][2],samples.at(-1)[2]).sort((a,b)=>a-b);
 if(r.gpuTiming&&!gpu.length)throw Error('No resolved GPU timestamps');
 let sceneBytes=0;
 const seen=new Set();
 r.scene.traverse(o=>{const g=o.geometry;if(g&&!seen.has(g)){seen.add(g);for(const a of [g.index,...Object.values(g.attributes)])sceneBytes+=a?.array?.byteLength??0;}});
 const geom=r.scene.getObjectByName('Ironwild Foundry')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 const mesh=r.scene.getObjectByName('Ironwild Foundry');
 return {rigUpdate:dist(samples.slice(20).map(s=>s[3]).sort((a,b)=>a-b)),boot:__game.bootMs,backend:r.backend,quality:__game.settings.data.quality,active:geom?.drawRange.count,sceneBytes,interval:dist(gaps),cpu:dist(cpu),gpuCount:gpu.length,gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Foundry')?.geometry.userData.ranges,gpu:r.gpuTiming?gpu.reduce((a,b)=>a+b,0)/gpu.length:null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 });console.log('RESULT',JSON.stringify({pass,name,run,version,...stats}));
 }
 }
if(opts.includes('--rig')){
 await page.setViewportSize({width:1536,height:1024});
 await page.evaluate(()=>{
   window.pose=[3.4,6.34,19.6,5.085,0,3.15];window.lens=46;window.cut=8;
   __game.camp.alpine.set(14,'clear');window.bare=true;
 });
 await page.waitForTimeout(900);await snap(pass+'-comparison');
 await page.evaluate(()=>window.bare=false);
 await snap(pass+'-assembly');
 await page.setViewportSize({width:1152,height:648});
}
if(opts.includes('--motion')){
 await page.evaluate(()=>{window.cut=.1;window.bare=false;window.pose=[3.3,5.3,16.8,4.15,0,3.3];window.lens=42;__game.mech.frame='siege'});
 for(let i=0;i<96;i++){
   await page.evaluate(i=>{window.trial=i>=48;window.clock=i<48?i/4:(i-48)*10/48},i);
   await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
   await page.screenshot({path:'tmp/foundry-v3-'+String(i).padStart(3,'0')+'.jpg',quality:90});
 }
}
if(opts.includes('--visit')){
 await hidden.evaluate(node=>node.remove());
 await page.evaluate(()=>{
   window.restore();__game.mech.frame=window.initialFrame;
   const c=__game.camp;c.walker.skip();c.close();c.walker.x=39;c.walker.z=-15;c.key('KeyE');
 });
 await snap(pass+'-visit');
 const station=await page.evaluate(()=>__game.camp.page);
 console.log('Station',station);
 if(station!=='mechs')throw Error('E failed to open the foundry');
 for(let i=0;i<3;i++){
   await page.locator('[data-camp="lens:'+i+'"]:visible').first().click();
   await snap(pass+'-lens'+i);
 }
 await page.locator('[data-camp="lens:0"]:visible').first().click();
 await page.evaluate(()=>__game.camp.alpine.set(22,'clear'));
 await page.waitForTimeout(1100);await snap(pass+'-night');
 await page.keyboard.press('Escape');
 console.log('Released',await page.evaluate(()=>[__game.camp.walker.visible,__game.gr.camera.view?.enabled]));
}
}finally{await page.close()}
}}}finally{await browser.close();await server.close()}


