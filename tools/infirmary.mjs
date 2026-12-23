// Run from the project root with Chrome and the optional Playwright Core install.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'docs/warcamp/infirmary';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5391;
const previous={name:'infirmary-review',enforce:'pre',transform(code,id){
 if(opts.includes('--walk')&&id.endsWith('/Walker.ts'))return code+'\nwindow.walkThree=THREE;';
 if(id.endsWith('/Settlement.ts')&&opts.includes('--legacy'))return code.replace('if(!w.miniature) infirmary(w,sign);','if(false) infirmary(w,sign);');
 if(id.endsWith('/Game.ts'))return code.replace('veg.setRanges(this.reviewRanges','window.reviewCamera?.();veg.setRanges(this.reviewRanges');
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.iron-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
if(!production)await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
if(opts.includes('--clay')){
 const page=await browser.newPage({viewport:{width:1152,height:648}});
 await page.goto(server.resolvedUrls.local[0]+'src/warcamp/Places.ts');
 await page.evaluate(async()=>{await (await import('/tools/infirmary-clay.js')).studio()});
 for(const name of ['original','current','cot','case','counter','bottles','rolls','linens']){
   for(const mode of ['original','current'].includes(name)?['black','clay']:['clay']){
     console.log(name,await page.evaluate(([n,m])=>study(n,m),[name,mode]));
     await page.screenshot({path:out+'/'+name+'-'+mode+'.jpg',quality:96});
   }
 }
 await page.close();
}else{
 const label=opts[0];
 for(const [pass,mobile] of opts.includes('--pair')?[[label,false],[label+'Mobile',true]]:[[label,opts.includes('--mobile')||label.endsWith('Mobile')]]){
 console.log('CAPTURE',pass);
const page=await browser.newPage({deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:844,height:390}:opts.includes('--hd')?{width:1920,height:1080}:{width:1152,height:648}});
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

 if(opts.includes('--walk')){
   await (await import('./infirmary-walk.mjs')).walk(page,out,opts);
   assert.deepEqual(errors,[]);
   continue;
 }
 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(()=>{
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[-.61,1.61,11.34,2.126,3,-.61,39];window.samples=[];
 window.reviewCamera=()=>{
 const [x,y,z,h,d,u=0,l=50,k=.1]=pose,c=r.camera,b=g.terrain.heightAt(-14,-25.9);
 c.clearViewOffset();c.near=k;c.fov=l;c.position.set(-14+x,b+y,-25.9+z);c.lookAt(-14+u,b+h,-25.9+d);c.updateProjectionMatrix();c.updateMatrixWorld();
 };r.render=(...args)=>{window.reviewCamera?.();const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries(opts.includes('--seams')?{
 exit:[0,1.48,-.25,1.56,3.65,0,77],
 right:[.4,1.4,2.13,1.29,3.59,1.88,71],left:[-.4,1.4,2.13,1.29,3.59,-1.88,71],
 cases:[.6,1.93,4.71,.96,3.68,2.01,59],linen:[-.6,1.86,4.68,.76,3.68,-2.05,63],
 wall:[0,1.1,.96,1.32,.7,2.2,77],shelves:[.29,1.39,-1.61,1.12,-1.78,-1.79,71],
 foot:[.76,1.08,.95,.62,-.45,1.69,57],rafter:[0,1.61,1.76,3.46,-.51,0,80],
 threshold:[0,1.47,5.66,.07,3.68,0,73],gable:[2.94,2.84,5.24,3.27,4,.32,43],
 lamps:[.12,1.21,-1.26,2.09,-2.98,0,75],marker:[-2.74,1.65,4.98,2.05,4.43,-3.75,74],
 }: {front:[-.61,1.61,11.34,2.126,3,-.61,39],angle:[-5.8,3.2,11.1,1.9,1,0,40,4.9],inside:[0,1.65,3,1,-1,0,68],side:[-10,4.6,0,1.9,0,0,41,4.86],rear:[0,3,-10,2,-3,0,41,5.74],roof:[4,7,6,3,1,0,43],badge:[0,3,6,3.35,3.9,0,48],banner:[-3.7,2,8,1.9,4,-3.7,49],curtain:[-.6,1.45,6,1.4,3.6,-1.55,60],bed:[-.3,1.9,1.45,.63,-1.15,1.48,44],chest:[-1.4,1.2,6,.5,4,-2.25,39],counter:[.4,1.65,-.4,1,-2.9,0,48],day:[-.61,1.61,11.34,2.126,3,-.61,39],sunset:[-.61,1.61,11.34,2.126,3,-.61,39],night:[-.61,1.61,11.34,2.126,3,-.61,39],street:[0,1.7,14,2,3,0,63],storage:[.52,1.43,-.26,1.14,-1.89,-1.79,56],medium:[-.61,1.61,11.34,2.126,3,-.61,39],far:[-.61,1.61,11.34,2.126,3,-.61,39],skyline:[-.61,1.61,11.34,2.126,3,-.61,39]})){
 if(opts.includes('--profile')&&!['front','angle','inside'].includes(name))continue;
 if((mobile||gl||pass==='before'||opts.includes('--legacy'))&&!['front','angle','inside'].includes(name))continue;
 await page.evaluate(([p,name])=>{window.pose=p;const g=__game.gr.scene.getObjectByName('Infirmary')?.geometry;
 if(g&&['medium','far','skyline'].includes(name))g.setDrawRange(0,name==='skyline'?g.userData.skyline:g.userData.ranges[name==='medium'?1:0]);__game.camp.alpine.set(({night:23,day:13,sunset:18.5})[name]||15,'clear')},[p,name]);
 await snap(pass+'-'+name);
 if(name==='front'&&!opts.includes('--quick'))for(let run=0;run<2;run++){
 await page.waitForFunction(()=>samples.length>=75);
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=100);
 assert.equal(await page.evaluate(()=>!!__game.gr.scene.getObjectByName('Ironwild Architecture')),true);
 console.log(await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 const geom=r.scene.getObjectByName('Infirmary')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Infirmary')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),boot:__game.bootMs}
 }))
 }
 }
 if(opts.includes('--profile')){
   await page.evaluate(()=>{
     const r=__game.gr,m=r.scene.getObjectByName('Infirmary');
     window.staticMaterial=m.material.clone();
     staticMaterial.positionNode=null;
     window.liveMaterial=m.material;
     window.pose=[-.61,1.61,11.34,2.126,3,-.61,39];
   });
   for(const mode of ['live','noShadow','static','live','static','noShadow']){
     await page.evaluate(mode=>{
       const m=__game.gr.scene.getObjectByName('Infirmary');
       m.castShadow=mode!=='noShadow';
       m.material=mode==='static'?staticMaterial:liveMaterial;
       window.samples=[];
     },mode);
     await page.waitForFunction(()=>samples.length>=165);
     console.log(mode,await page.evaluate(()=>{
       const r=__game.gr, f=samples.slice(65,165), med=a=>a.sort((a,b)=>a-b)[50];
       return {frame:med(f.map(([t],i)=>t-samples[i+64][0])),cpu:med(f.map(s=>s[1])),gpu:r.gpuTiming?med(f.map(s=>s[2])):null,calls:r.frameCalls,triangles:r.frameTris};
     }));
   }
   await page.evaluate(()=>{__game.gr.scene.getObjectByName('Infirmary').castShadow=true});
 }
 if(opts.includes('--motion')){
 await page.evaluate(()=>{window.pose=[-3.07,2.15,7.6,2.05,4,-3.07,40];const g=__game.gr.scene.getObjectByName('Infirmary').geometry;g.userData.detailLevel=null});
 await page.waitForTimeout(400);
 const t0=Date.now();
 for(let i=0;i<56;i++){
   await page.screenshot({path:out+'/wind'+i+'.jpg',quality:93});
   await page.waitForTimeout(Math.max(0,t0+70*(i+1)-Date.now()));
 }
 console.log('56 frames in ms', Date.now()-t0);
 }
 console.log('Approach',await page.evaluate(()=>{
   window.reviewCamera=undefined;restore();
   const c=__game.camp,w=c.walker;w.teleport(-14,-19,0);
   const sage=c.residents.nearby(w);
   if(sage)c.talk(sage);
   const dialogue=document.querySelector('#wc-panel')?.textContent;
   c.open('infirmary');return {sage,dialogue};
 }));
 const panel=await page.locator('#wc-panel').textContent();
 console.log('Sage panel',panel);
 for(const label of ['Field supplies','Medic lesson','First aid','Apothecary'])assert.ok(panel.includes(label),label);
 }finally{await page.close()}
 }}
}finally{await browser.close();await server.close()}
