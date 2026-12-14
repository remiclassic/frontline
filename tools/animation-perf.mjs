// Live requestAnimationFrame measurements. The renderer and simulation clocks are never stepped.
import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const [tag='after',base='http://127.0.0.1:5173/']=process.argv.slice(2);
// For repeatable warmed measurements, allow the normal compile path, let the
// scene settle before input, then sample a longer stretch of live movement.
const warm=process.argv.includes('--warm');
const preInputDelayMs=warm?6000:0,windowMs=warm?10000:2200;
if(!/^[a-z0-9-]+$/i.test(tag))throw Error('Invalid tag');
const dir='docs/animation/'+tag+'/'; mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-precise-memory-info','--enable-unsafe-webgpu']});
const rows=[];
try{
 const page=await browser.newPage({viewport:{width:960,height:540}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
 await page.addInitScript(()=>{
   localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false}));
   localStorage.setItem('frontline.battle.v1',JSON.stringify({minutes:5,seed:93}));
   window.costs={ik:0,physics:0,sim:0,actors:0,limbs:0};
 });
 // Instrument the same limb solve in both revisions, including earlier local callers.
 await page.route('**/src/render/SoldierRig.ts*',async route=>{
   const response=await route.fetch();
   let body=await response.text();
   const replaced=body.replace('function solveLimb(',`function solveLimb(a,b,c,d,e,f){
     const k=window.costs,t=performance.now(); solveMeasured(a,b,c,d,e,f); k.ik+=performance.now()-t;k.limbs++
   }
   function solveMeasured(`);
   if(replaced===body)throw Error('Check limb probe');
   await route.fulfill({response,body:replaced});
 });
 await page.routeWebSocket('**/*',()=>{});
 const scenes=[...[6,12,20,32,50].map(n=>['battle',n,'map=valley&friends']),['siege',20,'map=oakheart&siege&castle'],
   ['interior',12,'map=frostwatch&siege&gallery'],['fleet',20,'map=valley&ride=sidecar'],
   ['debris',32,'map=sunstone&siege&castle&stress&fires'],['warcamp',0,''],['crowd',50,'map=valley']];
 for(const api of ['gpu','webgl'])for(const [name,size,params] of scenes){
   if(process.env.ANIM_SCENE&&!process.env.ANIM_SCENE.includes(name))continue;
   if(process.env.ANIM_SIZE&&size!==Number(process.env.ANIM_SIZE))continue;
   const camp=name==='warcamp', mark=errors.length;
   const url=camp?'play.html?camp&debug&':'review.html?scene=play&third&size='+size+'&quality=medium&clean&'+params+'&';
   try{
     await page.goto(new URL(url+(warm?'':'nowarm&')+'gpu'+(api==='webgl'?'&webgl':''),base).href,{timeout:90000});
     await page.waitForFunction(camp=>!!(camp?window.__game?.camp:window.review?.game?.match),camp,{timeout:55000});
     if(preInputDelayMs)await page.waitForTimeout(preInputDelayMs);
     const actual=await page.evaluate(({camp,name})=>{
       const g=camp?window.__game:window.review.game,m=g.match;
       function wrap(obj,method,key){
         if(!obj?.[method])return;
         const fn=obj[method];
         obj[method]=function(...args){
           const start=performance.now(),ret=fn.apply(this,args);
           window.costs[key]+=performance.now()-start;return ret;
         };
       }
       if(camp){
         g.camp.walker.skip();
         g.input.keys.add('KeyW');
         wrap(g.camp.residents,'tick','actors');wrap(g.camp.walker.actor,'tick','actors');
         wrap(g.camp.walker,'advance','physics');wrap(g.camp,'tick','sim');
       }else{
         wrap(m,'update','sim');wrap(g.pc,'update','sim');
         wrap(g.views,'update','actors');wrap(g.pc,'integrateFoot','physics');
         wrap(m.ai,'moveFoot','physics');
         if(!m.ai.moveFoot)wrap(m.col,'resolveCircle','physics');
         if(name==='battle')g.input.keys.add('KeyW');
         if(name==='fleet'){
           g.input.keys.add('KeyW');
           // Frame actual ground vehicles together at the motor pool, including
           // the player-driven sidecar. Keep steering and suspension live.
           const v=m.player.vehicle;
           const x=v.pos.x,z=v.pos.z;
           const parked=m.vehicles.filter(q=>q!==v&&q.alive&&q.type!=='boat'&&q.type!=='heli'&&q.type!=='plane').slice(0,10);
           for(let i=0;i<parked.length;i++){
             const a=x+(i%2?1:-1)*(5+5*(Math.floor(i/2)%2)),b=z-6-Math.floor(i/4)*10;
             parked[i].pos.set(a,m.terrain.heightAt(a,b),b);
           }
           g.fixedCam={x,y:v.pos.y+7.5,z:z+12,yaw:0,pitch:-.32};
           window.fleetCount=parked.length+1;
         }
         if(name==='crowd'){
           // A packed live formation. Hold decisions, leave simulation, poses and rendering live.
           const y=m.terrain.heightAt(-210,0);
           g.fixedCam={x:-210,y:y+5.5,z:8,yaw:0,pitch:-.25};
           let i=0;
           for(const s of m.soldiers){
             if(s.vehicle)m.exitVehicle(s);
             if(!s.spawnCount)m.spawn(s,'hq');
             if(s.isPlayer){s.pos.set(-210,y,10);continue;}
             const x=-210+(i%12-5.5)*1.28,z=-4-Math.floor(i/12)*1.65;
             s.pos.set(x,m.terrain.heightAt(x,z),z);s.yaw=Math.PI;
             if(s.ai)s.ai.thinkT=1e6;
             i++;
           }
         }
       }
       return g.gr.backend;
     },{camp,name});
     if((api==='gpu')!==(actual==='WebGPU'))throw Error('Requested '+api+', got '+actual);
     await page.waitForTimeout(1000);
     const row=await page.evaluate(async ({camp,windowMs})=>{
       const g=camp?window.__game:window.review.game,r=g.gr, samples=[],gaps=[];
       const idx=r.gpuSamples.length, simStart=g.match?.time;
       let start,last,visible=true,focus=true,live=true;
       await new Promise(done=>requestAnimationFrame(function tick(t){
         visible=visible&&document.visibilityState==='visible';focus=focus&&document.hasFocus();
         live=live&&g.state===(camp?'menu':'playing');
         if(last!==undefined){
           gaps.push(t-last);
           samples.push({...window.costs,cpu:g.frameMs,calls:r.frameCalls,tris:r.frameTris,shown:g.views?.batch?.shown??0,
             density:g.views?.density??0});
         }else start=t;
         for(const key in window.costs)window.costs[key]=0;
         last=t;
         if(t-start>=windowMs&&gaps.length>=14)done();else requestAnimationFrame(tick);
       }));
       const mean=a=>a.length?+(a.reduce((t,x)=>t+x,0)/a.length).toFixed(4):null;
       const gpu=r.gpuSamples.slice(idx);
       gaps.sort((a,b)=>a-b);
       const stats={};
       for(const key of Object.keys(samples[0]))stats[key]=mean(samples.map(q=>q[key]));
       const frames=gaps.length,elapsed=last-start;
       const good=visible&&focus&&live&&(camp||g.match.time>simStart);
       return {backend:r.backend,adapter:r.gpuName,visible,focus,live,frames,elapsedMs:Math.round(elapsed),rafHz:good?+(frames*1000/elapsed).toFixed(1):null,
         p50:gaps[Math.floor(frames*.5)],p95:gaps[Math.ceil(frames*.95)-1],longestGapMs:gaps.at(-1),...stats,peakCalls:Math.max(...samples.map(s=>s.calls)),
         gpuMs:mean(gpu),gpuSamples:gpu.length,heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576),geometry:r.renderer.info.memory.geometries,
         fleetCount:window.fleetCount,walker:camp?[g.camp.walker.x,g.camp.walker.z]:undefined,
         densityAtPeak:samples.reduce((a,b)=>a.calls>b.calls?a:b).density,
         latePeakCalls:Math.max(...samples.slice(Math.floor(samples.length/2)).map(s=>s.calls))};
     },{camp,windowMs});
     rows.push({name,size,preInputDelayMs,...row,errors:errors.slice(mark)});
     console.log(name,size,row.backend,row.rafHz,row.actors,row.limbs,row.calls);
   }catch(e){
     rows.push({name,size,api,error:e.message.slice(0,180),errors:errors.slice(mark)});
     console.error(name,size,api,e.message.slice(0,160),errors.slice(mark,mark+1));
   }
   writeFileSync(dir+'pacing.json',JSON.stringify({chrome:browser.version(),rows},null,2)+'\n');
 }
}finally{await browser.close()}
