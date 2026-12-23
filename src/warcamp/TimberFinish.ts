import * as T from 'three/webgpu'
import {hash2} from '../core/math'
import type {GeoAcc} from '../world/Geo'

export type Treatment='A'|'B'|'C'
export enum Surface { Plain, Iron, Brass, Stone, Tile, Cloth, End, Axe, Timber }
export const swatches=[0x726e67,0x6286ae,0xffc446,0xb3a6d7,0xcf555a,0x59b39e,0xca8846,0xe1b98a,0x985233]

// One linear atlas. Top row contains eight swatches, remaining rows are full-length staves.
export function paintedSheet(trial:'original'|'soft'|'carved'='carved'){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const g=canvas.getContext('2d')!
 const path=(color:string,d:string)=>{g.fillStyle=color;g.fill(new Path2D(d))}
 function wash(stops:string[]){
  const grad=g.createLinearGradient(0,0,0,128)
  stops.forEach((s,i)=>grad.addColorStop(i/(stops.length-1),s))
  g.fillStyle=grad;g.fillRect(0,0,1024,128)
 }
 g.fillStyle='#fff';g.fillRect(0,0,1024,1024)
 const palettes=[
  ['#fff','#fff'],['#fff2cb','#b6afa0','#746d68','#b4ac9f','#514942'],
  ['#fff6b8','#c57b42','#ffde82','#ad7541','#6b4e39'],
  ['#eef2fa','#b4bece','#b0a9a6','#79706e'],
  ['#492f43','#907180','#cab1a4','#e0a68b','#deada2'],
  ['#c3a5ad','#fae5db','#cfb3b9','#e5bdb0'],
  ['#c78756','#e4b783','#a8755e'],['#fff1bf','#e9b477','#b87049']
 ]
 for(let kind=1;kind<8;kind++){
  g.save();g.translate(kind*128,0)
  g.beginPath();g.rect(0,0,128,128);g.clip();wash(palettes[kind])
  const random=(i:number,k:number)=>hash2(i,k,79+kind)
  for(let i=0;i<42;i++){
   const x=random(i,1)*156-28,y=random(i,2)*127
   const w=6+random(i,3)*32,h=(kind===3?17:6)*random(i,4)
   path(i%3?'#49384a30':'#ffedc848',`M${x} ${y}l${w*.31} ${-h} ${w*.69} ${h*.6} -${w*.75} ${h}Z`)
  }
  if(kind===1||kind===2){
   path('#ffefc598','M7 8L108 6 99 11 21 13 14 29Z M117 14L122 60 115 46Z')
   path('#36353970','M54 63Q69 35 83 63Q86 90 61 88Z')
   if(kind===2)path('#567b6180','M0 92L37 107 27 121 0 128Z M76 19L111 12 85 25Z')
  }
  if(kind===4||kind===7){
   for(let i=0;i<15;i++){
    const x=123*random(i,8)
    path(i%2?'#572e305c':'#f4c2ab60',`M${x} 127l${random(i,9)*13-5} -${12+random(i,10)*65} 4 44Z`)
   }
   path('#f7ceaf83','M5 115L39 119 63 114 82 119 123 111 127 126 0 127Z')
  }
  if(kind===5){
   for(let y=0;y<127;y+=7){g.fillStyle='#fff3c090';for(const x of [5,121])g.fillRect(x,y,1.5,4)}
   for(let i=0;i<128;i+=4){
    g.fillStyle='#642f403b';g.fillRect(i,0,1,128)
    g.fillStyle='#fff1c233';g.fillRect(0,i,128,1)
   }
  }
  if(kind===6){
   for(let j=1;j<=6;j++){
    g.strokeStyle='#582e297c';g.lineWidth=2.7;g.beginPath()
    g.ellipse(61,67,j*11,j*9.3,.24,.18*j,5.75+.18*j);g.stroke()
   }
   path('#3f2631cd','M12 24L50 62 38 44 41 41 24 20Z M110 110L74 82 114 103Z')
  }
  g.restore()
 }
 for(let row=1;row<=7;row++){
  const R=(i:number,k:number)=>hash2(i,k,33+row)
  g.save();g.translate(0,row*128);g.beginPath();g.rect(0,0,1024,128);g.clip()
  const carved=trial==='carved'
  if(carved)wash(['#b88b72','#c38d69','#996853','#865848'])
  else wash(['#ffebad','#fac782','#9a5938','#d7965c','#774233','#bd7749','#493440'])
  // Tapered ribbons bend around each knot, with one broken sunlit edge.
  for(let i=0;i<(carved?31:23);i++){
   const x=R(i,1)*1210-190,y=9+R(i,2)*111,w=71+R(i,3)*423
   const bend=R(i,4)*27-13,h=4+R(i,6)*14
   g.save();g.translate(x,y);g.scale(w/240,h/12)
   if(carved){
    g.globalAlpha=.68
    g.scale(.72,1.87)
    g.rotate((R(i,19)-.5)*.19)
   }
   path(['#43232acc','#ffe096e3','#68392ba0','#f9bd78ce'][i%4],`M0 0Q78 ${bend} 131 0L176 -2 240 2Q170 3 99 7L84 4Z`)
   if(i%3===0)path('#ffdda5a6','M12 1L84 4 98 7 161 5 89 10Z')
   g.restore()
  }
  for(let i=0;i<2;i++){
   g.save();g.translate(118+i*473+R(i,11)*302,36+R(i,12)*57)
   if(carved)g.globalAlpha=.78
   g.scale(.69+R(i,13)*.7,.62+R(i,15)*.59)
   path('#6e373bbb','M-183 10Q-89 6 -44 -15Q-6 -32 41 -5L149 4 71 4Q31 2 5 11Q-22 19 -63 10Z')
   path('#f7bd78','M-111 3Q-56 2 -25 -14Q-8 -24 38 -3Q17 -5 7 3Q-16 13 -42 4Z')
   path('#4c2931','M-44 0Q-11 -23 15 -5L0 2 -10 0 -17 4Z')
   path('#ffd38c','M-85 13Q-17 26 42 5Q16 24 -36 22Z')
   g.restore()
  }
  const y=19+R(row,17)*85
  if(row%2){
   g.save();g.translate(242+R(row,71)*436,36+R(row,13)*52)
   path('#ffda8d','M-116 9L-36 -1 9 4 101 -10 28 8 -31 3Z')
   path('#3e2023','M-139 9L-30 -7 17 1 116 -12 97 -6 11 5 -23 0 -61 4Z M-8 1L17 14 65 16 24 11Z')
   g.restore()
  }
  g.save();g.translate(0,y)
  path('#ffdc9299','M0 12L97 3 136 6 269 -8 119 10Z')
  path('#39242c','M0 -6L78 0 136 -1 241 -8 129 5 102 3 51 9 29 6 0 13Z M85 1L102 -12 154 -19 111 -10 97 2Z')
  g.restore()
  for(let i=0;i<(carved?6:13);i++){
   const x=R(i,23)*1024
   path('#ffe697cc',`M${x} 6l${20+R(i,22)*97} 3 -36 2 -13 6 -12 -6Z`)
  }
  g.restore()
 }
 if(trial!=='original'){
  // Contract around a chestnut midtone in linear atlas values.
  const pixels=g.getImageData(0,128,1024,896),p=pixels.data
  for(let i=0;i<p.length;i+=4){
   p[i]=62+p[i]*.65;p[i+1]=41+p[i+1]*.65;p[i+2]=31+p[i+2]*.65
  }
  g.putImageData(pixels,0,128)
 }
 const map=new T.CanvasTexture(canvas)
 map.flipY=false;map.anisotropy=4
 return map
}

