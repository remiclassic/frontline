import {FormationBatch} from './IronwildFormation';
import * as T from 'three/webgpu';
import {Duel} from './IronwildDuel';
import {FormationDrill} from './IronwildFormationDrill';

const params=new URLSearchParams(location.search),$=id=>document.getElementById(id);
document.body.innerHTML=`
<style>
body{max-width:1200px;margin:auto;padding:14px;font:15px system-ui}
header{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
h2{font:21px Georgia;color:#ffdd9c;flex:1;margin:8px}
canvas{max-width:100%;aspect-ratio:16/9;touch-action:none;cursor:grab}
</style>
<header><a href="?duel">← Live duel</a><h2>Ironwild · Formation practice</h2>
<label>Fighters <select id="count"><option>1</option><option>8</option><option selected>32</option><option>64</option><option>100</option></select></label>
<label><input id="lod" type="checkbox" checked> Distance LOD</label>
<label>Far poses <select id="far"><option value="1">60 Hz</option><option value="2">30 Hz</option><option value="4">15 Hz</option></select></label>
<button id="close">Front row</button><button id="all">Overview</button></header>
<canvas width="1152" height="648"></canvas><output id="stats"></output>
<p>Drag to orbit. Near pairs run at 60 Hz. Distant fighters use shared geometry. Lower their pose rate on slower devices. Offscreen pairs keep fighting. Training restores health after each hit.</p>`;
const canvas=document.querySelector('canvas');
const renderer=new T.WebGPURenderer({canvas,forceWebGL:params.has('webgl'),antialias:true});
await renderer.init();renderer.setSize(1152,648,false);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,16/9,.1,125);
scene.background=new T.Color(0x788e9e);
scene.fog=new T.FogExp2(0x788e9e,.011);
scene.add(new T.HemisphereLight(0xfff3dd,0xb2b0bf,2.15));
const sun=new T.DirectionalLight(0xffe7c5,2);
sun.position.set(6,10,-3);scene.add(sun);
const floor=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({color:0x826b4c}));
floor.rotation.x=-Math.PI/2;scene.add(floor);
const grid=new T.GridHelper(80,20,0x947e61,0xa88b62);
grid.position.y=.004;scene.add(grid);
const batch=new FormationBatch(scene,50);
const pool=[],frustum=new T.Frustum(),matrix=new T.Matrix4();
let yaw=0,close=false,drag,previous=performance.now(),acc=0,frames=0,clock=0;
function prepare(pair,index){
 const d=pair.d=new Duel('kite','trainer',135+index);
 pair.group.add(d.hero.root,d.rival.root);
 d.hero.root.visible=$('count').value!=='1';
 d.lod={interval:1,tick:index,visible:false,elapsed:0};
 for(let i=0;i<92;i++)d.step(1/60);
 pair.rep=new FormationDrill(d,index);
 // Approach the first guard before revealing the formation.
 for(let i=0;i<36;i++)pair.rep.step();
}
function reset(){
 for(const {group,d} of pool){scene.remove(group);d.dispose()}
 pool.length=0;
 const n=Math.ceil(+$('count').value/2),cols=Math.ceil(Math.sqrt(n*1.65));
 for(let i=0;i<n;i++){
  const group=new T.Group();
  group.position.set((i%cols-Math.floor(cols/2))*4,0,-Math.floor(i/cols)*5.8);
  if(n===1)group.position.x=0;
  const pair={group,bounds:new T.Sphere(group.position.clone().setY(.95),3.65)};
  group.updateMatrixWorld(true);
  prepare(pair,i);pool.push(pair);scene.add(group);
 }
 frames=clock=acc=0;previous=performance.now();
}
if(['1','8','32','64','100'].includes(params.get('crowd')))$('count').value=params.get('crowd');
$('count').onchange=reset;$('close').onclick=()=>{close=true;yaw=.68};$('all').onclick=()=>{close=false;yaw=0};
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(drag!=null){yaw+=(e.clientX-drag)*.01;drag=e.clientX}};
canvas.onlostpointercapture=()=>drag=null;
$('far').value=params.get('far')==='15'?'4':params.get('far')==='30'?'2':'1';
reset();
function loop(now){
 const elapsed=Math.max(0,(now-previous)*.001),dt=Math.min(.1,elapsed);previous=now;
 const radius=close?5.5:Math.max(6,5.15*Math.sqrt(pool.length));
 const center=close?0:pool.at(-1).group.position.z*.5;
 camera.position.set(radius*Math.sin(yaw),close?2.1:radius*.62,center+radius*Math.cos(yaw));
 camera.lookAt(0,.9,center);camera.updateMatrixWorld();
 frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem);
 const stats=[0,0,0,0];
 for(const {d,bounds,group} of pool){
  const dist=camera.position.distanceTo(bounds.center),quality=$('lod').checked;
  const visible=group.visible=!quality||frustum.intersectsSphere(bounds);
  const tier=!quality||dist<10?0:dist<22?1:2;
  const interval=Math.min(1<<tier,+$('far').value);
  d.lod.batched=tier>0;
  if(visible&&(!d.lod.visible||d.medium!==d.lod.batched||interval!==d.lod.interval)){
   d.medium=d.lod.batched;
   d.pose(d.lod.elapsed||1/60);
   d.lod.elapsed=0;
  }
  d.lod.visible=visible;
  d.lod.interval=interval;stats[visible?Math.log2(interval):3]++;
 }
 acc+=dt;
 while(acc>=1/60){
  for(const pair of pool)pair.rep.step();
  acc-=1/60;
 }
 for(const {group,d} of pool){
  const near=d.lod.visible&&!d.lod.batched;
  if(!near&&group.parent)scene.remove(group);
  if(near&&!group.parent)scene.add(group);
 }
 batch.sync(pool);
 renderer.render(scene,camera);
 frames++;clock+=elapsed;
 if(clock>.6){
  $('stats').textContent=[renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2',Math.round(frames/clock)+' fps','Pairs at 60 / 30 / 15 Hz    '+stats.slice(0,3).join(' / '),stats[3]+' culled'].join('   ·   ');
  frames=clock=0;
 }
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
