import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {heroMesh} from '../../src/world/WoodlandHeroes'

// Reference coordinates are in the supplied 1522 × 1033 mockup.
const studies={
 tor:['Mossy boulder',1212,756,465,'Compare the high shoulder, overhanging shelf and broken moss line. The mockup has a broader illuminated face and a more pronounced split near its right edge.'],
 ledge:['Weathered ledge',1380,858,228,'Compare the horizontal bedding and the low buried toe of the smaller rock beside the boulder.'],
 scree:['Rock group',663,876,234,'Check the mix of sizes and ground contact. Look for the negative spaces between the stones.'],
 windfall:['Fallen oak',406,820,495,'Compare the bowed trunk, fractured ends, branch collars and attached shelves. The reference has finer flaking bark along the exposed ridge.'],
 heartwood:['Ancient stump',213,758,219,'Inspect the root flare and broken rim. The hollow is deeper than the pale centre of the reference stump.'],
 bracken:['Woodland fern',1257,853,189,'Compare the broad arch of the outer fronds and the lighter, upright pinnae in the centre.'],
 honey:['Honey caps',1097,848,122,'Check the contrasting height, rim and underside of each cap. The mockup has warmer reflected light at the base.'],
 drift:['Leaf drift',809,911,219,'Compare leaf scale and exposed earth around the small twig. This patch combines copper leaves with a few green ones.']
}
const $=s=>document.querySelector(s),canvas=$('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.002,65)
scene.background=new T.Color(0x273630)
const controls=new OrbitControls(camera,canvas)
scene.add(new T.HemisphereLight(0xfff8eb,0xb9afab,1.68))
for(const [x,y,z,hex,k] of [[4,6,3,0xffe4b8,2.18],[-4,3,-3,0xc2e4ff,1.04]]){
 const lamp=new T.DirectionalLight(hex,k)
 lamp.position.set(x,y,z);scene.add(lamp)
}
const color=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide})
const clay=new T.MeshStandardMaterial({color:0xd4c8b6,side:T.DoubleSide})
const wires=new T.MeshBasicMaterial({color:0xc3d8a6,wireframe:true})
const ruler=new T.Group()
const unit=new T.BoxGeometry(.034,.1,.034)
const dark=new T.MeshBasicMaterial({color:0x745737})
for(let j=0;j<10;j++){
 const segment=new T.Mesh(unit,j%2?clay:dark)
 segment.position.y=.05+j*.1;ruler.add(segment)
}
scene.add(ruler)
let mesh,id='tor',mode='Front ¾',spin=false
const size=new T.Vector3(),center=new T.Vector3()
const prefix='/output/forest-v2/'
function render(){
 const [label,x,y,w,note]=studies[id]
 $('#title').textContent=label;$('#note').textContent=note
 for(const el of $('#assets').children)el.classList.toggle('selected',el.textContent===label)
 for(const el of $('#views').children)el.classList.toggle('selected',el.textContent===mode)
 const crop=$('#crop'),zoom=Math.max(crop.clientWidth/w,crop.clientHeight/(w*1.05))
 crop.style.backgroundSize=1522*zoom+'px auto'
 crop.style.backgroundPosition=(crop.clientWidth/2-x*zoom)+'px '+(crop.clientHeight/2-y*zoom)+'px'
 const game=mode==='In game'
 canvas.hidden=game;$('#engine').hidden=!game
 $('#caption').textContent=game?'Warcamp · In-engine afternoon capture':mode==='Scale'?'One metre · Each division is 10 cm':'Studio inspection · Drag to orbit, scroll to zoom'
 if(game){$('#facts').textContent='Warcamp · In engine';$('#engine').src=prefix+id+'.jpg';return}
 if(mesh){scene.remove(mesh);mesh.geometry.dispose()}
 const g=heroMesh(id,mode==='Distance')
 mesh=new T.Mesh(g,mode==='Clay'?clay:mode==='Wireframe'?wires:color)
 scene.add(mesh);g.boundingBox.getSize(size);g.boundingBox.getCenter(center)
 const triangles=g.index.count/3
 $('#facts').textContent=size.toArray().map(x=>x.toFixed(2)).join(' × ')+' m   ·   '+triangles.toLocaleString()+' triangles'
 const width=canvas.clientWidth,height=canvas.clientHeight
 renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix()
 ruler.visible=mode==='Scale';ruler.position.set(-size.x*.58-.09,Math.max(0,g.boundingBox.min.y),0)
 if(ruler.visible)center.y=Math.max(.5,center.y)
 const scale=Math.max(size.x/camera.aspect,size.z*.82,size.y*1.05,ruler.visible?1.24:0)
 const sign=mode==='Rear ¾'?-1:1
 const a=id==='windfall'?2.13:.56
 const dir=new T.Vector3(sign*Math.cos(a),id==='drift'?1.45:.46,sign*Math.sin(a)).normalize()
 if(mode==='Detail'){
  if(id==='windfall')center.set(.17,.34,.29)
  if(id==='heartwood')center.set(.14,.75,.14)
  if(id==='tor')center.set(-.16,.97,.24)
 }
 controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,scale*(mode==='Detail'?.82:2.26))
 controls.update()
}
function button(parent,title,fn){
 const b=document.createElement('button');b.textContent=title;b.onclick=fn;$(parent).append(b);return b
}
for(const [key,[name]] of Object.entries(studies))button('#assets',name,()=>{id=key;mode='Front ¾';render()})
for(const name of ['Front ¾','Rear ¾','Detail','Clay','Wireframe','Scale','Distance','In game'])
 button('#views',name,()=>{mode=name;render()})
const rotate=button('#views','Rotate',()=>{spin=!spin;rotate.textContent=spin?'Pause':'Rotate'})
for(const [key,label] of Object.entries({twilight:'V2 · Twilight',aurora:'V2 · Aurora',day:'V2 · Daylight',gold:'V2 · Late afternoon',desktop:'V2 · Dusk',night:'V2 · Night',touch:'V2 · Touch emulation',gpu:'V2 · WebGPU',v1:'V1 · Archived camera'})){
 const f=document.createElement('figure'),a=document.createElement('a'),img=new Image(),cap=document.createElement('figcaption')
 a.style='display:block;padding:0;border:none'
 a.href=img.src=key==='v1'?'/output/west-wood/B13.jpg':prefix+key+'.jpg'
 cap.textContent=label;img.alt=label;a.append(img);f.append(a,cap);$('article').append(f)
 img.onerror=()=>f.hidden=true
}
window.onresize=render;render()
renderer.setAnimationLoop(()=>{if(!canvas.hidden){controls.autoRotate=spin;controls.update();renderer.render(scene,camera)}})
