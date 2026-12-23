import { createRequire } from 'node:module';
import { mkdirSync,writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const gpu=process.argv.includes('--gpu');
const dir=process.argv.includes('--publish')?'docs/viewmodel':'node_modules/viewmodel';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
page.on('console',m=>{
 if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,300));
 if(/GPUValidationError|Invalid CommandBuffer|Post-processing failed|shader error/i.test(m.text()))errors.push(m.text().slice(0,140));
});
await page.routeWebSocket('**/*',()=>{});
const base=process.env.VITE_URL||'http://localhost:5173/';
const save=(name,url)=>writeFileSync(dir+'/'+name+'.webp',Buffer.from(url.split(',')[1],'base64'));
try {
await page.goto(base+'review.html?scene=play&size=6&quality=high&step&frames=2&nowarm&clean'+(gpu?'':'&webgl'));
await page.waitForFunction(()=>window.review&&document.querySelector('canvas+img'),null,{timeout:90000});
const out=await page.evaluate(()=>{
 const {game:g,report}=window.review,{gr,vm,pc,match:m}=g,cam=gr.camera,p=m.player;
 p.cls='rifleman';p.equip();vm.setCharacter('badger');
 Object.assign(pc,{switchT:0,ads:0,lean:0,landDip:0,swayX:0,swayY:0});
 cam.position.set(-268,g.terrain.heightAt(-268,10)+1.62,10);
 cam.rotation.set(-.26,1.57,0,'YXZ');cam.fov=74;cam.updateProjectionMatrix();
 for(let i=0;i<60;i++)vm.update(1/60,pc,m);
 gr.update(.016,.016);
 gr.renderer._nodes?.nodeFrame?.update?.();
 gr.render();
 const shot=gr.canvas.toDataURL('image/webp',.95),high=report();
 const result={};
 const capture=(label)=>{
   gr.renderer._nodes?.nodeFrame?.update?.();gr.render();
   const c=document.createElement('canvas');c.width=32;c.height=24;
   const ctx=c.getContext('2d');ctx.drawImage(gr.canvas,0,0,32,24);
   if(ctx.getImageData(0,0,32,6).data.filter((x,i)=>i%4!==3&&x>15).length<100)throw Error(label+' backdrop missing');
   result[label]=gr.canvas.toDataURL('image/webp',.93);
 };
 if(!gr.postActive.includes('grade'))throw Error('Missing post');
 capture('high');
 p.showBody=true;vm.update(.016,pc,m);capture('third');
 p.showBody=false;pc.ads=1;vm.update(.016,pc,m);capture('ads');
 pc.ads=0;pc.scoped=true;vm.update(.016,pc,m);capture('scope');
 pc.scoped=false;vm.update(.016,pc,m);
 g.settings.data.quality='low';gr.applyQuality();capture('low');
 return {report:high,item:p.slot.def.id,shot,result};
});
console.log(out.report,out.item);
assert.equal(out.report.backend,gpu?'WebGPU':'WebGL 2');
assert.deepEqual(errors,[]);
assert.notEqual(out.result.high,out.result.third);
assert.notEqual(out.result.ads,out.result.scope);
save(process.argv[2]||'after',out.shot);
if(!process.argv.includes('--publish'))for(const [name,data] of Object.entries(out.result))save((gpu?'gpu-':'gl-')+name,data);
} finally {await browser.close()}
