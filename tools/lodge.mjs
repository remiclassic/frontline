// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const archive='docs/warcamp/lodge';
const out=process.env.WARCAMP_CAPTURES||archive;
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5398;
const previous={name:'lodge-before',enforce:'pre',load(id){
 if(opts[0].startsWith('old')&&/warcamp\/(Guide|Settlement|HuntingLodge)\.ts$/.test(id))return readFileSync(archive+'/before/'+id.split('/').pop()+'.txt','utf8');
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
  console.log(await page.evaluate(()=>{const c=__game.camp;c.walker.skip();c.close();c.walker.x=19.47;c.walker.z=-22.39;c.key('KeyE');return [c.page,c.walker.x,c.walker.z]}));
  await snap(pass+'-visit');
  await click('hunts:contracts');await snap(pass+'-hunts');
  console.log(await page.evaluate(()=>document.body.innerText.slice(-460)));
  continue;
 }
 await page.evaluate(v=>window.farTest=v,opts.includes('--far'));
 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(async()=>{
 const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
 const lodge=__game.gr.scene.getObjectByName('Ironwild Lodge')?.geometry;
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(19,-18);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(19-z,b+y,-18+x);c.lookAt(19-d,b+h,-18+u);c.updateProjectionMatrix();c.updateMatrixWorld();
 if(lodge)adjustDetail(lodge,c.position,window.farTest?1:({low:20,medium:30,high:40,ultra:55}[g.settings.data.quality]||30)*Math.max(1,c.projectionMatrix.elements[5]),g.settings.data.quality==='low');
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
const views={
 front:[0,2,10,3.48,-2,0,48],full:[0,4.13,11,4.08,-2,0,47],inside:[0,1.61,-1,1.95,-6,0,75],night:[0,2,10,3.48,-2,0,48],
 angle:[-5.6,4.13,9,3.92,-2,0,50],left:[-7.72,3.57,.56,2.72,-4,-2,63],right:[7.24,3.62,.13,2.72,-4,2,64],
 desk:[.43,1.78,-2.06,1.19,-3.82,-2.25,54],gear:[-.34,1.87,-2.3,1.43,-4.1,2.42,56],
 board:[-4.39,1.564,2.8,1.419,-1.36,-4.39,43],entry:[-.3,1.56,3.4,2.01,-3,0,62],
 lark:[1.07,1.48,1.3,1.02,-1.65,1.45,48],crest:[-.53,5.9,5.2,5.6,0,0,43],
 roof:[-7.68,9.86,3,5.3,-4,0,52],sunset:[0,2,10,3.48,-2,0,48],street:[2,1.68,12,3,-2,0,60],across:[0,19,27,3.32,-3,0,46],plaza:[16,21,27,3.52,-3,0,44],lane:[3,1.69,11,3.31,-3,0,56],east:[4.18,1.62,.74,2.211,-3.91,3.2,73],west:[1,24,38,2.18,-4,0,37],
 trophies:[0,1.55,-3.12,1.57,-6.38,0,58],won:[-4,3.85,8.8,3.867,-2,0,51]};
for(const [name,p] of Object.entries(views)){
 if(opts.includes('--survey')&&!['across','plaza','lane','east','west'].includes(name))continue;
 if(opts.includes('--mobile')&&!['front','street','trophies','inside','full','night'].includes(name))continue;
 if(opts.includes('--quick')&&!['angle','full','board','inside','crest','trophies','lark'].includes(name))continue;
 if(opts.includes('--short')&&!['front','inside','night','street','trophies'].includes(name))continue;
 if(name==='lark')await page.evaluate(()=>{const q=__game.camp.residents.crowd.find(q=>q.person.name==='Warden Lark');q?.actor.emote('study')});
 if(name==='trophies')await page.evaluate(()=>{const c=__game.camp;c.homecoming.sync(c.hearth.data,['thornback','frostfang','stonemaw'])});
 await page.evaluate(([p,name])=>{pose=p;window.lens=p[6];window.cut=({full:8.4,front:6,night:6,sunset:6,angle:8.05,left:3.51,right:3.57,roof:4.97,crest:1.6,won:7.4,board:3.41})[name];__game.camp.alpine.set(name==='night'?22:name==='sunset'?18.5:14,'clear');window.samples=[]},[p,name]);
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
 const geom=r.scene.getObjectByName('Ironwild Lodge')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {active:geom?.drawRange.count,sceneBytes,interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Lodge')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 });console.log('RESULT',JSON.stringify({pass,name,run,...stats}));
 }
 }
}finally{await page.close()}
}}}finally{await browser.close();await server.close()}