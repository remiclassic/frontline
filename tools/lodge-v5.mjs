// Run from the project root with Chrome and the optional Playwright Core install.

import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const opts=process.argv.slice(2), gl=opts.includes('--webgl'), production=opts.includes('--production');
const archive='docs/warcamp/lodge/v5';
const out=process.env.WARCAMP_CAPTURES||archive;
mkdirSync(out,{recursive:true});
const host='127.0.0.1', port=5417;
const previous={name:'lodge-before',enforce:'pre',load(id){
 if(opts.includes('--swap')){
  const archived=id.match(/(HuntingLodge|LodgeArt|LodgeCuts|LodgeFittings)\.ts\?revision=(3|4)$/);
  if(archived){
   const [,module,v]=archived;
   return readFileSync('docs/warcamp/lodge/v'+(+v+1)+'/before/'+module+'.ts.txt','utf8')
    .replace(/'(\.\/Lodge(?:Art|Cuts|Fittings))'/g,"'$1.ts?revision="+v+"'");
  }
  if(id.endsWith('/warcamp/HuntingLodge.ts')){
   return "import {huntingLodge as vOld} from './HuntingLodge.ts?revision=4';import {huntingLodge as v3} from './HuntingLodge.ts?revision=3';"+readFileSync(id,'utf8').replace('w.world.scenery.add(mesh);',`
    w.world.scenery.add(mesh);
    window.revisions={5:mesh};
    for(const [version,build] of [[4,vOld],[3,v3]]){
      build({col:{addBox(){}},paths:[],world:{smokers:[],scenery:{add(m){window.revisions[version]=m}}}},
        {w:(x,z)=>f.w(x,z),y0:f.y0},()=>{});
    }`);
  }
 }
 if(opts[0].startsWith('baseline')&&/warcamp\/(LodgeArt|LodgeFittings|LodgeCuts|HuntingLodge|Settlement)\.ts$/.test(id))return readFileSync(archive+'/before/'+id.split('/').pop()+'.txt','utf8');
}};
const server=production?await preview({build:{outDir:process.env.WARCAMP_BUILD||'dist'},preview:{host,port}}):await createServer({plugins:[previous],configFile:false,cacheDir:'node_modules/.iron-cache',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host,port}});
if(!production)await server.listen();
const browser=await chromium.launch({channel:'chrome'});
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
  await page.waitForTimeout(450);
  await page.screenshot({path:out+'/'+name+'.jpg',quality:94,timeout:120000});
  console.log(name);
};
try{
  await page.addInitScript(hd=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:navigator.maxTouchPoints?'low':hd?'high':'medium',dynRes:false}));
  },opts.includes('--hd'));
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&gpu&nowarm&legacyFir'+(mobile?'':'&notouch')+''+(gl?'&webgl':''),{timeout:180000});
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0,null,{timeout:180000});
  console.log(await page.evaluate(()=>__game.gr.backend));

 if(opts.includes('--visit')){
  await page.waitForTimeout(1600);
  console.log(await page.evaluate(([x,z])=>{const c=__game.camp;c.walker.skip();c.close();c.walker.x=x;c.walker.z=z;c.key('KeyE');return [c.page,x,z]},opts.includes('--warden')?[20.65,-16.55]:[19.47,-22.39]));
  await snap(pass+'-visit');
  if(opts.includes('--warden'))await click('lodge');
  await click('hunts:contracts');await snap(pass+'-hunts');
  console.log(await page.evaluate(()=>document.body.innerText.slice(-460)));
  continue;
 }
 await page.evaluate(v=>window.farTest=v,opts.includes('--far'));
 const hidden=await page.addStyleTag({content:'#wc-main-key{display:none!important}body *:not(canvas):not(:has(canvas)),body *::after,body *::before{visibility:hidden!important}'});
 console.log(await page.evaluate(async()=>{
 const {adjustDetail}=await import('/src/render/SceneryBatch.ts');
 const live=__game.gr.scene.getObjectByName('Ironwild Lodge');
 let lodge=live?.geometry;
 if(window.revisions){
   const original={geometry:live.geometry,onBeforeShadow:live.onBeforeShadow,onAfterShadow:live.onAfterShadow};
   window.swap=v=>{
     const m=+v===5?original:revisions[v];
     live.geometry=lodge=m.geometry;
     live.onBeforeShadow=m.onBeforeShadow;live.onAfterShadow=m.onAfterShadow;
     window.samples=[];
   };
 }
 const g=__game,r=g.gr,draw=r.render.bind(r);
 window.restore=()=>{r.render=draw;r.camera.near=.06};window.pose=[0,4,12,3,-2];window.samples=[];
 r.render=(...args)=>{
 const [x,y,z,h,d,u=0]=pose,c=r.camera,b=g.terrain.heightAt(19,-18);
 c.clearViewOffset();c.near=window.cut||.1;c.fov=window.lens||42;c.position.set(19-z,b+y,-18+x);c.lookAt(19-d,b+h,-18+u);c.updateProjectionMatrix();c.updateMatrixWorld();
 if(window.forceLevel!=null)lodge.setDrawRange(0,[lodge.userData.skyline,...lodge.userData.ranges][window.forceLevel]);else if(lodge)adjustDetail(lodge,c.position,window.farTest?1:({low:20,medium:30,high:40,ultra:55}[g.settings.data.quality]||30)*Math.max(1,c.projectionMatrix.elements[5]),g.settings.data.quality==='low');
 if(window.isolate){
   const hidden=[];
   r.scene.traverse(o=>{
    if((o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.name!=='Ironwild Lodge'&&!o.name.includes('cedar shop signs')){
      hidden.push([o,o.layers.mask]);o.layers.mask=0;
    }
   });
   const bg=r.scene.background;
   r.scene.background=r.scene.getObjectByName('Ironwild Lodge').material.color.clone().set(0xa9bccc);
   try{draw(...args)}finally{r.scene.background=bg;for(const [o,l] of hidden)o.layers.mask=l}
   return;
 }
 const t=performance.now();draw(...args);if(samples.length<240)samples.push([t,performance.now()-t,r.gpuMs]);
 };
 return {backend:r.backend,boot:g.bootMs,quality:g.settings.data.quality,resolution:[g.canvas.width,g.canvas.height]}
 }));
 if(opts.includes('--mass')){
 const images=await page.evaluate(async()=>{
   const T=await import('/node_modules/three/build/three.module.js');
   const r=new T.WebGLRenderer({antialias:true});
   r.setSize(1152,648);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,16/9,.08,80);
   const base=__game.terrain.heightAt(19,-18);
   camera.position.set(7,base+3,-18);camera.lookAt(21,base+3.78,-18);
   const g=new T.BufferGeometry(),src=__game.gr.scene.getObjectByName('Ironwild Lodge')?.geometry;
   g.setAttribute('position',new T.Float32BufferAttribute(src?src.attributes.position.array:window.rawHall,3));
   if(src)g.setIndex(new T.BufferAttribute(src.index.array,1));
   g.computeVertexNormals();
   const light=new T.DirectionalLight(0xfff5eb,2.6);light.position.set(-4,8,-5);
   scene.add(light,new T.HemisphereLight(0xf0f4ff,0x574b4c,1.36));
   scene.background=new T.Color(0xd2d6e1);
   const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb5a9a0,side:T.DoubleSide}));
   scene.add(mesh);
   const shot=()=>{r.render(scene,camera);return r.domElement.toDataURL('image/jpeg',.96).split(',')[1]};
   const clay=shot();
   g.setAttribute('color',new T.Float32BufferAttribute(src.attributes.color.array,3));
   mesh.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
   const flat=shot();mesh.material=new T.MeshBasicMaterial({color:0x191622,side:T.DoubleSide});
   return {clay,flat,silhouette:shot()};
 });
 for(const [name,data] of Object.entries(images))writeFileSync(out+'/'+pass+'-'+name+'.jpg',Buffer.from(data,'base64'));
 }

