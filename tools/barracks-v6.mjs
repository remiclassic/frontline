// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'output/barracks6';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5493;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'barracks-archive',enforce:'pre',load(id){
 if(opts[0]==='before'&&id.endsWith('/warcamp/Barracks.ts'))return readFileSync(out+'/original/Barracks.ts','utf8');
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
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(-17,9);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(-17+z,b+y,9-x);c.lookAt(-17+d,b+h,9-u);c.updateProjectionMatrix();c.updateMatrixWorld();
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries({
 front:[0,3.25,12,3.54,-2,0,43,8],angle:[-6,5,9,3.42,-3,0,57,6],sunset:[-3,4.1,11,3.47,-2,0,48,8.36],night:[-3,4.1,11,3.47,-2,0,48,8.36],
 bunks:[.21,1.72,-2.05,1.5,-3.64,3.47,57],desk:[0,1.88,-5.65,1.81,-8.64,0,63],
 entry:[0,2.32,5,2.43,-1,0,56],inside:[0,2.04,-1,1.95,-7,0,68],loft:[-2,5.6,5,5.37,-.4,0,42],
 nightInside:[0,2.04,-1,1.95,-7,0,68],roof:[-5,10,7,4.92,-3,0,49],sign:[-.43,3.9,5.1,4,-.25,0,42]
 })){
 await page.evaluate(p=>{window.pose=p;window.lens=p[6];window.cut=p[7]},p);
 await page.evaluate(n=>__game.camp.alpine.set(n==='sunset'?18.25:n.startsWith('night')?23:15.3,'clear',true),name);
 await snap(pass+'-'+(opts.includes('--stock')?'stock-':'')+name);

 }
 await hidden.evaluate(el=>el.remove());
 await page.evaluate(()=>{restore();const c=__game.camp;c.alpine.set(14,'clear');c.walker.skip();c.go('barracks')});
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
   console.log((await page.locator('#wc-panel').innerText()).slice(0,180));
 if(errors.length)throw Error(errors.join(' '));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}