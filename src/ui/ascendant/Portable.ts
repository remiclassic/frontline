import * as THREE from 'three/webgpu';
import { mountAtlas } from './Atlas';

async function showChart(){
  const dialog=document.querySelector('dialog')!;
  const renderer=new THREE.WebGPURenderer({antialias:true});
  await renderer.init();
  renderer.setPixelRatio(Math.min(1.75,window.devicePixelRatio||1));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  const atlas=mountAtlas(dialog,()=>{},renderer,innerWidth<680,matchMedia('(prefers-reduced-motion: reduce)').matches);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape')dialog.querySelector<HTMLButtonElement>('[data-atlas=world]')!.click();
    else atlas.key(e);
  });
}
void showChart().catch(error=>{
  console.error(error);
  document.querySelector('dialog')!.textContent='The 3D atlas could not start. Open this file in a browser with WebGL 2 or WebGPU enabled.';
});