const views={
 isolated:[-3.88,3.11,10.4,3.94,-2.32,0,48],stone:[-2.091,.78,1.74,.516,-.87,-3.223,47],timber:[-1.65,1.732,2.255,2.146,-.945,-3.076,58],packs:[-.76,1.35,-1.18,1.04,-3.17,2.41,49],
 detailRoof:[-5.78,7.8,2.2,5.51,-3.2,-1.86,57],

 front:[0,2,10,3.48,-2,0,48],full:[0,4.13,11,4.08,-2,0,47],inside:[0,1.61,-1,1.95,-6,0,75],night:[0,2,10,3.48,-2,0,48],
 angle:[-5.6,4.13,9,3.92,-2,0,50],left:[-7.72,3.57,.56,2.72,-4,-2,63],right:[7.24,3.62,.13,2.72,-4,2,64],
 desk:[.43,1.78,-2.06,1.19,-3.82,-2.25,54],gear:[-.34,1.87,-2.3,1.43,-4.1,2.42,56],
 board:[-4.39,1.564,2.8,1.419,-1.36,-4.39,43],entry:[-.3,1.56,3.4,2.01,-3,0,62],
 lark:[1.07,1.48,1.3,1.02,-1.65,1.45,48],crest:[-.53,5.9,5.2,5.6,0,0,43],
 roof:[-7.68,9.86,3,5.3,-4,0,52],sunset:[0,2,10,3.48,-2,0,48],street:[2,1.68,12,3,-2,0,60],across:[0,19,27,3.32,-3,0,52],plaza:[16,21,27,3.52,-3,0,44],lane:[3,1.69,11,3.31,-3,0,56],east:[4.18,1.62,.74,2.211,-3.91,3.2,73],west:[1,24,38,2.18,-4,0,37],
 trophies:[0,1.55,-3.12,1.57,-6.38,0,58],thornback:[-1.81,1.87,-4.44,1.88,-6.38,-1.81,52],frostfang:[0,1.87,-4.44,1.88,-6.38,0,52],stonemaw:[1.81,1.87,-4.44,1.88,-6.38,1.81,52],won:[-4,3.85,8.8,3.867,-2,0,51]};
