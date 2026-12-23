import * as T from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { WEAPONS } from '../config';
import { refillDuration } from '../render/ReloadPhase';
import { arsenalItem } from '../core/Arsenal';
import { damp, smoothstep } from '../core/math';
import { VehicleView } from '../render/Views';
import { CharacterRig } from '../render/creatures/CharacterRig';
import { motionClips } from '../render/creatures/LibraryPose';
import { characterLabel } from '../render/creatures/Species';
import { FIGURE } from '../render/creatures/Figure';
import { MOTION_STYLES, type MotionStyle } from '../render/creatures/MotionStyle';
import type { CharacterId } from '../render/creatures/Fox';
import { CampRig } from '../warcamp/CampActor';
import { rowan } from '../warcamp/Rowan';
import { campProp } from '../warcamp/Residents';
import { MotionMonitor } from './MotionMonitor';
import { MotionStudy, ACTIONS, TRAVEL, CAMP, isSeat, isCamp, campAction, type Cast, type Travel, type Action } from './MotionStudy';
import { CreatureRide } from './CreatureRide';
import { SwimSurface } from './SwimSurface';
import type { Clip } from './ViewmodelPreview';

const $=(id:string)=>document.getElementById(id)!;
const check=(id:string)=>($(id) as HTMLInputElement).checked;
const canvas=$('scene') as HTMLCanvasElement;
const params=new URLSearchParams(location.search);
const label=(s:string)=>s[0].toUpperCase()+s.slice(1);
function options<T extends string>(id:string,values:readonly T[],initial:T,display:(s:T)=>string=label){
  const element=$(id) as HTMLSelectElement;
  const selected=params.get(id)??initial;
  for(const key of values)element.add(new Option(display(key),key,false,key===selected));
  return ()=>element.value as T;
}
const cast=options('cast',[...Object.keys(FIGURE),'rowan'] as Cast[],'fox',key=>
  key==='rowan'?'Rowan · Lion':characterLabel(key).name+' · '+label(key));
const style=options('style',['native',...Object.keys(MOTION_STYLES)],'native',s=>s==='native'?'Character default':label(s));
const item=options('item',Object.keys(WEAPONS),'rifle',s=>WEAPONS[s].name);
const travel=options('travel',TRAVEL,'sprint stop');
const library=options('library',['game',...motionClips] as const,'game',key=>key==='game'?'Gameplay':key.replaceAll('_',' '));
const action=options('action',[...ACTIONS,...CAMP] as Action[],'none',s=>s==='none'?'Locomotion only':label(s));
const hz=options('rate',['20','30','60','120'],'60',s=>s+' Hz');
const rate=options('speed',['0.125','0.25','0.5','1','1.5','2'],'1',s=>s+'×');
const pace=options('pace',['0','0.35','0.65','1','1.25','1.5'],'1',s=>s==='0'?'0× · Tread water':s+'×');
const speedSelect=$('pace') as HTMLSelectElement;

