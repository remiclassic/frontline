// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const archive='docs/warcamp/hall';
const out=process.env.WARCAMP_CAPTURES||archive;
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5396;
const previous={name:'hall-before',enforce:'pre',load(id){
 if(!opts[0].startsWith('old')&&opts[0]!=='legacy')return;
 const mass=opts.includes('--mass');
 if(mass&&id.endsWith('/world/WorldBuilder.ts'))return readFileSync(id,'utf8')
   .replace(/(private acc\(x: number[\s\S]*?)return a;/,'$1if(window.recordHall&&!window.recordHall.has(a))window.recordHall.set(a,a.pos.length); return a;');
 const section=id.endsWith('/warcamp/AvenueShops.ts')?'AvenueShops':id.endsWith('/warcamp/Settlement.ts')?'Settlement':null;
 if(!section)return;
 const code=readFileSync(archive+'/'+section+'.before.txt','utf8');
 if(!mass)return code;
 const from=section==='Settlement'?'const museum=lodge':"storefront(w,'hall'";
 const end=section==='Settlement'?'const hunts=site':"storefront(w,'hall',5.421,4.116);";
 const marker=section==='Settlement'?'':end;
 return code.replace(end,marker+'\nfor(const [a,i] of window.recordHall)window.rawHall=(window.rawHall||[]).concat(a.pos.slice(i));window.recordHall=null;\n'+(marker?'':end))
   .replace(from,'window.recordHall=new Map();'+from);
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.iron-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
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
  await page.waitForTimeout(350);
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

 if(opts.includes('--interaction')){
   await page.waitForTimeout(1950);
   console.log(await page.evaluate(()=>{__game.camp.open('hall');return [__game.camp.page,document.querySelector('[data-page=hall]')?.id,document.body.innerText.slice(-400),[...document.querySelectorAll('[data-camp]')].map(n=>n.dataset.camp).slice(-30)]}));
   await snap(pass+'-opened');
   const panel=page.locator('[data-page=hall]');
   for(const id of ['archive','modal:stats','locker:records','go:lodge','locker:records:rep']){
     const button=panel.locator('[data-camp="'+id+'"]').first();
     await button.waitFor({state:'visible'});
     console.log(id,await button.innerText());
   }
   await snap(pass+'-menu');
   for(const id of ['archive','go:lodge','modal:stats']){
     await page.evaluate(()=>__game.camp.open('hall'));
     await panel.locator('[data-camp="'+id+'"]').first().click({timeout:10000});
     await page.waitForTimeout(500);
     console.log(id,await page.evaluate(()=>[__game.camp.page,document.body.innerText.slice(-240)]));
     await snap(pass+'-'+id.split(':').pop());
   }
   continue;
 }
 await page.evaluate(v=>window.farTest=v,opts.includes('--far'));
 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(async()=>{
 const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
 const tavern=__game.gr.scene.getObjectByName('Ironwild Hall')?.geometry;
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(17,-8);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(17-z,b+y,-8+x);c.lookAt(17-d,b+h,-8+u);c.updateProjectionMatrix();c.updateMatrixWorld();
 if(tavern)adjustDetail(tavern,c.position,window.farTest?1:({low:20,medium:30,high:40,ultra:55}[g.settings.data.quality]||30)*Math.max(1,c.projectionMatrix.elements[5]),g.settings.data.quality==='low');
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 if(opts.includes('--mass')){
 const images=await page.evaluate(async()=>{
   const T=await import('/node_modules/three/build/three.module.js');
   const r=new T.WebGLRenderer({antialias:true});
   r.setSize(1152,648);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,16/9,.08,80);
   const base=__game.terrain.heightAt(17,-8);
   camera.position.set(1,base+3,-8);camera.lookAt(19,base+5.72,-8);
   const g=new T.BufferGeometry(),src=__game.gr.scene.getObjectByName('Ironwild Hall')?.geometry;
   g.setAttribute('position',new T.Float32BufferAttribute(src?src.attributes.position.array:window.rawHall,3));
   if(src)g.setIndex(new T.BufferAttribute(src.index.array,1));
   g.computeVertexNormals();
   const light=new T.DirectionalLight(0xfff5eb,2.6);light.position.set(-4,8,-5);
   scene.add(light,new T.HemisphereLight(0xf0f4ff,0x574b4c,1.36));
   scene.background=new T.Color(0xd2d6e1);
   const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb5a9a0,side:T.DoubleSide}));
   scene.add(mesh);
   const shot=()=>{r.render(scene,camera);return r.domElement.toDataURL('image/jpeg',.96).split(',')[1]};
   const clay=shot();mesh.material=new T.MeshBasicMaterial({color:0x191622,side:T.DoubleSide});
   return {clay,silhouette:shot()};
 });
 for(const [name,data] of Object.entries(images))writeFileSync(out+'/'+pass+'-'+name+'.jpg',Buffer.from(data,'base64'));
 }

const views={front:[0,3,16,5.72,-2,0,43],inside:[0,1.72,-1.51,2.36,-8,0,77],night:[0,2,14,5.1,-2,0,47],moon:[0,3.85,14.5,5.89,-2,0,45],clear:[0,3.85,14.5,5.89,-2,0,45],angle:[9,4.4,12,6.22,-3,0,53],side:[-22,7,-5,7.13,-5,0,47],rear:[0,6,-25,6.91,-6,0,53],tower:[-10,12,-1,11,-6,-3.8,53],sign:[0,4.4,6,5.45,-1,0,52],monument:[0,1.56,-4.16,2.42,-8.7,0,61],gold:[1.71,1.63,-2.48,1.56,-3.28,3.31,65],silver:[-1.62,1.64,-4.68,1.58,-5.35,-3.31,63],bronze:[1.56,1.61,-6.6,1.54,-7.42,3.31,62],entry:[.1,1.72,3.4,2.84,-2,0,65],street:[3,1.68,12,3.7,-3,0,64],aisle:[1.1,1.72,-2,2.23,-7,-1,78]};
for(const [name,p] of Object.entries(views)){
 if(opts.includes('--elevations')&&!['angle','rear','side','entry'].includes(name))continue;
 if(pass!=='sculpt'&&opts.includes('--oldart')&&!['clear','angle','street','moon','inside'].includes(name))continue;
 if(opts.includes('--short')&&!['front','inside','night'].includes(name))continue;
 await page.evaluate(([p,name])=>{pose=p;window.lens=p[6];window.cut=({front:8,night:6,moon:12.5,clear:12.5,entry:2.7,side:16.1,rear:13,angle:8.6})[name];__game.camp.alpine.set(['night','aisle','moon'].includes(name)?22:14,'clear');window.samples=[]},[p,name]);
 await snap(pass+'-'+name);
 if(!['front','inside','night'].includes(name)||opts.includes('--art'))continue;
 for(let run=0;run<2;run++){
 await page.waitForFunction(()=>samples.length>=30,null,{timeout:120000});
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=75,null,{timeout:120000});
 const stats=await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 let sceneBytes=0;
 const seen=new Set();
 r.scene.traverse(o=>{const g=o.geometry;if(g&&!seen.has(g)){seen.add(g);for(const a of [g.index,...Object.values(g.attributes)])sceneBytes+=a?.array?.byteLength??0;}});
 const geom=r.scene.getObjectByName('Ironwild Hall')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {active:geom?.drawRange.count,oldPositionFloats:window.__oldB?.map(a=>a.length),sceneBytes,interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Hall')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 });console.log('RESULT',JSON.stringify({pass,name,run,...stats}));
 }
 if(name==='night'&&opts.includes('--cost')&&opts.includes('--short')){
 for(const mode of ['shadowsOff','lightsOff']){
 await page.evaluate(mode=>{
 __game.gr.scene.traverse(o=>{if(o.isLight){
 if(mode==='shadowsOff')o.castShadow=false;
 else if(o.isPointLight||o.isSpotLight)o.visible=false;
 }});
 window.samples=[];
 },mode);
 await page.waitForFunction(()=>samples.length>=85,null,{timeout:120000});
 console.log('COST',mode,await page.evaluate(()=>{
 const r=__game.gr;
 return [r.frameCalls,r.frameTris,...[1,2].map(i=>samples.slice(30).map(x=>x[i]).sort((a,b)=>a-b)[27])];
 }));
 }}
 }
}finally{await page.close()}
}}}finally{await browser.close();await server.close()}