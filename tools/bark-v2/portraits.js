// Review-only bake. Recover the wood coverage of the existing distant
// portraits from their original camera projections, including leaf occlusion.
import {oakMaster} from '/src/world/OakMaster.ts'
import {traits,habits} from '/src/world/BotanicalProfiles.ts'
import paintURL from '/src/world/oak5-2048.webp?url'

function pixels(image){
 const canvas=document.createElement('canvas')
 canvas.width=image.width;canvas.height=image.height
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(image,0,0)
 return {canvas,ctx,data:ctx.getImageData(0,0,canvas.width,canvas.height)}
}
async function source(kind){
 const seven=kind==='seven',pink=kind==='pink',maple=kind==='maple'
 const dir=pink?'/wisteria/v1/':maple?'/docs/maple-refined/':'/ironwood/v8n1/'
 const image=new Image()
 image.src=seven?paintURL:dir+'paint.png'
 await image.decode()
 const alpha=pixels(image).data
 if(seven)return {alpha}
 const bytes=await (await fetch(dir+(pink?'play':'standard')+'.bin')).arrayBuffer()
 const view=new DataView(bytes),n=view.getUint32(0,true),scale=pink?2700:maple?2850:3000
 const pos=new Float32Array(n*3),uv=new Float32Array(n*2)
 for(let i=0;i<n;i++){
  const o=8+16*i
  for(let k=0;k<3;k++)pos[3*i+k]=view.getInt16(o+2*k,true)/scale
  uv[2*i]=view.getUint16(o+12,true)/65535
  uv[2*i+1]=1-view.getUint16(o+14,true)/65535
 }
 return {alpha,pos,uv,index:new Uint16Array(bytes,8+n*16,view.getUint32(4,true))}
}
function project(mesh,kind,j,size){
 const seven=kind==='seven',pink=kind==='pink'
 const habit=habits[(j>>1)%8],h=seven?9.8*traits[habit][0]:kind==='oak'?9.8:10.9
 const a=seven?(j%2)*Math.PI/2:j*Math.PI/(kind==='maple'?16:8)
 const e=seven?Math.atan(1.65/40):.065,scale=size/(seven?2.04*h:13.84)
 const {alpha}=mesh
 let {pos,uv,index}=mesh
 if(seven){
  const g=oakMaster(1,66,j>=16,habit,undefined,'7')
  pos=g.attributes.position.array;uv=g.attributes.uv.array;index=g.index.array
  g.dispose()
 }
 const xyz=new Float32Array(pos.length),depth=new Float32Array(size*size).fill(-Infinity)
 const mask=new Uint8Array(size*size)
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],y=pos[i+1]-h*.5,z=pos[i+2],d=x*Math.sin(a)+z*Math.cos(a)
  xyz[i]=size*.5+scale*(x*Math.cos(a)-z*Math.sin(a))
  xyz[i+1]=size*.5-scale*(y*Math.cos(e)-d*Math.sin(e))
  xyz[i+2]=y*Math.sin(e)+d*Math.cos(e)
 }
 for(let i=0;i<index.length;i+=3){
  const A=index[i],B=index[i+1],C=index[i+2]
  const u=uv[A*2],v=uv[A*2+1],wood=v<.25&&(pink?u>1/3&&u<2/3:u>.5)
  const x=xyz[A*3],y=xyz[A*3+1],bx=xyz[B*3]-x,by=xyz[B*3+1]-y,cx=xyz[C*3]-x,cy=xyz[C*3+1]-y
  const det=bx*cy-by*cx
  if(!det||wood&&det>=0)continue
  const x1=Math.min(size,Math.ceil(x+Math.max(0,bx,cx))),y1=Math.min(size,Math.ceil(y+Math.max(0,by,cy)))
  for(let r=Math.max(0,Math.floor(y+Math.min(0,by,cy)));r<y1;r++)
   for(let q=Math.max(0,Math.floor(x+Math.min(0,bx,cx)));q<x1;q++){
    const b=((q+.5-x)*cy-(r+.5-y)*cx)/det,c=((r+.5-y)*bx-(q+.5-x)*by)/det,l=1-b-c
    if(b<0||c<0||l<0)continue
    const d=l*xyz[A*3+2]+b*xyz[B*3+2]+c*xyz[C*3+2],t=r*size+q
    if(d<=depth[t])continue
    const s=Math.floor(alpha.width*(u*l+uv[B*2]*b+uv[C*2]*c))
    const f=Math.floor(alpha.height*(1-v*l-uv[B*2+1]*b-uv[C*2+1]*c))
    if(alpha.data[(f*alpha.width+s)*4+3]<116)continue
    depth[t]=d
    mask[t]=wood?1+Math.round(254*Math.max(0,1-(l*pos[A*3+1]+b*pos[B*3+1]+c*pos[C*3+1])/1.6)):0
   }
 }
 return mask
}
export async function portraits(maps){
 const sources={},sheets=[]
 for(const map of maps){
  const image=map.image,url=image?.src
  if(!url)continue
  const kind=url.includes('oak7-')?'seven':url.includes('wisteria')?'pink':url.includes('maple')?'maple':'oak'
  const mesh=sources[kind]??=await source(kind)
  const {canvas,ctx,data}=pixels(image),base=data.data.slice()
  const cols=kind==='maple'||kind==='seven'?8:4,size=image.width/cols
  const edits=[]
  for(let j=0;j<cols*4;j++){
   const mask=project(mesh,kind,j,size)
   const X=(kind==='seven'?j%4+4*Math.floor(j/16):j%cols)*size
   const Y=(kind==='seven'?Math.floor(j%16/4):Math.floor(j/cols))*size
   for(let i=0;i<mask.length;i++){
    if(!mask[i])continue
    const k=((Y+Math.floor(i/size))*image.width+X+i%size)*4
    const [r,g,b,a]=base.subarray(k,k+4)
    // Reject uncovered, green, gold and flower pixels at filtered edges.
    if(a<116||r<g||b>g*1.15||g>r*.92||b<g*.31)continue
    edits.push(k,mask[i]/255)
   }
  }
  sheets.push({kind,size,count:edits.length/2,apply(look){
   if(look==='original'||look==='v1'){if(map.image!==image){map.image=image;map.needsUpdate=true}return}
   for(let j=0;j<edits.length;j+=2){
    const k=edits[j],l=base[k]*.38+base[k+1]*.48+base[k+2]*.14
    const polished=look==='moss21'; const moss=look==='moss'||polished?edits[j+1]*.68:0
    data.data[k]=l*((polished?1.135:1.095)-.25*moss)
    data.data[k+1]=l*(.995+.09*moss)
    data.data[k+2]=l*((polished?.805:.87)-.26*moss)
   }
   ctx.putImageData(data,0,0)
   map.image=canvas;map.needsUpdate=true
  }})
 }
 return sheets
}

