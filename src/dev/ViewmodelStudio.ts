import * as T from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CLASS_CHARACTER,characterLabel } from '../render/creatures/Species';
import type { CharacterId } from '../render/creatures/Fox';
import { DEFAULT_FOV, equipmentIds, TUNING_KEY, type Adjustment } from '../render/viewmodel/Poses';
import { WEAPONS } from '../config';
import { Settings } from '../core/Settings';
import { clips, Preview, type Clip } from './ViewmodelPreview';

const $=(id:string)=>document.getElementById(id)!;
const canvas=document.querySelector('canvas')!;
const params=new URLSearchParams(location.search);
const renderer=new T.WebGPURenderer({canvas,antialias:true,forceWebGL:params.has('webgl')});
await renderer.init();
renderer.toneMapping=T.ACESFilmicToneMapping;
const gpu=(renderer.backend as {isWebGPUBackend?:boolean}).isWebGPUBackend;
$('status').textContent='WOODLAND REALMS  /  '+(gpu?'WEBGPU':'WEBGL 2');
const demo=new Preview(), vm=demo.model, {layer}=vm, {scene,camera}=layer;
const settings=new Settings();
demo.options.data.viewFov=settings.data.viewFov;
const orbitCam=camera.clone(), controls=new OrbitControls(orbitCam,canvas);
controls.target.set(0,-.14,-.68);controls.minDistance=.09;controls.maxDistance=3;
orbitCam.position.set(-.68,.29,.13);controls.update();
function choice(title:string,options:readonly string[],value:string,label=(k:string)=>k){
  const row=document.createElement('label'),select=document.createElement('select');
  for(const k of options)select.add(new Option(label(k),k,false,k===value));
  select.onchange=selectPose;
  row.append(title,select);$('choices').append(row);return select;
}
function check(title:string){
  const row=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';row.append(title,box);$('debug').append(row);return box;
}
const character=choice('Character',Object.values(CLASS_CHARACTER),params.get('character')||'badger',k=>characterLabel(k as CharacterId).name);
const item=choice('Equipment',equipmentIds,params.get('item')||'rifle',k=>WEAPONS[k]?.name??'Dressing');
const titles:Partial<Record<Clip,string>>={
  'crawl-fire':'Crawl and fire','wall-aim':'Wall lean and fire',
  reload:'Tactical reload','reload-moving':'Walking reload','reload-empty':'Empty reload',
  'quick-throw':'Quick throw','strafe-aim':'Aimed strafe','impact-left':'Impact from left','impact-right':'Impact from right'
};
const clip=choice('Animation',clips,params.get('clip')||'idle',k=>titles[k as Clip]??k[0].toUpperCase()+k.slice(1));
const steeringRow=document.createElement('label'),steering=document.createElement('input');
steering.type='range';steering.min='-1';steering.max='1';steering.step='.01';steering.value='0';
steering.oninput=()=>{demo.vehicle.steer=steering.valueAsNumber;};
steeringRow.append('Steering',steering);
$('choices').append(steeringRow);
const lighting=choice('Light',['Afternoon','Dusk','Moonlight','Flat'],'Afternoon');
const speed=choice('Playback',['0.1','0.25','0.5','1','1.5','2'],params.get('speed')||'1',k=>k+'×');
speed.onchange=()=>{};
const orbit=check('Orbit view'),skeleton=check('Joints'),sockets=check('Hand contacts'),bounds=check('Equipment bounds'),xray=check('See through equipment'),calm=check('Reduced motion');
const probe=check('Finger crossings in red');
// The equipment lens stays fixed. Move the reference surface through its
// inverse view so the crawl distance and upward look are visible here.
const reference=new T.Group(), surface=new T.GridHelper(12,24,0x729481,0x587671);
reference.add(surface);scene.add(reference);
function drawReference(){
  const wall=demo.clip==='wall-aim';
  reference.visible=!orbit.checked&&(wall||demo.clip==='crawl-fire');
  if(!reference.visible)return;
  reference.quaternion.copy(demo.camera.quaternion).invert();
  surface.rotation.z=wall?Math.PI/2:0;
  if(wall)surface.position.set(.5-demo.player.leanX,-demo.player.eye+demo.player.leanDrop,0);
  else surface.position.set(0,-demo.player.eye,demo.time*demo.player.speed%.5);
}
const ray=new T.Raycaster(),hits:T.Intersection[]=[];
const markers=new T.InstancedMesh(new T.OctahedronGeometry(.0055),new T.MeshBasicMaterial({
  color:0xff3030,transparent:true,depthTest:false
}),40);
const markerMatrix=new T.Matrix4();
markers.frustumCulled=false;markers.renderOrder=24;scene.add(markers);
function crossing(from:T.Vector3,to:T.Vector3,mesh:T.Mesh){
  ray.ray.origin.copy(from);ray.ray.direction.subVectors(to,from);
  ray.far=ray.ray.direction.length();ray.ray.direction.normalize();
  hits.length=0;
  ray.intersectObject(mesh,true,hits);
  if(hits.length)markers.setMatrixAt(markers.count++,markerMatrix.makeTranslation(hits[0].point));
}
const wire=new T.MeshBasicMaterial({color:0x8acaca,wireframe:true,transparent:true,opacity:.23,depthWrite:false});
const box=new T.Box3Helper(new T.Box3(),0xeec34b);
const joints=new T.BufferGeometry(),lines=new T.LineSegments(joints,new T.LineBasicMaterial({color:0x55fcfd,depthTest:false,transparent:true}));
joints.setAttribute('position',new T.BufferAttribute(new Float32Array(300),3));
lines.frustumCulled=false;lines.renderOrder=20;
const axes=vm.arms.map(()=>new T.AxesHelper(.069));
for(const helper of axes){
  const m=helper.material as T.Material;m.transparent=true;m.depthTest=false;helper.renderOrder=22;
}
scene.add(box,lines,...axes);
const v=new T.Vector3(),u=new T.Vector3();
function helpers(){
  box.visible=bounds.checked;lines.visible=skeleton.checked||probe.checked;
  markers.count=0;markers.visible=probe.checked;
  const mesh=vm.models[vm.cur].mesh;
  mesh.material=xray.checked?wire:layer.material;
  const mag=vm.models[vm.cur].mag;
  if(mag)mag.material=mesh.material;
  if(box.visible)box.box.setFromObject(mesh,true);
  const pos=joints.getAttribute('position');let n=0;
  const vertex=(p:T.Vector3)=>pos.setXYZ(n++,p.x,p.y,p.z);
  for(const [i,arm] of vm.arms.entries()){
    const h=axes[i];
    h.visible=sockets.checked&&arm.group.visible;
    h.position.copy(arm.hand.position);h.quaternion.copy(arm.hand.quaternion);
    if(!lines.visible||!arm.group.visible)continue;
    vertex(arm.shoulder);vertex(arm.elbow);vertex(arm.elbow);vertex(arm.wrist);
    const grip=arm.pose;
    for(let j=0;j<grip.joints.length;j++){
      if(j%5===0)u.copy(arm.wrist);
      vertex(u);arm.joint(j,v).applyMatrix4(arm.hand.matrixWorld);
      if(probe.checked&&mesh.visible&&vm.mount.visible&&j%5!==0)crossing(u,v,mesh);
      vertex(v);u.copy(v);
    }
  }
  joints.setDrawRange(0,n);pos.needsUpdate=true;
  if(markers.count)markers.instanceMatrix.needsUpdate=true;
}
function slider(title:string,min:number,max:number,step:number,value:number,set:(x:number)=>void){
  const row=document.createElement('label'),input=document.createElement('input'),val=document.createElement('output');
  Object.assign(input,{type:'range',min,max,step,value});val.value=String(value);
  input.oninput=()=>{val.value=input.value;set(input.valueAsNumber);};
  row.append(title,input,val);$('sliders').append(row);
}
function sliders(){
  const id=item.value;
  const a:Adjustment=vm.tuning[id]??={offset:[0,0,0],turn:[0,0,0],scale:1};
  $('sliders').replaceChildren();
  slider('FOV °',46,70,1,demo.options.data.viewFov,x=>demo.options.data.viewFov=x);
  slider('Scale',.85,1.15,.01,a.scale,x=>a.scale=x);
  for(let i=0;i<3;i++)slider('XYZ'[i]+' mm',-100,100,1,Math.round(a.offset[i]*1000),x=>a.offset[i]=x/1000);
  for(let i=0;i<3;i++)slider(['Pitch','Yaw','Roll'][i],-22,22,1,Math.round(T.MathUtils.radToDeg(a.turn[i])),x=>a.turn[i]=T.MathUtils.degToRad(x));
}
$('save').onclick=()=>{
  try{
    localStorage.setItem(TUNING_KEY,JSON.stringify(vm.tuning));
    settings.set('viewFov',demo.options.data.viewFov);
    $('note').textContent='Saved. Start a match in this browser to apply.';
  }catch{$('note').textContent='Browser storage unavailable.';}
};
$('reset').onclick=()=>{delete vm.tuning[item.value];demo.options.data.viewFov=DEFAULT_FOV;sliders();};
const time=$('time') as HTMLInputElement;
const metrics=$('metrics');
let paused=params.has('paused');
function pause(value:boolean){paused=value;$('pause').textContent=paused?'Play':'Pause';}
time.oninput=()=>{pause(true);demo.seek(time.valueAsNumber);};
$('pause').onclick=()=>pause(!paused);
function selectPose(){
  steeringRow.style.display=clip.value==='enter'||clip.value==='exit'?'':'none';
  demo.select(character.value as CharacterId,item.value,clip.value as Clip);
  if(paused)demo.seek(time.valueAsNumber);
  sliders();
}
function cycle(d:number){item.selectedIndex=(item.selectedIndex+equipmentIds.length+d)%equipmentIds.length;selectPose();}
$('prev').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1);
const panel=document.querySelector('aside')!;
function toggle(){panel.hidden=!panel.hidden;$('reveal').hidden=!panel.hidden;}
$('reveal').onclick=$('hide').onclick=toggle;
window.onkeydown=e=>{
  if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
  if(e.code==='KeyH')toggle();
  if(e.code==='Space'){e.preventDefault();pause(!paused);}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
    e.preventDefault();pause(true);
    const delta=e.code==='ArrowRight'?1/60:-1/60;
    demo.seek(T.MathUtils.clamp((demo.time+delta)/demo.duration,0,1));
  }
};
function resize(){
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false);
  demo.camera.aspect=orbitCam.aspect=innerWidth/innerHeight;orbitCam.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
