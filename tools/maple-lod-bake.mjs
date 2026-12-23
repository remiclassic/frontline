import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
import assert from 'node:assert/strict'
const dir='docs/maple-lod/'
import {execFileSync} from 'node:child_process'
import {copyFileSync} from 'node:fs'
const paint='docs/maple-v1/maple.png'
copyFileSync(paint,dir+'paint.png')
execFileSync('ffmpeg',['-v','error','-y','-i',paint,'-vf','scale=1024:1024:flags=lanczos','-quality','95',dir+'mobile.webp'])
const mask=execFileSync('ffmpeg',['-v','error','-i',paint,'-vf','alphaextract','-pix_fmt','gray','-f','rawvideo','pipe:1'],{maxBuffer:5000000})
const src=readFileSync('docs/maple-v1/Maple.glb')
const end=20+src.readUInt32LE(12),file=JSON.parse(src.subarray(20,end)),body=src.subarray(end+8)
const primitive=file.meshes[0].primitives[0]
function field(name){
 const a=file.accessors[name==='index'?primitive.indices:primitive.attributes[name]],v=file.bufferViews[a.bufferView]
 const Type=a.componentType===5123?Uint16Array:Float32Array
 return new Type(body.buffer,body.byteOffset+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT)
}
const p=field('POSITION'),n=field('NORMAL'),c=field('COLOR_0'),uv=field('TEXCOORD_0'),indices=field('index')
const wood=file.nodes[0].extras.wood
// Components in the approved export have independent index islands.
// Recover each ordered row strip without guessing leaf positions.
const leaves=[],stem=[],map=new Int32Array(indices.length/3).fill(-1)
for(let i=wood;i<indices.length;){
 const base=indices[i],tile=Math.floor(uv[base*2]*4)+4*Math.floor(uv[base*2+1]*4)
 let j=i,max=base
 while(j<indices.length&&indices[j]<=max){
  max=Math.max(max,indices[j],indices[j+1],indices[j+2]);j+=3
 }
 if(tile>=14)stem.push(...indices.slice(i,j))
 else{
  const rows=(max-base+1)/3
  assert([5,7,9].includes(rows))
  map.fill(leaves.length,i/3,j/3)
  leaves.push({base,rows,tile,hits:0,views:0,edge:0,projected:0})
 }
 i=j
}
// Conservative exterior visibility ranking over a ring of cameras and
// low / overhead views. Keep whole blades, never isolated visible triangles.
const N=352,screen=new Float32Array(p.length),depth=new Float32Array(N*N),id=new Int32Array(N*N)
for(const pitch of [-1.22,-.48,.04,.55,1.25])for(let k=0;k<12;k++){
 const a=k*Math.PI/6+pitch*.15,cs=Math.cos(a),sn=Math.sin(a),h=Math.cos(pitch),s=Math.sin(pitch)
 for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1]-5.45,z=p[i+2],d=x*sn+z*cs
  screen[i]=N*(.5+(x*cs-z*sn)/14);screen[i+1]=N*(.5+(y*h-d*s)/14);screen[i+2]=d*h+y*s
 }
 depth.fill(-Infinity);id.fill(-1)
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
  const x=screen[a],y=screen[a+1],u=screen[b]-x,v=screen[b+1]-y,w=screen[c]-x,t=screen[c+1]-y,det=u*t-v*w
  if(Math.abs(det)<.001)continue
  if(map[i/3]>=0)leaves[map[i/3]].projected+=Math.abs(det)/2
  const right=Math.max(x,x+u,x+w),top=Math.max(y,y+v,y+t)
  for(let j=Math.ceil(Math.min(y,y+v,y+t));j<=top;j++)for(let l=Math.ceil(Math.min(x,x+u,x+w));l<=right;l++){
   const f=((l-x)*t-(j-y)*w)/det,g=((j-y)*u-(l-x)*v)/det
   if(f<0||g<0||f+g>1)continue
   if(map[i/3]>=0){
    const A=indices[i]*2,B=indices[i+1]*2,C=indices[i+2]*2
    const U=uv[A]*(1-f-g)+uv[B]*f+uv[C]*g,V=uv[A+1]*(1-f-g)+uv[B+1]*f+uv[C+1]*g
    if(mask[(V*2048|0)*2048+(U*2048|0)]<118)continue
   }
   const z=screen[a+2]*(1-f-g)+f*screen[b+2]+g*screen[c+2],ix=j*N+l
   if(z>depth[ix]){depth[ix]=z;id[ix]=map[i/3]}
  }
 }
 const seen=new Set()
 for(let j=0;j<id.length;j++){
  const i=id[j]
  if(i<0)continue
  leaves[i].hits++;seen.add(i)
  if(depth[j-2]===-Infinity||depth[j+2]===-Infinity||depth[j-2*N]===-Infinity||depth[j+2*N]===-Infinity)leaves[i].edge++
 }
 for(const i of seen)leaves[i].views++
}
await opt.ready
const stats=[]
for(const [name,target,threshold] of [['play',1830,80],['standard',880,185],['mobile',730,215]]){
 const source=new Uint32Array([...indices.slice(0,wood),...stem])
 const [trunk]=opt.simplify(source,p,3,target*3,.025,['Permissive','Prune'])
 const out=Array.from(trunk)
 let blades=0
 const positions=p.slice()
 for(const {base,rows,tile,hits,views,edge,projected} of leaves){
  // Preserve rare silhouette leaves while discarding mostly occluded interior layers.
  if(edge<12 && ((hits<threshold&&views<13)||hits<projected*(name==='play'?.046:.052)))continue
  blades++
  const start=base+1,tip=base+3*rows-2,m=base+3*(rows===7?2:Math.floor(rows/2))
  if(name==='play'&&edge>88){
   const inset=rows===9?2:1,l=base+3*inset,r=base+3*(rows-1-inset)
   out.push(start,l,l+1,start,l+1,l+2,l,r,l+1,l+1,r,r+1,l+1,r+1,l+2,l+2,r+1,r+2,r,tip,r+1,r+1,tip,r+2)
  }else if(name!=='play'){
   // Maintain the fold's projected reach on four-corner substitutes.
   for(const side of [m,m+2])for(let axis=0;axis<3;axis++){
    const k=3*side+axis
    positions[k]+=(p[k]-p[3*(m+1)+axis])*.155
   }
   out.push(start,m,tip,start,tip,m+2)
  }else out.push(start,m,m+1,start,m+1,m+2,m,tip,m+1,m+1,tip,m+2)
 }
 const ids=[...new Set(out)],remap=new Map(ids.map((v,i)=>[v,i]))
 assert(ids.length<65536)
 // Unit: metres. Position and UV use signed and unsigned fixed point.
 const bytes=Buffer.alloc(8+ids.length*16+out.length*2)
 bytes.writeUInt32LE(ids.length);bytes.writeUInt32LE(out.length,4)
 for(const [i,v] of ids.entries()){
  const off=8+i*16
  for(let j=0;j<3;j++){
   bytes.writeInt16LE(Math.round(positions[3*v+j]*2850),off+j*2)
   bytes.writeInt8(Math.round(n[v*3+j]*127),off+6+j)
   bytes.writeUInt8(Math.round(c[v*3+j]*255),off+9+j)
  }
  for(let j=0;j<2;j++)bytes.writeUInt16LE(Math.round(uv[v*2+j]*65535),off+12+2*j)
 }
 out.forEach((v,i)=>bytes.writeUInt16LE(remap.get(v),8+ids.length*16+i*2))
 writeFileSync(dir+name+'.bin',bytes)
 stats.push({name,triangles:out.length/3,wood:trunk.length/3,blades,totalBlades:leaves.length,bytes:bytes.length})
}
console.table(stats)
writeFileSync(dir+'geometry.json',JSON.stringify(stats,null,2))