for(const [name,p] of Object.entries(views)){
 if(opts.includes('--iso')&&name!=='isolated')continue;
 if(opts.includes('--shape')&&!['front','roof','isolated'].includes(name))continue;
 if(opts.includes('--entrance')&&name!=='front')continue;
 if(opts.includes('--bench')&&!['front','inside','night'].includes(name))continue;
 if(opts.includes('--base')&&!['isolated','sunset','lane','stone','timber','detailRoof','crest','angle','full','front','inside','night','roof','trophies'].includes(name))continue;
 if(opts.includes('--survey')&&!['across','plaza','lane','east','west'].includes(name))continue;
 if(opts.includes('--mobile')&&!['front','street','trophies','inside','full','night'].includes(name))continue;
 if(opts.includes('--display')&&!['trophies','thornback','frostfang','stonemaw'].includes(name))continue;
 if(opts.includes('--quick')&&!['angle','full','board','inside','crest','trophies','lark'].includes(name))continue;
 if(opts.includes('--short')&&!['front','inside','night','street','trophies'].includes(name))continue;
 if(name==='lark')await page.evaluate(()=>{const q=__game.camp.residents.crowd.find(q=>q.person.name==='Warden Lark');q?.actor.emote('study')});
 if(name==='trophies')await page.evaluate(()=>{const c=__game.camp;c.homecoming.sync(c.hearth.data,['thornback','frostfang','stonemaw'])});
 await page.evaluate(([p,name])=>{pose=p;window.lens=p[6];window.cut=({timber:1.25,full:8.4,front:6,night:6,sunset:6,angle:8.05,left:3.51,right:3.57,roof:4.97,crest:1.6,won:7.4,board:3.41})[name];__game.camp.alpine.set(name==='night'?22:name==='sunset'?18.5:14,'clear');window.samples=[]},[p,name]);
 if(name==='isolated'){
  await page.evaluate(()=>{
   const r=__game.gr;
   window.masked=[];
   r.scene.traverseVisible(o=>{
    if(!o.isMesh&&!o.isSprite&&!o.isPoints&&!o.isLine)return;
    if(o.name==='Ironwild Lodge')return;
    if(o.name.includes('cedar shop signs')){
     const g=o.geometry,p=g.attributes.position,idx=[];
     for(let i=0;i<p.count;i+=3)if(p.getX(i)>17&&p.getX(i)<27&&Math.abs(p.getZ(i)+18)<2.6)idx.push(i,i+1,i+2);
     window.lettering=g;g.setIndex(idx);return;
    }
    masked.push(o);
   });
   window.isolate=true;
  });
 }
 await snap(pass+'-'+name);
 if(name==='isolated')await page.evaluate(()=>{window.isolate=false;window.lettering?.setIndex(null)});
 if(name==='full'&&opts.includes('--mass')){
 for(const l of [0,1,2,3]){
 await page.evaluate(i=>window.forceLevel=i,l);await snap(pass+'-lod'+l);
 }
 await page.evaluate(()=>window.forceLevel=null);
 }
 if(!['front','inside','night'].includes(name)||opts.includes('--art'))continue;
 const order=opts.includes('--swap')?[3,4,5,5,4,3,4,3,5]:[5,5];
 for(const [run,version] of order.entries()){
 if(opts.includes('--swap'))await page.evaluate(v=>swap(v),version);
 await page.waitForFunction(()=>samples.length>=30,null,{timeout:120000});
 await page.evaluate(()=>{window.samples=[]});
 await page.waitForFunction(()=>samples.length>=130,null,{timeout:120000});
 const stats=await page.evaluate(()=>{
 const r=__game.gr,i=r.renderer.info;let lights=0,casters=0,m=new Set();
 r.scene.traverseVisible(o=>{if(o.isLight)lights++;if(o.castShadow)casters++;if(o.material)m.add(o.material)});
 const gaps=samples.slice(21).map(([t],j)=>t-samples[j+20][0]).sort((a,b)=>a-b);
 const cpu=samples.slice(20).map(frame=>frame[1]).sort((a,b)=>a-b);
 const gpu=samples.slice(20).map(frame=>frame[2]).sort((a,b)=>a-b);
 let sceneBytes=0;
 const seen=new Set();
 r.scene.traverse(o=>{const g=o.geometry;if(g&&!seen.has(g)){seen.add(g);for(const a of [g.index,...Object.values(g.attributes)])sceneBytes+=a?.array?.byteLength??0;}});
 const geom=r.scene.getObjectByName('Ironwild Lodge')?.geometry;
 const dist=a=>[.50,.90,.95,.99].map(q=>+a[Math.floor(q*a.length)].toFixed(3)).join('/');
 const mesh=r.scene.getObjectByName('Ironwild Lodge');
 return {shader:mesh.material.type,transparent:mesh.material.transparent,groups:geom.groups.length,shadow:mesh.castShadow,culled:mesh.frustumCulled,active:geom?.drawRange.count,sceneBytes,interval:dist(gaps),cpu:dist(cpu),gpuDist:r.gpuTiming?dist(gpu):null,heap:performance.memory?.usedJSHeapSize,meshBytes:geom&&[geom.index,...Object.values(geom.attributes)].reduce((n,a)=>n+a.array.byteLength,0),frameMedian:gaps[gaps.length>>1],cpuMedian:cpu[cpu.length>>1],gpuMedian:r.gpuTiming?gpu[gpu.length>>1]:null,lod:r.scene.getObjectByName('Ironwild Lodge')?.geometry.userData.ranges,gpu:r.gpuTiming?samples.slice(20).reduce((a,b)=>a+b[2],0)/(samples.length-20):null,frameCalls:r.frameCalls,frameTris:r.frameTris,lights,casters,materials:m.size,render:i.render,memory:i.memory,ms:(samples.at(-1)[0]-samples[20][0])/(samples.length-21),submit:samples.slice(20).reduce((a,b)=>a+b[1],0)/(samples.length-20)}
 });console.log('RESULT',JSON.stringify({pass,name,run,version,...stats}));
 if(opts.includes('--coverage')&&name==='front'&&run===order.length-1&&version===5){
  // A CPU raster estimate before depth rejection. The front camera's near
  // plane clears all three meshes. Cull back faces and clip to the viewport.
  console.log('COVERAGE',await page.evaluate(()=>{
   const c=__game.gr.camera, matrix=c.projectionMatrix.clone().multiply(c.matrixWorldInverse);
   return [3,4,5].map(version=>{
    const g=version===5?__game.gr.scene.getObjectByName('Ironwild Lodge').geometry:revisions[version].geometry;
    const points=g.attributes.position,idx=g.index.array,counts=new Uint16Array(320*180);
    const xy=Array.from({length:points.count},(_,k)=>{
     const p=c.position.clone().fromBufferAttribute(points,k).applyMatrix4(matrix);
     return [(p.x+1)*160,(p.y+1)*90];
    });
    const cross=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
    for(let k=0;k<idx.length;k+=3){
     const a=xy[idx[k]],b=xy[idx[k+1]],d=xy[idx[k+2]];
     if(cross(a,b,...d)<=0)continue;
     const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0]))),x1=Math.min(320,Math.ceil(Math.max(a[0],b[0],d[0])));
     const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1]))),y1=Math.min(180,Math.ceil(Math.max(a[1],b[1],d[1])));
     for(let y=y0+.5;y<y1;y++)for(let x=x0+.5;x<x1;x++)
       if(cross(a,b,x,y)>=0&&cross(b,d,x,y)>=0&&cross(d,a,x,y)>=0)counts[Math.floor(y)*320+Math.floor(x)]++;
    }
    return {version,covered:counts.filter(x=>x).length,layers:counts.reduce((a,b)=>a+b,0)};
   });
  }));
 }

 }
 }
}finally{await page.close()}
}}}finally{await browser.close();await server.close()}