import {writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const tag=process.argv[2]||'after',base='http://localhost:'+(tag==='before'?5193:5173)+'/';
const out='docs/fleet10b/'+tag+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.on('pageerror',e=>console.log(e.message.slice(0,140)));
await page.addInitScript(()=>localStorage.setItem('frontline.battle.v1',JSON.stringify({minutes:3,seed:93})));

await page.route('**/studio10',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#202323"></body>'}));
await page.goto(base+'studio10');
const frames=await page.evaluate(async()=>{
 const source=await (await fetch('/src/render/Views.ts')).text();
 const T=await import(source.match(/from "([^"]*three_webgpu[^"]*)"/)[1]);
 const {VehicleView}=await import('/src/render/Views.ts'),{Vehicle,VEHICLE_SPECS}=await import('/src/sim/Vehicle.ts');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1.6,0.02,120);
 const r=new T.WebGPURenderer({antialias:true,alpha:true,forceWebGL:true});await r.init();
 r.setSize(640,400);r.setClearColor(0,0);r.toneMapping=T.ACESFilmicToneMapping;
 const key=new T.DirectionalLight(0xffdfb4,3.3),rim=new T.DirectionalLight(0xffc477,3.2);
 key.position.set(3,6,-3);rim.position.set(-3,2,4);scene.add(key,rim,new T.HemisphereLight(0xd3e6ff,0xa48c7e,1.65));
 const frames={};
 for(const id of [...Object.keys(VEHICLE_SPECS),'sidecar','amphibian','recovery','plane','train','airship']){
  const type=Object.hasOwn(VEHICLE_SPECS,id)?id:'rover';
  const v=new VehicleView(new Vehicle(0,{x:0,z:0,yaw:0,team:0,type},type===id?'standard':id));
  const obj=v.root;scene.add(obj);
  camera.position.set(.91,.38,-.82).normalize().multiplyScalar(35);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const bounds=new T.Box3();
  obj.updateMatrixWorld();
  obj.traverse(o=>{if(o.visible&&o.isMesh){
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++) bounds.expandByPoint(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
  }});
  const c=bounds.getCenter(new T.Vector3()).applyMatrix4(camera.matrixWorld),d=bounds.getSize(new T.Vector3());
  camera.position.set(.91,.38,-.82).normalize().multiplyScalar(Math.max(d.x/1.6,d.y)*2.55+d.z*.17).add(c);
  camera.lookAt(c);r.render(scene,camera);
  frames[id]=r.domElement.toDataURL('image/webp',.92);
  scene.remove(obj);
 }
 r.dispose();
 document.body.innerHTML='<main style="padding:20px;display:grid;gap:6px;grid-template-columns:repeat(4,1fr)">'+Object.entries(frames).map(([id,src])=>'<div style="text-align:center;background:radial-gradient(#675b47,#323336);color:#ffe0a2;padding:6px 0 12px;letter-spacing:2px;font:15px Georgia"><img style="display:block;width:100%" src="'+src+'">'+id.toUpperCase()+'</div>').join('')+'</main>';
 await Promise.all([...document.images].map(i=>i.decode()));return frames;
});
if(tag==='after'){
 mkdirSync('public/fleet',{recursive:true});
 for(const [id,src] of Object.entries(frames))writeFileSync('public/fleet/'+id+'.webp',Buffer.from(src.split(',')[1],'base64'));
}
await page.screenshot({path:out+'fleet.jpg',quality:94,fullPage:true});
if(process.argv.includes('--ride')){
  await page.setViewportSize({width:1000,height:550});
  await page.route('**/src/dev/Review.ts*',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('g.last = t;',`
      game.pc.yaw=game.match.player.vehicle.yaw;
      game.pc.cockpit=true;
      game.input.keys.add('KeyW');
      g.last = t;`);
    await route.fulfill({response,body});
  });
  await page.goto(base+'review.html?scene=play&map=valley&step&quality=medium&webgl&hud&nowarm&ride=truck&frames=16');
  await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth>0,null,{timeout:90000});
  await page.screenshot({path:out+'seat.jpg',quality:94});
}
}finally{await browser.close()}
