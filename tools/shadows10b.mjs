import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const tag=process.argv[2]||'after',base='http://localhost:'+(tag==='before'?5193:Number(process.env.FL_PORT||5173))+'/';
const out='docs/phase10b/'+tag+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.on('pageerror',e=>console.log(e.message.slice(0,140)));
await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1',JSON.stringify({minutes:3,seed:93})));

const errors=[];
page.on('console',m=>{if(/GPUValidationError|destroyed texture|invalid command|invalid render/i.test(m.text()))errors.push(m.text().slice(0,160))});
page.on('pageerror',e=>errors.push(e.message));
await page.goto(base+'review.html?scene=camp&quality=medium&nowarm&clean');
await page.waitForFunction(()=>window.review?.game?.gr);
for(const quality of Array(3).fill(['medium','high','medium','low','high','medium']).flat()){
 const row=await page.evaluate(async q=>{
   const {game:g,report}=window.review;
   g.settings.data.quality=q;g.gr.applyQuality();g.gr.resize();
   await new Promise(r=>setTimeout(r,1000));
   return [report().backend,report().calls,g.gr.sun.shadow.map?.width,g.gr.sun.castShadow];
 },quality);
 console.log(quality,row);
}
console.log(errors.length,errors.slice(0,2));if(errors.length)process.exitCode=1;
}finally{await browser.close()}
