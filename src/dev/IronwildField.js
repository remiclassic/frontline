import {CLASS_CHARACTER} from '../sim/CreatureMovement';
import * as T from 'three/webgpu';
import {V2Rig,crates} from './IronwildV2Rig';
import {programs,directions,lengthOf} from './IronwildPrograms';
import {firearms} from './IronwildRange';
import {WEAPONS} from '../config';
const params=new URLSearchParams(location.search),$=id=>document.getElementById(id);
document.body.innerHTML=`
<style>
body{margin:0;background:#101820;color:#ece4d4;font:14px system-ui}
main{max-width:1450px;margin:auto;padding:14px 22px}
header,.row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
header{justify-content:space-between;margin-bottom:12px}
h1{margin:0;font:600 18px Georgia;letter-spacing:.1em;color:#ffd89a}
a{color:#a4dbd6;text-decoration:none}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 253px;gap:16px}
canvas{width:100%;height:auto;display:block;aspect-ratio:16/9;margin:0;touch-action:none;cursor:grab}
aside,.bar{background:#192630;padding:12px;border-radius:7px}
aside{display:flex;flex-direction:column;gap:9px}
label,small{color:#b1c2cd;font-size:12px}
button,select{font:inherit;color:#fbf2da;background:#243844;border:1px solid #46616c;border-radius:5px;padding:7px;margin:0;cursor:pointer}
button:hover,select:hover{border-color:#edc383}
select{min-width:0;max-width:100%}aside select{width:100%}
input{accent-color:#e8b566;vertical-align:middle}
#seek{flex:1;min-width:90px}
#stats{display:block;margin:9px 0;color:#9ce3d6;font:13px monospace}
#free{background:#ebbf7d;color:#1c242a;font-weight:bold}
summary{cursor:pointer;color:#f2c988}p{line-height:1.6;margin:8px 0}
#stage{position:relative;overflow:hidden;border-radius:7px}
#tag,#other{position:absolute;top:12px;left:14px;background:#132431d9;border-radius:4px;letter-spacing:.07em;padding:6px 10px;pointer-events:none}
#other{left:52%}#keys{color:#becbd2;font-size:13px}#keys b{color:#f0c994}
#touch button{touch-action:none;margin:3px}
@media(max-width:850px){.layout{display:block}main{padding:8px}aside{margin-top:12px;display:grid;grid-template-columns:1fr 1fr}aside details{grid-column:1/-1}}
</style>
<main><header><h1>IRONWILD &nbsp; / &nbsp; FIELD STUDY &nbsp; 03</h1><a href="/ironwild.html?duel"><strong>Play duel ↗</strong></a><div class="row"><a href="/ironwild.html?v=4">Sword and shield</a> · <a href="/ironwild.html?v=3&sequence=Sword%20study&compare">Sword comparison</a> · <a href="/ironwild.html">V1 combat</a> · <a href="/motion.html">Motion library</a><button id="free">Take control</button></div></header>
<div class="layout"><section>
<div class="row" style="margin-bottom:10px"><select id="species" aria-label="Character"></select><select id="program" aria-label="Sequence"></select><select id="weapon" aria-label="Weapon"></select><select id="view" aria-label="Camera"></select></div>
<div id="stage"><canvas id="screen" width="960" height="540"></canvas><span id="tag"></span><span id="other" hidden></span></div>
<output id="stats"></output>
<div class="bar row"><button id="play">Pause</button><button id="restart">Replay</button><button id="prev">−1</button><button id="next">+1</button><input type="range" id="seek" min="1" step="1" aria-label="Frame"><select id="rate" aria-label="Playback speed"></select></div>
<div id="touch" hidden></div>
<p id="keys"><b>WASD</b> move · <b>Shift</b> sprint · <b>Alt</b> walk · <b>C</b> crouch · <b>Q/E</b> turn · <b>Space</b> dodge · <b>R</b> reload · <b>X</b> switch · <b>V</b> swap camera shoulder (Follow / Shoulder) · <b>Z/F</b> lean left/right · <b>B</b> lower bow without shooting<br>Hold right mouse to aim and drag to turn. Left mouse fires. With the bow, hold then release to shoot. Drag in Orbit to inspect.</p>
</section><aside>
<label>Animation source<select id="source"></select></label>
<label><input id="compare" type="checkbox"> Side by side · previous / selected</label>
<label>Travel direction<select id="dir"></select></label>
<label>Movement speed <output id="paceLabel">1×</output><input id="pace" type="range" value="1" min=".4" max="1.35" step=".05" style="width:100%"></label>
<label><input type="checkbox" id="secondary" checked> Additional ear motion</label>
<label><input type="checkbox" id="ik" checked> Refined grip IK</label>
<label><input type="checkbox" id="feet"> Sole contact</label>
<label><input type="checkbox" id="hands"> Hands and grip targets</label>
<label><input type="checkbox" id="blend"> Blend weights</label>
<output id="meters"></output>
<details><summary>Individual overrides</summary><div id="overrides"></div><button id="clear">Clear overrides</button></details>
<small>Reference clips show unarmed bone motion. V1 uses the original grip study. Bow uses V1 where no production clip exists.</small></aside></div></main>`;
function options(el,list){for(const v of list)el.add(new Option(v,v))}
const versions=['V3','V2','Production','V1','Quaternius','KayKit'];
options($('source'),versions);options($('program'),Object.keys(programs));
options($('species'),Object.keys(CLASS_CHARACTER));
for(const op of $('species').options)op.textContent=CLASS_CHARACTER[op.value];
$('species').value=Object.keys(CLASS_CHARACTER).find(k=>CLASS_CHARACTER[k]===params.get('species'))??'medic';
options($('weapon'),[...firearms,'bow']);
for(const op of $('weapon').options)op.textContent=WEAPONS[op.value]?.name??'Recurve bow';
options($('view'),['Quarter','Follow','Side','Front','Rear','Shoulder','Orbit','Support side','Wrists','Boots']);
options($('dir'),directions);options($('rate'),[1,.5,.25,.1,1.5]);
for(const op of $('rate').options)op.textContent=op.value+'×';
const overrides={};
for(const k of ['Travel','Aim','Fire','Crouch','Reload','Bow','Melee',...new Set(Object.values(programs).flat().map(c=>c[1]))]){
 const label=document.createElement('label'),el=document.createElement('select');
 label.textContent=k;label.append(el);$('overrides').append(label);
 options(el,['Inherit',...versions]);el.onchange=()=>{overrides[k]=el.value==='Inherit'?'':el.value;refresh()};
}
$('clear').onclick=()=>{for(const el of $('overrides').querySelectorAll('select'))el.selectedIndex=0;for(const k in overrides)delete overrides[k];refresh()};
const canvas=$('screen'),renderer=new T.WebGPURenderer({canvas,antialias:true,preserveDrawingBuffer:true,forceWebGL:params.has('webgl')});
await renderer.init();renderer.setSize(960,540,false);
const backend=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2';
const world=new T.Scene(),camera=new T.PerspectiveCamera(40,16/9,.035,95);
world.background=new T.Color(0x93b4c0);world.fog=new T.FogExp2(0x93b4c0,.045);
world.add(new T.HemisphereLight(0xfff4dc,0xa7c0d0,1.7));
const sun=new T.DirectionalLight(0xffedca,2.25);sun.position.set(4,7,-5);world.add(sun);
const rim=new T.DirectionalLight(0xc4e2ff,1.3);rim.position.set(-4,3,4);world.add(rim);
const box=new T.BoxGeometry(),wood=0x835740;
function mesh(geo,color,x,y,z){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.86}));
 m.position.set(x,y,z);world.add(m);return m;
}
function block(x,y,z,w,h,d,color){
 const m=mesh(box,color,x,y,z);m.scale.set(w,h,d);return m;
}
block(0,-.06,0,120,.12,120,0x536c66);
const grid=new T.GridHelper(110,110,0x829990,0x637c78);grid.position.y=.005;world.add(grid);
for(const x of [-2.5,2.5])for(let z=-48;z<48;z+=2)block(x,.009,z,.055,.008,.68,0xc4b085);
for(const [x,z] of crates){
 block(x,.63,z,1.36,1.26,1.36,wood);
 for(const y of [.1,1.13])block(x,y,z,1.4,.115,1.4,0x42372f);
 for(const dx of [-.59,.59])block(x+dx,.64,z,.105,1.25,1.42,0xad8051);
}
for(let i=1;i<=8;i++)block(-8,i*.075,2.5-i,4,i*.15,1,i%2?0x897a65:0x99876d);
block(8,.54,-1,4,.12,8.09,0x96816a).rotation.x=Math.atan(.15);
for(const x of [-8,8])block(x,.6,-29,4,1.2,48,0x8c806f);
const targets=[];
for(const z of [-9,-18,-29,9,18])for(const x of [-3,3]){
 block(x,.76,z,.12,1.52,.14,wood);
 for(let k=0;k<5;k++){
  const m=mesh(new T.CylinderGeometry(.52-k*.1,.52-k*.1,.08+k*.009,32),k%2?0xf8e2b7:0xb84f39,x,1.32,z);
  m.rotation.x=Math.PI/2;
  if(k===4)targets.push(m);
 }
}
for(let i=0;i<84;i++){
 const x=(i%2?-1:1)*(12+(i*7)%19),z=-51+(i*13)%102,h=3+i%7;
 block(x,1,z,.38,2,.38,wood);
 mesh(new T.ConeGeometry(1.7,h,7),i%3?0x274f49:0x38655b,x,h*.5+1,z);
}
const keys=new Set(),history=[];let yaw=.9,elevation=.18,drag=false,dist=3.7;
const free=()=> $('program').value==='Free control';
function shoot(s){
 for(const m of targets){
  const dx=m.position.x-s.pos.x-s.leanX,dz=m.position.z-s.pos.z-s.leanZ,range=-dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw);
  if(range>0&&Math.abs(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))<.53&&Math.abs(range*Math.tan(s.pitch)-(s.crouch?.45:.08))<.52)m.userData.hit=.2;
 }
}
let rigs=[],n=0,playing=true,acc=0,last=0;
const markers=Array.from({length:6},()=>mesh(new T.SphereGeometry(.044,10,8),0x50fff2,0,0,0));
for(const m of markers){m.material.depthTest=false;m.renderOrder=40}
const shadow=mesh(new T.CircleGeometry(.46,30),0x1b2929,0,0,0);
shadow.rotation.x=-Math.PI/2;shadow.material.transparent=true;shadow.material.opacity=.43;
function reset(){
 for(const r of rigs){world.remove(r.root);r.dispose()}
 const program=$('program').value,id=$('weapon').value;
 const o={cls:$('species').value,id,program,source:$('source').value,pace:+$('pace').value,direction:$('dir').value,secondary:$('secondary').checked,ik:$('ik').checked,overrides,mixed:program.startsWith('E ·')||program==='Sword study',shot:shoot};
 rigs=[new V2Rig(o)];
 if($('compare').checked)rigs.unshift(new V2Rig({...o,source:o.source==='V3'?'V2':id==='bow'?'V1':'Production',overrides:{},shot:null}));
 for(const r of rigs)world.add(r.root);
 for(const m of targets)m.userData.hit=0;
 n=0;acc=0;
 $('seek').disabled=free();$('seek').max=free()?1:Math.round(lengthOf(program)*60);
 $('other').hidden=rigs.length<2;
}
function step(replay=false){
 let input=keys;
 if(free()){
  if(replay&&history[n])input=history[n];
  else {history.length=n;history.push(Object.assign(new Set(keys),{yaw:keys.yaw,pitch:keys.pitch}))}
 }
 for(const r of rigs){r.root.visible=true;r.step(n,input)}
 if(input===keys){keys.delete('CancelDraw');keys.delete('ShoulderTap')}
 keys.yaw=keys.pitch=0;n++;
 for(const m of targets){m.userData.hit-=1/60;m.material.emissive.setHex(m.userData.hit>0?0xffbc52:0)}
}
const focus=new T.Vector3(),otherFocus=new T.Vector3();
function render(){
 const split=rigs.length===2,w=960/rigs.length;
 renderer.setScissorTest(split);
 for(let i=0;i<rigs.length;i++){
  const r=rigs[i],s=r.actor,p=s.pos,view=$('view').value;
  for(const candidate of rigs)candidate.root.visible=candidate===r;
  const shoulder=view==='Shoulder',orbit=view==='Orbit';
  const a=orbit?yaw:s.yaw+({Follow:Math.PI-.38*r.shoulderBlend,Rear:Math.PI,Front:0,Quarter:1.03,'Support side':-1.79,Side:Math.PI/2,Shoulder:Math.PI}[view]);
  const radius=shoulder?1.92:dist*(split&&r.o.mixed?1.19:1),high=shoulder?1.3:1.02;
  const bridge=shoulder?1-r.shoulderBlend*r.shoulderBlend:0;
  const y=p.y+high-.34*r.I.crouch,shift=shoulder?.48*r.shoulderBlend:0;
  const x=p.x+Math.cos(s.yaw)*shift+(shoulder?s.leanX:0);
  const z=p.z-Math.sin(s.yaw)*shift+(shoulder?s.leanZ:0);
  camera.aspect=w/540;camera.updateProjectionMatrix();
  camera.position.set(x+radius*Math.sin(a),y+.16*bridge+radius*(orbit?elevation:shoulder?.075:.16),z-radius*Math.cos(a));
  camera.lookAt(x,y+(shoulder?s.pitch*radius:0),z);
  if(view==='Wrists'||view==='Boots'){
   const hands=view==='Wrists',pair=hands?r.paws:r.boot;
   (hands?pair[0].mesh:pair[0]).getWorldPosition(focus);
   (hands?pair[1].mesh:pair[1]).getWorldPosition(otherFocus);
   focus.lerp(otherFocus,.5);
   const bearing=s.yaw+(hands?(r.bow?1.37:-1.46):1.21),range=(hands?1.35:1.6)*(split?1.48:1);
   camera.position.set(focus.x+range*Math.sin(bearing),focus.y+.24,focus.z-range*Math.cos(bearing));
   camera.lookAt(focus);
  }
  shadow.position.set(p.x,p.y+.018,p.z);
  for(let j=0;j<6;j++){
   const m=markers[j];m.visible=$(j<2?'feet':'hands').checked;
   if(!m.visible)continue;
   if(j>=4){
    m.position.copy(r.hand[j-4]);r.spine.localToWorld(m.position);
    m.scale.setScalar(.54);m.renderOrder=41;m.material.color.setHex(0x172f46);
   }else{
    (j<2?r.boot[j]:r.paws[j-2].mesh).getWorldPosition(m.position);
    m.material.color.setHex(j>=2?0xffc355:r.soles[j]<.025?0x65ffe1:0xff6745);
   }
  }
  renderer.setViewport(i*w,0,w,540);renderer.setScissor(i*w,0,w,540);renderer.render(world,camera);
  $(i?'other':'tag').textContent=r.source+'  /  '+(['KayKit','Quaternius'].includes(r.source)?r.clip:r.label);
 }
 const r=rigs.at(-1),s=r.actor;
 $('stats').textContent=[backend,'F'+n,s.gait.mode,free()&&r.letDown?'Lowering bow':'',free()&&Math.abs(s.lean)>.1?(s.lean>0?'Lean right':'Lean left'):'',s.speed.toFixed(2)+' m/s',r.bow?'Draw '+Math.round(r.drawTime/1.333*100)+'%':s.slot.def.name+' · '+s.slot.ammo+' / '+s.slot.def.mag,s.reloadT?'Reload '+s.reloadT.toFixed(2)+'s':''].filter(Boolean).join('   ·   ');
 $('meters').innerHTML=$('blend').checked?Object.entries({Travel:r.I.move,Crouch:r.I.crouch,Aim:r.aim,Recoil:r.kick,Reload:r.interaction.layers.reload}).map(([k,v])=>k+' <meter min="0" max="1" value="'+v+'"></meter><br>').join(''):'';
 $('seek').value=n;$('play').textContent=playing?'Pause':'Play';
}
function seek(frame){
 playing=false;frame=Math.max(1,Math.min(frame,free()?n+1:+$('seek').max));
 if(frame<n)reset();
 while(n<frame)step(true);
 render();
}
function restart(){
 history.length=0;keys.clear();keys.yaw=keys.pitch=0;
 $('touch').hidden=!free();reset();step();playing=true;render();
}
function refresh(){
 const frame=n;reset();while(n<frame)step(true);render();
}
function programChanged(){
 const p=$('program').value;
 if(!free()){
  if(/bow|draw/i.test(p))$('weapon').value='bow';
  else if($('weapon').value==='bow'&&!['walk','run','sprint','jog','crouch'].includes(p))$('weapon').value='rifle';
 }
 restart();
}
$('program').onchange=programChanged;
$('weapon').onchange=()=>{
 if(!free()){
  if($('weapon').value==='bow')$('program').value='D · Bow combat';
  else if(/draw|bow/i.test($('program').value))$('program').value='A · Rifle patrol';
 }
 restart();
};
$('dir').onchange=$('species').onchange=restart;
for(const id of ['source','compare','secondary','ik'])$(id).onchange=refresh;
for(const id of ['feet','hands','blend'])$(id).onchange=render;
$('pace').oninput=()=>{for(const r of rigs)r.o.pace=+$('pace').value;$('paceLabel').textContent=$('pace').value+'×'};
$('free').onclick=()=>{$('program').value='Free control';$('view').value='Follow';restart()};
$('view').onchange=render;$('seek').oninput=()=>seek(+$('seek').value);
$('play').onclick=()=>{playing=!playing;render()};$('restart').onclick=restart;
$('prev').onclick=()=>seek(n-1);$('next').onclick=()=>seek(n+1);
// Keep a short press even when the laboratory runs at a tenth speed.
function press(code){
 if(code==='KeyB')keys.add('CancelDraw');
 if(code==='KeyV'){
  if(!['Shoulder','Follow'].includes($('view').value))$('view').value='Shoulder';
  keys.add('ShoulderTap');
 }
 keys.add(code);
}
for(const [text,key] of Object.entries({'←':'KeyA','↑':'KeyW','↓':'KeyS','→':'KeyD','Turn L':'KeyQ','Turn R':'KeyE',Sprint:'ShiftLeft',Crouch:'KeyC',Aim:'Aim',Fire:'Fire',Reload:'KeyR',Dodge:'Space',Swap:'KeyX',Shoulder:'KeyV','Lean L':'KeyZ','Lean R':'KeyF','Lower bow':'KeyB'})){
 const b=document.createElement('button');b.textContent=text;
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(key)};
 b.onlostpointercapture=()=>keys.delete(key);
 $('touch').append(b);
}
window.onkeydown=e=>{if(free()){if(!e.repeat)press(e.code);if(['Space','AltLeft'].includes(e.code))e.preventDefault()}};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>{keys.clear();drag=false;if(free())keys.add('CancelDraw')};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=true;if($('view').value!=='Orbit')keys.add(e.button===2?'Aim':'Fire')};
canvas.onpointerup=()=>{drag=false;keys.delete('Aim');keys.delete('Fire')};
canvas.onpointercancel=()=>{keys.add('CancelDraw');canvas.onpointerup()};
canvas.onmousedown=e=>{if($('view').value!=='Orbit')keys.add(e.button===2?'Aim':'Fire')};
window.onmouseup=e=>keys.delete(e.button===2?'Aim':'Fire');
canvas.onpointermove=e=>{
 if(!drag)return;
 if($('view').value==='Orbit'){yaw-=e.movementX*.01;elevation=Math.max(-.1,Math.min(.9,elevation+e.movementY*.006));render()}
 else if(free()){keys.yaw=(keys.yaw||0)-e.movementX*.007;keys.pitch=(keys.pitch||0)-e.movementY*.005}
};
canvas.onwheel=e=>{e.preventDefault();dist=Math.max(2,Math.min(7,dist+e.deltaY*.004));render()};
function loop(now){
 if(playing){
  acc+=Math.min(.1,(now-last)/1000)*+$('rate').value;
  while(acc>=1/60){
   if(!free()&&n>=+$('seek').max)reset();
   step();acc-=1/60;
  }
  render();
 }
 last=now;requestAnimationFrame(loop);
}
$('source').value=params.get('v')==='3'?'V3':'V2';
const preset=params.get('sequence');
if(preset==='Reload study')$('view').value='Support side';
if(preset)$('program').value=Object.keys(programs).find(k=>k===preset||k.startsWith(preset+' ·'))||$('program').value;
if(params.has('compare'))$('compare').checked=true;
if([...$('view').options].some(o=>o.value===params.get('view')))$('view').value=params.get('view');
if([...firearms,'bow'].includes(params.get('weapon')))$('weapon').value=params.get('weapon');
if($('weapon').value==='bow'&&!preset)$('program').value='D · Bow combat';
programChanged();requestAnimationFrame(loop);
window.fieldStudy={seek,get rigs(){return rigs},get frame(){return n},V2Rig,keys};


