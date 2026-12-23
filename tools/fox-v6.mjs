import {createRequire} from 'node:module';const require=createRequire(import.meta.url);const {chromium}=require(require.resolve('playwright-core',{paths:['node_modules/.phase8-tools']}));
import {createServer} from 'vite';
import {mkdirSync,readFileSync} from 'node:fs';
const dir='output/fox/'+process.argv[2];mkdirSync(dir,{recursive:true});
const server=await createServer({configFile:false,cacheDir:'node_modules/.fox-cache',optimizeDeps:{entries:['play.html']},plugins:[{name:'original',enforce:'pre',resolveId(id){if(id==='/fox-three.js')return id},load(id){
if(id.endsWith('.ts?foxbase')&&id.includes('/housing/')){
 const name=id.split('/').pop().split('?')[0];
 return readFileSync('output/fox/v5source/'+name,'utf8').replace(/'\.\/(Inn\w+|FoxCarving)'/g,"'./$1.ts?foxbase'");
}
if(id==='/fox-three.js')return "export * from 'three/webgpu'";
if(dir.includes('v5ref')&&/housing\/(?:Inn\w*|FoxCarving)\.ts$/.test(id))return readFileSync('output/fox/v5source/'+id.split('/').pop(),'utf8');
if(dir.includes('before')&&/housing\/(?:Inn\w*|FoxCarving)\.ts$/.test(id))return readFileSync('output/fox/original/'+id.split('/').pop(),'utf8')
}}],server:{host:'127.0.0.1',hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--disk-cache-size=8388608']});
try{
const mobile=dir.includes('mobile');
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))});p.on('pageerror',e=>console.log(e.message));
await p.addInitScript(()=>{localStorage.setItem('frontline.warcamp.arrival.v1','1');localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',dynRes:false,thirdPerson:true}))});
const trace=process.argv.includes('--trace');
if(trace)await p.addInitScript(()=>{
 const bins={},spikes=[],long=[],gaps=[];
 const gl=WebGL2RenderingContext.prototype;
 for(const [group,list] of Object.entries({
   shader:'createShader compileShader shaderSource linkProgram getShaderParameter getProgramParameter getUniformLocation useProgram',
   texture:'texImage2D texSubImage2D texStorage2D compressedTexImage2D generateMipmap pixelStorei',
   buffer:'bufferData bufferSubData',draw:'drawArrays drawElements drawElementsInstanced drawArraysInstanced',
   sync:'readPixels getError getParameter clientWaitSync flush finish getQueryParameter checkFramebufferStatus'
 })){
   for(const name of list.split(' ')){
     const fn=gl[name];if(!fn)continue;
     gl[name]=function(...args){
       const start=performance.now(),out=fn.apply(this,args),ms=performance.now()-start;
       const key=name==='getProgramParameter'?'program'+args[1]:group;const entry=bins[key]??=[0,0,0];entry[0]++;entry[1]+=ms;entry[2]=Math.max(entry[2],ms);
       if(ms>12)spikes.push([Math.round(start),key,Math.round(ms)]);
       return out;
     }
   }
 }
 new PerformanceObserver(list=>{for(const e of list.getEntries())long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask'});
 let last=performance.now();
 function frame(){const t=performance.now();if(t-last>70)gaps.push([Math.round(last),Math.round(t-last)]);last=t;requestAnimationFrame(frame)}
 requestAnimationFrame(frame);
 window.trace=()=>({time:Math.round(performance.now()),bins,spikes:spikes.slice(-20),gaps:gaps.slice(-16),long:long.slice(-16)});
});
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&'+(process.argv.includes('--prewarm')?'':'nowarm&')+(mobile?'touch':'notouch')+(dir.includes('gl')?'&webgl':''));
await p.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:120000});
await p.evaluate(()=>{const c=__game.camp,w=c.walker;c.close();c.arriving=false;c.tracking='';c.hidden=true;c.alpine.set(16,'clear',true);w.teleport(-61,43,0);w.pitch=.22;w.poseFirst(true)});
await p.waitForTimeout(2000);
const profile=async label=>{if(trace)console.log(label,JSON.stringify(await p.evaluate(()=>window.trace())))};
await profile('arrival');
const shot=async name=>{await p.waitForTimeout(name==='black'||name==='clay'?1700:650);await p.screenshot({path:dir+'/'+name+'.jpg',quality:81});console.log(name)};
const paired=process.argv.includes('--paired');
if(trace)await profile('street');
if(!paired&&!process.argv.includes("--garden")){if(!trace)await shot('street');}
else await p.evaluate(async()=>{
 const {Inn}=await import('/src/warcamp/housing/Inn.ts?foxbase');
 const g=__game,current=g.camp.residence.view.inn;
 const original=new Inn({gr:g.gr,col:{addBox:()=>({}),remove:()=>{}}});
 for(const [id,room] of current.suites)original.finish(id,room.wallColor,room.floorColor);
 const tick=current.tick.bind(current);
 current.tick=(...args)=>{tick(...args);original.tick(...args)};
 original.tick(.1,0,0,21,g.gr.look.night.value);
 window.swap=version=>{current.root.visible=version===6;original.root.visible=version===5};
 window.swap(5);
});
if(paired){
 for(const v of [5,6,5,6]){await p.evaluate(v=>window.swap(v),v);await p.waitForTimeout(3750)}
}else await p.waitForTimeout(5500);
for(const version of process.argv.includes('--draft')||process.argv.includes('--garden')?[]:paired?[5,6,6,5,6,5,5,6,6,5,5,6,5,6,6,5]:[0,0,0]){
 if(paired){
  await p.evaluate(v=>window.swap(v),version);await p.waitForTimeout(750);
 }
 await profile('sample');
 console.log(version,await p.evaluate(async()=>{
 const g=__game,r=g.gr,root=r.scene.children.find(o=>o.name==='The Golden Fox Inn & Residences'&&o.visible);let bytes=0,tris=0;
 root.traverse(o=>{if(o.geometry){const a=o.geometry;for(const v of Object.values(a.attributes))bytes+=v.array.byteLength;bytes+=a.index?.array.byteLength||0;tris+=(a.index||a.attributes.position).count/3}});
 let innDraws=0,innTriangles=0;
 root.traverseVisible(o=>{
   if(!o.isMesh)return;
   const a=o.geometry;
   innDraws++;
   innTriangles+=Math.min((a.index||a.attributes.position).count,a.drawRange.count)/3;
 });
 r.gpuSamples.length=0;const t=[],cpu=[],old=g.frame;g.frame=function(...a){const s=performance.now();old.apply(this,a);cpu.push(performance.now()-s)};
 const calls=[],triangles=[];
 for(let i=0;i<101;i++){t.push(await new Promise(requestAnimationFrame));calls.push(r.frameCalls);triangles.push(r.frameTris)}g.frame=old;
 const stats=a=>{a.sort((x,y)=>x-y);return [.5,.95,.99].map(q=>a[Math.ceil(q*a.length)-1])};
 return {innDraws,innTriangles,gpuCount:r.gpuSamples.length,gpu:r.gpuTiming?stats(r.gpuSamples.slice()):null,backend:r.backend,boot:g.bootMs,bytes,tris,calls:stats(calls),visible:stats(triangles),frame:stats(t.slice(1).map((v,i)=>v-t[i])),cpu:stats(cpu),textures:r.renderer.info.memory.texturesSize}
}));
}
await profile('end');
if(!process.argv.includes('--bench')&&!paired&&!mobile&&!dir.includes('gl')&&!dir.includes('v5ref')){
await p.evaluate(async()=>{
 const g=__game,r=g.gr,c=r.camera,root=r.scene.getObjectByName('The Golden Fox Inn & Residences'),T=await import('/fox-three.js');
 document.querySelectorAll('body *:not(canvas)').forEach(o=>{if(!o.contains(r.renderer.domElement))o.style.visibility='hidden'});const old=r.render.bind(r);window.view=[-1,7.28,25.42,-1,7.28,1];
 r.render=(...a)=>{const [x,y,z,u,v,w]=window.view;c.position.set(x-61,y+4.24,z+22);c.lookAt(u-61,v+4.24,w+22);c.fov=window.view[2]>20?51:47;c.updateProjectionMatrix();c.updateMatrixWorld();if(window.lod)g.camp.residence.view.inn.tick(0,0,0,window.lod,0);
 if(window.study)r.renderer.render(window.study,c);else old(...a)};
 window.mode=m=>{
 const scene=window.study=new T.Scene();scene.background=new T.Color(0xffffff);
 const light=new T.DirectionalLight(0xffffff,2.4);light.position.set(-4,8,5);
 scene.add(root,light,new T.HemisphereLight(0xffffff,0x777777,1.36));
 document.querySelectorAll('body *:not(canvas)').forEach(o=>{if(!o.contains(r.renderer.domElement))o.style.visibility='hidden'});
 const mat=m===1?new T.MeshBasicNodeMaterial({color:0}):new T.MeshStandardNodeMaterial({color:0x999999,roughness:1});
 if(m!==3)root.traverse(o=>{if(o.isMesh)o.material=mat});};
});
for(const [name,...v] of Object.entries({front:[],threshold:[0,1.72,11,0,1.56,-4],stone:[-10,1.28,9,-12,.75,6],bar:[-.4,1.58,.1,-.6,1.47,-5],angle:[10,8.4,23,-1,7,1],side:[28,9,2,0,6,0],rear:[1,8,-28,0,6,0],roof:[5,16,15,3,12,4],joinery:[-4,6,11,-2,6,5],dining:[0,1.7,8,1,1.3,-3],desk:[5,1.6,4,9,1,0],stairs:[-11,1.6,5,-11,2,0],second:[-7,5.2,4,1,5,3],third:[8,8.8,4,0,8.7,3],garden:[-7.58,12.28,.58,-7.66,11.71,-3.41],pergola:[-11.35,12.31,-5.72,-6.75,11.54,-2.47],door201:[-4.25,5.18,5.79,-4.25,5.17,2],door202:[4.75,5.18,5.79,4.75,5.17,2],door301:[-3.5,8.78,5.79,-3.5,8.77,2],door302:[5.5,8.78,5.79,5.5,8.77,2],room201:[-4.25,5.25,1,-4,5,-5],room202:[4,5.25,1,5,5,-5],room301:[-3,8.85,1,-4,8.7,-6],room302:[5,8.85,1,6,8.7,-6],lod21:[],lod32:[],lod52:[],lod72:[],skyline:[10,21,50,0,6,0],sunset:[],night:[],materials:[],black:[],clay:[]})){
if(process.argv.includes("--garden")&&!["garden","pergola"].includes(name))continue;
if(process.argv.includes("--draft")&&!["front","angle","roof","clay","threshold"].includes(name))continue;
if(dir.includes('v5ref')&&!['front','black','clay','materials'].includes(name))continue;
if(!['front','street','threshold','second','roof','joinery','garden','night','sunset','materials','dining'].includes(name))continue;
if(!['door201','door202','door301','door302','front','angle','threshold','stone','roof','joinery','dining','desk','second','third','garden','pergola','sunset','night','materials','black','clay','lod72'].includes(name))continue;
if(process.argv.includes("--pickup")&&!["skyline","sunset","night","black","clay"].includes(name))continue;
await p.evaluate(([n,v])=>{window.lod=n.startsWith('lod')?Number(n.slice(3)):n==='skyline'?52:0;window.view=v.length?v:[-1,7.28,25.42,-1,7.28,1];if(n==='sunset'||n==='night'||n==='black')__game.camp.alpine.set(n==='night'?23:n==='sunset'?18.5:16,'clear',true);if(n==='materials'){__game.camp.alpine.set(16,'clear',true);window.mode(3)}if(n==='black'||n==='clay')window.mode(n==='black'?1:2)},[name,v[0]]);await shot(name);
if(name==='stone'&&dir.includes('v5ref')){
 await p.evaluate(()=>{const g=__game.camp.residence.view.inn.facade.geometry;g.attributes.trimUV.array.fill(0);g.attributes.trimUV.needsUpdate=true});await shot('noTrim')
}
if(name.startsWith('lod'))console.log(name,await p.evaluate(()=>{
const inn=__game.camp.residence.view.inn;let visible=0,casters=0,draws=0;inn.root.traverseVisible(o=>{if(o.isMesh){const g=o.geometry,n=Math.min((g.index||g.attributes.position).count,g.drawRange.count)/3;visible+=n;if(o.castShadow)casters+=n;draws++}});return {visible,casters,draws}
}))}
}
}finally{await browser.close();await server.close()}

