import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const tag=process.argv[2]||'after',base='http://localhost:'+(tag==='before'?5193:Number(process.env.FL_PORT||5173))+'/';
const out='docs/phase10b/'+tag+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:false,args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.on('pageerror',e=>console.log(e.message.slice(0,140)));
await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1',JSON.stringify({minutes:3,seed:93})));

const rows=[];
const isolate=process.argv.includes('--isolate');
await page.addInitScript(()=>{localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium'}));localStorage.setItem('frontline.battle.v1',JSON.stringify({seed:93}))});
for(const api of isolate?['gpu']:['gpu','webgl']){
 await page.goto(base+'review.html?scene=play&size=50&quality=medium&gpu&clean&nowarm&'+api);
 await page.waitForFunction(()=>window.review?.game?.match,null,{timeout:75000});
 await page.evaluate(()=>{
   const g=window.review.game,m=g.match;
   m.update=dt=>{m.time+=dt;for(const s of m.soldiers)s.walkPhase+=dt*4};
   for(const s of m.soldiers){if(s.vehicle)m.exitVehicle(s);if(!s.spawnCount)m.spawn(s,'hq');s.state='alive';s.speed=2.5;}
   const y=m.terrain.heightAt(-210,0);
   g.fixedCam={x:-210,y:y+5.5,z:8,yaw:0,pitch:-.25};
   g.gr.forceShadowEvery=1;
 });
 for(const [count,enabled] of isolate?[24,48,96].flatMap(n=>[false,true,true,false,false,true].map(enabled=>[n,enabled])):[[24,true],[48,true],[96,true]]){
   if(isolate)await page.evaluate(enabled=>window.review.game.views.batch.instanceCrowds=enabled,enabled);
   await page.evaluate(n=>{
     const g=window.review.game;
     let i=0;
     for(const s of g.match.soldiers){
       if(s.isPlayer)continue;
       const x=-210+(i%12-5.5)*1.28,z=-4-Math.floor(i/12)*1.65;
       s.pos.set(x,g.fixedCam.y-5.5,z);s.yaw=Math.PI;s.spawnCount=i++<n?1:0;
     }
   },count);
   await page.waitForTimeout(1500);
   const row=await page.evaluate(async count=>{
     const g=window.review.game,gaps=[],work=[],anim=[],calls=[],t0=performance.now(),idx=g.gr.gpuSamples.length;
     let last=0,focus=true;
     await new Promise(resolve=>requestAnimationFrame(function sample(t){
       focus=focus&&document.hasFocus()&&document.visibilityState==='visible';
       if(last)gaps.push(t-last);last=t;
       calls.push(g.gr.frameCalls);work.push(g.frameMs);anim.push(g.animMs);
       if(t-t0<2350)requestAnimationFrame(sample);else resolve();
     }));
     const mean=a=>a.length?a.reduce((x,y)=>x+y)/a.length:null;
     const d=g.views.batch;
     return {...window.review.report(),count,focus,enabled:!!d.instanceCrowds,ms:mean(work),animation:mean(anim),gpuMs:mean(g.gr.gpuSamples.slice(idx)),
      avgCalls:mean(calls),parts:d.shown,total:d.count,groups:d.groups?.size||0,fps:focus?1000/mean(gaps):null,p95:gaps.sort((a,b)=>a-b)[Math.floor(gaps.length*.95)]};
   },count);
   rows.push(row);console.log(row.backend,count,row.enabled,row.calls,row.triangles,row.ms,row.fps);
   writeFileSync(out+(isolate?'isolation.json':'crowd.json'),JSON.stringify(rows,null,2));
   if(!isolate&&count===96)await page.screenshot({path:out+'crowd-'+api+'.jpg',quality:92});
 }
}
}finally{await browser.close()}
