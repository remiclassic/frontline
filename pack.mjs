import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const original=fs.readFileSync('../RivetCandidate-0bce3dd/public/Rivet07.glb')
const end=20+original.readUInt32LE(12),doc=JSON.parse(original.subarray(20,end))
const data=original.subarray(end+8),chunks=[]
let size=0
for(const [id,v] of doc.bufferViews.entries()){
 const off=v.byteOffset??0
 let bytes=data.subarray(off,off+v.byteLength)
 const i=doc.images.findIndex(im=>im.bufferView===id)
 if(i>=0){
   const dim=[1024,512,1024,1024][i]
   bytes=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-vf','scale='+dim+':'+dim+':flags=lanczos','-frames:v','1','-c:v',doc.images[i].mimeType==='image/jpeg'?'mjpeg':'png','-q:v','2','-f','image2pipe','pipe:1'],{input:bytes,maxBuffer:16000000})
 }
 v.byteOffset=size;v.byteLength=bytes.length
 const padding=(4-bytes.length%4)%4
 chunks.push(bytes,Buffer.alloc(padding));size+=bytes.length+padding
}
doc.buffers[0].byteLength=size
let j=Buffer.from(JSON.stringify(doc))
j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)])
const ints=(...a)=>{const b=Buffer.alloc(a.length*4);a.forEach((n,i)=>b.writeUInt32LE(n,i*4));return b}
const result=Buffer.concat([ints(0x46546c67,2,28+j.length+size,j.length,0x4e4f534a),j,ints(size,0x004e4942),...chunks])
fs.writeFileSync('public/Rivet07.glb',result)
console.log(original.length,result.length)