// Local occupancy bake, once per reusable mesh. Rasterize each face into a
// 16 cm grid then measure nearby blockers along the outward hemisphere.
function occlusion(g:T.BufferGeometry){
 const p=g.attributes.position.array,n=g.attributes.normal.array
 const out=new Float32Array(p.length/3)
 const box=g.boundingBox!,step=6
 const min=box.min
 const W=Math.ceil((box.max.x-min.x)*step)+16,H=Math.ceil((box.max.y-min.y)*step)+16
 const grid=new Uint8Array(W*H*(Math.ceil((box.max.z-min.z)*step)+16))
 const index=(x:number,y:number,z:number)=>Math.round((x-min.x)*step)+7+W*(Math.round((y-min.y)*step)+7+H*(Math.round((z-min.z)*step)+7))
 for(let i=0;i<p.length;i+=9){
  const x=p[i],y=p[i+1],z=p[i+2],a=p[i+3]-x,b=p[i+4]-y,c=p[i+5]-z,d=p[i+6]-x,e=p[i+7]-y,f=p[i+8]-z
  const m=Math.ceil(Math.max(Math.abs(a),Math.abs(b),Math.abs(c),Math.abs(d),Math.abs(e),Math.abs(f))*step*1.3)||1
  for(let u=0;u<=m;u++)for(let v=0;v<=m-u;v++)grid[index(x+(a*u+d*v)/m,y+(b*u+e*v)/m,z+(c*u+f*v)/m)]=1
 }
 for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1],z=p[i+2],nx=n[i]*.237,ny=n[i+1]*.237,nz=n[i+2]*.237
  const side=(s:number)=>{
   const k=index(x+s*nx,y+s*ny,z+s*nz)
   return grid[k]*2+grid[k-2]+grid[k+2]+grid[k-W*2]+grid[k+W*2]+grid[k-W*H*2]+grid[k+W*H*2]
  }
  out[i/3]=Math.max(.51,1-Math.min(side(1),side(-1))*.076-Math.max(0,.45-y)*.47)
 }
 return out
}

