// Run from the project root with Chrome and the optional Playwright Core install.
import {instrument,propSheet} from './ironwild-props.mjs';
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'docs/warcamp/ironwild';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5357;
// Use the preserved procedural source in memory, leaving the workspace untouched.
let fallback=false;
const previous={name:'ironwild-v1',enforce:'pre',transform(code,id){
  if(opts.includes('--neutral')&&id.endsWith('/IronwildArchitecture.ts'))return code.replace('  return m;',`
    m.colorNode=vec3(0);m.metalnessNode=0;
    m.emissiveNode=vertexColor().rgb.mul(painted).mul(normalWorld.y.mul(.22).add(.79));
    return m;`).replace('vec3, normalWorld','vertexColor, vec3, normalWorld');
  if(opts.includes('--props'))return instrument(code,id)},load(id){
  if(opts.includes('--v6')&&/\/warcamp\/(Ironwild(Kit|Architecture)?|BenchArt|Heroic)\.ts$/.test(id))return readFileSync('docs/warcamp/ironwild/v6-source/'+id.split('/').pop()+'.txt','utf8');
  if(opts.includes('--v5')&&/\/warcamp\/(Ironwild(Kit|Architecture)?|BenchArt|Heroic)\.ts$/.test(id))return readFileSync('docs/warcamp/ironwild/v5-source/'+id.split('/').pop()+'.txt','utf8');
  if(opts.includes('--v4')&&/\/warcamp\/(Ironwild(Kit|Architecture)?|BenchArt)\.ts$/.test(id))return readFileSync('docs/warcamp/ironwild/v4-source/'+id.split('/').pop()+'.txt','utf8');
  if(fallback&&id.endsWith('/warcamp/Ironwild.ts'))return readFileSync('docs/warcamp/ironwild/Ironwild-v1.ts.txt','utf8');
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.iron-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
if(!production)await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
const compare=opts.includes('--compare');
if(compare && production)throw Error('Comparison requires the Vite source server');
for(const label of compare?['v1','v3']:[opts[0]]){
 fallback=compare?label==='v1':opts.includes('--v1');
 if(compare)for(const m of server.moduleGraph.idToModuleMap.values()){
   if(m.id?.endsWith('/warcamp/Ironwild.ts'))server.moduleGraph.invalidateModule(m);
 }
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

 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(()=>{
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d]=pose,c=r.camera,b=g.terrain.heightAt(-17,-8);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(-17+z,b+y,-8-x);c.lookAt(-17+d,b+h,-8);c.updateProjectionMatrix();c.updateMatrixWorld();
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 for(const [name,p] of Object.entries({front:[0,4,12,3,-2],angle:[-6,5,9,3.42,-3],inside:[0,2.04,-1,1.95,-7],...(!mobile?{side:[-16,7,-5,3.41,-5],rear:[0,7,-21,3.35,-6],forge:[1,2.07,-4,1.97,-8],roof:[-5,11,10,3,-4],street:[-1,2.3,10,3.4,-2],day:[-3,4.1,11,3.47,-2],night:[-3,4.1,11,3.47,-2],nightInside:[0,2.07,-1,2.03,-7],steps:[1.45,1.64,4.39,.65,-.35],hero:[-1.95,3.95,11.67,4.02,-3],detail:[-.43,2.38,4.41,3.55,-1.2]}:{})})){
 if(opts.includes('--bench')&&name!=='front')continue;
 if(opts.includes('--lighting')&&!['hero','night','inside','nightInside','detail','day'].includes(name))continue;
 if(opts.includes('--neutral')&&!['hero','detail'].includes(name))continue;
 if(opts.includes('--art')&&name!=='angle')continue;
 await page.evaluate(([p,name])=>{window.pose=p;window.samples=[];window.cut=({side:7.9,rear:10.35,angle:4,day:3.4,night:3.4,hero:9.32})[name];window.lens=({angle:57,inside:68,forge:59,street:55,day:48,night:48,hero:53,steps:55,detail:68})[name]},[p,name]);
 if(name==='angle'&&opts.includes('--review'))await (await import('./ironwild-review.mjs')).review(page,out,pass);
 if(name==='angle'&&opts.includes('--props'))await propSheet(page,out,pass);
 if(name==='hero'||name==='angle')await page.evaluate(()=>__game.camp.alpine.set(15.3,'clear'));
 if(name==='day'||name==='night')await page.evaluate(n=>__game.camp.alpine.set(n==='day'?13:23,'clear'),name);
 await snap(pass+'-'+name);
 if(name==='front'){
 await page.waitForFunction(()=>samples.length>=75);
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=170);
 assert.equal(await page.evaluate(()=>!!__game.gr.scene.getObjectByName('Ironwild Architecture')),!fallback);
 console.log(await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 const geom=r.scene.getObjectByName('Ironwild Architecture')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Architecture')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 }))
 }
 }

 if(!mobile && !opts.includes('--skip-kit')&&!fallback){
   await hidden.evaluate(el=>el.remove());
   await page.evaluate(()=>{
     restore();
     const c=__game.camp;
     c.alpine.set(14,'clear');
     c.walker.skip();c.go('armory');
     c.walker.teleport(-11,-6,Math.PI/2+.12);
     c.walker.poseFirst(false);c.walker.pitch=.115;
   });
   await snap(pass+'-third');
   await page.evaluate(()=>{const c=__game.camp;c.walker.poseFirst(true);c.walker.teleport(-15.4,-8,Math.PI/2)});
   await snap(pass+'-first');
   await page.keyboard.down('w');
   await page.waitForFunction(()=>__game.camp.walker.x < -21.8,null,{timeout:7500});
   await page.keyboard.up('w');
   console.log('Walked into shop',await page.evaluate(()=>__game.camp.walker.x));
   const top=await page.evaluate(()=>__game.camp.walker.y);
   await page.keyboard.down('s');
   await page.waitForFunction(()=>__game.camp.walker.x > -15.55,null,{timeout:7500});
   await page.keyboard.up('s');
   await page.waitForTimeout(300);
   const climb=top-await page.evaluate(()=>__game.camp.walker.y);
   console.log('Floor rise (m)',climb);
   assert.ok(Math.abs(climb-.42)<.06);
   await page.evaluate(()=>{const c=__game.camp;c.go('armory');c.key('KeyE')});
   await page.waitForTimeout(400);
   console.log('Interaction',await page.evaluate(()=>__game.camp.page));
   if(await page.evaluate(()=>__game.camp.page==='talk'))await click('armory');
   await snap(pass+'-equipment');
   assert.equal(await page.evaluate(()=>__game.camp.page),'armory');
   console.log('Fitting',await page.locator('#wc-panel').innerText({timeout:4000}).then(t=>t.slice(0,130)));
   await click('fit:kits');
   const other=page.locator('button[data-camp^="fit:kit-"][aria-pressed=false]').first();
   const kit=await other.getAttribute('data-camp');
   await other.click();
   await click('fit:equip');
   assert.match(await button(kit).innerText(),/Equipped/);
   console.log('Equipped',kit);
 }
 if(errors.length)throw new Error(errors.join('\n'));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}

