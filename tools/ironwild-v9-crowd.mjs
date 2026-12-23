import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['./node_modules/.phase8-tools','./tmp/iwdeps','./tmp/gallery-deps']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
const errors=[],dir='docs/ironwild/v6/validation/';
fs.mkdirSync(dir,{recursive:true});
try{
const page=await browser.newPage();
page.on('pageerror',e=>{console.log(e.stack.slice(0,400));errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))});

await page.setViewportSize({width:1152,height:940});
const out=dir;
await page.route('**/src/dev/IronwildDuelLab.js*',async route=>{
 const r=await route.fetch();await route.fulfill({response:r,body:(await r.text()).replaceAll('requestAnimationFrame(loop);','')+'\nwindow.bench={Duel,ShieldReplay,renderer,T,canvas};'});
});
for(const api of ['webgpu','webgl']){
await page.goto('http://127.0.0.1:5298/ironwild.html?duel&combo=chain&'+api);
await page.waitForFunction(()=>window.bench);
const results=await page.evaluate(async()=>{
 const {T,Duel,ShieldReplay,renderer,canvas}=bench;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,16/9,.1,100);
 scene.background=new T.Color(0x718993);scene.add(new T.HemisphereLight(0xffefe5,0xe7d1ac,2.8));
 const floor=new T.Mesh(new T.PlaneGeometry(84,84),new T.MeshBasicMaterial({color:0x756953}));floor.rotation.x=-Math.PI/2;scene.add(floor);
 const report={backend:renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2',rows:{}};
 for(const tier of ['full','mixed']){
 const pool=[];
 for(const n of [1,8,32,64,100]){
  while(pool.length<Math.ceil(n/2)){
   const j=pool.length,d=new Duel('kite','trainer',135),rep=new ShieldReplay(['cut','chain','turn','point','riposte'][j%5]);
   for(let i=0;i<92;i++)d.step(1/60);
   for(let i=0;i<48+(j*13)%46;i++)rep.step(d);
   // Test-only distance tiers. Advance full simulation every tick, retain
   // alternating full-rate poses for the nearest 8, then 30 and 15 Hz.
   const every=tier==='full'||j<4?1:j<16?2:4;
   if(every>1){
    const pose=d.pose.bind(d);
    let at=j,total=0;
    d.pose=dt=>{total+=dt;if(++at%every===0){pose(total);total=0}};
    for(const rig of [d.hero,d.rival]){
     const tick=rig.tick.bind(rig);
     rig.tick=(...args)=>{args[3]=true;return tick(...args)};
    }
   }
   const group=new T.Group();group.add(d.hero.root,d.rival.root);scene.add(group);
   pool.push({d,rep,group});
  }
  const cols=Math.ceil(Math.sqrt(pool.length*1.8)),rows=Math.ceil(pool.length/cols);
  pool.forEach(({group,d},i)=>{group.position.set((i%cols-(cols-1)/2)*3,0,((rows-1)*.5-Math.floor(i/cols))*4);d.hero.root.visible=n>1});
  camera.position.set(1,rows*3.7+1,rows*4.1+1);camera.lookAt(0,.7,0);
  const times=[],pose=[];
  for(let i=-4;i<20;i++){
   await new Promise(requestAnimationFrame);
   const start=performance.now();
   for(const {rep,d} of pool)rep.step(d);
   const tick=performance.now();renderer.render(scene,camera);
   if(renderer.backend.isWebGPUBackend)await renderer.backend.device.queue.onSubmittedWorkDone();
   else renderer.backend.gl.finish();
   if(i>=0){times.push(performance.now()-start);pose.push(tick-start)}
  }
  const stats=a=>{a.sort((a,b)=>a-b);return [a[9],a[18]].map(x=>+x.toFixed(2))};
  report.rows[tier+n]={poseAndSim:stats(pose),includingRenderAndDrain:stats(times)};
 }
 for(const {d,group} of pool){scene.remove(group);d.dispose()}
 }
 const shot=canvas.toDataURL('image/jpeg',.9).split(',')[1];

 return {report,shot};
});
if(errors.length||results.report.backend!==(api==='webgpu'?'WebGPU':'WebGL2'))throw Error(errors.join()||'fallback');console.log(results.report);fs.writeFileSync(out+api+'-crowd.json',JSON.stringify(results.report,null,2));fs.writeFileSync(out+api+'-crowd.jpg',Buffer.from(results.shot,'base64'));
}
}finally{await browser.close()}


