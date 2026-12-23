import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {dressOak} from './maple-ground'
const slot=document.querySelector('#viewport'),scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.05,120)
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
r.setPixelRatio(Math.min(2,devicePixelRatio));slot.appendChild(r.domElement)
const controls=new OrbitControls(cam,r.domElement)
controls.minDistance=1.5;controls.maxDistance=45
const sun=new T.DirectionalLight(0xfff3df,3.45),fill=new T.HemisphereLight(0xfff1d8,0xd3bbdb,2.1),edge=new T.DirectionalLight(0xffb354,1.15)
sun.position.set(-8,12,5);edge.position.set(3,6,-8);scene.add(sun,fill,edge)
const ground=dressOak(T,scene)
const render=()=>r.render(scene,cam)
function size(w,h){cam.aspect=w/h;cam.zoom=Math.min(1,w/h);cam.updateProjectionMatrix();r.setSize(w,h);render()}
new ResizeObserver(()=>size(slot.clientWidth,slot.clientHeight)).observe(slot)
controls.addEventListener('change',render)
new GLTFLoader().parse(Uint8Array.from(atob(window.masterData),c=>c.charCodeAt(0)).buffer,'',gltf=>{
 const tree=gltf.scene
 scene.add(tree)
 const originals=tree.children.map(m=>m.material)
 const clay=new T.MeshStandardMaterial({color:0xd4c7c2,side:2})
 clay.map=originals[0].map;clay.alphaTest=.46
 clay.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a *= texture2D(map,vMapUv).a;')}
 const wire=new T.MeshBasicMaterial({color:0xffd78f,wireframe:true})
 function view(name){
  const [x,y,z,a,e,d]=({
   front:[0,5.25,0,0,.075,25.9],side:[0,5.25,0,1.57,.07,25.9],back:[0,5.25,0,3.14,.065,25.9],three:[0,5.25,0,-.57,.12,25.9],
   top:[0,5.25,0,.1,1.56,25.9],foot:[0,5.25,0,.22,-.29,25.9],detail:[-2.1,5.82,4,0,.04,6.6],bark:[-.3,2.5,0,-.3,.06,10]
  })[name]||[0,5.25,0,0,.09,25.9]
  controls.target.set(x,y,z);cam.position.set(d*Math.sin(a)*Math.cos(e),d*Math.sin(e),d*Math.cos(a)*Math.cos(e)).add(controls.target)
  controls.update();render()
 }
 function finish(mode){
  const night=mode==='night'
  sun.color.set(night?0x9ebaff:0xfff3df);sun.intensity=night?1.16:3.45
  fill.intensity=night?.66:2.1;edge.intensity=night?.92:1.15
  tree.children.forEach((m,i)=>{
   m.visible=mode!=='structure'||i===0
   if(mode==='foliage')m.visible=true
   m.material=mode==='clay'||mode==='structure'?clay:mode==='wire'?wire:originals[i]
   m.geometry.setDrawRange(mode==='foliage'?m.userData.wood:0,mode==='structure'?m.userData.wood:Infinity)
  })
  ground.visible=['paint','night'].includes(mode)
  slot.classList.toggle('night',night)
  render()
 }
 const by=id=>document.getElementById(id)
 by('mode').onchange=()=>finish(by('mode').value)
 by('view').onchange=()=>view(by('view').value)
 by('reset').onclick=()=>{by('view').value='front';by('mode').value='paint';view('front');finish('paint')}
 by('reset').onclick()
 window.plate=(name,mode,w)=>{
  r.setPixelRatio(1);size(w,w);view(name);finish(mode)
  const canvas=document.createElement('canvas');canvas.width=canvas.height=w
  const c=canvas.getContext('2d'),g=c.createRadialGradient(.46*w,.42*w,0,.5*w,.46*w,w*.69)
  g.addColorStop(0,mode==='night'?'#414169':'#ae9182');g.addColorStop(1,mode==='night'?'#11152c':'#49383b')
  c.fillStyle=g;c.fillRect(0,0,w,w)
  if(['front','three','side','back'].includes(name)&&ground.visible){
   c.save();c.translate(.5*w,.848*w);c.scale(1,.195)
   const shadow=c.createRadialGradient(0,0,0,0,0,.33*w)
   shadow.addColorStop(0,'#200d1fe6');shadow.addColorStop(1,'#20111800')
   c.fillStyle=shadow;c.fillRect(-w,-w,2*w,2*w);c.restore()
  }
  c.drawImage(r.domElement,0,0)
  return canvas.toDataURL('image/webp',.96).split(',')[1]
 }
},undefined,e=>{throw e})
