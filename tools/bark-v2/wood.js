import {Color} from 'three/webgpu'
import {portraits} from './portraits.js'
const clamp=x=>Math.min(1,Math.max(0,x))
const ramp=[0x332f28,0x554e43,0x756956,0xa99578].map(n=>new Color(n))
const sage=new Color(0x646f39),oldMoss=new Color(0x68703a),old=new Color(0x786347)
const natural=[0x332a1d,0x55452f,0x786347,0xa28e73].map(n=>new Color(n))
const grey=new Color(0x969184)
function treatment(g,type){
 const {color:c,uv,position:p}=g.attributes
 if(!c||g.userData.oakPortrait)return
 const pine=type==='crownpine',packed=!!uv&&!pine&&!g.userData.wood
 const seed=g.userData.seed??0
 const ids=[],tones=[],moss=[],origins=[]
 if(g.userData.stems){
  for(const [first,s,,origin] of g.userData.stems)for(let j=0;j<3;j++){
   ids.push(first+j);tones.push(s);moss.push(false);origins.push(origin)
  }
 }else if(g.userData.wood){
  const w=g.userData.wood
  for(let k=0;k<w.length;k+=3)for(let j=0;j<(uv?1:3);j++){
   ids.push(w[k]+j);tones.push(w[k+1]);moss.push([0x928437,0x778033,0x628436,0x607034].includes(w[k+2]))
  }
 }else if(uv){
  for(let i=0;i<c.count;i++){
   const u=uv.getX(i),v=uv.getY(i)
   if(pine?u>1||v<.5:v>.25||(type==='wisteria'?u<1/3||u>2/3:u<.5))continue
   ids.push(i)
   const value=c.getX(i)
   tones.push(value/(pine?.325:type==='maple'?.21:type==='wisteria'?.225:.247))
   moss.push(false)
  }
 }
 if(!ids.length)return
 const original=c.array.slice(),ink=new Color(),tint=new Color(),v=Math.sin(seed*2.4)
 const colors={original}
 for(const look of ['v1','v2','moss']){
  c.array.set(original)
  for(let k=0;k<ids.length;k++){
   const i=ids[k],s=tones[k]
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(origins[k]){
    const [ox,oy,oz,scale]=origins[k]
    x=(x-ox)/scale;y=(y-oy)/scale;z=(z-oz)/scale
   }
   const u=uv?uv.getX(i):Math.atan2(z,x)/(2*Math.PI)
   if(look==='v1'&&(packed||pine)){
    const shade=c.getX(i)/(pine?.36:.48)
    ink.copy(old).multiplyScalar(.35+shade*.76)
    ink.lerp(oldMoss,clamp(1-y/1.1)*(.55+.35*Math.sin(seed+x*3))*.43)
    c.setXYZ(i,ink.r*(pine?.83:1.4),ink.g*(pine?1:1.8),ink.b*(pine?1.12:2.15))
    continue
   }
   const stops=look==='v1'?natural:ramp
   const t=s<.72?clamp((s-.33)/.39):s<1?1+(s-.72)/.28:2+clamp((s-1)/.76)
   const lo=Math.min(2,Math.floor(t))
   ink.copy(stops[lo]).lerp(stops[lo+1],t-lo)
   if(look==='v1'){
    ink.multiply(tint.setRGB(.96+.045*v,1,.99-.055*v))
    if(type==='oak')ink.lerp(grey,.14*clamp(s-.4))
    if(type==='birch')ink.lerp(tint.fromBufferAttribute(c,i),.83)
    ink.lerp(oldMoss,moss[k]?1:clamp(1-y/1.12)*(.62+.36*Math.sin(3*x+seed+2*z+y))*.36)
    ink.multiplyScalar(1+.06*v)
   }else{
    // U follows the transported ring on twisted trunks. Preserve the atlas
    // grain and original rib shading, with a small low-frequency streak.
    const grain=1+.058*Math.sin(2*Math.PI*u*(packed?12:uv&&!pine?16:5)+.42*Math.sin(y*1.8))
    const warm=type==='maple'?.015:pine?-.075:type==='oak'?-.036:0
    ink.multiply(tint.setRGB(.96+warm+.028*v,1,1-warm-.029*v))
    ink.multiplyScalar(grain*(1+.038*v)*(.84+.16*clamp(s/.56)))
    if(type==='birch')ink.lerp(tint.fromBufferAttribute(c,i),.8)
    if(moss[k])ink.lerp(sage,.67)
    if(look==='moss'){
     const damp=clamp(.54+.32*Math.sin(3.8*x+z*2.1+seed)+.17*Math.cos(z*5-y*1.2))
     const height=clamp(1-Math.max(0,y-.16)/(1.24+1.10*damp))
     const amount=height*damp*(.69+.29*clamp(1.28-s))
     ink.lerp(tint.copy(sage).multiplyScalar(.43+.57*Math.min(1.28,s)),amount)
    }
    // Invert the average warm RGB wash in the shared wood tiles.
    if(packed)ink.multiply(tint.setRGB(1.32,2.32,2.66))
    if(pine)ink.multiply(tint.setRGB(.95,1.15,1.25))
   }
   if(!uv&&y<0){ink.r*=.4;ink.g*=.44;ink.b*=.52}
   c.setXYZ(i,clamp(ink.r),clamp(ink.g),clamp(ink.b))
  }
  colors[look]=c.array.slice()
 }
 c.array.set(original)
 const wood=new Set(ids)
 for(let i=0;i<c.count;i++)if(!wood.has(i))for(let k=0;k<3;k++)
  for(const source of Object.values(colors))if(source[i*3+k]!==original[i*3+k])throw Error('Nonwood change')
 return {count:ids.length,apply(look){c.array.set(colors[look]);c.needsUpdate=true}}
}
export async function setup(){
 const {world,gr}=window.__game,groups=world.veg.groups.filter(g=>g.meshes.length===5)
 const seen=new Map(),coverage={},changes=[]
 let bytes=0,instances=0
 for(const g of groups){
  for(const [i,m] of g.meshes.entries()){
   const type=m.userData.veg,geo=m.geometry
   instances+=m.instanceMatrix.array.byteLength+(m.instanceColor?.array.byteLength??0)
   if(!seen.has(geo)){
    for(const a of Object.values(geo.attributes))bytes+=a.array.byteLength
    bytes+=geo.index?.array.byteLength??0
    const edit=treatment(geo,type)
    seen.set(geo,edit)
    if(edit)changes.push(edit)
   }
   const bands=coverage[type]??=[0,0,0,0,0]
   bands[i]+=seen.get(geo)?.count??0
  }
 }
 let staticVertices=0
 gr.scene.traverse(m=>{
  const geo=m.geometry
  if(!geo?.userData.stems?.length||seen.has(geo))return
  const edit=treatment(geo,'orchard')
  if(edit){changes.push(edit);staticVertices+=edit.count;seen.set(geo,edit)}
 })
 const sheets=await portraits([...window.barkMaps??[]].filter(m=>!location.search.includes('oakV7')||!m.image.src.includes('ironwood')))
 let active='original'
 window.choose=look=>{
  if(active===look)return
  for(const edit of changes)edit.apply(look)
  for(const sheet of sheets)sheet.apply(look)
  active=look
 }
 window.counters=()=>{
  const visible={}
  for(const g of groups)for(const [i,m] of g.meshes.entries())if(m.visible&&m.count){
   const row=visible[m.userData.veg]??=[0,0,0,0,0]
   row[i]+=m.count
  }
  return {calls:gr.frameCalls,triangles:gr.frameTris,...gr.renderer.info.memory,visible}
 }
 return {coverage,staticVertices,bytes,instances,sheets:sheets.map(({kind,size,count})=>({kind,size,count}))}
}
