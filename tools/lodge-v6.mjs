// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'output/lark6';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5509;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'lodge-archive',enforce:'pre',load(id){
 if(opts[0]==='before'&&id.endsWith('/warcamp/HuntingLodge.ts'))return readFileSync(out+'/original/HuntingLodge.ts','utf8');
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
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(19,-18);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(19-z,b+y,-18+x);c.lookAt(19-d,b+h,-18+u);c.updateProjectionMatrix();c.updateMatrixWorld();
 // The review camera moves independently of the walker used for scenery culling.
 const lodge=r.scene.getObjectByName('Ironwild Lodge').geometry;
 lodge.setDrawRange(0,lodge.index.count);
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries({
 front:[0,4.13,11,4.08,-2,0,47,8.4],angle:[-5.6,4.13,9,3.92,-2,0,50,8.05],sunset:[0,2,10,3.48,-2,0,48,6],night:[0,2,10,3.48,-2,0,48,6],
 desk:[.43,1.78,-2.06,1.19,-3.82,-2.25,54],gear:[-.34,1.87,-2.3,1.43,-4.1,2.42,56],
 entry:[-.3,1.56,3.4,2.01,-3,0,62],inside:[0,1.61,-1,1.95,-6,0,75],board:[-4.39,1.564,2.8,1.419,-1.36,-4.39,43,3.41],
 nightInside:[0,1.61,-1,1.95,-6,0,75],roof:[-7.68,9.86,3,5.3,-4,0,52,4.97],crest:[-.53,5.9,5.2,5.6,0,0,43,1.6]
 })){
 await page.evaluate(p=>{window.pose=p;window.lens=p[6];window.cut=p[7]},p);
 await page.evaluate(n=>__game.camp.alpine.set(n==='sunset'?18.25:n.startsWith('night')?23:15.3,'clear',true),name);
 await snap(pass+'-'+(opts.includes('--stock')?'stock-':'')+name);

 }
 await hidden.evaluate(el=>el.remove());
 await page.evaluate(()=>{restore();const c=__game.camp;c.alpine.set(14,'clear');c.walker.skip();c.go('lodge')});
   await page.evaluate(()=>{const c=__game.camp;c.walker.poseFirst(true);c.walker.teleport(17.4,-18.81,-Math.PI/2)});
   await snap(pass+'-first');
   await page.keyboard.down('w');
   await page.waitForFunction(()=>__game.camp.walker.x > 23.5,null,{timeout:7500});
   await page.keyboard.up('w');
   console.log('Walked into shop',await page.evaluate(()=>__game.camp.walker.x));
   const top=await page.evaluate(()=>__game.camp.walker.y);
   await page.keyboard.down('s');
   await page.waitForFunction(()=>__game.camp.walker.x < 17.6,null,{timeout:7500});
   await page.keyboard.up('s');
   await page.waitForTimeout(300);
   const climb=top-await page.evaluate(()=>__game.camp.walker.y);
   console.log('Floor rise (m)',climb);
   if(!original)assert.ok(Math.abs(climb)<.065);
   await page.evaluate(()=>{const c=__game.camp;c.go('lodge');c.key('KeyE')});
   await page.waitForTimeout(400);
   console.log('Interaction',await page.evaluate(()=>__game.camp.page));
   if(await page.evaluate(()=>__game.camp.page==='talk'))await click('lodge');
   await snap(pass+'-warden');
   assert.equal(await page.evaluate(()=>__game.camp.page),'lodge');
   console.log((await page.locator('#wc-panel').innerText()).slice(0,180));
 if(errors.length)throw Error(errors.join(' '));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}