const renderer=new T.WebGPURenderer({canvas,antialias:true,forceWebGL:params.has('webgl')});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.03,80);
const orbit=new OrbitControls(camera,canvas);
orbit.enablePan=false;orbit.minDistance=.67;orbit.maxDistance=14;orbit.maxPolarAngle=1.55;
const monitor=new MotionMonitor($('overlay') as HTMLCanvasElement,$('readout'));
scene.background=new T.Color(0x263e41);
scene.fog=new T.FogExp2(0x263e41,.075);
const sun=new T.DirectionalLight(0xffedd7,3.12);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:.1,far:24});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.015;sun.shadow.bias=-.0006;
const rim=new T.DirectionalLight(0xffce89,2.15);
rim.position.set(1,2,4);
scene.add(new T.HemisphereLight(0xdff7ff,0xd2af93,1.6),sun,sun.target,rim);
const grid=new T.GridHelper(72,144,0x729481,0x587671);
scene.add(grid);
const props=new T.Group();
scene.add(props);
const cube=new T.BoxGeometry(),paint=new Map<number,T.MeshStandardMaterial>();
function block(x:number,y:number,z:number,w:number,h:number,d:number,color=0x936745,parent:T.Object3D=props){
  let material=paint.get(color);
  if(!material){material=new T.MeshStandardMaterial({color,roughness:.88});paint.set(color,material);}
  const mesh=new T.Mesh(cube,material);
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
const floor=block(0,-.05,0,72,.1,72,0x334c4a,scene);
floor.castShadow=false;
const uneven=new T.Mesh(new T.PlaneGeometry(12,16,96,128).rotateX(-Math.PI/2),floor.material);
uneven.receiveShadow=true;
scene.add(uneven);
let terrainCell=Infinity;
const companion=new CharacterRig(new MotionStudy('rabbit','idle','none','rifle').soldier,null);
scene.add(companion.root);
const vehicle=new VehicleView(new MotionStudy('fox','idle','none','rifle').vehicle);
scene.add(vehicle.root);
const ledge=new T.Group(),hinge=new T.Group();
const stairs:T.Mesh[]=[];
const focus=new T.Vector3(),delta=new T.Vector3();
let study:MotionStudy,rig:CharacterRig,ride:CreatureRide|undefined;
let water:SwimSurface|undefined;
let held:T.Mesh|undefined;
let running=true,last=0,accumulator=0,followY=0;
const rigName=(id:Cast)=>id==='rowan'?'Rowan':characterLabel(id).name;

function dressSet(){
  const {travel:p,action:a}=study;
  props.clear();hinge.clear();ledge.clear();stairs.length=0;
  const swimming=p==='swim';
  speedSelect.options[0].hidden=speedSelect.options[0].disabled=!swimming;
  if(!swimming && pace()==='0')speedSelect.value='1';
  if(swimming){
    water??=new SwimSurface();
    water.reset();
    props.add(water);
  }
  uneven.visible=p==='cobbles';terrainCell=Infinity;
  floor.visible=grid.visible=p!=='stairs'&&p!=='trench'&&!uneven.visible;
  if(swimming)grid.visible=false;
  floor.rotation.set(0,0,0);grid.rotation.set(0,0,0);
  if(p==='slope'){
    floor.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-.103,1,.205).normalize());
    grid.quaternion.copy(floor.quaternion);
  }
  if(!floor.visible&&!uneven.visible)for(let i=0;i<57;i++)stairs.push(block(0,0,0,8,.25,1,i%2?0x486664:0x3c5653));
  if(p==='ladder'){
    for(const x of [-.31,.31])block(x,2.53,-.325,.072,5.08,.094);
    for(let i=1;i<16;i++)block(0,.34*i,-.325,.57,.053,.07,0xcfac66);
  }
  if(p==='vault'||p==='window'){
    props.add(ledge);block(0,.39,0,3,.78,.155,0x845839,ledge);
    if(p==='window'){
      for(const x of [-1.09,1.09])block(x,1.63,0,.81,1.74,.135,0x5d796e,ledge);
      block(0,2.59,0,3,.18,.15,0x845839,ledge);
    }
  }
  if(a==='door'){
    const d=study.door;
    props.add(hinge);hinge.position.set(-.56,0,d.z);
    block(.56,1.075,0,1.1,2.15,.061,0x946039,hinge);
    block(.78*d.w,.49*d.h,.045,.115,.045,.067,0xe6b957,hinge);
    for(const x of [-.61,.61])block(x,1.08,d.z,.096,2.16,.15,0x5a402c);
    block(0,2.2,d.z,1.32,.09,.15,0x5a402c);
  }
  if(a==='cover')block(-.23,.62,-.52,1.23,1.24,.15,0x617360);
  if(a==='wall aim')block(-.60,1.06,.39,.18,2.12,1.82,0x617360);
  if(a==='moving deck')block(0,-.11,0,3,.2,2.5,0x92633e,ledge);
  if(a==='moving deck')props.add(ledge);
  if(a==='sit'){
    block(0,.42,.095,1.44,.077,.4);
    for(const x of [-.57,.57])block(x,.21,.095,.09,.42,.35,0x644535);
  }
  if(rig instanceof CampRig&&(a==='eat'||a==='supplies'||a==='study'||a==='tinker')){
    held=campProp(a);
    rig.hold(held,a==='eat');
  }
  vehicle.root.visible=isSeat(a);
  companion.root.visible=['revive','drag','carry'].includes(a);
}

