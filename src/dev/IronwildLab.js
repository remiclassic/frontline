import {RangeRig,firearms} from './IronwildRange';
import * as T from 'three/webgpu';
import {MeleeRig} from '../render/MeleeRig';
import {Fighter,ARENA_COMBOS} from '../sim/Melee';
import {CLASS_CHARACTER} from '../sim/CreatureMovement';
import {motionClips} from '../render/creatures/LibraryPose';
const canvas=document.querySelector('canvas'),panel=document.querySelector('#panel');
const renderer=new T.WebGPURenderer({canvas,antialias:true,forceWebGL:location.search.includes('webgl'),preserveDrawingBuffer:true});
await renderer.init();
renderer.setSize(960,540,false);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.03,40);
scene.background=new T.Color(0x223341);
scene.add(new T.HemisphereLight(0xfff6ec,0xadb8dc,1.65),new T.GridHelper(16,32,0x719499,0x394e5c));
for(const [x,z,c,w] of [[3,-4,0xffe1bc,2.1],[-3,3,0xb2deff,2.5]]){
 const light=new T.DirectionalLight(c,w);light.position.set(x,4,z);scene.add(light);
}
function menu(values){
 const el=document.createElement('select');
 for(const v of values)el.add(new Option(v,v));
 panel.append(el);return el;
}
const species=menu(['rabbit',...Object.values(CLASS_CHARACTER).filter(x=>x!=='rabbit')]);
const weapon=menu(['sabre','longsword','axe','maul',...firearms,'bow']),shield=menu(['kite','buckler','none']);
const action=menu(['combo','slash','thrust','overhead','guard','bash']);
const mode=menu(['Ironwild','Original']),speed=menu([1,.5,.25]),angle=menu(['quarter','front','side','rear','orbit']);
const meleeActions=[...action.options].map(o=>o.value);
const ranged=()=>firearms.includes(weapon.value)||weapon.value==='bow';
function equip(){
 const bow=weapon.value==='bow';
 shield.hidden=ranged();mode.hidden=bow;
 action.replaceChildren();
 for(const v of bow?['draw + release','draw + hold','ready']:ranged()?['fire','aim','ready']:meleeActions)action.add(new Option(v,v));
}
const preset=new URLSearchParams(location.search).get('weapon');
if([...firearms,'bow'].includes(preset)){weapon.value=preset;equip()}
const dt=1/60;
for(const [i,label] of ['Character','Weapon','Shield','Action','Version','Speed','View'].entries()){
 const el=panel.querySelectorAll('select')[i];
 el.setAttribute('aria-label',label);el.title=label;
}
for(const opt of speed.options)opt.textContent=opt.value+'×';
for(const opt of weapon.options)opt.textContent=({rifle:'Sentinel rifle',pistol:'P9 pistol',smr:'Wren SMR',carbine:'Stoat carbine',dmr:'Heron DMR',lmg:'Bulwark LMG',pdw:'Marten PDW',bow:'Recurve bow'})[opt.value]??opt.value;