function draw(){
  const l=lighting.selectedIndex;
  scene.background=new T.Color([0x353338,0x423432,0x172237,0x474a4b][l]);
  layer.key.color.setHex([0xffdea7,0xff9862,0x97bcff,0xffffff][l]);
  layer.key.intensity=[3.7,2.5,1.6,.45][l];layer.rim.intensity=[2,2.7,.6,.12][l];
  layer.sky.intensity=[1.6,1.25,.86,2.8][l];
  drawReference();helpers();
  renderer.render(scene,orbit.checked?orbitCam:camera);
}
$('shot').onclick=()=>{
  draw();
  const link=document.createElement('a');link.href=canvas.toDataURL();
  link.download=[character.value,item.value,clip.value,lighting.value,time.value].join('-')+'.png';link.click();
};
pause(paused);selectPose();
let last=performance.now();
function animate(){
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
  demo.options.data.reducedMotion=calm.checked;
  if(!paused&&demo.time>=demo.duration)demo.seek(0);
  demo.tick(paused?0:Math.min(demo.duration-demo.time,dt*Number(speed.value)));
  time.value=String(demo.time/demo.duration);$('phase').textContent=demo.time.toFixed(2)+'s';
  const pct=(x:number)=>Math.round(x*100)+'%';
  const text=clip.value.startsWith('reload')&&!vm.models[vm.cur]?.mag
    ? 'Select equipment with a reload animation.'
    : (demo.clip==='wall-aim'||demo.clip==='crawl-fire')&&!vm.models[vm.cur]?.mag
    ? 'Select a firearm to preview firing.'
    : demo.clip==='wall-aim'
    ? 'Aim '+pct(demo.pc.ads)+' · Brace '+pct(demo.player.wallBrace)+' · Pitch '+Math.round(T.MathUtils.radToDeg(demo.pc.pitch))+'°'
    : 'Aim '+pct(demo.pc.ads)+' · Grip transfer '+pct(vm.motion.magHand)+' · Cover '+pct(vm.motion.obstruction);
  if(metrics.textContent!==text)metrics.textContent=text;
  draw();
}
if(params.has('capture')){
  animate();Object.assign(window,{studio:{demo,draw,renderer,resize,selectPose}});
}else renderer.setAnimationLoop(animate);
