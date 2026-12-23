import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
import assert from 'node:assert/strict'
const dir='docs/wisteria-lod/'
const src=readFileSync('docs/wisteria-v1/Wisteria.glb')
const end=20+src.readUInt32LE(12),file=JSON.parse(src.subarray(20,end)),body=src.subarray(end+8)
const primitive=file.meshes[0].primitives[0]
function field(name,primitive=file.meshes[0].primitives[0]){
 const a=file.accessors[name==='index'?primitive.indices:primitive.attributes[name]],v=file.bufferViews[a.bufferView]
 const Type=a.componentType===5123?Uint16Array:a.componentType===5125?Uint32Array:Float32Array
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
import {Vector3 as V} from 'three'
import {execFileSync} from 'node:child_process'
// Rasterize the approved petal geometry into the right third of the paint atlas.
// Each stamp has its own depth buffer and copies linear vertex pigments.
const pixels=Buffer.alloc(1024*2048*4),cards=[]
function stamp(mesh,start,count,x,y,w,h,right,up,kind){
 const part=file.meshes[mesh].primitives[0]
 const faces=field('index',part).subarray(start,start+count)
 const pos=field('POSITION',part),color=field('COLOR_0',part)
 const front=new V().crossVectors(right,up),points=new Map()
 for(const i of faces){
  const v=new V().fromArray(pos,3*i)
  points.set(i,[v.dot(right),v.dot(up),v.dot(front)])
 }
 const vs=[...points.values()]
 const bounds=k=>[Math.min(...vs.map(v=>v[k])),Math.max(...vs.map(v=>v[k]))]
 const [l,r]=bounds(0),[b,t]=bounds(1),[near,far]=bounds(2)
 for(const v of vs){v[0]=(v[0]-l)/(r-l)*(w-6)+3;v[1]=(t-v[1])/(t-b)*(h-6)+3}
 const z=new Float32Array(w*h).fill(-Infinity)
 for(let i=0;i<count;i+=3){
  const [a,b,c]=[...faces.slice(i,i+3)],A=points.get(a),B=points.get(b),C=points.get(c)
  const u=B[0]-A[0],v=B[1]-A[1],s=C[0]-A[0],q=C[1]-A[1],det=u*q-v*s
  if(Math.abs(det)<1e-6)continue
  for(let j=Math.floor(Math.min(A[1],B[1],C[1]));j<=Math.max(A[1],B[1],C[1]);j++)
  for(let k=Math.floor(Math.min(A[0],B[0],C[0]));k<=Math.max(A[0],B[0],C[0]);k++){
   const dx=k+.5-A[0],dy=j+.5-A[1],f=(dx*q-dy*s)/det,g=(dy*u-dx*v)/det,m=1-f-g
   if(Math.min(f,g,m)<0)continue
   const d=m*A[2]+f*B[2]+g*C[2],o=j*w+k
   if(d<z[o])continue
   z[o]=d
   const dest=((y+j)*1024+x+k)*4
   for(let ch=0;ch<3;ch++){
    const val=m*color[a*3+ch]+f*color[b*3+ch]+g*color[c*3+ch]
    pixels[dest+ch]=Math.round(255*Math.min(1,val**(1/1.18)))
   }
   pixels[dest+3]=255
  }
 }
 const vertex=(u,v,d)=>[new V().addScaledVector(right,l+(r-l)*u).addScaledVector(up,t-(t-b)*v).addScaledVector(front,d),front,(2048+x+3+u*(w-6))/3072,(y+3+v*(h-6))/2048]
 const mid=(near+far)/2
 const corners=[[0,0],[0,1],[1,1],[1,0]].map(([u,v])=>vertex(u,v,kind==='spray'?mid-(far-near)*.22:mid))
 if(kind==='spray')corners.push(vertex(.5,.5,far))
 cards.push({kind,corners})
}
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,-1)
const cascades=file.meshes[2].primitives[0],faces=field('index',cascades)
let offset=0,slot=0
// Each stem begins with a six-triangle joint. Subsequent florets consist
// of a triangular stem segment followed by four six-triangle petals.
while(offset<faces.length){
 const start=offset
 offset+=18
 do{offset+=90}while(offset<faces.length&&faces[offset+18]===faces[offset]+6&&faces[offset+36]!==faces[offset]+12)
 for(const side of [X,Z]){
  stamp(2,start,offset-start,slot%16*64,Math.floor(slot/16)*192,64,192,side,Y,'cascade');slot++
 }
}
assert.equal(slot,88)
for(let i=0;i<60;i++)stamp(3,i*459+18,441,i%10*100,1152+Math.floor(i/10)*100,100,100,X,Z,'spray')
for(let i=0;i<241;i++){
 const part=file.meshes[1].primitives[0],start=i*123+18
 const pos=field('POSITION',part),faces=field('index',part)
 const dir=new V().fromArray(pos,faces[start+90]*3).sub(new V().fromArray(pos,faces[start]*3)).normalize()
 const u=new V().crossVectors(Y,dir).normalize()
 stamp(1,start,105,i%32*32,1752+Math.floor(i/32)*36,32,36,u,new V().crossVectors(dir,u),'blossom')
}
// Bleed pigment into transparent neighbours to prevent dark mip fringes.
for(let pass=0;pass<2;pass++){
 const prev=Buffer.from(pixels)
 for(let i=4096;i<pixels.length-4096;i+=4){
  if(prev[i]||prev[i+1]||prev[i+2]||prev[i+3])continue
  for(const j of [i-4,i+4,i+4096,i-4096])if(prev[j]||prev[j+1]||prev[j+2]){
   pixels[i]=prev[j];pixels[i+1]=prev[j+1];pixels[i+2]=prev[j+2];break
  }
 }
}
const ff=args=>execFileSync('ffmpeg',['-loglevel','error','-y',...args],{input:args.includes('pipe:0')?pixels:undefined})
ff(['-f','rawvideo','-pix_fmt','rgba','-s','1024x2048','-i','pipe:0','-i','docs/oak-v8-c/paint.png','-filter_complex','[1:v][0:v]hstack','-frames:v','1',dir+'paint.png'])
ff(['-i',dir+'paint.png','-vf','scale=1536:1024','-quality','96',dir+'mobile.webp'])
await opt.ready
const stats=[]
for(const [name,target,threshold] of [['play',1740,185],['standard',765,500],['mobile',640,610]]){
 const source=new Uint32Array([...indices.slice(0,wood),...stem])
 const [trunk]=opt.simplify(source,p,3,target*3,.025,['Permissive','Prune'])
 const out=Array.from(trunk)
 let blades=0
 const positions=Array.from(p),colors=Array.from(c),normals=Array.from(n),tex=Array.from(uv,x=>x)
 for(let i=0;i<tex.length;i+=2)tex[i]*=2/3
 for(const {base,rows,tile,hits,views,edge,projected} of leaves){
  // Keep a denser core under the summit where the two main fans meet.
  const center=3*(base+1)
  const summit=p[center+1]>7.65&&Math.hypot(p[center]-.2,p[center+2])<2.15
  const dense=name==='play'||summit
  if(hits<(summit?Math.min(190,threshold):threshold)&&edge<(dense?15:32)&&views<(dense?20:29))continue
  blades++
  const start=base+1,tip=base+3*rows-2,m=base+3*(rows===7?2:Math.floor(rows/2))
  if(name==='play'&&edge>57){
   const inset=rows===9?2:1,l=base+3*inset,r=base+3*(rows-1-inset)
   out.push(start,l,l+1,start,l+1,l+2,l,r,l+1,l+1,r,r+1,l+1,r+1,l+2,l+2,r+1,r+2,r,tip,r+1,r+1,tip,r+2)
  }else if(name!=='play'){
   // Maintain the fold's projected reach on four-corner substitutes.
   for(const side of [m,m+2])for(let axis=0;axis<3;axis++){
    const k=3*side+axis
    positions[k]+=(p[k]-p[3*(m+1)+axis])*.11
   }
   out.push(start,m,tip,start,tip,m+2)
  }else out.push(start,m,m+1,start,m+1,m+2,m,tip,m+1,m+1,tip,m+2)
 }
 for(const {kind,corners} of cards){
  const i=positions.length/3
  for(const [v,n,u,w] of corners){
   positions.push(...v.toArray());normals.push(...n.toArray());tex.push(u,w);const tint=kind==='cascade'?.76:.61;colors.push(tint,tint,tint)
  }
  if(kind==='spray')for(let j=0;j<4;j++)out.push(i+j,i+(j+1)%4,i+4)
  else out.push(i,i+1,i+2,i,i+2,i+3)
 }
 const ids=[...new Set(out)],remap=new Map(ids.map((v,i)=>[v,i]))
 assert(ids.length<65536)
 // Unit: metres. Position and UV use signed and unsigned fixed point.
 const bytes=Buffer.alloc(8+ids.length*16+out.length*2)
 bytes.writeUInt32LE(ids.length);bytes.writeUInt32LE(out.length,4)
 for(const [i,v] of ids.entries()){
  const off=8+i*16
  for(let j=0;j<3;j++){
   bytes.writeInt16LE(Math.round(positions[3*v+j]*2700),off+j*2)
   bytes.writeInt8(Math.round(normals[v*3+j]*127),off+6+j)
   bytes.writeUInt8(Math.round(colors[v*3+j]*255),off+9+j)
  }
  for(let j=0;j<2;j++)bytes.writeUInt16LE(Math.round(tex[v*2+j]*65535),off+12+2*j)
 }
 out.forEach((v,i)=>bytes.writeUInt16LE(remap.get(v),8+ids.length*16+i*2))
 writeFileSync(dir+name+'.bin',bytes)
 stats.push({name,triangles:out.length/3,wood:trunk.length/3,blades,cascades:slot/2,totalBlades:leaves.length,bytes:bytes.length})
}
console.table(stats)
writeFileSync(dir+'geometry.json',JSON.stringify(stats,null,2))


