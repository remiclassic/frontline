import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const req=createRequire(import.meta.url);
const {chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const dir='docs/warcamp/acorn/v3/';
const browser=await chromium.launch({channel:'chrome'});
try{
const page=await browser.newPage({viewport:{width:1200,height:802}});
await page.route('https://mass.local/**',route=>{
 const file=route.request().url().split('/').pop();
 return route.fulfill(file?{contentType:'text/javascript',body:readFileSync('node_modules/three/build/'+file)}:{contentType:'text/html',body:'<body></body>'});
});
await page.goto('https://mass.local/');
await page.evaluate(async()=>{window.exports=await import('/three.module.js')});
await page.evaluate(()=>{
 const T=exports,r=new T.WebGLRenderer({antialias:true});
 r.setSize(1200,675);
 const cam=new T.PerspectiveCamera(43,16/9,.08,80);
 cam.position.set(-.48,2.44,15);cam.lookAt(0,3.99,-1);
 document.body.style='background:#161920;color:#f6d69a;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px;font:600 18px Segoe UI';
 window.draw=(label,W,D,H,e,wing)=>{
 const scene=new T.Scene();scene.background=new T.Color(0xadb5c6);
 const light=new T.DirectionalLight(0xfff5eb,2.6);light.position.set(-4,8,5);
 scene.add(light,new T.HemisphereLight(0xf0f4ff,0x574b4c,1.36));
 function block(x,y,z,w,h,d,a=0,color=0x958d89,g=new T.BoxGeometry()){
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=a;scene.add(m);
 }
 block(0,2,-8.7,W,4,.3,0,0x494650);
 block(0,.02,-4,W,.2,9.4);
 block(0,.61,-6.4,4.5,1.2,1);
 block(3.12,1.5,-6.85,2.1,3,1.31);
 block(3.12,4,-6.85,1.32,8,1.1);
 for(const s of [-1,1]){
 block(s*(W+D)/4,2,-.3,(W-D)/2,4,.38);
 block(s*(W/2-.2),2,-4,.39,4,8);
 block(s*2.45,.51,-3.7,1.1,1,2.46);
 for(const x of [W/2-.42,D/2+.25]){
 block(x*s,2,.09,.55,4.1,.7,0,0x625e62);
 block(x*s,.42,.14,.92,.84,1);
 }
 block(s*1.97,5.03,.02,1.26,1.34,.28,0,0x494650);
 block(s*(W/2-.97),3.38,.13,2,.28,.44,-s*.86);
 if(wing)block(3.95*s,6,-5.21,4.9,.49,5.11,0,0x645e62);
 const y=x=>H-(H-4)*x/e-.54*Math.sin(Math.PI*x/e);
 for(let j=0;j<10;j++){
 const u=j*e/10,v=(j+1)*e/10,k=y(v)-y(u);
 block(s*(v+u)/2,(y(v)+y(u))/2,-4.36,Math.hypot(v-u,k)+.033,.541,10.24,s*Math.atan2(k,v-u),0x615b61);
 block(s*(v+u)/2,(y(v)+4)/2,-.43,v-u+.012,Math.max(.07,y(v)-4),.36);
 }
 }
 block(0,3.94,.16,W,.52,.61,0,0x595960);
 block(0,3.94,.613,5.67,.895,.31);
 block(0,5.539,.377,1.86,2.1,1,0,0x625c5f,new T.SphereGeometry(.5));
 block(0,3.167,.955,D+.56,.661,1.94);
 r.render(scene,cam);
 const el=document.createElement('div');
 el.innerHTML='<header style="padding:15px">'+label+'</header><img width="598" src="'+r.domElement.toDataURL()+'">';
 document.body.append(el);
 };
});
const plans=[['A   /   Low roadside hall',12,6.35,7.05,6.54,false],['B   /   Open cross hall',12.54,6.98,8.04,7.09,true],['C   /   Raised great hall',12.91,7.36,9.06,7.34,true]];
for(const plan of plans)await page.evaluate(p=>draw(...p),plan);
await page.evaluate(src=>{document.body.insertAdjacentHTML('beforeend','<div><header style="padding:15px">Supplied concept</header><img style="object-fit:contain;width:598px;height:337px" src="'+src+'"></div>')},'data:image/png;base64,'+readFileSync(dir+'../concept.png').toString('base64'));
await page.screenshot({path:dir+'massing.jpg',quality:96});
}finally{await browser.close()}
