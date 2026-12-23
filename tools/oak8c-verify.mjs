import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const dir='docs/oak-v8-c/'
function buffers(path){
 const bytes=readFileSync(path)
 const end=20+bytes.readUInt32LE(12)
 const json=JSON.parse(bytes.subarray(20,end).toString())
 const body=bytes.subarray(end+8)
 const first=json.meshes[0].primitives[0]
 function view(i){
  const {byteOffset,byteLength}=json.bufferViews[i]
  return body.subarray(byteOffset,byteOffset+byteLength)
 }
 function attribute(name){
  const accessor=json.accessors[name==='indices'?first.indices:first.attributes[name]]
  return view(accessor.bufferView)
 }
 const png=view(json.images[0].bufferView)
 const alpha=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-vf','alphaextract','-pix_fmt','gray','-f','rawvideo','pipe:1'],{input:png,maxBuffer:8e6,windowsHide:true})
 return {alpha,attribute}
}
const approved=buffers('docs/oak-v8-b/Ironwood-V8-Master.glb')
const current=buffers(dir+'Ironwood-V8-Stage-C.glb')
const checks={}
for(const key of ['POSITION','indices','TEXCOORD_0']){
 assert(approved.attribute(key).equals(current.attribute(key)),key+' drift')
 checks[key]='byte identical'
}
assert.equal(current.alpha.length,2048*2048)
assert(approved.alpha.equals(current.alpha),'alpha drift')
checks.alpha='all 4,194,304 texels identical'
for(const key of ['COLOR_0','NORMAL']){
 assert(!approved.attribute(key).equals(current.attribute(key)))
 checks[key]='refined'
}
writeFileSync(dir+'verification.json',JSON.stringify(checks,null,2))
console.log(checks)