export class Finish {
 kinds:number[]=[]
 coords:number[]=[]
 constructor(readonly a:GeoAcc){}
 cover(start:number,kind:Surface,uv?:(x:number,y:number,z:number,i:number)=>[number,number]){
  for(let i=start;i<this.a.vertexCount;i++){
   this.kinds[i]=kind
   if(!uv)continue
   const [u,v]=uv(this.a.pos[i*3],this.a.pos[i*3+1],this.a.pos[i*3+2],i)
   this.coords[2*i]=u;this.coords[2*i+1]=v
  }
 }
 apply(g:T.BufferGeometry,grain:number[],mode:Treatment,near:boolean,debug=false){
  const count=g.attributes.position.count
  const uv=new Float32Array(count*2).fill(.015625)
  const color=g.attributes.color.array,n=g.attributes.normal.array,p=g.attributes.position.array
  const ao=mode==='C'&&near?occlusion(g):null
  const ids=debug?new Float32Array(count*3):null
  const clamp=(v:number)=>Math.max(0,Math.min(1,v))
  const frac=(v:number)=>v-Math.floor(v)
  const palette=swatches.map(k=>new T.Color(k))
  for(let i=0;i<count;i++){
   const j=3*i,k=2*i
   const kind=this.kinds[i]??(grain[k+1]>.125?Surface.Timber:grain[k+1]!==undefined?Surface.Cloth:Surface.Plain)
   if(ids)palette[kind].toArray(ids,j)
   const up=n[j+1],side=Math.abs(n[j]),light=Math.abs(up*.84+n[j]*.45+n[j+2]*.29)
   let r=1,b=1,h=1
   if(mode!=='A'&&kind!==Surface.Plain){
    if(kind===Surface.Timber||kind===Surface.Axe&&grain[k+1]>.125){
     uv[k]=grain[k];uv[k+1]=grain[k+1]
    }else{
     const u=this.coords[k]??(kind===Surface.Cloth?grain[k]:undefined)??frac(p[j]*.31+p[j+2]*.17)
     const v=this.coords[k+1]??(kind===Surface.Cloth&&grain[k+1]!==undefined?grain[k+1]*8:undefined)??frac(-p[j+1]*.4)
     uv[k]=(kind+.052+.896*clamp(u))/8;uv[k+1]=(.052+.896*clamp(v))/8
    }
   }
   const texture=mode!=='A',sculpt=mode!=='B'
   switch(kind){
    case Surface.Timber:
     if(texture){r=1.48;h=1.77;b=1.88}
     if(sculpt){
      const wear=Math.pow(light,3)
      r*=.92+.53*wear;h*=.92+.42*wear;b*=1+.23*wear
     }
     break
    case Surface.Iron:
     r=1.1;h=.99;b=.81
     if(texture){r*=1.26;h*=1.34;b*=1.4}
     if(sculpt){const glint=Math.pow(light,6)*.82;r+=glint;h+=glint;b+=glint}
     break
    case Surface.Brass:
     r=.91;h=texture?1.18:1;b=texture?1.49:1
     if(sculpt){r+=.37*light;h+=.25*light;b+=.3*side}
     break
    case Surface.Tile:r=1.065;h=1.18;b=1.21;break
    case Surface.Axe:r=1.19;h=1.4;b=1.48;break
    case Surface.Cloth:r=.96;h=1.26;b=1.2;break
    case Surface.Stone:r=1.09;h=1.19;b=1.36;break
   }
   const q=ao?.[i]??1
   color[j]*=r*q;color[j+1]*=h*q;color[j+2]*=b*(.12+.88*q)
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  return {ao,ids}
 }
}





