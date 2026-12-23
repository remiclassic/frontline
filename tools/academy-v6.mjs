// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'output/academy6';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5559;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'facility-archive',enforce:'pre',load(id){
 if(opts[0]==='before'&&id.endsWith('/warcamp/Academy.ts'))return readFileSync(out+'/original/Academy.ts','utf8');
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
 const g=__game,r=g.gr,draw=r.render.bind(r);g.camp.walker.skip();g.camp.walker.teleport(-42,-1,0);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,u,h,d]=pose,c=r.camera,b=4;
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(x-42,b+y,z);c.lookAt(u-42,b+h,d);c.updateProjectionMatrix();c.updateMatrixWorld();
 // The review camera moves independently of the walker used for scenery culling.
 const facility=r.scene.getObjectByName('Ironwild Academy').geometry;
 facility.setDrawRange(0,facility.userData.ranges.at(-1));
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries({
front:[0,2.3,4.7,0,3.8,-8,44],angle:[-8,4,3,0,3,-8,49],crest:[0,5.6,-1.7,0,5.62,-8,42],sunset:[0,2.3,4.7,0,3.8,-8,44],night:[0,2.3,4.7,0,3.8,-8,44],range:[0,2,-12,0,2.4,-25,50],court:[-3,3,-10,-9,1,-16,52],course:[-6,3,-19,-10,1,-26,55],detail:[2,2,-4,5,2,-8,49],stone:[1.4,1.54,-4.6,4.77,1.96,-7.5,46],timber:[2.4,3.61,-4,4.43,4.61,-7.73,43],gallery:[0,5,-23,0,4.7,-31.64,60],reverse:[-.5,2.6,-15,0,3,-7,61]})){
 await page.evaluate(p=>{window.pose=p;window.lens=p[6];window.cut=p[7]},p);
 await page.evaluate(n=>__game.camp.alpine.set(n==='sunset'?18.25:n.startsWith('night')?23:15.3,'clear',true),name);
 await snap(pass+'-'+(opts.includes('--stock')?'stock-':'')+name);

 }
 await page.evaluate(()=>restore());
   await page.evaluate(()=>{window.view=null;const w=__game.camp.walker;w.teleport(-48.69,-28.78,0);w.poseFirst(true)})
   await page.waitForTimeout(300)
   await page.keyboard.press('e')
   await page.waitForTimeout(420)
   const height=await page.evaluate(()=>__game.camp.walker.y)
   if(Math.abs(height-8.92)>.12)throw Error('Deck height '+height)
   await page.evaluate(()=>__game.camp.walker.pitch=-.33)
   await page.waitForTimeout(380)
   await page.screenshot({path:out+'/'+pass+'-deck.jpg',quality:95})
   const cut=await page.evaluate(()=>__game.terrain.heightAt(-52.5,-22.5))
   if(Math.abs(cut-2.92)>.05)throw Error('Trench height '+cut)
   await page.keyboard.press('e')
   await page.waitForTimeout(330)
   if(await page.evaluate(()=>__game.camp.walker.y>4.3))throw Error('Cannot descend')
   console.log('Tower OK',height)
   await hidden.evaluate(e=>e.remove())
   await page.evaluate(()=>{window.view=null;__game.camp.walker.teleport(-52,-12,0)})
   for(const [label,x,z] of [['sabre',-52,-12],['rifle',-51.6,-20.2]]){
     await page.evaluate(([x,z])=>{const w=__game.camp.walker;w.teleport(x,z,0);w.pitch=-.04},[x,z])
     await page.waitForTimeout(280)
     await page.keyboard.press('e')
     await page.waitForTimeout(450)
     const state=await page.evaluate(()=>[__game.camp.practice.drills?.mode,__game.camp.walker.item])
     if(state.some(v=>v!==label))throw Error('Drill failed '+label+' '+state)
     console.log('exercise',label,state)
     await page.keyboard.press('e')
     await page.screenshot({path:out+'/'+pass+'-'+label+'.jpg',quality:95})
     await page.keyboard.press('Escape')
   }
 if(errors.length)throw Error(errors.join(' '));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}