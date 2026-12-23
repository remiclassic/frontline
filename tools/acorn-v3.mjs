// Run from the project root with Chrome and the optional Playwright Core install.

import {instrument,propSheet} from './acorn-v3-props.mjs';
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'docs/warcamp/acorn/v3';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5357;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'acorn-archive',enforce:'pre',load(id){
 if(opts.includes('--props')&&!original&&id.endsWith('/Acorn.ts'))return instrument(readFileSync(id,'utf8'),id);
 const file=id.split('/').pop();
 if(opts.includes('--v2')&&id.includes('/warcamp/')&&['Acorn.ts','AcornRoof.ts','IronwildTavern.ts','Settlement.ts','AvenueShops.ts','Guide.ts'].includes(file))
   return readFileSync('docs/warcamp/acorn/v3/v2/'+file+'.txt','utf8');
 if(opts.includes('--v1')&&id.includes('/warcamp/')&&['Acorn.ts','IronwildTavern.ts','Settlement.ts','AvenueShops.ts'].includes(file))
   return readFileSync('docs/warcamp/acorn/v2/v1/'+file+'.txt','utf8');
 if(!original||!id.includes('/warcamp/')||!['Settlement.ts','AvenueShops.ts'].includes(file))return;
 let code=readFileSync('docs/warcamp/acorn/original/'+file+'.txt','utf8');
 
 if(opts.includes('--review')){
  const legacy=file==='Settlement.ts';
  const i=code.indexOf(legacy?'const tav=lodge':"storefront(w,'tavern'"),j=legacy?code.indexOf('// Outdoor supper',i):code.indexOf(';',i)+1;
  if(i<0||j<i)throw Error('Archive marker missing');
  code=code.slice(0,i)+'const captures=[...new Set([17,21,25].flatMap(x=>[6,9,12].map(z=>w.acc(x,z))))].map(a=>[a,a.pos.length]);'+code.slice(i,j)+
   ";if(!w.miniature)((globalThis as any).__oldB??=[]).push(...captures.map(([a,n])=>a.pos.slice(n)));"+code.slice(j);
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

 await page.evaluate(v=>window.farTest=v,opts.includes('--far'));
 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(async()=>{
 const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
 const tavern=__game.gr.scene.getObjectByName('Ironwild Acorn')?.geometry;
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(17,9);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(17-z,b+y,9+x);c.lookAt(17-d,b+h,9+u);c.updateProjectionMatrix();c.updateMatrixWorld();
 if(tavern)adjustDetail(tavern,c.position,window.farTest?1:({low:20,medium:30,high:40,ultra:55}[g.settings.data.quality]||30)*Math.max(1,c.projectionMatrix.elements[5]),g.settings.data.quality==='low');
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 for(const [name,p] of Object.entries({front:[0,4.1,12,4.05,-3],angle:[-8,5,8,4.02,-4],inside:[0,1.85,-2.4,1.61,-6],...(!mobile?{side:[-16,6,-5,4,-5],rear:[0,6,-20,4,-5],day:[-3,4,12,4.06,-2],sunset:[-3,4,12,4.06,-2],night:[-3,4,12,4.06,-2],nightInside:[0,1.88,-2,1.67,-6],hero:[-.35,2.48,12.59,4.03,-1],roof:[-6.5,10,6,6.45,-2],timber:[-4.8,2.3,4.7,2.54,-.5,-4.9],sign:[0,4.01,6.4,4.09,0],entry:[-.24,1.59,7.4,1.8,-3],emblem:[.27,5.9,5.15,5.81,0],bar:[0,1.68,-2.91,1.53,-7,-1.32],right:[.98,1.73,-1.59,1,-4.11,-2.64],left:[.48,1.62,-3.54,1.24,-6.86,3.18]}:{})})){
 if(opts.includes('--pass')&&!['hero','emblem','entry','inside'].includes(name))continue;
 if(opts.includes('--far')&&name!=='hero')continue;
 if(opts.includes('--hero')&&name!=='hero')continue;
 if(opts.includes('--elevations')&&!['side','rear','nightInside','night'].includes(name))continue;

 if(opts.includes('--bench')&&name!=='front')continue;
 if(opts.includes('--lighting')&&!['hero','night','inside','nightInside','detail','day'].includes(name))continue;
 if(opts.includes('--neutral')&&!['hero','detail'].includes(name))continue;
 if(opts.includes('--forms')&&!['angle','front'].includes(name))continue;
 if(opts.includes('--art')&&!['angle','hero','right','left','inside','emblem','bar'].includes(name))continue;
 await page.evaluate(([p,name])=>{window.pose=p;window.samples=[];window.cut=({side:9.8,rear:10.35,angle:6.1,sunset:8,day:8.36,night:8.36,hero:5.83,front:8})[name];window.lens=({angle:57,side:53,rear:52,nightInside:68,inside:68,forge:59,street:55,day:48,night:48,hero:43,roof:50,timber:52,sign:36,entry:57,emblem:41,bar:57,right:62,left:62,steps:55,detail:68})[name]},[p,name]);
 if(name==='angle'&&opts.includes('--props'))await propSheet(page,out,pass);
 if(name==='angle'&&opts.includes('--review'))await (await import('./acorn-v2-review.mjs')).review(page,out,pass);

 if(['front','angle'].includes(name))await page.evaluate(()=>__game.camp.alpine.set(15.3,'clear'));
 if(name==='sunset')await page.evaluate(()=>__game.camp.alpine.set(18,'clear'));
 if(['day','night','hero','emblem','entry','timber','sign'].includes(name))await page.evaluate(n=>__game.camp.alpine.set(n==='day'?13:23,'clear'),name);
 await snap(pass+'-'+name);
 if(name==='front'||(opts.includes('--profile')&&['bar','inside','left','right','angle'].includes(name))){
 console.log('Measure',name);
 await page.waitForFunction(()=>samples.length>=75,null,{timeout:120000});
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=170,null,{timeout:120000});
 assert.equal(await page.evaluate(()=>!!__game.gr.scene.getObjectByName('Ironwild Acorn')),!original);
 console.log(await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 let sceneBytes=0;
 const seen=new Set();
 r.scene.traverse(o=>{const g=o.geometry;if(g&&!seen.has(g)){seen.add(g);for(const a of [g.index,...Object.values(g.attributes)])sceneBytes+=a?.array?.byteLength??0;}});
 const geom=r.scene.getObjectByName('Ironwild Acorn')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {active:geom?.drawRange.count,oldPositionFloats:window.__oldB?.map(a=>a.length),sceneBytes,interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Acorn')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 }))
 if(name==='front'&&opts.includes('--profile')){
   await page.evaluate(()=>{window.lights=[];__game.gr.scene.traverse(o=>{if(o.isLight&&o.castShadow){lights.push(o);o.castShadow=false}});window.samples=[]});
   await page.waitForFunction(()=>samples.length>=125,null,{timeout:120000});
   console.log('No shadow',await page.evaluate(()=>{
    const r=__game.gr,gpu=samples.slice(45).map(x=>x[2]).sort((a,b)=>a-b);
    for(const light of lights)light.castShadow=true;
    return [lights.length,r.frameCalls,r.frameTris,gpu[gpu.length>>1]];
   }));
   await page.evaluate(()=>{window.lights=[];__game.gr.scene.traverse(o=>{if(o.isLight&&o.visible){lights.push(o);o.visible=false}});window.samples=[]});
   await page.waitForFunction(()=>samples.length>=125,null,{timeout:120000});
   console.log('No lights',await page.evaluate(()=>{
    const r=__game.gr,gpu=samples.slice(45).map(x=>x[2]).sort((a,b)=>a-b);
    for(const light of lights)light.visible=true;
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
     c.walker.skip();c.go('tavern');
     c.walker.teleport(10,8,-Math.PI/2+.12);
     c.walker.poseFirst(false);c.walker.pitch=.115;
   });
   await snap(pass+'-third');
   await page.evaluate(()=>{const c=__game.camp;c.walker.poseFirst(true);c.walker.teleport(15.4,9,-Math.PI/2)});
   await snap(pass+'-first');
   await page.keyboard.down('w');
   await page.waitForFunction(()=>__game.camp.walker.x > 22.55,null,{timeout:7500});
   await page.keyboard.up('w');
   console.log('Walked into shop',await page.evaluate(()=>__game.camp.walker.x));
   await snap(pass+'-walkin');
   const top=await page.evaluate(()=>__game.camp.walker.y);
   await page.keyboard.down('s');
   await page.waitForFunction(()=>__game.camp.walker.x < 15.55,null,{timeout:7500});
   await page.keyboard.up('s');
   await page.waitForTimeout(300);
   const climb=top-await page.evaluate(()=>__game.camp.walker.y);
   console.log('Floor rise (m)',climb);
   if(!original)assert.ok(Math.abs(climb)<.065);
   await page.evaluate(()=>{const c=__game.camp;c.go('tavern');c.key('KeyE')});
   await page.waitForTimeout(400);
   console.log('Interaction',await page.evaluate(()=>__game.camp.page));
   assert.equal(await page.evaluate(()=>__game.camp.page),'tavern');
   await snap(pass+'-interaction');
   console.log('Tavern',(await page.locator('#wc-panel').innerText()).slice(0,220));
   const cast=await page.evaluate(()=>['Oak','Pip','Nell','Tess'].filter(name=>
      __game.camp.offDuty.room.scene.getObjectByName(name)));
   console.log('On stage',cast);
   assert.ok(cast.includes('Oak'));
   await click('pub:bar');
   await button('pub:beer').waitFor();
   await snap(pass+'-service');
   await click('back');
   await click('pub:piano');
   await button('pub:request').waitFor();
   console.log('Bar and piano available');
 }
 if(errors.length)throw new Error(errors.join('\n'));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}




