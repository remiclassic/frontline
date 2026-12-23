// Run from the project root with Chrome and the optional Playwright Core install.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'tmp/mill';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5398;
const previous={name:'mill-review',enforce:'pre',transform(code,id){
 if(opts.includes('--legacy')&&id.includes('/warcamp/Settlement.ts'))
   return code.replace(/if\(!w.miniature\)\{\s+w.col.addCyl\(-63/,'if(false){ w.col.addCyl(-63');
 if(id.endsWith('/Game.ts'))return code.replace('veg.setRanges(this.reviewRanges','window.reviewCamera?.();veg.setRanges(this.reviewRanges');
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.iron-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
if(!production)await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
if(opts.includes('--clay')){
 const page=await browser.newPage({viewport:{width:960,height:720}});
 await page.goto(server.resolvedUrls.local[0]+'src/warcamp/Places.ts');
 await page.evaluate(async()=>{await (await import('/tools/mill-clay.js')).studio()});
 for(const name of ['original','current']){
   for(const mode of ['black','clay']){
     console.log(name,await page.evaluate(([n,m])=>study(n,m),[name,mode]));
     await page.screenshot({path:out+'/'+name+'-'+mode+'.jpg',quality:96});
   }
 }
 await page.close();
}else{
 const label=opts[0];
 for(const [pass,mobile] of opts.includes('--pair')?[[label,false],[label+'Mobile',true]]:[[label,opts.includes('--mobile')||label.endsWith('Mobile')]]){
 console.log('CAPTURE',pass);
const page=await browser.newPage({deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:opts.includes('--hd')?{width:1920,height:1080}:{width:1000,height:750}});
page.setDefaultTimeout(150000);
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
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm'+(mobile?'':'&notouch')+''+(gl?'&webgl':''),{timeout:180000});
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
  console.log(await page.evaluate(()=>__game.gr.backend));

 await page.addStyleTag({content:'body>div:not(:has(canvas)),kbd,#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(()=>{
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,6,22,7,3,0,49];window.samples=[];
 window.reviewCamera=()=>{
 const [x,y,z,h,d,u=0,l=50,k=.1]=pose,c=r.camera,b=g.terrain.heightAt(-63,-18);
 c.clearViewOffset();c.near=k;c.fov=l;c.position.set(-63+x*.679+z*.735,b+y,-18+z*.679-x*.735);c.lookAt(-63+u*.679+d*.735,b+h,-18+d*.679-u*.735);c.updateProjectionMatrix();c.updateMatrixWorld();
 };r.render=(...args)=>{window.reviewCamera?.();const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 if(opts.includes('--legacy'))assert.equal(await page.evaluate(()=>!!__game.gr.scene.getObjectByName('Ironwild windmill')),false);
 for(const [name,p] of Object.entries({front:[0,6,22,7,3,0,49],angle:[-10,5,20,7,3,0,49],yard:[-3,2,10,1.4,2,0,49],roof:[-6,12,4,10,0,0,45],hub:[1,8,7,8,4,0,45],sail:[-4,11,11,11,4,-4,55],day:[0,2,21,7,3,0,52],night:[0,2,21,7,3,0,52],far:[0,12,55,7,0,0,34]})){
 if((mobile||gl||opts.includes('--bench'))&&name!=='front')continue;
 if(name==='angle'||name==='sail'||name==='roof')await page.waitForFunction(n=>{
   const t=__game.gr.scene.getObjectByName('Flax sails').rotation.z%(Math.PI/2);
   return Math.abs(t-(n==='roof'?.08:.68))<.04;
 },name);
 await page.evaluate(([p,name])=>{window.pose=p;__game.camp.alpine.set(name==='night'?23:14,'clear')},[p,name]);
 await snap(pass+'-'+name);
 if(name==='front'&&!opts.includes('--quick'))for(let run=0;run<2;run++){
 await page.waitForFunction(()=>samples.length>=30);
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=65);
 assert.equal(await page.evaluate(()=>!!__game.gr.scene.getObjectByName('Ironwild Architecture')),true);
 console.log(await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 const geom=r.scene.getObjectByName('Flax sails')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {rotation:r.scene.getObjectByName('Flax sails').rotation.z,interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+(a?.array.byteLength||0),0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Flax sails')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),boot:__game.bootMs}
 }))
 }
 }
 console.log('rotor ns/update',await page.evaluate(()=>{
   const rotor=__game.gr.scene.getObjectByName('Flax sails'),phase=rotor.rotation.z;
   const times=[];
   for(let run=0;run<6;run++){
     const t=performance.now();
     for(let i=0;i<100000;i++)rotor.rotation.z+=rotor.userData.spinSpeed*(1/60);
     times.push((performance.now()-t)*10);
   }
   rotor.rotation.z=phase;return times.slice(1);
 }));
 if(!mobile&&!gl&&!opts.includes('--quick')&&!opts.includes('--legacy')){
   await page.evaluate(()=>{window.pose=[-7,5,21,7,3,0,49]});
   for(let j=0;j<32;j++){
     await page.waitForTimeout(120);
     console.log('phase',await page.evaluate(()=>__game.gr.scene.getObjectByName('Flax sails').rotation.z));
     await page.screenshot({path:out+'/spin'+String(j).padStart(2,'0')+'.jpg',quality:86});
   }
   for(const level of [2,1,0]){
     await page.evaluate(level=>{
       const g=__game.gr.scene.getObjectByName('Ironwild windmill').geometry;
       window.normalCamera??=reviewCamera;
       window.reviewCamera=()=>{normalCamera();g.userData.detailLevel=level;g.setDrawRange(0,g.userData.ranges[level])};
     },level);
     await snap(pass+'-lod'+level);
   }
   await page.evaluate(()=>{window.reviewCamera=normalCamera; window.pose=[0,6,22,7,3,0,49]});
   for(const shadow of [true,false,false,true]){
     await page.evaluate(shadow=>{
       const r=__game.gr.scene.getObjectByName('Flax sails'),m=__game.gr.scene.getObjectByName('Ironwild windmill');
       r.castShadow=m.castShadow=shadow;window.samples=[];
     },shadow);
     await page.waitForFunction(()=>samples.length>=105);
     console.log('shadow',shadow,await page.evaluate(()=>{
       const r=__game.gr.scene.getObjectByName('Flax sails'),m=__game.gr.scene.getObjectByName('Ironwild windmill');
       const med=i=>samples.slice(20).map(row=>row[i]).sort((a,b)=>a-b)[42];
       return {cpu:med(1),gpu:med(2),calls:__game.gr.frameCalls,tris:__game.gr.frameTris,
         ranges:[m.geometry.drawRange.count,r.geometry.drawRange.count]};
     }));
   }
 }
 }finally{await page.close()}
 }}
}finally{await browser.close();await server.close()}