// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'output/yard6';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5561;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'facility-archive',enforce:'pre',load(id){
 if(opts[0]==='before'&&id.endsWith('/warcamp/EngineersYard.ts'))return readFileSync(out+'/original/EngineersYard.ts','utf8');
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.iron-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
if(!production)await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--disk-cache-size=2097152']});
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
  
  await page.screenshot({path:out+'/'+name+'.jpg',quality:84,timeout:120000});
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
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(14,-21);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(14+x,b+y,-21+z);c.lookAt(14+u,b+h,-21+d);c.updateProjectionMatrix();c.updateMatrixWorld();
 // The review camera moves independently of the walker used for scenery culling.
 const facility=r.scene.getObjectByName('Ironwild Engineers Yard').geometry;
 facility.setDrawRange(0,facility.userData.ranges.at(-1));
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries({
 front:[0,2.35,11,3.15,-2,0,38,7],angle:[-6.46,3.11,10.2,3.19,-3,0,39,8.81],sunset:[0,2.35,11,3.15,-2,0,38,7],night:[0,2.35,11,3.15,-2,0,38,7],
 inside:[0,1.55,-1.6,1.68,-6,0,73],machine:[1.08,1.87,-4.9,1.85,-7,2.16,54],street:[-3,1.64,6,2.6,-2,0,54,2.4],roof:[-3.8,8.91,6,3.65,-4.5,0,47,7.5],
 desk:[-1,2.45,-4.75,1.55,-7,-2.22,52],tools:[-.3,1.68,-3.7,1.4,-4.45,-2.2,58],hoist:[0,1.78,-2,2.81,-5,.6,51],board:[-3.1,1.56,2.5,1.1,-.25,-3.489,42]})){
 await page.evaluate(p=>{window.pose=p;window.lens=p[6];window.cut=p[7]},p);
 await page.evaluate(n=>__game.camp.alpine.set(n==='sunset'?18.25:n.startsWith('night')?23:15.3,'clear',true),name);
 await snap(pass+'-'+(opts.includes('--stock')?'stock-':'')+name);

 }
 await hidden.evaluate(el=>el.remove());

 await page.evaluate(()=>{restore();const c=__game.camp;c.walker.skip();c.close();c.walker.teleport(15.45,-22.65,0);c.key('KeyE')});
 await page.waitForTimeout(600);
 console.log('station',await page.evaluate(()=>__game.camp.page));
 if(await page.evaluate(()=>__game.camp.page==='talk'))await click('workshop');
 await page.waitForTimeout(450);
 console.log('menu',await page.evaluate(()=>__game.camp.page),(await page.locator('#wc-panel').innerText()).slice(0,160));
 assert.equal(await page.evaluate(()=>__game.camp.page),'workshop');
 if(await button('locker:forge').count()){await click('locker:forge');await page.waitForTimeout(500);console.log('forge',await page.evaluate(()=>__game.camp.page))}
 if(errors.length)throw Error(errors.join(' '));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}