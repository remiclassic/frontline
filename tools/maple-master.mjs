import {readFileSync,writeFileSync} from 'node:fs'
import {Vector3 as V,Color} from 'three'
import assert from 'node:assert/strict'
const dir='docs/maple-v1/'
const src=readFileSync('docs/oak-v8-c/Ironwood-V8-Stage-C.glb')
const end=20+src.readUInt32LE(12),file=JSON.parse(src.subarray(20,end)),body=src.subarray(end+8)
const prim=file.meshes[0].primitives[0]
function field(id){
 const a=file.accessors[id],v=file.bufferViews[a.bufferView],Type=a.componentType===5123?Uint16Array:Float32Array
 return new Type(body.buffer,body.byteOffset+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT)
}
const {POSITION,NORMAL,COLOR_0,TEXCOORD_0}=prim.attributes
const p=field(POSITION),normal=field(NORMAL),tint=field(COLOR_0),uv=field(TEXCOORD_0),idx=field(prim.indices)

const {sin,cos}=Math,clamp=x=>Math.min(1,Math.max(0,x))
const point=i=>new V().fromArray(p,3*i)
const grad=(a,b,t)=>new Color(a).lerp(new Color(b),clamp(t))
const leaf=i=>Math.floor(uv[2*i]*4)+4*Math.floor(uv[2*i+1]*4)<14
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {Matrix3} from 'three'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage()
const image=file.bufferViews[file.images[0].bufferView]
const png=await page.evaluate(async data=>{
 const base=new Image();base.src='data:image/png;base64,'+data;await base.decode()
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048
 const c=canvas.getContext('2d')
 c.drawImage(base,0,0)
 // Lobes extend from a common petiole. Each fan has a lit fold and a darker return.
 function blade(x,y,r,w,h,variant){
  c.save();c.translate(x,y);c.rotate(r);c.scale(w/100,h/100)
  const path=new Path2D('M0 3 Q-12 1 -24 4 L-21 13 L-44 10 L-39 23 L-50 26 L-34 34 L-39 43 L-21 41 L-42 61 L-30 60 L-30 77 L-11 62 L-10 76 L-6 74 L0 99 L9 72 L13 75 L13 60 L31 76 L30 61 L41 62 L22 39 L40 43 L34 35 L49 24 L39 22 L43 8 L20 14 L24 4 Z')
  const g=c.createLinearGradient(0,0,0,96)
  g.addColorStop(0,'#93505c');g.addColorStop(.42,variant?'#ffd4ad':'#ffbb94');g.addColorStop(1,'#fff7b3')
  c.fillStyle=g;c.fill(path);c.clip(path)
  for(const [u,v] of [[-49,26],[-30,77],[0,99],[31,76],[49,24]]){
   c.fillStyle=u<0?'#fff1a34a':'#98222e40'
   c.beginPath();c.moveTo(0,13);c.lineTo(u,v);c.lineTo(u+10,v-13);c.fill()
   c.fillStyle='#fff4ae9e';c.beginPath();c.moveTo(0,12);c.lineTo(u,v);c.lineTo(1,16);c.fill()
  }
  c.strokeStyle='#ffe9a7';c.lineWidth=1.6;c.stroke(path);c.restore()
 }
 for(let k=0;k<14;k++){
  c.save();c.translate(k%4*512,Math.floor(k/4)*512)
  c.beginPath();c.rect(0,0,512,512);c.clip()
  if(k<5){
   const pixels=c.getImageData(0,0,512,512),d=pixels.data
   for(let j=0;j<d.length;j+=4){
    const l=d[j+1];d[j]=Math.min(255,l*1.26);d[j+1]=l*.97;d[j+2]=l*.79
   }
   c.putImageData(pixels,k%4*512,Math.floor(k/4)*512)
  }else{
   c.clearRect(0,0,512,512)
   if(k<10)blade(256,8,(k-7)*.039,471,492,k%2)
   else{
    for(const sign of [-1,1]){
     blade(256,151,-sign*.82,247,282,k%2)
     blade(256,35,-sign*.69,264,286,1-k%2)
    }
    blade(256,159,(k-11.5)*.083,296,343,1)
    blade(256,10,(11.5-k)*.067,264,273,0)
   }
  }
  c.restore()
 }
 return canvas.toDataURL().split(',')[1]
},body.subarray(image.byteOffset,image.byteOffset+image.byteLength).toString('base64'))
await browser.close()
const texture=Buffer.from(png,'base64')
writeFileSync(dir+'maple.png',texture)
function shape(x,y,z){
 const rise=clamp((y-1)/3),r=Math.hypot(x,z)
 const width=.76+.25*rise-.082*clamp((y-6)/3)
 return new V(x*width+.35*sin(y*1.44)*Math.exp(-.075*(y-2.5)**2)-.31*rise,
 y+rise*(.82+.09*(y-5)-.064*r+.17*sin(x*1.45+z*.63)+.044*x),z*(width-.04)+rise*.22*sin(.85*y))
}
for(let i=0;i<p.length/3;i++){
 const {x,y,z}=point(i),pt=shape(x,y,z)
 const [a,b,c]=[shape(x+.001,y,z),shape(x,y+.001,z),shape(x,y,z+.001)].map(v=>v.sub(pt).multiplyScalar(1000))
 const m=new Matrix3().set(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z)
 new V().fromArray(normal,i*3).applyMatrix3(m.invert().transpose()).normalize().toArray(normal,i*3)
 pt.toArray(p,i*3)
 const [red,g,blue]=tint.subarray(i*3,i*3+3)
 if(!leaf(i)){
  tint.set([red*.9,g*.76,blue*.92],3*i);continue
 }
 const patch=.14*cos(1.55*x+z*.8)+.095*sin(2*y-z*1.4)-.064*x
 const light=clamp(Math.sqrt(g)*1.18+.19*red+.03+patch)
 const col=light<.52?grad(0x640d23,0xd92512,light/.52):grad(0xd92512,0xffa918,(light-.52)/.48)
 col.lerp(new Color(0x9c111e),.46*clamp(.19*x+.41*sin(z-y*.73)))
 col.toArray(tint,i*3)
}
for(const array of [p,normal,tint])assert.ok(array.every(Number.isFinite))
assert.ok(idx.every(i=>i<p.length/3))
const bounds=[0,1,2].map(j=>p.filter((_,i)=>i%3===j))
Object.assign(file.accessors[POSITION],{min:bounds.map(v=>Math.min(...v)),max:bounds.map(v=>Math.max(...v))})
file.nodes[0].name=file.meshes[0].name='Ironwild Autumn Maple V1'
file.materials[0].name='Vermilion, amber and walnut'
file.asset.generator='Ironwild Autumn Maple'
image.byteLength=texture.length
const chunks=[body.subarray(0,image.byteOffset),texture,Buffer.alloc((4-texture.length%4)%4)]
const length=chunks.reduce((n,b)=>n+b.length,0),stats={}
file.buffers[0].byteLength=length
const raw=Buffer.from(JSON.stringify(file)),json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)])
const words=(...xs)=>Buffer.from(new Uint32Array(xs).buffer)
const bytes=Buffer.concat([words(0x46546c67,2,28+length+json.length,json.length,0x4e4f534a),json,words(length,0x004e4942),...chunks])
stats.triangles=file.meshes.reduce((s,m)=>s+file.accessors[m.primitives[0].indices].count/3,0)
assert.equal(bytes.length,28+length+json.length)
console.log(stats)
writeFileSync(dir+'Maple.glb',bytes)
writeFileSync(dir+'asset.js','window.masterData="'+bytes.toString('base64')+'"')
writeFileSync(dir+'stats.json',JSON.stringify(stats,null,2))

