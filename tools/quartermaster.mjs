// Run from the project root with Chrome and the optional Playwright Core install.

import {instrument,propSheet} from './quartermaster-props.mjs';
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'docs/warcamp/quartermaster';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5357;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'quartermaster-archive',enforce:'pre',load(id){
 if(opts.includes('--props')&&!original&&(id.endsWith('/IronwildSupply.ts')||id.endsWith('/Quartermaster.ts')))return instrument(readFileSync(id,'utf8'),id);
 const file=id.split('/').pop();
 if(!original||!id.includes('/warcamp/')||!['Settlement.ts','AvenueShops.ts'].includes(file))return;
 let code=readFileSync('docs/warcamp/quartermaster/original/'+file+'.txt','utf8');
 
 if(opts.includes('--review')){
  const start=file==='Settlement.ts'?'market(box(-2.392':"guild(w,'market'";
  const i=code.indexOf(start),j=file==='Settlement.ts'?code.indexOf('w.paths.push',i):code.indexOf(';',i)+1;
  if(i<0||j<i)throw Error('Archive marker missing');
  code=code.slice(0,i)+'const captures=[...new Set([12,19,22].flatMap(x=>[13,19,25].map(z=>w.acc(x,z))))].map(a=>[a,a.pos.length]);'+code.slice(i,j)+
   ";if(!w.miniature"+(file==='Settlement.ts'?"":"")+")((globalThis as any).__oldB??=[]).push(...captures.map(([a,n])=>a.pos.slice(n)));"+code.slice(j);
 }
 return code;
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

 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(()=>{
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(13,19);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(13-z,b+y,19+x);c.lookAt(13-d,b+h,19+u);c.updateProjectionMatrix();c.updateMatrixWorld();
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 for(const [name,p] of Object.entries({front:[0,4.1,12,4.05,-3],angle:[-8,5,8,4.02,-4],inside:[0,1.85,-2.4,1.61,-6],...(!mobile?{side:[-16,6,-5,4,-5],rear:[0,6,-20,4,-5],day:[-3,4,12,4.06,-2],sunset:[-3,4,12,4.06,-2],night:[-3,4,12,4.06,-2],nightInside:[0,1.88,-2,1.67,-6],hero:[-.48,4.23,11,4.17,-3],dormers:[-1,8.6,4.9,6.86,-3],balcony:[2.9,5.04,4,4.36,-3],right:[2.127,1.67,-.266,1.29,-3.962,2.392],left:[-2.074,1.581,-.469,1.26,-3.962,-2.392]}:{})})){
 if(opts.includes('--station'))continue;
 if(opts.includes('--elevations')&&!['side','rear','nightInside','night'].includes(name))continue;
 if(opts.includes('--stock')&&!['left','right'].includes(name))continue;
 if(opts.includes('--bench')&&name!=='front')continue;
 if(opts.includes('--lighting')&&!['hero','night','inside','nightInside','detail','day'].includes(name))continue;
 if(opts.includes('--neutral')&&!['hero','detail'].includes(name))continue;
 if(opts.includes('--forms')&&!['angle','front'].includes(name))continue;
 if(opts.includes('--art')&&!['angle','hero','right','left','inside','balcony','dormers'].includes(name))continue;
 await page.evaluate(([p,name,stock])=>{window.pose=p;window.samples=[];window.cut=({side:9.8,rear:10.35,angle:7.3,sunset:8,day:8.36,night:8.36,hero:8.25,front:8,...(stock?{left:2.51,right:2.63}:{})})[name];window.lens=({angle:57,side:53,rear:52,nightInside:68,inside:68,forge:59,street:55,day:48,night:48,hero:49,dormers:39,balcony:48,right:45,left:46,steps:55,detail:68})[name]},[p,name,opts.includes('--stock')]);
 if(name==='angle'&&opts.includes('--props'))await propSheet(page,out,pass);
 if(name==='angle'&&opts.includes('--review'))await (await import('./quartermaster-review.mjs')).review(page,out,pass);

 if(['front','hero','angle'].includes(name))await page.evaluate(()=>__game.camp.alpine.set(15.3,'clear'));
 if(name==='sunset')await page.evaluate(()=>__game.camp.alpine.set(18,'clear'));
 if(name==='day'||name==='night')await page.evaluate(n=>__game.camp.alpine.set(n==='day'?13:23,'clear'),name);
 await snap(pass+'-'+(opts.includes('--stock')?'stock-':'')+name);
 if(name==='front'||(opts.includes('--profile')&&['inside','left','right','angle'].includes(name))){
 console.log('Measure',name);
 await page.waitForFunction(()=>samples.length>=75,null,{timeout:120000});
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=170,null,{timeout:120000});
 assert.equal(await page.evaluate(()=>!!__game.gr.scene.getObjectByName('Ironwild Quartermaster')),!original);
 console.log(await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 let sceneBytes=0;
 const seen=new Set();
 r.scene.traverse(o=>{const g=o.geometry;if(g&&!seen.has(g)){seen.add(g);for(const a of [g.index,...Object.values(g.attributes)])sceneBytes+=a?.array?.byteLength??0;}});
 const geom=r.scene.getObjectByName('Ironwild Quartermaster')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {oldPositionFloats:window.__oldB?.map(a=>a.length),sceneBytes,interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Quartermaster')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 }))
 if(name==='front'&&opts.includes('--profile')){
   await page.evaluate(()=>{window.lights=[];__game.gr.scene.traverse(o=>{if(o.isLight&&o.castShadow){lights.push(o);o.castShadow=false}});window.samples=[]});
   await page.waitForFunction(()=>samples.length>=125,null,{timeout:120000});
   console.log('No shadow',await page.evaluate(()=>{
    const r=__game.gr,gpu=samples.slice(45).map(x=>x[2]).sort((a,b)=>a-b);
    for(const light of lights)light.castShadow=true;
    return [lights.length,r.frameCalls,r.frameTris,gpu[gpu.length>>1]];
   }));
 }
 }
 }

 if(!mobile && !opts.includes('--skip-kit')){
   await hidden.evaluate(el=>el.remove());
   await page.evaluate(()=>{
     restore();
     const c=__game.camp;
     c.alpine.set(14,'clear');
     c.walker.skip();c.go('market');
     c.walker.teleport(6,18,-Math.PI/2+.12);
     c.walker.poseFirst(false);c.walker.pitch=.115;
   });
   await snap(pass+'-third');
   await page.evaluate(()=>{const c=__game.camp;c.walker.poseFirst(true);c.walker.teleport(11.4,19,-Math.PI/2)});
   await snap(pass+'-first');
   await page.keyboard.down('w');
   await page.waitForFunction(()=>__game.camp.walker.x > 18.12,null,{timeout:7500});
   await page.keyboard.up('w');
   console.log('Walked into shop',await page.evaluate(()=>__game.camp.walker.x));
   const top=await page.evaluate(()=>__game.camp.walker.y);
   await page.keyboard.down('s');
   await page.waitForFunction(()=>__game.camp.walker.x < 11.55,null,{timeout:7500});
   await page.keyboard.up('s');
   await page.waitForTimeout(300);
   const climb=top-await page.evaluate(()=>__game.camp.walker.y);
   console.log('Floor rise (m)',climb);
   if(!original)assert.ok(Math.abs(climb)<.065);
   if(opts.includes('--counters'))for(const u of [-2.392,2.392]){
     await page.evaluate(u=>__game.camp.walker.teleport(15.02,19+u,-Math.PI/2),u);
     await page.waitForTimeout(300);
     await page.evaluate(()=>__game.camp.key('KeyE'));
     const action=await page.evaluate(()=>__game.camp.page);
     if(action==='talk')await click('market');
     assert.equal(await page.evaluate(()=>__game.camp.page),'market');
     console.log('Counter',u,action,'to market');
     await page.evaluate(()=>__game.camp.key('Escape'));
     await page.waitForTimeout(300);
   }
   await page.evaluate(()=>{const c=__game.camp;c.go('market');c.key('KeyE')});
   await page.waitForTimeout(400);
   console.log('Interaction',await page.evaluate(()=>__game.camp.page));
   assert.equal(await page.evaluate(()=>__game.camp.page),'talk');
   await click('market');
   await snap(pass+'-inventory');
   assert.equal(await page.evaluate(()=>__game.camp.page),'market');
   console.log('Inventory',(await page.locator('#wc-panel').innerText()).slice(0,130));
 }
 if(errors.length)throw new Error(errors.join('\n'));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}




