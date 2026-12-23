import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./node_modules/.phase8-tools','./tmp/iwdeps','./tmp/gallery-deps']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const out='docs/ironwild/v6/validation/';
fs.mkdirSync(out,{recursive:true});
try{
 const reverse=process.argv.includes('--reverse');
 for(const api of reverse?['webgl']:['webgpu','webgl'])for(const mobile of reverse?[true]:[false,true]){
 const name=api+(mobile?'-touch':'-desktop')+(reverse?'-reverse':'');
 const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,viewport:mobile?{width:390,height:844}:{width:1280,height:900}});
 const errors=[];page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});page.on('pageerror',e=>console.log(e.message));
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await page.routeWebSocket('**/*',()=>{});
 await page.route('**/src/dev/IronwildDuelLab.js*',async route=>{
 const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.v9Probe={renderer,inputs};'});
 });
 await page.goto('http://127.0.0.1:5298/ironwild.html?duel&'+api);
 await page.waitForFunction(()=>window.v9Probe,null,{timeout:6500});
 const env=await page.evaluate(()=>{
 const {renderer,inputs}=v9Probe;
 const d=duelStudy.duel,step=d.step.bind(d);
 window.stats={strikes:[],player:{},enemy:{},cues:{},inputs:{},times:[],maxGrip:0};
 d.step=(dt,input)=>{
 const phase=d.player.phase;const events=step(dt,input);if(d.player.phase==='windup'&&phase!=='windup')stats.strikes.push([d.player.strike,d.player.side]);
 for(const who of ['player','enemy'])stats[who][d[who].phase]=(stats[who][d[who].phase]||0)+1;
 for(const [k,x] of Object.entries(input||{}))if(x)stats.inputs[k]=(stats.inputs[k]||0)+1;
 for(const cue of d.cues)stats.cues[cue.kind]=(stats.cues[cue.kind]||0)+1;
 const r=d.rival;
 if(d.enemy.hp&&!d.enemy.execution)for(let j=0;j<2;j++){
 const palm=r.paws[j].mesh.getWorldPosition(r.root.position.clone()),socket=r.weapon.localToWorld(palm.clone().set(0,j?0:-.144,0));
 stats.maxGrip=Math.max(stats.maxGrip,palm.distanceTo(socket));
 }
 return events;
 };
 const sample=t=>{if(duelStudy.playing)stats.times.push(t);requestAnimationFrame(sample)};requestAnimationFrame(sample);
 return {inputs,backend:renderer.backend.isWebGPUBackend?'WebGPU':renderer.backend.gl.getParameter(renderer.backend.gl.VERSION),width:innerWidth,scrollWidth:document.body.scrollWidth,devicePixelRatio,adapter:renderer.backend.device?.adapterInfo?.description};
 });
 await page.uncheck('#sound');
 if(mobile)await page.tap('#start');else await page.click('#start');
 await page.waitForFunction(()=>duelStudy.duel.match.phase==='fight');
 const cdp=mobile?await page.context().newCDPSession(page):null;
 async function hold(key,ms){
 const i=Object.keys(env.inputs).indexOf(key);
 if(i<0)return;
 if(!mobile)await page.keyboard.down(key);
 else{
 const btn=page.locator('#buttons button').nth(i);
 await btn.scrollIntoViewIfNeeded();
 const b=await btn.boundingBox();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
 }
 await page.waitForTimeout(ms);
 if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 else await page.keyboard.up(key);
 }
 if(reverse)await hold('KeyU',380);
 else for(const [key,ms] of [['KeyO',75],['KeyQ',100],['KeyW',320],['KeyI',840],['KeyU',810],['KeyJ',860],['KeyK',520],['KeyF',180],['Space',180],['KeyD',350],['KeyB',130],['KeyJ',420]])await hold(key,ms);
 await page.locator('#stage').screenshot({path:out+name+'.jpg',quality:90});
 await page.click('#pause');
 const data=await page.evaluate(()=>{
 const {times,...rest}=stats;
 const ms=times.slice(1).map((x,i)=>x-times[i]).sort((a,b)=>a-b);
 return {...rest,frames:times.length,p50:ms[Math.floor(ms.length*.5)],p95:ms[Math.floor(ms.length*.95)],elapsed:duelStudy.duel.elapsed,playing:duelStudy.playing};
 });
 const result={env,data,errors};console.log(name,JSON.stringify(result));
 fs.writeFileSync(out+name+'.json',JSON.stringify(result,null,2));
 await page.close();
 if(errors.length||data.maxGrip>.01||data.playing||env.scrollWidth>env.width||!env.backend.startsWith(api==='webgpu'?'WebGPU':'WebGL 2'))throw Error('Live validation failed '+name);
 if(reverse&&!data.strikes.some(([s,side])=>s==='slash'&&side===-1))throw Error('Reverse not seen');
 }
}finally{await browser.close()}