// Open the closest first-person study for the current pair of tracks.
// A few activities (e.g. camp conversations) only have an external view.
const byTravel:Partial<Record<Travel,Clip>>={
  walk:'walk',cobbles:'walk',jog:'run',run:'run',sprint:'sprint','sprint stop':'sprint',backpedal:'walk',
  'back left':'walk','back right':'walk','forward left':'run',
  diagonal:'run',circle:'run',crouch:'crouch','crouch walk':'crouch',prone:'prone',crawl:'prone',
  jump:'jump',vault:'vault',window:'vault',swim:'swim',ladder:'climb',trench:'walk',stairs:'walk',slope:'walk'
};
const byAction:Partial<Record<Action,Clip>>={
  aim:'aim',fire:'fire',reload:'reload','empty reload':'reload-empty',inspect:'inspect',switch:'switch',
  throw:'throw',melee:'fire',use:'use',bandage:'treatment',cover:'wall',board:'enter',
  'hit left':'impact-left','hit right':'impact-right',blast:'blast'
};
function firstPersonStudy(a:Action,p:Travel):Clip{
  if(a==='wall aim')return 'wall-aim';
  if(a==='fire'||a==='aim high')return p==='crawl'||p==='prone'?'crawl-fire':'fire';
  if(a==='aim'&&p.startsWith('strafe'))return 'strafe-aim';
  if(a==='reload'&&(p==='walk'||p==='jog'||p==='run'))return 'reload-moving';
  if(a==='use'&&item()==='repair')return 'repair';
  return byAction[a]??byTravel[p]??'idle';
}
function syncLocation(){
  const url=new URL(location.href);
  for(const el of document.querySelectorAll('select'))url.searchParams.set(el.id,el.value);
  history.replaceState(null,'',url);
}
function configure(){
  const id=cast(),p=travel(),clip=library(),a=clip==='game'?action():'unarmed';
  held?.geometry.dispose();held=undefined;
  if(rig){rig.root.removeFromParent();if(rig instanceof CampRig)rig.dispose();else rig.disposeCape();}
  ride?.dispose();ride=undefined;
  const selection=$('item') as HTMLSelectElement;
  if(a==='melee'&&arsenalItem(item())?.family!=='melee')selection.value='briar';
  if(a.includes('reload')&&!WEAPONS[item()].reload&&!refillDuration(item()))selection.value='rifle';
  if(a==='use'&&WEAPONS[item()].kind==='gun')selection.value='repair';
  study=new MotionStudy(id,clip==='game'?p:'idle',a,item());
  const s=study.soldier,model=id==='rowan'?rowan:undefined;
  rig=isCamp(a)?new CampRig(s,null,false,false,model):
    new CharacterRig(s,null,'nwc',false,model?.frame??id as CharacterId,model?.kit);
  rig.motionStyle=style()==='native'?(id==='rowan'?'lion':id):style() as MotionStyle;
  if(a==='creature ride')ride=new CreatureRide(scene);
  scene.add(rig.root);dressSet();
  $('name').textContent=rigName(id)+'  /  '+(clip==='game'?label(a==='none'?study.travel:a):clip);
  $('context').textContent=clip!=='game'?'Full-body motion without props. Select Gameplay to resume the game controls.':study.travel!==p?'This action holds the root stationary.':
    rig.motionStyle==='bear'||rig.motionStyle==='wolf'?'Style preview on the selected skeleton.':
    isCamp(a)?'Off-duty poses stow equipment.':'';
  const query=new URLSearchParams({character:rig.character,item:item(),clip:firstPersonStudy(a,study.travel)});
  if(params.has('webgl'))query.set('webgl','1');
  ($('first') as HTMLAnchorElement).href='./viewmodel.html?'+query;
  syncLocation();
  const extent=ride?1.35:vehicle.root.visible||companion.root.visible?1.44:1;
  followY=study.soldier.pos.y;
  orbit.target.set(0,1,0);
  camera.position.set(3.38*extent,1+extent*1.15,-3.99*extent);
  if(study.travel==='swim'){
    camera.position.set(1,.38,-.36).setLength(swimDistance()).add(orbit.target);
  }else if(check('close'))camera.position.set(isCamp(a)?.91:-1.12,1.35,isCamp(a)?-1.59:-.91);
  accumulator=0;last=0;monitor.reset();
  tick(1/Number(hz()));draw();
}

