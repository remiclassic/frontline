import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {Color} from 'three'
import {build} from 'vite'
const dir='docs/oak-v8/'
const meshes=JSON.parse(readFileSync('src/world/oak8-masters.json'))
const file={asset:{version:'2.0',generator:'Ironwild • Ironwood master workshop'},scenes:[{nodes:[]}],scene:0,nodes:[],meshes:[],materials:[{name:'Ironwood',doubleSided:true,alphaMode:'MASK',alphaCutoff:.46,pbrMetallicRoughness:{baseColorTexture:{index:0},roughnessFactor:.96,metallicFactor:0}}],textures:[{source:0}],images:[],bufferViews:[],accessors:[]}
const chunks=[]
let length=0
function store(bytes){
 const id=file.bufferViews.push({buffer:0,byteOffset:length,byteLength:bytes.length})-1
 chunks.push(bytes,Buffer.alloc((4-bytes.length%4)%4))
 length+=(bytes.length+3)&~3
 return id
}
function attr(rows,type,index=false,position=false){
 const flat=rows.flat(),values=index?new Uint16Array(flat):new Float32Array(flat)
 const item={bufferView:store(Buffer.from(values.buffer)),componentType:index?5123:5126,count:rows.length,type}
 if(position)for(const f of ['min','max'])item[f]=[0,1,2].map(k=>Math[f](...rows.map((_,i)=>values[3*i+k])))
 return file.accessors.push(item)-1
}
for(const [i,{vertices:v,faces,name}] of meshes.entries()){
 const attributes={
  POSITION:attr(v.map(row=>row.slice(0,3)),'VEC3',false,true),
  NORMAL:attr(v.map(row=>row.slice(8).map(x=>x/Math.hypot(...row.slice(8)))),'VEC3'),
  COLOR_0:attr(v.map(row=>new Color(row[6]).multiplyScalar(row[7]).toArray().map(x=>Math.min(x,1))),'VEC3'),
  TEXCOORD_0:attr(v.map(([,,,tile,u,w])=>[(tile%4+.025+.95*u)/4,(Math.floor(tile/4)+.025+.95*w)/4]),'VEC2')
 }
 file.meshes.push({name,primitives:[{attributes,indices:attr(faces,'SCALAR',true),material:0}]})
 file.nodes.push({name,mesh:i,translation:[(i%3-1)*4.4,Math.floor(i/3)*-3.2,0]})
 file.scenes[0].nodes.push(i)
}
copyFileSync('src/world/oak8-2048.webp',dir+'atlas.webp')
// Embed a lossless PNG transcode for viewers without WebP support.
const png=execFileSync('ffmpeg',['-loglevel','error','-i',dir+'atlas.webp','-frames:v','1','-f','image2pipe','-vcodec','png','-'],{windowsHide:true,maxBuffer:32e6})
file.images.push({mimeType:'image/png',bufferView:store(png)})
file.buffers=[{byteLength:length}]
const metadata=Buffer.from(JSON.stringify(file))
const json=Buffer.concat([metadata,Buffer.alloc((4-metadata.length%4)%4,32)])
const words=(...xs)=>Buffer.from(new Uint32Array(xs).buffer)
const bytes=Buffer.concat([words(0x46546c67,2,28+length+json.length,json.length,0x4e4f534a),json,words(length,0x004e4942),...chunks])
writeFileSync(dir+'Ironwood-V8.glb',bytes)
writeFileSync(dir+'asset.js','window.masterData="'+bytes.toString('base64')+'"')
await build({configFile:false,build:{outDir:dir,emptyOutDir:false,lib:{entry:'tools/oak8-viewer.js',name:'IronwoodViewer',formats:['iife'],fileName:()=> 'viewer.js'}}})
