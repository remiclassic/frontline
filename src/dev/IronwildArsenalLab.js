import {FinishDrill} from './IronwildFinishDrill';
import {handlingMenus} from './IronwildArsenalHandling';
import * as T from 'three/webgpu';
import {ArsenalStudy,roster,weapons} from './IronwildArsenal';

const params=new URLSearchParams(location.search),$=id=>document.getElementById(id);
document.title='Ironwild · Arsenal';
document.body.innerHTML=`
<style>
body{margin:0 auto;padding:18px;max-width:1160px;background:#101c24;color:#ede8d7;font:15px system-ui}
header,section{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0}
header{justify-content:space-between}h1{font:23px Georgia;letter-spacing:.09em;color:#f4d599;margin:0}
label,small{color:#91bdbf}button,select{font:inherit;padding:7px 10px;border:1px solid #456374;border-radius:6px;cursor:pointer}
button:hover,select:hover{border-color:#f5c880}canvas{width:100%;aspect-ratio:16/9;touch-action:none;cursor:grab;margin:0;border-radius:9px}
#timeline{flex:1;min-width:120px;accent-color:#ffc27c}#play{background:#e8c991;color:#122333;font-weight:600}
</style>
<header><h1>IRONWILD &nbsp; / &nbsp; ARSENAL</h1><a href="?duel">The Lists ↗</a></header>
<section><label>Cast <select id="cast"></select></label><label>Equipment <select id="weapon"></select></label>
<label>Action <select id="action"></select></label><label>View <select id="view"></select></label>
<label>Rate <select id="rate"></select></label></section>
<canvas id="stage" width="1152" height="648"></canvas>
<section><button id="play">Pause</button><button id="prev">−1</button><button id="next">+1</button>
<input id="timeline" type="range" min="1" value="1" aria-label="Frame"><button id="hit">Contact</button><button id="restart">Replay</button><output id="readout"></output></section>
<section><label id="mode"><input type="checkbox" id="manual"> Control approach</label>
<span id="controls"><button id="walk">W · Advance</button> <button id="retreat">S · Retreat</button> <button id="finish">J · Finish</button></span></section>
<small id="caption"></small>`;
function list(id,values,def){
 const el=$(id);
 el.replaceChildren();
 for(const [key,name] of Object.entries(values))el.add(new Option(name,key));
 el.value=Object.hasOwn(values,params.get(id))?params.get(id):def;
}
list('cast',Object.fromEntries(roster.map(x=>[x,x[0].toUpperCase()+x.slice(1)])),'badger');
list('weapon',weapons,'maul');
list('view',{side:'Side',front:'Front',rear:'Rear',angle:'Three-quarter',hands:'Hands',feet:'Feet',contact:'Impact close-up',opposite:'Impact reverse'},'angle');
list('rate',{'1':'1×','0.5':'½×','0.25':'¼×','0.1':'0.1×'},'0.5');
const canvas=$('stage'),renderer=new T.WebGPURenderer({canvas,antialias:true,forceWebGL:params.has('webgl'),preserveDrawingBuffer:true});
await renderer.init();renderer.setSize(1152,648,false);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,16/9,.04,48);
scene.background=new T.Color(0x517081);scene.fog=new T.FogExp2(0x517081,.078);
scene.add(new T.HemisphereLight(0xffefda,0xb2c9de,1.65));
for(const [x,z,tint,intensity] of [[4,-3,0xffda9d,2.4],[-4,4,0xaad9fb,1.7]]){
 const lamp=new T.DirectionalLight(tint,intensity);lamp.position.set(x,6,z);scene.add(lamp);
}
function floor(geometry,color,y){
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:1}));
 mesh.rotation.x=-Math.PI/2;mesh.position.y=y;scene.add(mesh);
}
floor(new T.CircleGeometry(30,96),0x4a5052,-.005);
floor(new T.CircleGeometry(3.7,96),0x876745,-.003);
for(const r of [1,2,3,3.54,3.6])floor(new T.RingGeometry(r,r+.015,120),0xe9c993,.001);
for(let i=0;i<24;i++){
 const angle=i*Math.PI/12;
 const post=new T.Mesh(new T.CylinderGeometry(.062,.12,1.54,7),new T.MeshStandardMaterial({color:0x493829}));
 post.position.set(6*Math.sin(angle),.72,6*Math.cos(angle));scene.add(post);
 const flag=new T.Mesh(new T.BoxGeometry(.34,1.05,.05),new T.MeshStandardMaterial({color:i%2?0x213c61:0x854530}));
 flag.rotation.y=angle;flag.position.copy(post.position);flag.position.y=1.8;scene.add(flag);
}
let study,last=performance.now(),acc=0,playing=true,offset=0,drag=null,zoom=1;
const impactFocus=new T.Vector3();
let drill,press=false;
const keys=new Set();
$('manual').checked=params.has('manual');
function release(){keys.clear();press=false}
function restart(manual=true){
 release();
 if(study){scene.remove(study.rig.root);study.execution?.other.root.removeFromParent();study.dispose()}
 study=new ArsenalStudy($('cast').value,$('weapon').value,$('action').value);
 if(study.execution)scene.add(study.execution.other.root);
 scene.add(study.rig.root);
 drill=manual&&study.execution&&$('manual').checked?new FinishDrill(study):null;
 if(drill)drill.step(0,false);else study.step();
 acc=0;
}
function configure(){
 const weapon=$('weapon').value;
 if(['spear','daggers','unarmed'].includes(weapon)){
  const names={spear:'Drive · sweep · drive',daggers:'Alternating cuts',unarmed:'Cross · jab · cross'};
  list('action',{execution:'Paired finish',combo:names[weapon],slash:'Single action'},'combo');
 }else list('action',{execution:'Paired finish',combo:'Full chain',slash:'Cut',thrust:'Thrust',overhead:'Overhead',...handlingMenus[weapon]},'combo');
 restart(false);
 $('mode').hidden=!study.execution;
 $('controls').hidden=!study.execution||!$('manual').checked;
 for(const id of ['timeline','prev','next','hit'])$(id).hidden=!$('controls').hidden;
 $('hit').hidden=!study.execution||!$('controls').hidden;
 const closeup=$('view').querySelector('option[value="contact"]');
 closeup.disabled=!study.execution;
 $('view').querySelector('option[value="opposite"]').disabled=closeup.disabled;
 if(closeup.disabled&&['contact','opposite'].includes($('view').value))$('view').value='angle';
 while(!study.done&&study.tick<320){
  study.step();
  if(study.execution&&study.tick===study.execution.impact+1){
   study.rig.root.localToWorld(impactFocus.copy(study.execution.point));
  }
 }
 $('timeline').max=study.tick+29;
 $('caption').textContent=(study.execution||study.study||study.handling?'Exhibition poses only. No damage or gameplay changes.':'Arena fighter timing. No damage target.')+' Drag to orbit · Wheel to zoom · Space to pause.'+(study.execution&&$('manual').checked?' W/S to move · J to finish · R to repeat.':' Arrow keys to step.');
 restart();
}
const target=new T.Vector3();
function draw(){
 const r=study.rig,v=$('view').value;
 const angle=offset+({front:Math.PI,rear:0,side:1.57,angle:2.25,hands:2.13,feet:1.4,contact:1.23,opposite:-1.23})[v];
 const distance=zoom*(drill&&v!=='feet'&&v!=='hands'?1+.16*study.f.z:1)*(['contact','opposite'].includes(v)?1.5:v==='hands'?1.62:v==='feet'?1.98:study.kind==='spear'?4.55:study.kind==='maul'?4.75:3.95);
 target.copy(r.root.position);
 target.y+=v==='feet'?.43:study.kind==='maul'?1.26:1.02;
 target.z-=v==='feet'?0:.24;
 if(study.execution){
  target.z-=(study.execution.distance+(drill?study.f.z:0))*.46;
  if(v!=='hands'&&v!=='feet'&&study.kind==='maul')target.y+=.12;
 }
 if(v==='contact'||v==='opposite')target.copy(impactFocus);
 if(v==='hands')r.paws[1].mesh.getWorldPosition(target);
 camera.position.set(target.x+distance*Math.sin(angle),target.y+.2*distance,target.z+distance*Math.cos(angle));
 camera.lookAt(target);renderer.render(scene,camera);
 $('timeline').value=study.tick;
 $('finish').disabled=!drill?.ready;
 $('readout').textContent=drill?drill.prompt:'Frame '+study.tick+' · '+(study.execution?.label||study.handling?.label||study.f.phase+' · '+(study.f.combo||'Ready'));
}
function pause(){
 release();
 playing=false;$('play').textContent='Play';acc=0;
}
function seek(n){
 pause();n=Math.min(Number($('timeline').max),Math.max(n,1));
 if(n<study.tick)restart();
 while(study.tick<n)study.step();
 draw();
}
$('cast').onchange=()=>{configure();draw()};
$('weapon').onchange=()=>{configure();draw()};
$('action').onchange=()=>{params.set('action',$('action').value);configure();draw()};
$('timeline').oninput=e=>seek(+e.target.value);
$('play').onclick=()=>{if(playing)pause();else{if(drill&&study.done)restart();playing=true;$('play').textContent='Pause'}};
$('hit').onclick=()=>seek(study.execution.impact+1);
$('prev').onclick=()=>seek(study.tick-1);$('next').onclick=()=>seek(study.tick+1);
$('restart').onclick=()=>{restart();if(!playing)$('play').click();draw()};
$('view').onchange=()=>{offset=0;zoom=1;draw()};
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(drag!==null){offset+=(e.clientX-drag)*.009;drag=e.clientX;draw()}};
canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.55,1.8);draw()};
$('manual').onchange=()=>{configure();draw()};
for(const [id,code] of [['walk','KeyW'],['retreat','KeyS']]){
 $(id).style.touchAction='none';
 $(id).onpointerdown=e=>{e.preventDefault();$(id).setPointerCapture(e.pointerId);keys.add(code)};
 $(id).onlostpointercapture=()=>keys.delete(code);
}
$('finish').onclick=()=>{if(playing&&drill?.ready)press=true};
window.onblur=release;
window.onkeyup=e=>keys.delete(e.code);
window.onkeydown=e=>{
 if(drill){
  if(e.code==='KeyR'&&!e.repeat){$('restart').click();return}
  if(e.code==='KeyJ'&&!e.repeat&&playing&&drill.ready)press=true;
  if(e.code==='KeyW'||e.code==='KeyS')keys.add(e.code);
  if(e.code==='ArrowLeft'||e.code==='ArrowRight')return;
 }
 if(['INPUT','BUTTON','SELECT'].includes(e.target.tagName))return;
 const key={Space:'play',ArrowLeft:'prev',ArrowRight:'next'}[e.code];
 if(key){e.preventDefault();$(key).click()}
};
configure();draw();
function loop(now){
 if(playing){
  acc+=Math.min(100,now-last)*.06*Number($('rate').value);
  if(acc>=1){
   while(acc>=1){
    if(drill){
     drill.step(Number(keys.has('KeyW'))-Number(keys.has('KeyS')),press);press=false;acc--;
     if(study.done)pause();
    }else if(study.tick>=+$('timeline').max)restart();else{study.step();acc--}}
   draw();
  }
 }
 last=now;requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
