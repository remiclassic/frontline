// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'output/mech6';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5517;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'facility-archive',enforce:'pre',load(id){
 if(opts[0]==='before'&&id.endsWith('/warcamp/Foundry.ts'))return readFileSync(out+'/original/Foundry.ts','utf8');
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
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(36.2,-24.5);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(36.2+x,b+y,-24.5+z);c.lookAt(36.2+u,b+h,-24.5+d);c.updateProjectionMatrix();c.updateMatrixWorld();
 // The review camera moves independently of the walker used for scenery culling.
 const facility=r.scene.getObjectByName('Ironwild Foundry').geometry;
 facility.setDrawRange(0,facility.index.count);
 g.camp.foundry.tick(0);
 const rig=g.camp.foundry.gantry;
 if(rig){rig.time=2.4;rig.tick(0,false)}
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries({
 front:[3.3,7.6,22,5.02,0,3.3,46,7],angle:[-9,8,18,4,0,3,41,7],sunset:[3.3,7.6,22,5.02,0,3.3,46,7],night:[3.3,7.6,22,5.02,0,3.3,46,7],
 desk:[-1.3,2,6,1,4,-2.23,48],joint:[-6,6,8,7,3,-3,39],hoist:[1.033,5.646,7.44,5.655,3.57,1.6,62],track:[7,7,12,.45,1,7,58],lamp:[8.83,3.16,8.23,2.72,6.22,9.94,34],
 roof:[-6,13,10,9,0,-.6,32],sign:[0,9,11,8.3,4.8,0,39],street:[2.8,1.7,10,4,0,1,62]
 })){
 await page.evaluate(p=>{window.pose=p;window.lens=p[6];window.cut=p[7]},p);
 await page.evaluate(n=>__game.camp.alpine.set(n==='sunset'?18.25:n.startsWith('night')?23:15.3,'clear',true),name);
 await snap(pass+'-'+(opts.includes('--stock')?'stock-':'')+name);

 }
 await hidden.evaluate(el=>el.remove());

 await page.evaluate(()=>{restore();const c=__game.camp;c.walker.skip();c.close();c.walker.teleport(39,-15,0);c.key('KeyE')});
 await page.waitForTimeout(600);
 const station=await page.evaluate(()=>__game.camp.page);
 console.log('station',station);
 assert.equal(station,'mechs');
 for(const i of [0,1,2,0]){
   await click('lens:'+i);
   console.log('lens',i);
 }
 await page.keyboard.press('Escape');
 await page.waitForTimeout(500);
 console.log('exit',await page.evaluate(()=>[__game.camp.page,__game.camp.walker.visible]));
 if(errors.length)throw Error(errors.join(' '));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}