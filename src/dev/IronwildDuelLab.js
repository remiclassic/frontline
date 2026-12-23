import {reviewTools} from './IronwildReviewTools';
import {direct} from './IronwildCinema';
import {fallStage} from './IronwildKnockdown';
import {swordDrills,ShieldReplay,ridgeHeight} from './IronwildShieldReplay';
import {DuelEffects} from './IronwildImpact';
import * as T from 'three/webgpu';
import {SHIELD_BASH} from '../sim/Melee';
import {Duel} from './IronwildDuel';
import {angleDiff,clamp,smoothstep} from '../core/math';

const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const review=params.has('combo');
const inspectLive=!review&&params.has('inspect');
const {LiveDuel}=review?{}:await import('./IronwildLiveDuel');
const {weapons}=review?{}:await import('./IronwildArsenal');
let custom=false;
let frame=0,replay,endFrame=160,offset=0;
function fighter(id,title){
 return '<div class="fighter" id="'+id+'"><div class="name">'+title+' <b>100</b></div><div class="track"><i></i></div><div class="track stamina"><i></i></div><small></small></div>';
}
document.body.innerHTML=`
<style>
body{margin:0;background:#101b22;color:#f7eed8;font:14px system-ui}
main{max-width:1280px;margin:auto;padding:12px 18px}
header,.row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:8px 0}
h1{font:600 19px Georgia;letter-spacing:.09em;margin:0;color:#ffdc9a}
a{color:#9adad3;text-decoration:none}
button,select{font:inherit;color:inherit;border-radius:5px;background:#213846;border:1px solid #55717e;padding:8px 12px;cursor:pointer;margin:0}
button:hover,select:hover{border-color:#f2cb8b}
button{touch-action:none;user-select:none}#start,.down{background:#edc486;color:#10212a;font-weight:650}
#stage{position:relative;isolation:isolate;border-radius:9px;overflow:hidden;user-select:none}
canvas{width:100%;height:auto;max-height:72vh;object-fit:contain;display:block;aspect-ratio:16/9;margin:0;touch-action:none;background:#19252b;outline:none}
#hud{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;background:linear-gradient(#091921e8,transparent);padding:14px 3% 26px;pointer-events:none;text-shadow:0 1px 3px #07131b}
.fighter{width:35%}.name{font-weight:bold;letter-spacing:.05em;display:flex;justify-content:space-between}
.track{height:9px;background:#0c1823ba;border-radius:3px;margin:5px 0;overflow:hidden}
i{display:block;height:100%;background:#56d7ce;transform-origin:left}
#red i{background:#ff866c;transform-origin:right}#red{text-align:right}
.stamina{height:4px}#hud .stamina i{background:#ffdd8b}
#score{font:600 22px Georgia;text-align:center}#range{display:block;font:12px system-ui;color:#ffe19b}
#notice,#prompt{position:absolute;left:50%;transform:translateX(-50%);text-align:center;color:#ffe7aa;background:#102332df;padding:7px 15px;border-radius:5px;font-weight:600;pointer-events:none;white-space:nowrap}
#notice{top:20%}#prompt{bottom:5%}#notice:empty,#prompt:empty{display:none}
#entry{position:absolute;inset:0;background:#08142140;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px}
#entry[hidden]{display:none}#start{padding:12px 30px;font-size:17px}
#caption{padding:6px 12px;background:#101e29d9;border-radius:5px}
#buttons{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:10px 0}
#buttons button{min-height:44px}#buttons b{color:#e8c084;margin-right:6px}#buttons .down b{color:#172936}
p{margin:7px 0;line-height:1.55;color:#b5cbd4;text-align:center}p strong{color:#f1ce99}
@media(max-width:700px){main{padding:5px}#hud{font-size:10px;padding:6px 2% 16px}#score{font-size:16px}.track{margin:2px 0;height:6px}.stamina{height:3px}#notice,#prompt,#caption{font-size:11px}#buttons button{padding:6px 9px}#buttons{gap:4px}button,select{font-size:12px;padding:7px}#notice{top:25%}#prompt{position:static;transform:none;text-align:center;white-space:normal;min-height:16px;padding:4px}p{font-size:12px}}
</style>
<main>
<header><a href="${review?'?duel':'?duel&combo'}">${review?'← Live duel':'Review sword combo · ¼×'}</a><h1>IRONWILD &nbsp; / &nbsp; THE LISTS</h1><a href="?crowd">Crowd ↗</a><a href="?arsenal">Arsenal ↗</a><a href="?v=3">Range ↗</a><a href="/docs/ironwild/v5/index.html">Motion gallery ↗</a><a href="/ironwild.html?v=4">Sword lab ↗</a></header>
<div class="row"><div class="row">
<select id="foe" aria-label="Opponent"><option value="rival">Adaptive rival</option><option value="trainer">Timing drill</option></select>
<select id="shield" aria-label="Shield"><option value="kite">Kite shield</option><option value="buckler">Buckler</option></select>
<select id="camera" aria-label="Camera"><option>Follow</option><option>Cinematic</option><option>Side</option><option>Reverse</option><option>Front</option><option>Hands</option><option>Contact</option><option>Wide</option></select>
<select id="rate" aria-label="Speed"><option value="1">1×</option><option value=".5">½×</option><option value=".25">¼×</option><option value=".1">0.1×</option></select>
<label><input id="sound" type="checkbox" checked> Sound</label>
<label><input id="kick" type="checkbox"> Camera kick</label></div>
<div class="row"><button id="pause">Pause</button><button id="reset">Restart duel</button></div></div>
${review?'':`<div class="row" id="loadout">
<div class="row">
<label>Rabbit <select id="rabbit" aria-label="Rabbit weapon"></select></label>
<label>Otter <select id="otter" aria-label="Otter weapon"></select></label>
<label>Opening <select id="winner"><option value="">Full duel</option><option value="rabbit">Rabbit finishes</option><option value="otter">Otter finishes</option></select></label>
<button id="protector">Restore Protector</button></div>
<div class="row"><output id="liveFrame"></output>
<span id="marks"><button id="blend">Entry</button> <button id="strike">Contact</button> <button id="land">Landing</button> <button id="prev">−1 frame</button></span>
<button id="next">+1 frame</button></div>
</div>`}
<div id="stage">
<canvas id="arena" width="1152" height="648" tabindex="0" aria-label="Rabbit duel"></canvas>
<div id="hud">${fighter('blue','RABBIT')}<div id="score"><span id="points">0 – 0</span><span id="range"></span></div>${fighter('red','OTTER')}</div>
<div id="notice"></div><div id="prompt"></div>
<div id="entry"><button id="start">Start duel</button><span id="caption">You face your opponent automatically.</span></div>
</div>
<div id="buttons"></div>
<p id="combatKeys"><strong>WASD</strong> run and strafe · <strong>Shift</strong> walk · <strong>Left click / J</strong> slash · <strong>Right click / K</strong> guard · <strong>Space</strong> dodge · <strong>P</strong> pause</p>
<p id="protectorMoves">Mix J, U, I and O to chain cuts, thrusts and overheads. Hold L to load an overhead, release to swing. H leaps into an overhead from ready. Q feints during windup. Tap F just before impact to parry from an open stance, then attack to riposte. Guard + attack bashes.</p>
${review?'':'<p id="protectorFalls">Lethal standing hits trigger a paired finisher. Land a bash, overhead, finishing cut or guard break to knock a fighter down. On rising, hold K to guard or tap Space with a direction or J in the last 0.35 seconds.</p><p id="arsenalHelp" hidden></p>'}
</main>`;
const canvas=$('arena'),renderer=new T.WebGPURenderer({canvas,antialias:true,forceWebGL:params.has('webgl'),preserveDrawingBuffer:true});
await renderer.init();renderer.setSize(1152,648,false);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,16/9,.06,68);
scene.background=new T.Color(0x78929d);scene.fog=new T.FogExp2(0x78929d,.049);
scene.add(new T.HemisphereLight(0xffecd1,0xa8c6de,1.66));
for(const [x,z,color,w] of [[5,-3,0xffe2ab,2.14],[-4,4,0xbbe4ff,1.52]]){
 const light=new T.DirectionalLight(color,w);light.position.set(x,6,z);scene.add(light);
}
const cube=new T.BoxGeometry(),mats=new Map();
function prop(geo,c,x,y,z,w=1,h=1,d=1){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.9,flatShading:true}));
 const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);return m;
}
const floorStart=scene.children.length;
prop(cube,0x6d6555,0,-.09,0,60,.18,60);
const sand=new T.CircleGeometry(1,48);
prop(sand,0x897c60,0,.001,0,10,8,1).rotation.x=-Math.PI/2;
for(const r of [2.6,2.69,6.8])prop(new T.RingGeometry(r,r+.039,88),0xcbbb91,0,.004,0).rotation.x=-Math.PI/2;
for(let i=0;i<24;i++){
 const a=i*Math.PI/12;
 prop(cube,0xcbbb91,Math.sin(a)*2.98,.006,Math.cos(a)*2.98,.055,.004,i%3?.12:.37).rotation.y=a;
}
const flatFloor=scene.children.slice(floorStart);
const slope=new T.PlaneGeometry(60,60,240,240);
slope.rotateX(-Math.PI/2);
const vertices=slope.attributes.position;
for(let i=0;i<vertices.count;i++)vertices.setY(i,ridgeHeight(vertices.getX(i),vertices.getZ(i)));
slope.computeVertexNormals();
const hill=prop(slope,0x897c60,0,0,0);
const cone=new T.ConeGeometry(1,1,7);
for(let i=0;i<75;i++){
 const a=i*2.4,r=15+(i*11)%9,h=4+((i*7)%11);
 const x=Math.sin(a)*r,z=Math.cos(a)*r;
 prop(cube,0x483e34,x,1,z,.42,2,.42);
 prop(cone,i%3?0x254642:0x325351,x,h*.43+1,z,1.25+h*.095,h,1.25+h*.095);
}
const boundaryStart=scene.children.length;
const flag=new T.Shape();flag.moveTo(-.42,0);flag.lineTo(.42,0);flag.lineTo(.42,-1.22);flag.lineTo(0,-1.54);flag.lineTo(-.42,-1.22);
const cloth=new T.ShapeGeometry(flag);
for(const s of [-1,1])for(const axis of [0,1]){
 const edge=axis?10.6:8.6,count=axis?8:10;
 for(let i=-count;i<=count;i+=2){
  const x=axis?edge*s:i,z=axis?i:edge*s;
  const tall=i%6===0,h=tall?3.35:1.02;
  prop(cube,0x574236,x,h/2,z,.19,h,.19);
  prop(cube,0xb6894b,x,h,z,.23,.12,.23);
  if(tall){
   const yaw=axis?-s*Math.PI/2:s===1?Math.PI:0;
   const banner=prop(cloth,s===1?0x1a5790:0x942c31,x-(axis?.12*s:0),h-.15,z-(axis?0:.12*s));banner.rotation.y=yaw;
   prop(cube,0xdcb468,x-(axis?.15*s:0),h-.74,z-(axis?0:.15*s),.27,.27,.27).rotation.z=.785;
  }
 }
 for(const y of [.35,.77])prop(cube,0x765740,axis?edge*s:0,y,axis?0:edge*s,axis?.15:21,.16,axis?17:.15);
}
const boundary=scene.children.slice(boundaryStart);
const keys=new Set(),presses=new Set(),inputs={
 KeyW:'↑',KeyA:'←',KeyS:'↓',KeyD:'→',KeyJ:'Slash',KeyU:'Reverse',KeyI:'Thrust',KeyO:'Overhead',KeyQ:'Feint',KeyL:'Load cut',KeyH:'Leap',KeyK:'Guard',KeyF:'Parry',KeyB:'Bash',Space:'Dodge'
};
const bindings=new Map();
let duel,playing=false,started=false,acc=0,previous=0,azimuth=0;
function down(code){
 if(!playing||review)return;
 if(!keys.has(code))presses.add(code);
 keys.add(code);bindings.get(code)?.classList.add('down');
}
function up(code){keys.delete(code);bindings.get(code)?.classList.remove('down')}
function clear(){for(const k of keys)up(k);presses.clear()}
for(const [code,text] of Object.entries(inputs)){
 const b=document.createElement('button');b.innerHTML=(code.startsWith('Key')?'<b>'+code.slice(3)+'</b>':'')+text;
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(code)};
 b.onlostpointercapture=()=>up(code);
 b.oncontextmenu=e=>e.preventDefault();
 bindings.set(code,b);$('buttons').append(b);
}
function sample(){
 const held=k=>keys.has(k),tap=k=>presses.has(k);
 const input={right:+held('KeyD')-held('KeyA'),forward:+held('KeyW')-held('KeyS'),walk:held('ShiftLeft')||held('ShiftRight'),
  attack:tap('KeyJ')||tap('KeyU')||tap('KeyI')||tap('KeyO'),
  side:tap('KeyU')?-1:undefined,strike:tap('KeyI')?'thrust':tap('KeyO')?'overhead':'slash',feint:tap('KeyQ'),charge:held('KeyL'),leap:tap('KeyH'),held:held('KeyJ'),guard:held('KeyK')||tap('KeyK'),parry:tap('KeyF'),bash:tap('KeyB'),dodge:tap('Space')};
 presses.clear();return input;
}
function pause(){
 if(duel?.stage)duel.charge=false;
 if(playing&&duel?.hero.pose.exchange)duel.hero.pose.exchange.charge=0;
 clear();playing=false;acc=0;$('entry').hidden=review||started||inspectLive;$('start').textContent=started?'Resume duel':'Start duel';
 $('pause').textContent=started?'Resume':'Start';
}
const fx=new DuelEffects(scene);
let holdUntil=0,paintImpact=false;
$('kick').checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;
$('sound').onchange=()=>{if($('sound').checked)fx.sound.unlock()};
const tools=review?reviewTools(canvas,()=>draw(0)):null;
function simulate(input,silent=false){
 if(review){
  replay.step(duel);tools.step(duel);
  frame++;
 }else{
  duel.step(1/60,input);
  frame++;
 }
 if(!review&&!silent&&$('kick').checked&&duel.cues.some(c=>c.kind==='parry'||c.kind==='finish')){
  holdUntil=performance.now()+37;paintImpact=true;
 }
 fx.step(1/60,duel.cues,!silent&&$('sound').checked);
}
function run(){
 if($('sound').checked)fx.sound.unlock();
 started=playing=true;previous=performance.now();$('entry').hidden=true;$('pause').textContent='Pause';canvas.focus({preventScroll:true});
}
function restart(){
 frame=0;
 holdUntil=0;tools?.reset();fx.reset();
 if(duel){
  scene.remove(duel.hero.root,duel.rival.root);
  if(duel.stage)scene.remove(duel.stage);
  duel.dispose();
 }
 const seed=review||inspectLive||custom&&$('winner').value?135:undefined;
 duel=custom?new LiveDuel($('shield').value,$('foe').value,seed,$('rabbit').value,$('otter').value,$('winner').value||undefined)
  :new Duel($('shield').value,$('foe').value,seed,!params.has('classic')&&!(review&&$('before').checked));
 if(duel.stage)scene.add(duel.stage);
 hill.visible=review&&$('sequence').value==='ridge';
 flatFloor.forEach(mesh=>mesh.visible=!hill.visible);
 if(hill.visible)duel.hero.ground=duel.rival.ground=ridgeHeight;
 if(!custom){
  duel.liveFalls=!review;
  duel.executions=!review;
 }
 if(review){
  replay=new ShieldReplay($('sequence').value);
  for(const id of ['contact','recover','finish'])$(id).hidden=replay.exchange||replay.special;
  $('comparison').hidden=replay.special||!replay.execution&&!replay.sword||replay.mode==='exchange';
  $('before').nextSibling.textContent=replay.execution?' Original Protector':replay.mode==='spar'?' Before V6':' Before V5';
  duel.rival.pose.before=duel.longsword.before=replay.sword&&!replay.exchange&&$('before').checked;
  $('letgo').hidden=$('touchdown').hidden=replay.mode!=='rabbit2';
  $('follow').hidden=!replay.execution||replay.take!==3;
  duel.hero.deferTrail=duel.rival.deferTrail=!duel.longsword.before;
  duel.hero.protector.legacy=duel.rival.protector.legacy=replay.execution&&$('before').checked;
  offset=replay.special||replay.mode==='spar'?0:replay.sword?31:replay.execution?(replay.mode.startsWith('rabbit')?19:76):replay.ko?68:replay.fall||replay.reaction?69:replay.mode==='run'?46:0;
  endFrame=replay.mode==='ridge'?195:replay.mode==='backcut'?164:replay.special?148:replay.mode==='spar'?1800:replay.exchange?1200:replay.mode==='riseguard'?415:replay.angled?260:replay.mode==='shatter'?286:replay.linked?(replay.mode==='chain'?210:152):replay.sword?112:replay.execution?[0,226,214,298][replay.take]:replay.ko?130:replay.fall?242:replay.reaction?119:replay.movement?170-offset:replay.mode==='combo'?160:244;
  for(const id of ['floor','rise','blocked'])$(id).hidden=!replay.fall;
  $('floor').hidden=!(replay.fall||replay.ko||replay.angled||replay.mode==='shatter');
  $('rise').hidden=!replay.fall&&!replay.angled&&replay.mode!=='shatter';
  $('blocked').hidden=!replay.fall&&replay.mode!=='riseguard';
  $('regain').hidden=!replay.struck;
  $('recover').textContent=replay.sword?'Start':replay.execution?'Start move':replay.ko?'Release':replay.fall?'Guard':'Recovery';
  $('finish').textContent=replay.linked?(replay.mode==='chain'?'Third hit':'Counter hit'):replay.sword?'Recovery':replay.execution?'Knockout':replay.ko?'Settled':replay.fall?'Counter':replay.reaction?(replay.mode==='hitreturn'?'Strike':'Guard'):replay.movement?'Counter':'Finisher';
  $('link').hidden=!replay.linked;
  $('second').hidden=replay.mode!=='chain';
  $('recover').hidden=replay.special||replay.exchange||!replay.sword&&!replay.execution&&!replay.reaction&&!replay.fall&&!replay.ko;
  $('takeoff').hidden=!['brace','left','right','riseevade'].includes(replay.mode);
  $('timeline').max=endFrame;
  for(let i=0;i<92;i++)duel.step(1/60);
  for(let i=0;i<offset;i++)replay.step(duel);
 }
 scene.add(duel.hero.root,duel.rival.root);
 azimuth=duel.yaw;started=false;pause();draw(0);
}
function status(id,f){
 const bar=$(id),meters=bar.querySelectorAll('i');
 bar.querySelector('b').textContent=f.hp;
 meters[0].style.transform='scaleX('+f.hp/100+')';meters[1].style.transform='scaleX('+f.stamina/100+')';
 const striking=f.phase==='windup'||f.phase==='release';
 bar.querySelector('small').textContent=(striking?(f.bashing?'Bash':f.strike+' '+f.combo):f.phase==='idle'&&Math.hypot(f.vx,f.vz)>.3?'Run':f.phase)+' · '+Math.ceil(f.stamina)+' stamina';
}
const lead=new T.Vector3(),other=new T.Vector3(),focus=new T.Vector3(),mark=new T.Vector3(),prior=new T.Vector3();
function handFocus(out,actor,shield){
 actor.spine.getWorldPosition(out);
 out.lerp(actor.paws[shield?0:1].mesh.getWorldPosition(mark),.69);
}
function hitFocus(out,target,source){
 target.spine.getWorldPosition(out);
 out.lerp(target.head.getWorldPosition(mark),.35).lerp(source,.16);
}
function liveCamera(d,view){
 const finish=d.finish,study=finish?.study;
 const opening=$('winner').value==='otter';
 const otter=finish?finish.attacker===d.enemy:opening;
 const blend=finish?smoothstep(0,22,finish.frame):0;
 const switched=otter!==opening;
 const actor=study?.rig||(otter?d.rival:d.hero);
 const target=study?.execution.other||(otter?d.hero:d.rival);
 actor.root.getWorldPosition(lead);
 target.root.getWorldPosition(other);
 const gap=Math.hypot(lead.x-other.x,lead.z-other.z);
 // Preserve the camera side chosen before the lethal hit. If the opponent
 // wins unexpectedly, cross-fade subjects along the same side of the rail.
 const yaw=d.yaw+(opening?Math.PI:0);
 const heavy=custom&&[d.blue.kind,d.red.kind].some(k=>k==='maul'||k==='spear');
 const nearShield=custom&&(opening?d.blue:d.red).kind==='shield';
 focus.copy(lead).lerp(other,.5);
 focus.y+=heavy?1.2:.98;
 let angle=yaw,distance=3.36+gap*.58,rise=.62;
 if(view==='Hands'){
  const shield=custom&&(opening?d.red:d.blue).kind==='shield';
  handFocus(focus,actor,study?study.kind==='shield':shield);
  if(switched){
   handFocus(prior,target,shield);
   focus.lerp(prior,1-blend);
  }
  angle+=(shield||nearShield?-1:1)*(1.96-(switched?.76*blend:0));
  distance=1.74+(switched?.44*Math.sin(Math.PI*blend):0);rise=.29;
 }else if(view==='Contact'){
  hitFocus(focus,target,lead);
  if(switched){
   hitFocus(prior,actor,other);
   focus.lerp(prior,1-blend);
  }
  if(study){
   // In the paired scene both rigs are children of a translated, rotated
   // stage. The contact point itself is in the attacker's local frame.
   const execution=study.execution;
   actor.root.localToWorld(mark.copy(execution.point));
   const proximity=Math.max(0,1-Math.abs(finish.frame-execution.impact)/15);
   focus.lerp(mark,proximity*proximity*(3-2*proximity));
  }
  angle+=(nearShield?-1:1)*(1.22+(switched?.68*blend:0));
  distance=2.12-.28*blend;rise=nearShield?.64:.46;
 }else if(view==='Front'){
  angle+=Math.PI-.47;
  focus.y-=.23*blend;
  distance+=.6*blend;
 }
 else if(view==='Reverse')angle-=1.53;
 else if(view==='Side')angle+=1.53;
 else if(view==='Follow'||view==='Cinematic'){
  angle=azimuth+.43;rise=1.6;
  focus.y-=blend*(heavy?.38:.2);
  distance+=blend*.6;
 }else{angle+=.68;distance+=2.4;rise=4.25}
 if(heavy&&view!=='Hands'&&view!=='Contact')distance+=.54;
 camera.position.set(focus.x+distance*Math.sin(angle),focus.y+rise,focus.z+distance*Math.cos(angle));
 camera.lookAt(focus);
}
function draw(dt){
 const d=duel,m=d.match,p=d.player,e=d.enemy;
 const a=d.hero.root.position,b=d.rival.root.position;
 const side=$('camera').value==='Side',wide=$('camera').value==='Wide';
 azimuth+=clamp(angleDiff(azimuth,d.yaw)*(1-Math.exp(-dt*11)),-dt*9,dt*9);
 const yaw=azimuth+(side?1.53:wide?.68:.43),gap=d.distance;
 const dist=(side?3.2:wide?5.6:3.08)+gap*(side?.57:.64);
 const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
 camera.position.set(x+dist*Math.sin(yaw),1.12+dist*(side?.17:wide?.65:.38),z+dist*Math.cos(yaw));
 if(!review){
  const view=$('camera').value;
  if(custom||['Reverse','Front','Hands','Contact'].includes(view))liveCamera(d,view);
  else camera.lookAt(x,.94,z);
  // Ease through the practice-round reset, after the final recovery.
  const opacity=custom&&m.phase==='break'?smoothstep(0,.28,m.time):
   custom&&m.phase==='ready'&&m.round>1?smoothstep(0,.26,1.5-m.time):1;
  canvas.style.opacity=String(opacity);
  $('liveFrame').textContent='F'+frame+(d.finish?' · '+d.finish.study.execution.label:'');
 }
 else{
  const view=$('camera').value,close=view==='Hands'||view==='Shield';
  const actor=$('subject').value;
  const otter=actor==='Auto'?replay.sword||replay.mode.startsWith('otter'):actor==='Otter';
  const subject=otter?b:a;
  d.rival.root.visible=otter||view!=='Front';
  d.hero.root.visible=!otter||view!=='Front';
  const bearing=d.yaw+(otter?Math.PI:0)+({Front:2.69,Rear:.4,Side:1.57,Shield:-1.82,Hands:1.95,Feet:1.32}[view]??1.57);
  const radius=replay.ko&&!close?3.6:close?1.66:view==='Feet'?2.04:3.23;
  const focus=replay.ko?.76:view==='Feet'?.49:close?1.08:.99;
  const cx=otter?subject.x:replay.ko?subject.x:a.x-.25*Math.sin(d.yaw),cz=otter?subject.z:replay.ko?subject.z:a.z-.25*Math.cos(d.yaw);
  camera.position.set(cx+radius*Math.sin(bearing),focus+(view==='Feet'?.17:.42),cz+radius*Math.cos(bearing));
  if(view==='Overhead'){
   camera.position.set(cx+.22*Math.sin(d.yaw),focus+(replay.ko?3.97:2.76),cz+.22*Math.cos(d.yaw));
  }
  if(view==='Footwork'){
   // World-fixed bearing makes the orbit and plant positions readable.
   camera.position.set(x+3.14+.34*d.distance,3.16,z+1.48);
   camera.lookAt(x,.81,z);
  }else camera.lookAt(cx,focus,cz);
  $('timeline').value=frame;
  const planted=d.hero.support.map((foot,i)=>foot.planted?(i?'R':'L'):'').join('');
  const motion=p.phase==='dodge'?'Dodge':p.evadeCounter?'Counter · '+p.phase:p.phase==='guard'?'Guard':p.phase==='windup'?'Return · windup':p.phase!=='idle'?p.phase:Math.hypot(p.vx,p.vz)<.3?'Ready':Math.abs(d.hero.pose.lane)>.35?'Strafe':'Run';
  if(replay.sword){
   if(view==='Grip'){
    const rig=otter?d.rival:d.hero;
    const aim=rig.spine.getWorldPosition(new T.Vector3()).lerp(rig.weapon.getWorldPosition(new T.Vector3()),.42);
    aim.y+=.13;
    const wristYaw=d.yaw+(otter?1.42:2.05);
    camera.position.set(aim.x+1.7*Math.sin(wristYaw),aim.y+.26,aim.z+1.7*Math.cos(wristYaw));
    camera.lookAt(aim);
   }else if(replay.mode==='shatter'&&view==='Side'){
    camera.position.set(x+3.9*Math.sin(d.yaw+.98),1.91,z+3.9*Math.cos(d.yaw+.98));
    camera.lookAt(x,.82,z);
   }else if(view==='Side'||view==='Cinematic'){
    camera.position.set(x+3.83*Math.sin(d.yaw+1.46),1.42,z+3.83*Math.cos(d.yaw+1.46));
    camera.lookAt(x,.92,z);
   }
   const feet=d.rival.support.map((s,i)=>s.planted?(i?'R':'L'):'').join('');
   const falling=d.falls.has(e);
   const stage=falling?fallStage(e.progress):e.execution?e.execution.attack:e.phase;
   $('readout').textContent='Frame '+frame+' · '+(replay.mode==='backcut'?'Backstep · '+p.phase:replay.special?'Rabbit · '+p.phase:replay.mode==='spar'?'30 s · Rabbit '+p.phase+' '+(d.hero.pose.exchange?.outcome||'')+' · Otter':swordDrills[replay.mode])+' · '+stage+(falling?'':' · Plant '+(feet||'–'));
  }else if(replay.execution){
   d.hero.root.visible=d.rival.root.visible=true;
   const radius=view==='Hands'?2.64:view==='Feet'?2.95:4.48;
   const angle=view==='Cinematic'?d.yaw+1.5+(replay.mode.startsWith('otter')?Math.PI:0):bearing+(view==='Front'?.3:0);
   camera.position.set(x+radius*Math.sin(angle),view==='Feet'?.55:1.58,z+radius*Math.cos(angle));
   if(view==='Overhead')camera.position.set(x+.12,6.15,z+.1);
   const mover=subject;
   const close=view==='Hands'||view==='Feet';
   const tx=close?.7*mover.x+.3*x:x,tz=close?.7*mover.z+.3*z:z;
   camera.position.x+=tx-x;camera.position.z+=tz-z;
   camera.lookAt(tx,view==='Feet'?.36:.86,tz);
   if(view==='Grip'){
    const otterMove=otter;
    const rig=otterMove?d.rival:d.hero;
    const hands=rig.paws[1].mesh.getWorldPosition(new T.Vector3());
    if(otterMove)hands.lerp(rig.paws[0].mesh.getWorldPosition(new T.Vector3()),.5);
    const aim=rig.spine.getWorldPosition(new T.Vector3()).lerp(hands,.72);
    aim.y+=.13;
    const yaw=d.yaw+(otterMove?Math.PI:0)+(otterMove?-2.04:2.04);
    camera.position.set(aim.x+1.62*Math.sin(yaw),aim.y+.27,aim.z+1.62*Math.cos(yaw));
    camera.lookAt(aim);
   }
   const pair=p.execution||e.execution;
   if(view==='Blade'||view==='Reverse blade'){
    const victim=replay.mode.startsWith('otter')?d.hero:d.rival;
    const center=victim.spine.getWorldPosition(new T.Vector3())
     .lerp(victim.head.getWorldPosition(new T.Vector3()),.55);
    const angle=d.yaw+(view==='Blade'?1.26:-1.88);
    camera.position.set(center.x+2.05*Math.sin(angle),center.y+.61,center.z+2.05*Math.cos(angle));
    camera.lookAt(center);
   }
   $('readout').textContent='Frame '+frame+' · '+(pair?pair.attack.replace('_',' ')+' · '+Math.floor(pair.frame)+' / '+pair.end:'Approach');
  }else if(replay.ko){
   const age=frame+offset-1-replay.contact;
   const state=replay.contact<0?'Approach':age<7?'Impact':age<29?'Release':age<71?'Landing':'Settled';
   $('readout').textContent='Frame '+frame+' · '+state;
  }else if(replay.fall){
   const stage=p.phase==='stagger'?fallStage(p.progress):p.phase;
   $('readout').textContent='Frame '+frame+' · '+stage+' · '+p.hp+' HP';
  }else if(replay.reaction){
   const state=p.phase==='stagger'?(p.impact?.kind==='break'?'Guard broken':'Stagger'):p.phase==='windup'&&replay.contact>=0?'Counter':p.phase;
   $('readout').textContent='Frame '+frame+' · '+state+' · '+p.hp+' HP · '+Math.ceil(p.stamina)+' stamina · Plant '+(planted||'–');
  }else $('readout').textContent='Frame '+frame+' / '+endFrame+' · '+(replay.movement?motion+' · Plant '+(planted||'–'):p.bashing?'Bash · '+p.phase:p.phase==='guard'?(p.riposte?'Parry':'Block'):p.combo?['','Cut','Return','Finisher'][p.combo]+' · '+p.phase:'Ready');
 }
 if(review&&$('camera').value==='Grip'&&!replay.sword&&!replay.execution){
  const auto=replay.mode==='otterko';
  const focus=$('subject').value;
  const rival=focus==='Auto'?auto:focus==='Otter';
  const rig=rival?d.rival:d.hero;
  const aim=rig.spine.getWorldPosition(new T.Vector3()).lerp(rig.paws[1].mesh.getWorldPosition(new T.Vector3()),.58);
  const angle=d.yaw+(rival?1.42:2.05);
  camera.position.set(aim.x+1.52*Math.sin(angle),aim.y+.32,aim.z+1.52*Math.cos(angle));
  camera.lookAt(aim);
 }
 if(review&&$('solo').checked){
  const focus=$('subject').value;
  d.rival.root.visible=focus==='Auto'?replay.sword||replay.mode.startsWith('otter'):focus==='Otter';
  d.hero.root.visible=!d.rival.root.visible;
 }
 const execution=p.execution||e.execution;
 const cinematic=$('camera').value==='Cinematic'||(!review&&$('camera').value==='Follow'&&$('kick').checked);
 if(execution&&cinematic&&!d.finish)direct(camera,execution,d);
 if($('kick').checked)fx.camera(camera);
 tools?.draw(d,camera,$('camera').value,x,z);
 // Hide only the near edge if the chase camera crosses a rail.
 for(const prop of boundary){
  const px=prop.position.x,pz=prop.position.z;
  prop.visible=!(Math.abs(px)>10.2&&Math.sign(px)*camera.position.x>10.2||
    Math.abs(pz)>8.2&&Math.sign(pz)*camera.position.z>8.2);
 }
 renderer.render(scene,camera);
 status('blue',p);status('red',e);
 $('points').textContent=d.wins+' – '+d.losses;
 $('range').textContent=d.distance.toFixed(1)+' m · '+(p.shield!=='none'&&d.distance<=SHIELD_BASH.reach?'Bash range':d.distance<=p.stats.reach?(custom?'In reach':'Sword range'):'Close in');
 if(d.finish){
  const blue=d.finish.attacker===p;
  $(blue?'blue':'red').querySelector('small').textContent=d.finish.study.execution.name;
  $(blue?'red':'blue').querySelector('small').textContent=(blue?e:p).hp?'Defending':'Defeated';
  $('range').textContent='Finisher · F'+d.finish.frame;
 }
 const active=m.phase==='fight';
 $('notice').textContent=!started||d.finish?'':m.phase==='ready'?'Ready  ·  '+Math.ceil(m.time):!active?(m.winner===0?'Round won':m.winner===1?'Round lost':'Draw'):d.elapsed<d.until?d.message:'';
 const rising=d.falls.has(p);
 const exit=d.exitMove?.dodge?'Dodge queued':d.exitMove?.attack?'Strike queued':d.hero.pose.guardRequested?'Guard ready':'K guard · Space dodge · J strike';
 $('prompt').textContent=!active||p.execution||d.finish?'':d.hero.pose.exchange?.charge?'Overhead · release L':rising?(p.remaining<=.35?exit:fallStage(p.progress)):d.falls.has(e)?'Opponent · '+fallStage(e.progress):p.riposte>0?'Riposte  ·  J':p.evadeWindow>0?'Counter  ·  J':p.parry>0?'Parry window':d.chain?'Chain  ·  J':e.phase==='windup'?'Incoming  ·  '+e.strike:p.phase==='guard'?(p.shield==='none'?'Guard':d.distance<=SHIELD_BASH.reach?'Guard  ·  B to bash':'Guard  ·  Step in to bash'):'';
}
$('start').onclick=run;$('pause').onclick=()=>playing?pause():run();
$('reset').onclick=()=>{restart();run()};
$('shield').onchange=$('foe').onchange=restart;
$('camera').onchange=()=>draw(0);
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onmousedown=e=>{if(e.button===0||e.button===2){e.preventDefault();down(e.button===0?'KeyJ':'KeyK')}};
window.addEventListener('mouseup',e=>up(e.button===0?'KeyJ':'KeyK'));
window.onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='KeyP'||e.code==='Escape'){if(!e.repeat)playing?pause():run();return}
 if(!playing||!(e.code in inputs||e.code.startsWith('Shift')))return;
 e.preventDefault();if(!e.repeat)down(e.code);
};
window.onkeyup=e=>up(e.code);
window.onblur=()=>{if(playing)pause()};
document.onvisibilitychange=()=>{if(document.hidden&&playing)pause()};
function seek(target){
 pause();
 target=clamp(target,0,endFrame);
 if(target<frame)restart();
 while(frame<target)simulate({},true);
 draw(0);
}
if(review){
 $('camera').insertAdjacentHTML('beforebegin','<label>Focus <select id="subject"><option>Auto</option><option>Otter</option><option>Rabbit</option></select></label>');
 $('subject').value=['Rabbit','Otter'].includes(params.get('focus'))?params.get('focus'):'Auto';
 $('subject').onchange=()=>draw(0);
 $('foe').value='trainer';$('foe').hidden=true;
 $('foe').insertAdjacentHTML('afterend','<select id="sequence" aria-label="Sequence"><option value="combo">Sword combo</option><option value="block">Block → combo</option><option value="parry">Parry → riposte</option><option value="bash">Bash → combo</option><option value="run">Run → block</option><option value="circle">Circle → block</option><option value="brace">Dodge → block</option><option value="left">Left dodge → counter</option><option value="right">Right dodge → counter</option><option value="hitguard">Hit → guard</option><option value="hitdodge">Hit → dodge → guard</option><option value="hitreturn">Interrupted cut → counter</option><option value="break">Guard break → guard</option><option value="fall">Knockdown → guard → counter</option><option value="rabbitko">Rabbit knockout</option><option value="otterko">Otter knockout</option></select>');
 $('sequence').add(new Option('Hillside · circle and strike','ridge'));
 $('sequence').add(new Option('Backstep → counter thrust','backcut'));
 $('sequence').add(new Option('Leaping overhead','leap'));
 $('sequence').add(new Option('Load and release','charge'));
 $('sequence').add(new Option('Mixed attacks · 30 s','spar'));
 for(const actor of ['Rabbit','Otter'])for(let take=1;take<=3;take++){
  $('sequence').add(new Option(actor+' finisher '+take,actor.toLowerCase()+take));
 }
 for(const [key,label] of Object.entries(swordDrills))$('sequence').add(new Option('Otter · '+label,key));
 $('sequence').value=params.get('combo');
 if(!$('sequence').value)$('sequence').value='combo';
 $('sequence').onchange=$('shield').onchange=()=>{restart();run()};
 $('camera').innerHTML=['Cinematic','Grip','Blade','Reverse blade','Side','Front','Rear','Hands','Shield','Overhead','Feet','Footwork','Three-quarter','Orbit'].map(v=>'<option>'+v+'</option>').join('');
 $('camera').value=params.get('view')||(/^(rabbit|otter)[123]$/.test($('sequence').value)?'Cinematic':null)||(['run','circle','brace','left','right'].includes($('sequence').value)?'Footwork':'Side');
 if(!$('camera').value)$('camera').value='Side';
 $('rate').value=({'1':'1','0.5':'.5','0.1':'.1'})[params.get('speed')]||'.25';$('kick').checked=$('camera').value==='Cinematic'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;$('sound').checked=false;
 $('buttons').innerHTML='<button id="back">−1 frame</button><button id="next">+1 frame</button><input id="timeline" aria-label="Combo frame" type="range" min="0" max="160" value="0" style="width:38%"><button id="takeoff">Dodge</button><button id="contact">Contact</button><button id="floor">Ground</button><button id="rise">Get up</button><button id="blocked">Block</button><button id="letgo">Sword release</button><button id="touchdown">Landing</button><button id="follow">Follow-through</button><label id="comparison"><input id="before" type="checkbox"> Before</label><button id="recover">Recovery</button><button id="regain">Recovered</button><button id="link">Next windup</button><button id="second">Second hit</button><button id="finish">Finisher</button><output id="readout"></output>';
 $('buttons').insertAdjacentHTML('afterend','<div class="row"><label><input type="checkbox" id="repeat" checked> Loop</label><label><input type="checkbox" id="solo"> Isolate focus</label><label><input type="checkbox" id="inspect"> Rig + trails</label><label><input type="checkbox" id="reach"> Contact area</label><small id="key">Orbit · drag to turn, scroll to zoom</small></div>');
 $('solo').checked=params.has('solo');$('solo').onchange=()=>draw(0);
 $('inspect').checked=params.has('inspect');
 function diagnostics(){
  $('key').textContent=$('inspect').checked?'Pink grip targets · Green grounded · Red lifted · White estimated balance · Gold blade tip · Orange contact samples':'Orbit · drag to turn, scroll to zoom';
  tools.reset();draw(0);
 }
 $('reach').onchange=()=>{if($('reach').checked)$('inspect').checked=true;diagnostics()};
 $('inspect').onchange=()=>{if(!$('inspect').checked)$('reach').checked=false;diagnostics()};
 document.querySelectorAll('main p').forEach(p=>p.hidden=true);
 for(const id of ['hud','prompt','notice'])$(id).style.display='none';
 $('reset').textContent='Replay';
 $('timeline').oninput=e=>seek(Number(e.target.value));
 $('back').onclick=()=>seek(frame-1);
 $('next').onclick=()=>seek(frame+1);
 function jump(key){
  pause();
  while(replay[key]<0&&frame<endFrame)simulate({},true);
  if(replay[key]>=0)seek(replay[key]+1-offset);
 }
 $('takeoff').onclick=()=>jump('dodge');
 for(const id of ['floor','rise','blocked'])$(id).onclick=()=>jump(id);
 $('before').onchange=()=>{const at=frame;restart();seek(at)};
 // The capture runs at 30 fps and the review timeline at 60 Hz.
 $('letgo').onclick=()=>{
  jump('contact');
  const pair=duel.enemy.execution;
  const remaining=duel.drops[0].release-(pair.frame-pair.impact)/30;
  seek(frame+Math.ceil(60*remaining));
 };
 $('touchdown').onclick=()=>{jump('entry');seek(frame+2*40)};
 $('follow').textContent='Blade impact';
 $('follow').onclick=()=>{jump('entry');seek(frame+118)};
 $('recover').onclick=()=>jump(replay.sword||replay.execution?'entry':replay.ko?'release':'recovered');
 $('regain').onclick=()=>jump('recovered');
 $('link').onclick=()=>jump('counter');
 $('second').onclick=()=>jump('second');
 $('finish').onclick=()=>jump(replay.sword||replay.execution?'end':replay.ko?'settle':replay.fall||replay.reaction?'stable':replay.movement?'counter':'finisher');
 $('contact').onclick=()=>replay.mode==='combo'?seek(42):jump('contact');
}
function updateLoadout(){
 const shield=!custom||$('rabbit').value==='shield';
 const drill=!!$('winner').value;
 $('shield').hidden=!shield&&$('otter').value!=='shield';
 bindings.get('KeyB').hidden=!shield;
 $('protector').disabled=!custom;
 $('foe').disabled=drill;
 $('marks').hidden=!drill;
 $('protectorMoves').hidden=$('protectorFalls').hidden=custom;
 $('arsenalHelp').hidden=!custom;
 $('arsenalHelp').textContent=drill?
  'Scripted opening · Select Full duel to control the rabbit. Pause and use +1 frame to inspect the finish.':
  'Arsenal duel · J / U alternate sides, I thrusts and O strikes overhead. L on release and H both trigger a grounded overhead. No leap or knockdown in this mode. Q feints and F parries. A lethal hit starts the winner’s paired finish.';
 bindings.get('KeyH').lastChild.textContent=custom?'Overhead':'Leap';
 bindings.get('KeyL').lastChild.textContent=custom?'On release':'Load cut';
 $('buttons').style.display=drill?'none':'';
 $('combatKeys').hidden=drill;
 $('caption').textContent=custom?weapons[$('rabbit').value]+'  vs  '+weapons[$('otter').value]:'You face your opponent automatically.';
}
// Only seeded openings can be reconstructed. Never seek a player's
// unscripted match or synthesize extra attacks during active combat.
function liveMark(mark){
 if(!$('winner').value)return;
 const previous=Math.max(0,frame-1);
 restart();started=true;pause();
 if(mark==='prev'){
  while(frame<previous)simulate({},true);
 }else{
  while(!duel.finish&&frame<400)simulate({},true);
  if(duel.finish){
   const e=duel.finish.study.execution;
   const target=mark==='blend'?0:e.impact+(mark==='land'?e.duration:0);
   while(duel.finish&&duel.finish.frame<target)simulate({},true);
  }
 }
 azimuth=duel.yaw;
 draw(0);
}
function liveStep(input={}){
 started=true;
 pause();
 simulate(input,true);
 return frame;
}
if(!review){
 for(const id of ['rabbit','otter']){
  const list=$(id);
  list.add(new Option(id==='rabbit'?'Protector · shield':'Protector · longsword',''));
  list.options[0].disabled=true;
  for(const [key,name] of Object.entries(weapons))list.add(new Option(name,key));
  if(Object.hasOwn(weapons,params.get(id)))list.value=params.get(id);
 }
 if(['rabbit','otter'].includes(params.get('winner')))$('winner').value=params.get('winner');
 function configure(){
  custom=!!($('rabbit').value||$('otter').value||$('winner').value);
  if(custom){
   if(!$('rabbit').value)$('rabbit').value='shield';
   if(!$('otter').value)$('otter').value='longsword';
  }
  updateLoadout();
 }
 function restartLive(){
  const resume=playing||!!$('winner').value;
  configure();
  restart();
  if(resume&&!inspectLive)run();
 }
 configure();
 for(const id of ['rabbit','otter','winner','shield','foe'])$(id).onchange=restartLive;
 $('protector').onclick=()=>{
  for(const id of ['rabbit','otter','winner'])$(id).value='';
  restartLive();
 };
 for(const id of ['prev','blend','strike','land'])$(id).onclick=()=>liveMark(id);
 $('next').onclick=()=>{liveStep();draw(1/60)};
 $('reset').onclick=()=>{restart();if(!inspectLive)run()};
 if([...$('camera').options].some(o=>o.value===params.get('view')))$('camera').value=params.get('view');
 else if($('winner').value)$('camera').value='Side';
 const speed=[...$('rate').options].find(o=>Number(o.value)===Number(params.get('speed')));
 if(speed)$('rate').value=speed.value;
 else if($('winner').value)$('rate').value='.25';
 if(inspectLive||$('winner').value)$('kick').checked=$('sound').checked=false;
}
if(params.has('drill'))$('foe').value='trainer';
if(params.has('side'))$('camera').value='Side';
restart();
if(review){
 $('inspect').onchange();
 if(params.has('cut')&&replay.execution){
  $(replay.take===3?'follow':'contact').click();
  seek(frame-14);run();
 }else if(params.has('frame'))seek(Number(params.get('frame'))||0);
 else run();
}else{
 window.liveStudy={
  get duel(){return duel},get frame(){return frame},get playing(){return playing},
  step:liveStep,draw:()=>draw(0),
  view(name){
   if(![...$('camera').options].some(o=>o.value===name))throw new Error('Unknown live view '+name);
   $('camera').value=name;
   draw(0);
  }
 };
 if($('winner').value&&params.get('at')==='contact')liveMark('strike');
 else if($('winner').value&&!inspectLive){
  // Let the initial arena submission finish before starting the slow
  // motion clock. Avoid counting pipeline creation as a gameplay frame.
  if(renderer.backend.isWebGPUBackend){
   const initial=duel;
   await renderer.backend.device.queue.onSubmittedWorkDone();
   await new Promise(resolve=>requestAnimationFrame(resolve));
   if(duel===initial&&!started)run();
  }else run();
 }
}
function loop(now){
 const dt=clamp((now-previous)/1000,0,.1);previous=now;
 if(playing){
  acc+=dt*Number($('rate').value);
  while(acc>=1/60){
   if(review&&frame>=endFrame){if($('repeat').checked){restart();run()}else pause();break}
   simulate(sample());acc-=1/60;
  }
  // Render the contact sample, then retain that image briefly. Input,
  // simulation, effects and timers continue at their normal cadence.
  if(review||now>=holdUntil||paintImpact)draw(dt);
  paintImpact=false;
 }
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.duelStudy={get duel(){return duel},get playing(){return playing}};


