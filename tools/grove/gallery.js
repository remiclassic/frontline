import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {catalog,families,specimen} from '../../src/world/Understory'
const $=s=>document.querySelector(s),canvas=$('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.001,100)
const controls=new OrbitControls(camera,canvas)
scene.background=new T.Color(0x263535)
const key=new T.DirectionalLight(0xffebcc,2.15)
key.position.set(3,5,2)
scene.add(key,new T.HemisphereLight(0xfff8eb,0xaca0b6,1.52))
const color=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide})
const dark=new T.MeshStandardMaterial({color:0x312e28})
const clay=new T.MeshStandardMaterial({color:0xd9c7ac,side:T.DoubleSide})
const group=new T.Group()
scene.add(group)
let item=catalog[15],far=false,neutral=false,rule=false,compare=false,spin=true
function clear(){
 for(const obj of group.children)obj.geometry.dispose()
 group.clear()
}
function display(asset,thumb=false){
 clear()
 const {family,i,name}=asset
 const triple=compare&&!thumb
 let size=0
 for(const slot of triple?[-1,0,1]:[0]){
  const geo=specimen(family,i,triple?slot===1:far)
  const v=geo.boundingBox.getSize(new T.Vector3())
  size=Math.max(size,v.x,v.y,v.z)
  const mesh=new T.Mesh(geo,(triple?slot===0:neutral)?clay:color)
  mesh.position.copy(geo.boundingBox.getCenter(new T.Vector3())).negate()
  mesh.position.x+=slot*size*1.15
  group.add(mesh)
  if(!thumb&&!slot)$('#name').textContent=name+' · '+v.toArray().map(n=>n.toFixed(2)).join(' × ')+' m · '+geo.attributes.position.count/3+' triangles'
 }
 if(rule&&!thumb){
  for(let j=0;j<10;j++){
   const m=new T.Mesh(new T.BoxGeometry(.035,.1,.035),j%2?dark:clay)
   m.position.set(-size*.62,j*.1+.05-size*.5,0);group.add(m)
  }
  size=Math.max(1.7,size)
 }
 group.rotation.y=0
 controls.target.set(0,0,0)
 camera.position.set(.44,.79,1.99).multiplyScalar(size*(triple?Math.max(1,3.3/camera.aspect):Math.max(1,1/camera.aspect)))
 controls.update()
 renderer.render(scene,camera)
}
function resize(){
 const {clientWidth:w,clientHeight:h}=canvas
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 display(item)
}
function sheet(family){
 $('section').replaceChildren()
 for(const b of $('#families').children)b.classList.toggle('active',b.textContent===family)
 renderer.setSize(240,176,false);camera.aspect=240/176;camera.updateProjectionMatrix()
 for(const a of catalog.filter(a=>a.family===family)){
  display(a,true)
  const b=document.createElement('button'),img=new Image()
  img.src=canvas.toDataURL()
  b.append(img,a.name);b.onclick=()=>{item=a;display(a);canvas.scrollIntoView({block:'center'})}
  $('section').append(b)
 }
 resize()
}
for(const family in families){
 const b=document.createElement('button')
 b.textContent=family;b.onclick=()=>{item=catalog.find(a=>a.family===family);sheet(family)}
 $('#families').append(b)
}
for(const [id,fn] of Object.entries({pause:()=>{spin=!spin;$('#pause').textContent=spin?'Pause':'Rotate'},clay:()=>neutral=!neutral,lod:()=>far=!far,scale:()=>rule=!rule,compare:()=>compare=!compare,reset:()=>display(item)})){
 $('#'+id).onclick=e=>{fn();if(!['reset','pause'].includes(id)){e.target.classList.toggle('active');sheet(item.family)}}
}
for(const [id,label] of Object.entries({O:'Original',A:'A · Sparse',B:'B · Balanced',C:'C · Dense'})){
 const a=document.createElement('a');a.href='/play.html?camp&grove='+id+'&quality=high';a.textContent=label;a.target='_blank';$('#play').append(a)
}
for(const [id,label] of Object.entries({O13:'Original',B13:'B · Balanced',A13:'A · Sparse',C13:'C · Dense',B18:'B · Sunset',B23:'B · Night',Omobile13:'Original · Mobile emulation',Bmobile13:'B · Mobile emulation',Owalk:'Original · Walk',Bwalk:'B · Walk'})){
 const f=document.createElement('figure'),cap=document.createElement('figcaption'),media=document.createElement(id.endsWith('walk')?'video':'img')
 media.controls=true;media.src='/output/west-wood/'+id+(id.endsWith('walk')?'.mp4':'.jpg')
 media.onerror=()=>cap.textContent=label+' · Capture unavailable'
 cap.textContent=label;f.append(media,cap);$('article').append(f)
}
sheet(item.family)
window.onresize=resize
renderer.setAnimationLoop(()=>{if(spin&&!compare)group.rotation.y+=.005;renderer.render(scene,camera)})
