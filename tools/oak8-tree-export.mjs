import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {build} from 'vite'
const dir='docs/oak-v8-b/'
const tree=JSON.parse(readFileSync('tmp/oak8-tree.json'))
const modules=JSON.parse(readFileSync('src/world/oak8-masters.json'))
const meshes=[{...tree,name:'Ironwood Oak V8'}]
assert(tree.vertices.length<65536)
assert(tree.vertices.every(v=>v.length===11&&v.every(Number.isFinite)&&v.slice(6).every(x=>x>=0&&x<=1)))
assert(tree.faces.every(i=>Number.isInteger(i)&&i>=0&&i<tree.vertices.length))
assert.equal(new Set(tree.sockets.map(s=>s.kind)).size,6)
let end=tree.stages.skeleton
for(const socket of tree.sockets){
 assert.equal(socket.start,end)
 assert.equal(socket.count,modules[socket.kind].faces.length)
 end+=socket.count
}
assert.equal(end,tree.faces.length)
const summary={triangles:end/3,wood:tree.stages.skeleton/3,vertices:tree.vertices.length,bounds:tree.bounds,modules:modules.map((m,i)=>[m.name,tree.sockets.filter(s=>s.kind===i).length])}
console.log(summary)
writeFileSync(dir+'assembly.json',JSON.stringify(summary,null,2))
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
  NORMAL:attr(v.map(row=>row.slice(3,6).map(x=>x/Math.hypot(...row.slice(3,6)))),'VEC3'),
  COLOR_0:attr(v.map(row=>row.slice(6,9)),'VEC3'),
  TEXCOORD_0:attr(v.map(row=>[row[9],1-row[10]]),'VEC2')
 }
 file.meshes.push({name,primitives:[{attributes,indices:attr(faces,'SCALAR',true),material:0}]})
 file.nodes.push({name,mesh:i,extras:{wood:tree.stages.skeleton}})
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
writeFileSync(dir+'Ironwood-V8-Master.glb',bytes)
writeFileSync(dir+'asset.js','window.masterData="'+bytes.toString('base64')+'"')
await build({configFile:false,build:{outDir:dir,emptyOutDir:false,lib:{entry:'tools/oak8-tree-viewer.js',name:'IronwoodViewer',formats:['iife'],fileName:()=> 'viewer.js'}}})