let n,next,f,rig,target,dummy,playing=true,overlay=false;
const lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffcd66,depthTest:false}));
lines.renderOrder=30;lines.frustumCulled=false;scene.add(lines);
const dots=[0,1].map(()=>new T.Mesh(new T.SphereGeometry(.045),new T.MeshBasicMaterial({color:0x56ffc0,depthTest:false})));
scene.add(...dots);
function reset(){
 for(const r of [rig,dummy])if(r){scene.remove(r.root);r.dispose()}
 n=next=0;
 if(ranged()){
  dummy=null;f={z:0};
  rig=new RangeRig(Object.keys(CLASS_CHARACTER).find(k=>CLASS_CHARACTER[k]===species.value),weapon.value,action.value,mode.value==='Original');
  scene.add(rig.root);return;
 }
 f=new Fighter(0,0,weapon.value,shield.value);
 rig=new MeleeRig(f,Object.keys(CLASS_CHARACTER).find(k=>CLASS_CHARACTER[k]===species.value));
 rig.pose.ironwild=mode.value==='Ironwild';
 target=new Fighter(1,1,'longsword');target.reset(0,action.value==='bash'?-1.13:-1.52,Math.PI);
 dummy=new MeleeRig(target,'engineer');scene.add(rig.root,dummy.root);
 n=next=0;
}
function step(){
 if(ranged()){rig.tick(n++);return}
 const a=action.value,queue=n===24||a==='combo'&&f.phase==='release'&&f.progress>=.5&&f.combo===next;
 const attack=queue&&next<3?(a==='combo'?ARENA_COMBOS[f.weapon][next++]:['guard','bash'].includes(a)?undefined:a):undefined;
 f.advance(dt,{attack,guard:(a==='guard'||a==='bash')&&n>8&&n<80,bash:a==='bash'&&n===24},[]);
 target.advance(dt,{},[]);f.contacts([f,target],[]);
 rig.tick(f,dt,n*dt);dummy.tick(target,dt,n*dt);n++;
}
function draw(yaw,solo=false){
 const a=yaw??({front:0,side:1.57,rear:Math.PI,quarter:.88,orbit:n*Math.PI/90}[angle.value]);
 if(dummy)dummy.root.visible=!solo&&angle.value!=='orbit'&&Math.abs(Math.sin(a))>.55;
 const distance=ranged()?3.88:4.6;
 camera.position.set(distance*Math.sin(a),ranged()?1.46:1.66,f.z-distance*Math.cos(a));camera.lookAt(0,1,f.z);
 lines.visible=overlay;
 dots.forEach(d=>d.visible=overlay);
 if(overlay){
  rig.root.updateMatrixWorld(true);
  const j=rig.joints,points=[],pos=o=>o.isVector3?j.spine.localToWorld(o.clone()):o.getWorldPosition(new T.Vector3());
  for(let i=0;i<2;i++){
   for(const chain of [[j.hips,j.spine,j.head],[j.spine,j.armU[i],j.armL[i],j.hands[i]],[j.hips,j.legU[i],j.legL[i],rig.boot[i]]])
    for(let k=1;k<chain.length;k++)points.push(pos(chain[k-1]),pos(chain[k]));
   dots[i].position.copy(pos(rig.boot[i]));
   dots[i].material.color.set(dots[i].position.y<.04?0x56ffc0:0xfd7953);
   dots[i].position.y=.025;
  }
  // Sample the very same narrow-phase predicate used by Fighter.contacts.
  if(f.phase==='release')for(let k=0;k<96;k++){
   const bearing=(k-48)*Math.PI/48;
   let last=null;
   for(let r=.025;r<=f.reach;r+=.025){
    const x=f.x-r*Math.sin(bearing),z=f.z-r*Math.cos(bearing);
    if(!f.touches({x,z},r))break;
    last=new T.Vector3(x,.045,z);
   }
   if(last)points.push(new T.Vector3(f.x,.045,f.z),last);
  }
  if(!ranged())for(let k=0;k<40;k++){
   for(const t of [k,k+1])points.push(new T.Vector3(f.reach*Math.sin(t*.02*Math.PI-1.257),.03,f.z-f.reach*Math.cos(t*.02*Math.PI-1.257)));
  }
  lines.geometry.dispose();lines.geometry=new T.BufferGeometry().setFromPoints(points);
 }
 renderer.render(scene,camera);
 if(ranged()){
  document.querySelector('output').textContent=[n,rig.actor.name||species.value,weapon.value,rig.phase,rig.original?'Original':'Ironwild',renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2'].join('   /   ');
  return;
 }
 document.querySelector('output').textContent=[n,f.phase,f.progress.toFixed(2),'combo '+f.combo,'dummy HP '+target.hp,rig.pose.ironwild&&f.shield!=='none'?'V1':'base',renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2'].join('   /   ');
}
function seek(frame,ver=mode.value,yaw,solo){
 playing=false;
 if(ver!==mode.value||frame<=n){mode.value=ver;reset()}
 while(n<frame)step();
 draw(yaw,solo);
}
for(const el of [species,weapon,shield,action,mode])el.onchange=()=>seekAndResume();
weapon.onchange=()=>{equip();seekAndResume()};
function seekAndResume(){reset();step();draw();playing=true}
angle.onchange=()=>draw();
for(const [label,fn] of Object.entries({'Play / pause':()=>{if(!playing&&n>=270)reset();playing=!playing},'-1':()=>seek(Math.max(1,n-1)),'+1':()=>seek(n+1),'Bones / soles / reach':()=>{overlay=!overlay;draw()},Replay:seekAndResume})){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;panel.append(b);
}
let last=performance.now(),acc=0;
function loop(now){
 if(playing){
  acc+=Math.min(.1,(now-last)/1000)*Number(speed.value);
  while(acc>=dt){if(n>=270){
    if(ranged()&&['aim','draw + hold','ready'].includes(action.value)){playing=false;acc=0;break}
    else reset();
   }
   step();acc-=dt}
  draw();
 }
 last=now;requestAnimationFrame(loop);
}
reset();step();draw();requestAnimationFrame(loop);
window.study={get rig(){return rig},seek,motionClips,Fighter,MeleeRig};