function tick(dt:number){
  const previous=study.soldier.cur;
  study.travelScale=Number(pace());
  study.step(dt);
  const {soldier:s,frame:I,action:a,patient,vehicle:v,door:d}=study;
  if(previous!==s.cur)rig.interaction.layers.switchItem();
  if(study.doorEvent)rig.interaction.door(I.t,0,1,-.42,d);
  if(study.pickupEvent)rig.interaction.layers.retrieve(I.t);
  rig.root.position.copy(s.pos);rig.root.rotation.set(0,s.yaw,0,'YXZ');
  if(isSeat(a)){
    study.seat.update(s,rig.root,dt);
    I.seated=study.seat.seated;
    for(const part of vehicle.mounts)part.sync(v,vehicle.chassis,I.t);
  }
  if(ride)ride.update(dt,s,rig,I);
  const sitting=a==='sit';
  if(sitting)rig.root.position.y+=.46;
  if(companion.root.visible){
    companion.root.position.copy(patient.pos);
    companion.root.rotation.set(0,s.yaw+Math.PI/2,0);
    study.transfer.update(patient,companion.root,dt);
    companion.update(patient,study.session);
  }
  rig.setLod(check('detail')?1:0);I.medium=check('detail');
  I.poise=rig instanceof CampRig?Number(a==='unarmed'):1;
  const start=performance.now();
  rig.update(s,I);
  if(rig instanceof CampRig){
    const key=library();
    if(key==='game')rig.relax(s,I.t,dt,I.move,campAction(a),false,sitting,I.ground);
    else rig.playMotion(key,I.t,dt);
  }
  const cost=performance.now()-start;
  if(s.swimming)water?.tick(s,rig,I.t);
  followY=damp(followY,s.pos.y,study.travel==='jump'?4:14,dt);
  frameFocus();
  monitor.update(s,rig,I,cost,'',!running);
  $('clock').textContent=I.t.toFixed(2)+' s';
}

function swimDistance(){
  return (check('close')?2.78:4.66)/Math.min(1,camera.aspect);
}

function frameFocus(){
  const {soldier:s,frame:I,action:a}=study, sitting=a==='sit';
  if(s.swimming){
    // A stable waterline keeps the camera from swinging between wrists.
    const drive=smoothstep(0,1.9,s.speed);
    focus.set(s.pos.x,followY+(check('close')?1.11:.82+.16*drive),s.pos.z-(check('close')?.46:.06));
  }else if(check('close')){
    const {hands,spine,head}=rig.joints;
    focus.lerpVectors(hands[0],hands[1],.5);
    if(isCamp(a))focus.lerp(head.position,.66);
    if(a==='wave'||a==='cheer'||a==='celebrate')focus.y+=.115;
    spine.localToWorld(focus);
  }else if(isSeat(a))focus.set(a==='gunner'?.46:-.46,1,0);
  else if(ride)focus.set(0,1.4,0);
  else focus.set(s.pos.x,followY+(sitting?.77:a==='eat'?.59:s.swimming?.73:1)-.41*I.lie-.38*I.prone,s.pos.z);
  delta.subVectors(focus,orbit.target);
  camera.position.add(delta);orbit.target.copy(focus);orbit.update();
  sun.position.copy(focus).add(delta.set(-3.6,5,-3.9));sun.target.position.copy(focus);
}

