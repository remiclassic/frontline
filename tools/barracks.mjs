// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'docs/warcamp/barracks';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5357;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'barracks-archive',enforce:'pre',load(id){
 const file=id.split('/').pop();
 if(!original||!id.includes('/warcamp/')||!['Settlement.ts','AvenueShops.ts'].includes(file))return;
 let code=readFileSync(id,'utf8');
 // Replay only the archived shop. Keep other districts and the shared kit identical.
 if(file==='Settlement.ts'){
   const old=readFileSync('docs/warcamp/barracks/original/Settlement.ts.txt','utf8');
   const lodge=old.slice(old.indexOf('const bunks=lodge'),old.indexOf('const museum=lodge'));
   code=code.replace("import { buildBarracks } from './Barracks';","")
     .replace('buildBarracks(w,sign);',"const barracks=site('barracks');"+lodge);
 }else code=code.replace("storefront(w,'tavern'", "storefront(w,'barracks',4.562,2.44); storefront(w,'tavern'");
 if(opts.includes('--review')){
  for(const [start,end] of [['const bunks=lodge','const museum=lodge'],["storefront(w,'barracks'",null]]){
    const i=code.indexOf(start);
    if(i<0)continue;
    const j=end?code.indexOf(end,i):code.indexOf(';',i)+1;
    code=code.slice(0,i)+'const captures=[...new Set([-15,-20,-24,-28].flatMap(x=>[3,9,15].map(z=>w.acc(x,z))))].map(a=>[a,a.pos.length]);'+code.slice(i,j)+
     ';if(!w.miniature)((globalThis as any).__oldB??=[]).push(...captures.map(([a,n])=>a.pos.slice(n)));'+code.slice(j);
  }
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
 const [x,y,z,h,d]=pose,c=r.camera,b=g.terrain.heightAt(-17,9);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(-17+z,b+y,9-x);c.lookAt(-17+d,b+h,9);c.updateProjectionMatrix();c.updateMatrixWorld();
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 for(const [name,p] of Object.entries({front:[0,3.25,12,3.54,-2],angle:[-6,5,9,3.42,-3],inside:[0,2.04,-1,1.95,-7],...(!mobile?{side:[-16,7,-5,3.41,-5],rear:[0,7,-21,3.35,-6],forge:[1,2.07,-4,1.97,-8],roof:[-5,11,10,3,-4],street:[-1,2.3,10,3.4,-2],day:[-3,4.1,11,3.47,-2],night:[-3,4.1,11,3.47,-2],nightInside:[0,2.07,-1,2.03,-7],steps:[1.45,1.64,4.39,.65,-.35],hero:[-.65,3.38,11.7,3.72,-3],detail:[-.43,2.38,4.41,3.55,-1.2]}:{})})){
 if(['forge','roof','street','steps'].includes(name))continue;
 if(opts.includes('--bench')&&name!=='front')continue;
 if(opts.includes('--lighting')&&!['hero','night','inside','nightInside','detail','day'].includes(name))continue;
 if(opts.includes('--neutral')&&!['hero','detail'].includes(name))continue;
 if(opts.includes('--forms')&&!['angle','front'].includes(name))continue;
 if(opts.includes('--art')&&name!=='angle')continue;
 await page.evaluate(([p,name])=>{window.pose=p;window.samples=[];window.cut=({side:9.8,rear:10.35,angle:6,day:8.36,night:8.36,hero:8.25,front:8})[name];window.lens=({angle:57,inside:68,forge:59,street:55,day:48,night:48,hero:44,steps:55,detail:68})[name]},[p,name]);
 if(name==='angle'&&opts.includes('--review'))await (await import('./barracks-review.mjs')).review(page,out,pass);

 if(['front','hero','angle'].includes(name))await page.evaluate(()=>__game.camp.alpine.set(15.3,'clear'));
 if(name==='day'||name==='night')await page.evaluate(n=>__game.camp.alpine.set(n==='day'?13:23,'clear'),name);
 await snap(pass+'-'+name);
 if(name==='front'){
 await page.waitForFunction(()=>samples.length>=75,null,{timeout:120000});
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=170,null,{timeout:120000});
 assert.equal(await page.evaluate(()=>!!__game.gr.scene.getObjectByName('Ironwild Barracks')),!original);
 console.log(await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 let sceneBytes=0;
 const seen=new Set();
 r.scene.traverse(o=>{const g=o.geometry;if(g&&!seen.has(g)){seen.add(g);for(const a of [g.index,...Object.values(g.attributes)])sceneBytes+=a?.array?.byteLength??0;}});
 const geom=r.scene.getObjectByName('Ironwild Barracks')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 return {oldPositionFloats:window.__oldB?.map(a=>a.length),sceneBytes,interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Barracks')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 }))
 }
 }

 if(!mobile && !opts.includes('--skip-kit')){
   await hidden.evaluate(el=>el.remove());
   await page.evaluate(()=>{
     restore();
     const c=__game.camp;
     c.alpine.set(14,'clear');
     c.walker.skip();c.go('barracks');
     c.walker.teleport(-10,10,Math.PI/2+.12);
     c.walker.poseFirst(false);c.walker.pitch=.115;
   });
   await snap(pass+'-third');
   await page.evaluate(()=>{const c=__game.camp;c.walker.poseFirst(true);c.walker.teleport(-15.4,9,Math.PI/2)});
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
   if(!original)assert.ok(Math.abs(climb-.315)<.065);
   await page.evaluate(()=>{const c=__game.camp;c.go('barracks');c.key('KeyE')});
   await page.waitForTimeout(400);
   console.log('Interaction',await page.evaluate(()=>__game.camp.page));
   if(await page.evaluate(()=>__game.camp.page==='talk'))await click('barracks');
   await snap(pass+'-roster');
   assert.equal(await page.evaluate(()=>__game.camp.page),'barracks');
   const member=page.locator('button[data-camp^="fit:class-"]:not([aria-current]):visible').first();
   const id=(await member.getAttribute('data-camp')).slice(10);
   await member.click();
   await click('fit:choose');
   assert.equal(await page.evaluate(()=>__game.choice.cls),id);
   console.log('Roster switched',id);
 }
 if(errors.length)throw new Error(errors.join('\n'));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}

