import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const slot=document.querySelector('#viewport')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,80)
const r=new T.WebGLRenderer({antialias:true})
r.setClearColor(0x796960)
r.setPixelRatio(Math.min(2,devicePixelRatio))
slot.appendChild(r.domElement)
const controls=new OrbitControls(camera,r.domElement)
controls.enablePan=false
const render=()=>r.render(scene,camera)
const sky=new T.HemisphereLight(0xfffbea,0xb3abb2,2.05)
const sun=new T.DirectionalLight(0xffefd9,3.45)
sun.position.set(-9,10,5)
scene.add(sky,sun)
new ResizeObserver(()=>{
 camera.aspect=slot.clientWidth/slot.clientHeight;camera.updateProjectionMatrix()
 r.setSize(slot.clientWidth,slot.clientHeight);render()
}).observe(slot)
controls.addEventListener('change',render)
new GLTFLoader().parse(Uint8Array.from(atob(window.masterData),c=>c.charCodeAt(0)).buffer,'',gltf=>{
 const list=gltf.scene.children
 const picker=document.querySelector('#model'),mode=document.querySelector('#mode')
 const painted=list[0].material
 const clay=new T.MeshStandardMaterial({color:0xd5cfbf,alphaMap:null,map:painted.map,side:T.DoubleSide,alphaTest:.46,roughness:1})
 clay.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a *= texture2D(map,vMapUv).a;')}
 const wire=new T.MeshBasicMaterial({color:0xffdc8d,wireframe:true})
 const mats=[painted,clay,wire]
 const review=new T.Group()
 scene.add(review)
 const pivot=new T.Vector3()
 function update(reset){
  const obj=list[0]
  review.clear()
  const mesh=new T.Mesh(obj.geometry,mats[Number(mode.value)])
  mesh.geometry.computeBoundingSphere()
  const start=picker.value==='crown'?obj.userData.wood:0
  mesh.geometry.setDrawRange(start,picker.value==='wood'?obj.userData.wood:mesh.geometry.index.count-start)
  const sphere=mesh.geometry.boundingSphere
  pivot.copy(sphere.center)
  mesh.position.copy(pivot).negate()
  review.add(mesh)
  if(reset){
   camera.position.set(0,2.2,24)
   controls.target.set(0,4.9-pivot.y,0)
   controls.minDistance=.6*sphere.radius;controls.maxDistance=8*sphere.radius
   controls.update()
  }
  render()
 }
 picker.onchange=()=>update(false)
 mode.onchange=()=>update(false)
 document.querySelector('#reset').onclick=()=>update(true)
 update(true)
 window.inspected=list.map(x=>x.geometry.index.count/3)
},e=>{throw e})
