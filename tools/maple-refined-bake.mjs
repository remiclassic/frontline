import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const src='docs/maple-lod/',dest='docs/maple-refined/'
mkdirSync(dest,{recursive:true})
for(const file of ['paint.png','mobile.webp'])copyFileSync(src+file,dest+file)
copyFileSync(src+'switch.webp',dest+'before.webp')
const stats=JSON.parse(readFileSync(src+'geometry.json'))
const N=320
for(const row of stats){
 const buf=readFileSync(src+row.name+'.bin')
 const nv=buf.readUInt32LE(0),nt=buf.readUInt32LE(4)/3
 const indices=new Uint16Array(buf.buffer,buf.byteOffset+8+16*nv,nt*3)
 const pos=[],tex=[]
 for(let i=0;i<nv;i++){
  const off=8+i*16
  pos.push([0,2,4].map(k=>buf.readInt16LE(off+k)/2850))
  tex.push([12,14].map(k=>buf.readUInt16LE(off+k)/65535))
 }
 const W=row.name==='mobile'?1024:2048,H=W
 const alpha=execFileSync('ffmpeg',['-v','error','-i',src+(W===1024?'mobile.webp':'paint.png'),'-vf','alphaextract','-f','rawvideo','-pix_fmt','gray','pipe:1'],{maxBuffer:10e6})
 const id=new Int32Array(N*N),depth=new Float32Array(N*N),hit=new Uint32Array(nt),total=new Uint32Array(nt),edge=new Uint32Array(nt)
 // Rank the actual packed triangles, including cutouts. Use low spectator,
 // standing, elevated and steep views. Keep whole folded blades.
 for(const pitch of [-1.1,-.46,-.18,.08,.46,1.15])for(let j=0;j<12;j++){
  const a=j*Math.PI/6+.37*pitch,s=Math.sin(a),c=Math.cos(a),v=Math.cos(pitch),h=Math.sin(pitch)
  const points=pos.map(([x,y,z])=>[(.5+(x*c-z*s)/14)*N,(.5+((y-5.4)*v-(x*s+z*c)*h)/14)*N,(x*s+z*c)*v+(y-5.4)*h])
  id.fill(-1);depth.fill(-Infinity)
  for(let k=0;k<nt;k++){
   const l=indices[3*k],m=indices[3*k+1],r=indices[3*k+2]
   const A=points[l],B=points[m],C=points[r]
   const u=B[0]-A[0],v=B[1]-A[1],w=C[0]-A[0],t=C[1]-A[1],det=u*t-v*w
   if(Math.abs(det)<1e-6||k<row.wood&&det<0)continue
   const L=tex[l],M=tex[m],R=tex[r]
   for(let y=Math.ceil(Math.min(A[1],B[1],C[1]));y<=Math.max(A[1],B[1],C[1]);y++)
   for(let x=Math.ceil(Math.min(A[0],B[0],C[0]));x<=Math.max(A[0],B[0],C[0]);x++){
    const f=((x-A[0])*t-(y-A[1])*w)/det,g=((y-A[1])*u-(x-A[0])*v)/det,d=1-f-g
    if(Math.min(f,g,d)<0)continue
    const tx=Math.floor((L[0]*d+M[0]*f+R[0]*g)*W),ty=Math.floor((L[1]*d+M[1]*f+R[1]*g)*H)
    if(alpha[ty*W+tx]<118)continue
    total[k]++
    const z=A[2]*d+B[2]*f+C[2]*g,i=y*N+x
    if(z>depth[i]){depth[i]=z;id[i]=k}
   }
  }
  for(let i=0;i<id.length;i++)if(id[i]>=0){
   hit[id[i]]++
   if(id[i-1]<0||id[i+1]<0||id[i-N]<0||id[i+N]<0)edge[id[i]]++
  }
 }
 const out=[],ids=new Map()
 let kept=0
 for(let i=0;i<nt;){
  const start=i,base=indices[i*3],blade=i>=row.wood
  let end=base,visible=0,all=0,border=0
  do{
   end=Math.max(end,...indices.slice(i*3,i*3+3))
   visible+=hit[i];all+=total[i];border+=edge[i];i++
  }while(blade&&i<nt&&indices[i*3]<=end)
  if(blade&&visible<all*(row.name==='play'?.23:.245)&&border<23)continue
  if(blade)kept++
  for(let k=start*3;k<i*3;k++){
   const v=indices[k]
   if(!ids.has(v))ids.set(v,ids.size)
   out.push(ids.get(v))
  }
 }
 const packed=Buffer.alloc(8+ids.size*16+out.length*2)
 packed.writeUInt32LE(ids.size);packed.writeUInt32LE(out.length,4)
 for(const [v,i] of ids)buf.copy(packed,8+i*16,8+v*16,24+v*16)
 out.forEach((v,i)=>packed.writeUInt16LE(v,8+ids.size*16+2*i))
 writeFileSync(dest+row.name+'.bin',packed)
 Object.assign(row,{bytes:packed.length,triangles:out.length/3,blades:kept})
 console.log(row)
}
writeFileSync(dest+'geometry.json',JSON.stringify(stats,null,2))


