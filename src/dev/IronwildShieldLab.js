import * as T from 'three/webgpu';
import {ShieldStudy} from './IronwildShield';
const query=new URLSearchParams(location.search),$=id=>document.getElementById(id);
document.body.innerHTML=`
<style>
body{margin:0;background:#101b22;color:#f5e8ce;font:14px system-ui}
main{max-width:1360px;margin:auto;padding:16px}
header,.row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0}
header{justify-content:space-between}
h1{font:600 20px Georgia;letter-spacing:.09em;margin:0;color:#ffdba3}
a{color:#9bdbd2;text-decoration:none}
button,select{font:inherit;background:#233744;border:1px solid #456475;margin:0;padding:8px 12px;color:inherit;border-radius:5px;cursor:pointer}
.active,#play{background:#e9c387;color:#15202a;font-weight:bold}
canvas{width:100%;height:auto;display:block;aspect-ratio:2/1;margin:0;touch-action:none;cursor:grab}
#frame{flex:1;accent-color:#edc783;min-width:120px}
#stage{position:relative;border-radius:9px;overflow:hidden}
#labels{position:absolute;inset:0;display:flex;pointer-events:none}
#labels div{flex:1;padding:15px;color:#ffe1a8;font-weight:600;letter-spacing:.07em}
#labels div+div{border-left:2px solid #86a79973}
#stats{font:13px monospace;color:#a2ddd1}small{color:#a4bac4}
</style>
<main><header><h1>IRONWILD &nbsp; / &nbsp; SWORD & SHIELD</h1><a href="/ironwild.html?duel"><strong>Play duel ↗</strong></a><a href="/ironwild.html?v=3&sequence=Sword%20study&compare">Field sword ↗</a></header>
<div class="row">
<button id="combo">Three strikes</button><button id="finish">Finisher loop</button>
<select id="shield" aria-label="Shield"><option value="kite">Kite shield</option><option value="buckler">Buckler</option></select>
<select id="mode" aria-label="Comparison"><option>Compare</option><option>After</option><option>Before</option></select>
<select id="view" aria-label="Camera"><option>Quarter</option><option>Side</option><option>Front</option><option>Shield side</option><option>Rear</option><option>Orbit</option></select>
<label><input type="checkbox" id="dummy"> Opponent</label>
</div>
<div id="stage"><canvas width="1280" height="640" id="screen"></canvas><div id="labels"></div></div>
<div class="row"><button id="play">Pause</button><button id="again">Replay</button><button id="back">−1</button><button id="next">+1</button>
<input type="range" id="frame" min="1" max="194" aria-label="Frame">
<select id="speed" aria-label="Speed"><option value="1">1×</option><option value=".5">½×</option><option value=".25">¼×</option></select></div>
<div class="row"><output id="stats"></output><small>Drag to orbit · Select a strike to inspect contact</small></div>
<div class="row" id="marks"></div></main>`;
const canvas=$('screen'),renderer=new T.WebGPURenderer({canvas,antialias:true,preserveDrawingBuffer:true,forceWebGL:query.has('webgl')});
await renderer.init();renderer.setSize(1280,640,false);
const camera=new T.PerspectiveCamera(39,1,.025,45),scene=new T.Scene();
scene.background=new T.Color(0x263b48);scene.fog=new T.Fog(0x263b48,5,15);
scene.add(new T.GridHelper(32,64,0x779592,0x455965),new T.HemisphereLight(0xfff7dd,0xaec7e4,1.63));
for(const [x,z,c,w] of [[3,-4,0xffdeab,2.2],[-3,3,0xa7e4ff,2.6]]){
 const l=new T.DirectionalLight(c,w);l.position.set(x,4,z);scene.add(l);
}
const circle=new T.Mesh(new T.RingGeometry(1.53,1.545,80),new T.MeshBasicMaterial({color:0x708985,side:T.DoubleSide}));
circle.rotation.x=-Math.PI/2;scene.add(circle);
let actors=[],frame=0,playing=true,finish=query.has('finish'),yaw=.87,height=.15;
let acc=0,previous=performance.now();
$('speed').value=finish?'.5':'1';$('dummy').checked=query.has('dummy');
function reset(){
 for(const a of actors){scene.remove(a.rig.root,a.dummy.root);a.dispose()}
 actors=[false,true].map(after=>new ShieldStudy(after,$('shield').value));
 for(const a of actors)scene.add(a.rig.root,a.dummy.root);
 frame=0;
}
function step(){for(const a of actors)a.step();frame++}
function draw(){
 const mode=$('mode').value,split=mode==='Compare',w=split?640:1280;
 const angle=({Quarter:.94,Side:1.58,Front:.03,'Shield side':-1.27,Rear:Math.PI,Orbit:yaw})[$('view').value];
 const target=$('dummy').checked;
 const distance=target?4.95:4.26;
 camera.aspect=w/640;camera.updateProjectionMatrix();
 const z=target?-.65:actors[0].f.z;
 camera.position.set(Math.sin(angle)*distance,1.2+height*distance,z-Math.cos(angle)*distance);
 camera.lookAt(0,1.18,z);
 renderer.setScissorTest(split);
 for(let i=0;i<2;i++){
  if(!split&&i!==Number(mode==='After'))continue;
  for(let j=0;j<2;j++){
   actors[j].rig.root.visible=i===j;
   actors[j].dummy.root.visible=target&&i===j;
  }
  renderer.setScissor(split?i*w:0,0,w,640);renderer.setViewport(split?i*w:0,0,w,640);
  renderer.render(scene,camera);
 }
 $('frame').value=frame;
 const {f,foe}=actors[1];
 $('stats').textContent=['F'+frame,f.combo?'Strike '+f.combo:'Ready',f.phase,'HP '+foe.hp,renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2'].join('  /  ');
 $('play').textContent=playing?'Pause':'Play';
}
function go(n,run=false){
 playing=run;acc=0;n=Math.max(1,Math.min(194,n));
 if(n<frame)reset();
 while(frame<n)step();
 draw();
}
function restart(){
 $('combo').classList.toggle('active',!finish);$('finish').classList.toggle('active',finish);
 go(finish?88:1,true);
}
function labels(){
 $('labels').innerHTML=['BEFORE  ·  ARENA','AFTER  ·  V4'].filter((_,i)=>$('mode').value==='Compare'||i===Number($('mode').value==='After')).map(x=>'<div>'+x+'</div>').join('');
}
$('mode').onchange=()=>{labels();draw()};
$('shield').onchange=()=>{const n=frame;reset();go(n,playing)};
$('view').onchange=$('dummy').onchange=draw;
$('play').onclick=()=>{playing=!playing;draw()};
$('combo').onclick=()=>{finish=false;$('speed').value='1';restart()};
$('finish').onclick=()=>{finish=true;$('speed').value='.5';restart()};
$('again').onclick=restart;
$('back').onclick=()=>go(frame-1);$('next').onclick=()=>go(frame+1);
$('frame').oninput=()=>go(+$('frame').value);
for(const [label,n] of [['Opening cut',48],['Reverse',82],['Coil',108],['Finishing blow',116],['Follow-through',126],['Guard',149]]){
 const b=document.createElement('button');b.textContent=label;b.onclick=()=>go(n);$('marks').append(b);
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);$('view').value='Orbit'};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw-=e.movementX*.01;height=Math.max(-.12,Math.min(.75,height+e.movementY*.005));draw()}};
function loop(now){
 if(playing){
  acc+=Math.min(.1,(now-previous)/1000)*+$('speed').value;
  while(acc>=1/60){
   if(frame>=(finish?161:194)){reset();while(frame<(finish?88:1))step()}
   else step();
   acc-=1/60;
  }
  draw();
 }
 previous=now;requestAnimationFrame(loop);
}
reset();labels();restart();requestAnimationFrame(loop);
window.shieldStudy={go,get actors(){return actors}};