function draw(){
  const {soldier:s,travel:p,action:a,frame:I}=study;
  const z=s.pos.z,x=s.pos.x;
  if(uneven.visible&&Math.round(z/4)!==terrainCell){
    terrainCell=Math.round(z/4);
    uneven.position.z=4*terrainCell;
    const pos=uneven.geometry.getAttribute('position');
    for(let i=0;i<pos.count;i++)pos.setY(i,study.floor(pos.getX(i),pos.getZ(i)+uneven.position.z));
    pos.needsUpdate=true;
    uneven.geometry.computeVertexNormals();
  }
  floor.position.set(x,study.floor(x,z)-(s.swimming?.66:.05)-(a==='moving deck'?.42:0),z);
  grid.position.set(Math.round(x),0,Math.round(z));
  if(ride)grid.position.z=ride.distance%1;
  grid.position.y=study.floor(grid.position.x,grid.position.z)+.003-(s.swimming?.66:0)-(a==='moving deck'?.42:0);
  for(let i=0;i<stairs.length;i++){
    const width=p==='stairs'?.56:.1,center=(Math.round(z/width)+i-28)*width;
    stairs[i].scale.z=width;
    stairs[i].position.set(0,study.floor(0,center)-.125,center);
  }
  if(s.vaultPoint)ledge.position.z=s.vaultPoint.z;
  if(a==='moving deck'){ledge.position.copy(study.deck);ledge.rotation.y=s.yaw;}
  hinge.rotation.y=study.door.swing*1.45;
  orbit.update();renderer.render(scene,camera);
  monitor.showBones=check('bones');monitor.showTargets=check('contacts');
  $('legend').style.visibility=monitor.showTargets?'visible':'hidden';
  monitor.draw(s,rig,camera);
}
function pause(play:boolean){running=play;$('pause').textContent=play?'Pause':'Play';}
function step(){pause(false);tick(1/Number(hz()));draw();}
function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
}
async function init(){
  await renderer.init();
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  $('mode').textContent=((renderer.backend as {isWebGPUBackend?:boolean}).isWebGPUBackend?'WebGPU':'WebGL 2')+'  ·  Drag to orbit';
  size();configure();
  new ResizeObserver(size).observe(canvas);
  for(const el of document.querySelectorAll('select'))el.onchange=['speed','rate','pace'].includes(el.id)?syncLocation:configure;
  $('close').onchange=()=>{
    const scale=study.travel==='swim'?swimDistance():check('close')?(isCamp(study.action)?1.87:1.45):5.35;
    camera.position.sub(orbit.target).setLength(scale).add(orbit.target);
    frameFocus();draw();
  };
  const compare=$('comparison') as HTMLDialogElement;
  const clip=compare.querySelector('video')!;
  const reels=[
    new URL('../../docs/animation/dec14/comparison.mp4',import.meta.url),
    new URL('../../docs/animation/dec14/stride.mp4',import.meta.url),
    new URL('../../docs/animation/dec14/first-person.mp4',import.meta.url),
    new URL('../../docs/animation/dec14/performances.mp4',import.meta.url),
    new URL('../../docs/animation/character-poses.mp4',import.meta.url)
  ];
  const buttons=compare.querySelectorAll<HTMLButtonElement>('[data-reel]');
  function openReel(index:number){
    for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(i===index));
    if(clip.src!==reels[index].href)clip.src=reels[index].href;
    void clip.play().catch(error=>{if(error.name!=='AbortError')console.warn(error);});
  }
  buttons.forEach((button,index)=>{button.onclick=()=>openReel(index);});
  let resume=false;
  $('compare').onclick=()=>{
    resume=running;pause(false);
    compare.showModal();openReel(Math.max(0,reels.findIndex(url=>url.href===clip.src)));
  };
  $('slow').onclick=()=>{clip.playbackRate=.25;void clip.play();};
  $('normal').onclick=()=>{clip.playbackRate=1;void clip.play();};
  $('next').onclick=()=>{clip.pause();clip.currentTime+=1/30;};
  $('dismiss').onclick=()=>compare.close();
  compare.onclose=()=>{clip.pause();pause(resume);};
  $('pause').onclick=()=>pause(!running);$('step').onclick=step;$('reset').onclick=configure;
  $('clear').onclick=()=>{
    monitor.meter.reset();
    monitor.update(study.soldier,rig,{...study.frame,dt:0},0,'',true);
  };
  window.addEventListener('keydown',e=>{
    if(compare.open||e.target instanceof HTMLElement&&e.target.matches('select,button,input'))return;
    if(e.code==='Space'){e.preventDefault();pause(!running);}
    if(e.code==='ArrowRight'){e.preventDefault();step();}
  });
  renderer.setAnimationLoop(now=>{
    if(compare.open){last=now;return;}
    const dt=1/Number(hz());
    if(running&&last)accumulator+=Math.min(.1,(now-last)/1000)*Number(rate());
    last=now;
    while(accumulator>=dt){tick(dt);accumulator-=dt;}
    draw();
  });
}
init().catch(error=>{$('mode').textContent=String(error);console.error(error);});

if(import.meta.env.DEV){
  const link=document.createElement('a');
  link.href='./ironwild.html';link.textContent='Ironwild combat';
  document.querySelector('header nav')?.append(link);
}
