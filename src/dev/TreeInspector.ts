import * as T from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { treeLevels, treeSpecies, variantCount } from '../world/TreeLevels';
import { LOOK, treeMat } from '../render/Look';
import { VegLod } from '../render/VegLod';
import { QUALITY } from '../render/Renderer';

const panel=document.querySelector('aside')!, stats=document.querySelector('output')!;
function control(name:string, choices:string[]) {
  const label=document.createElement('label'), select=document.createElement('select');
  label.append(name,select);
  for(const value of choices) select.add(new Option(value,value));
  panel.insertBefore(label,stats);
  return select;
}
const species=control('Species',treeSpecies), variant=control('Variant',Array.from({length:variantCount},(_,i)=>String(i)));
const level=control('LOD',['Auto','0','1','2','3','4']), quality=control('Quality',['high','ultra','medium','low']);
const light=control('Light',['Afternoon','Overcast','Night']), season=control('Season',['Summer','Autumn']);
const wind=control('Wind',['Breeze','Gust','Still']), mode=control('Display',['Lit','Wireframe','Wild collider']);
const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:location.search.includes('webgl')});
document.body.append(renderer.domElement);
await renderer.init();
const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.05,800);
const orbit=new OrbitControls(camera,renderer.domElement);
const sun=new T.DirectionalLight(0xffeac5,2.35), sky=new T.HemisphereLight(0xe5f5ff,0xd3b489,1.65);
sun.position.set(-6,9,4);
LOOK.sunDir.value.copy(sun.position).normalize();
const ground=new T.Mesh(new T.CircleGeometry(320,80),new T.MeshStandardMaterial({color:0x889959}));
ground.rotation.x=-Math.PI/2;
const collider=new T.Mesh(new T.CylinderGeometry(1,1,1,20),new T.MeshBasicMaterial({wireframe:true,color:0xff7443}));
scene.add(sun,sky,ground,collider);
const wire=new T.MeshBasicMaterial({wireframe:true,color:0x142b27});
let veg=new VegLod(), meshes:T.InstancedMesh[]=[];
function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize',resize);
function grow(){
  for(const mesh of meshes){scene.remove(mesh);mesh.dispose();mesh.geometry.dispose()}
  const kind=treeSpecies[species.selectedIndex], geos=treeLevels(kind,!!season.selectedIndex,66+variant.selectedIndex);
  veg=new VegLod();
  meshes=veg.add({geos,shadow:[true,true,false,false,false],grass:false,stagger:true},
    new Float32Array(new T.Matrix4().makeTranslation(0,-.12,0).elements),new Float32Array([1,1,1]),treeMat,true);
  // A manually selected slot may never have been occupied by the sorter.
  // Prime every buffer with the same transform and neutral instance colour.
  const pose=new T.Matrix4().makeTranslation(0,-.12,0), tint=new T.Color(0xffffff);
  for(const mesh of meshes){
    mesh.setMatrixAt(0,pose);
    mesh.setColorAt(0,tint);
  }
  scene.add(...meshes);
  const h=geos[0].boundingBox!.max.y;
  const r=kind==='jungle'?.55:kind==='cactus'?.4:.28, y=kind==='jungle'?8:kind==='cactus'?2.6:4.5;
  collider.scale.set(r,y+.5,r);collider.position.y=(y-.5)/2;
  camera.position.set(0,h*.34,h*1.75);
  orbit.target.set(0,h*.48,0);
  orbit.update();
  refresh();
}
function refresh(){
  const night=light.selectedIndex===2;
  scene.background=new T.Color([0x9ac4ea,0xbec8ce,0x172540][light.selectedIndex]);
  sun.intensity=[2.35,.42,.23][light.selectedIndex];
  sky.intensity=[1.65,1.95,.45][light.selectedIndex];
  LOOK.night.value=+night;
  LOOK.sunVis.value=light.selectedIndex?0:1;
  LOOK.wind.value=[.8,1.8,0][wind.selectedIndex];
  LOOK.detail.value=+(quality.value!=='low');
  veg.setRanges(QUALITY[quality.value as keyof typeof QUALITY].veg,false);
  collider.visible=mode.selectedIndex===2;
  for(const m of meshes)m.material=mode.selectedIndex===1?wire:treeMat;
  veg.update(0,camera.position,true);
}
for(const el of [species,variant,season])el.onchange=grow;
for(const el of [level,quality,light,wind,mode])el.onchange=refresh;
grow();
renderer.setAnimationLoop(t=>{
  LOOK.breeze.value=t*.001;
  LOOK.gust.value=wind.selectedIndex===1?.8:.1;
  veg.setProjection(camera,innerHeight);
  veg.update(.016,camera.position);
  const selected=level.selectedIndex?level.selectedIndex-1:veg.groups[0].membership[0];
  for(let i=0;i<meshes.length;i++)meshes[i].count=+(i===selected);
  const before=renderer.info.render.calls;
  renderer.render(scene,camera);
  const i=meshes.findIndex(m=>m.count);
  stats.value=('isWebGLBackend' in renderer.backend?'WebGL2':'WebGPU')+' · LOD '+i+'\n'+meshes[i].geometry.attributes.position.count/3+' triangles\n'+(renderer.info.render.calls-before)+' scene draws';
});

