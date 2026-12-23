// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const out=process.env.WARCAMP_CAPTURES||'output/needle6';
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5391;
// Use the preserved procedural source in memory, leaving the workspace untouched.

const original=opts.includes('--original');
const previous={name:'tailor-archive',enforce:'pre',load(id){
 if(opts[0]==='before'&&id.endsWith('/warcamp/BenchArt.ts'))return readFileSync(out+'/original/BenchArt.ts','utf8');
 if(opts[0]==='before'&&id.endsWith('/warcamp/Tailor.ts'))return readFileSync(out+'/original/Tailor.ts','utf8');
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
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(-13,19);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(-13+z,b+y,19-x);c.lookAt(-13+d,b+h,19-u);c.updateProjectionMatrix();c.updateMatrixWorld();
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));

 for(const [name,p] of Object.entries({
 front:[0,4.1,12,4.45,-3,0,43,8],angle:[-8,5,8,4.34,-4,0,57,7.3],sunset:[-3,4,12,4.4,-2,0,48,8],night:[-3,4,12,4.4,-2,0,48,8],
 sewing:[2.98,1.64,1.91,1.21,-1.19,3.38,48],cloth:[-2.8,1.54,1.85,1.41,-2.33,-3.16,47],
 entry:[0,2.6,5,2.24,-2,0,55],inside:[0,1.85,-2.4,1.61,-6,0,68],bay:[-4.9,5.6,2.8,5.58,-2.6,-2.1,39],
 nightInside:[0,1.85,-2.4,1.61,-6,0,68],roof:[3,9,6,6.8,-3,0,43],sign:[0,4.4,5,3.86,-1,0,40]
 })){
 await page.evaluate(p=>{window.pose=p;window.lens=p[6];window.cut=p[7]},p);
 await page.evaluate(n=>__game.camp.alpine.set(n==='sunset'?18.25:n.startsWith('night')?23:15.3,'clear',true),name);
 await snap(pass+'-'+(opts.includes('--stock')?'stock-':'')+name);

 }
 await hidden.evaluate(el=>el.remove());
 await page.evaluate(()=>{restore();const c=__game.camp;c.alpine.set(14,'clear');c.walker.skip();c.go('tailor');c.walker.teleport(-12.26,15.62,Math.PI/2)});
 await page.waitForTimeout(600);
 console.log(await page.evaluate(()=>{const c=__game.camp;c.key('KeyE');return [c.page,__game.gr.scene.getObjectByName('Sewing table').children.map(m=>m.material?.name)]}));
 await page.waitForTimeout(400);
 console.log((await page.locator('#wc-panel').innerText()).slice(0,180));
 assert.equal(await page.evaluate(()=>__game.camp.page),'bench');
 assert.match(await page.locator('#wc-panel').innerText(),/Needle|Sewing/i);
 if(errors.length)throw Error(errors.join(' '));
}finally{await page.close()}
}
}
}finally{await browser.close();await server.close()}