// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'output/mill6';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5575;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'facility-archive',enforce:'pre',load(id){
 if(opts[0]==='before'&&id.endsWith('/warcamp/Windmill.ts'))return readFileSync(out+'/original/Windmill.ts','utf8');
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
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(-63,-18),C=Math.cos(.825),S=Math.sin(.825);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;
 c.position.set(-63+C*x+S*z,b+y,-18+C*z-S*x);c.lookAt(-63+C*u+S*d,b+h,-18+C*d-S*u);c.updateProjectionMatrix();c.updateMatrixWorld();
 const facility=r.scene.getObjectByName('Ironwild windmill').geometry;
 const rotor=r.scene.getObjectByName('Flax sails');
 window.spin=rotor.userData.spinSpeed;rotor.rotation.z=.755;
 facility.userData.detailLevel=2;
 facility.setDrawRange(0,facility.userData.ranges.at(-1));
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries({
 front:[0,6,22,6.21,0,0,43,16],angle:[-13,6,17,6.1,0,0,46,12],street:[0,1.7,11,2.3,2.5,0,41,4],roof:[8,14,-5,9.68,0,0,30,4],door:[.5,1.68,7,1.59,3,0,49,1],hub:[0,8,8,7.886,3.8,0,42,1],sail:[3.9,11.6,10,11.42,3.86,3.8,42,2],window:[8,5.3,1,5.18,0,2.4,31,2],store:[-6,2,5,1.12,.5,-4.3,40,3.3],cart:[6.2,2.2,4.7,.86,1.48,4.52,46,2.3],sunset:[0,6,22,6.21,0,0,43,16],night:[0,6,22,6.21,0,0,43,16]})){
 await page.evaluate(p=>{window.pose=p;window.lens=p[6];window.cut=p[7]},p);
 await page.evaluate(n=>__game.camp.alpine.set(n==='sunset'?18.25:n.startsWith('night')?23:15.3,'clear',true),name);
 await snap(pass+'-'+(opts.includes('--stock')?'stock-':'')+name);

 }
 await hidden.evaluate(el=>el.remove());

 assert.equal(await page.evaluate(()=>window.spin),.264);
 await page.evaluate(()=>restore());
 const angle=()=>page.evaluate(()=>__game.gr.scene.getObjectByName('Flax sails').rotation.z);
 const from=await angle();await page.waitForTimeout(800);const to=await angle();
 console.log('spin',from,to);assert.notEqual(from,to);
 if(errors.length)throw Error(errors.join(' '));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}