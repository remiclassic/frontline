import {fieldLeaves} from './Forest'
import {fieldNeedles} from './Conifer'
import { woodland, BarkPaint, paintAtlas } from './WoodlandBark';
import {BufferAttribute} from 'three/webgpu'
import {hash2,TAU} from '../core/math'
import {PaintedMesh,crownpine} from './Crownpine'
import type {Growth} from './CrownGrowth'
import {ironwoodOak} from './IronwoodOak'
import {oakMaster} from './OakMaster'
import {type OakVersion,oakVersion,forms,habits,isNeedle,traits,type Botanical,type Pigment} from './BotanicalProfiles'

type P=[number,number,number]
const {cos,sin,PI}=Math
const up:P=[0,1,0]
const cross=(a:P,b:P):P=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(a:P):P=>{const d=Math.hypot(...a)||1;return [a[0]/d,a[1]/d,a[2]/d]}
const out=(p:P,a:number,r:number,h:number):P=>[p[0]+cos(a)*r,p[1]+h,p[2]+sin(a)*r]
const mix=(p:P,q:P,t:number):P=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]
const dir=(p:P,q:P):P=>unit([q[0]-p[0],q[1]-p[1],q[2]-p[2]])
const moss:Pigment=[0x294127,0x527433,0x8fa932,0xc3d449]
const ivory:Pigment=[0xb9725a,0xf3a56e,0xffdeb5,0xfff7dc]
const nativeLeaves:Partial<Record<Botanical,readonly [Pigment,Pigment?]>>={
 wisteria:[[0x204539,0x2c6750,0x5d9d55,0xa1c95d],[0x593737,0x9e573a,0xcf813a,0xffc75b]],
 elderFig:[[0x245e55,0x287c61,0x4faa74,0x95cf64],[0x613044,0x9c3741,0xdb632b,0xffad49]],
 palm:[[0x287453,0x458352,0x54a94a,0x83a534]],
 cherry:[[0x983756,0xe46691,0xff9ab1,0xffbacd]],
 lilac:[[0x873f83,0xbf62ab,0xdf89cf,0xf9aedd]],
 apple:[[0xbb5a76,0xfc93a0,0xffc1b0,0xffdbc3]],
}
export function fieldPigment(id:Botanical,autumn:boolean){
 const pair=nativeLeaves[id]
 return fieldLeaves(id,autumn)??(autumn?pair?.[1]:undefined)??pair?.[0]
}
const larch=[0x693626,0x966020,0xbf7226,0xe49520,0xffc133,0xffdc63] as const

export function botanical(id:Botanical,lod:number,seed=66,autumn=false,habit:Growth='mature',fallen=false,version:OakVersion=oakVersion,field=false){
 if(typeof version==='string'&&id==='oak'){
   const geo=oakMaster(lod,seed,autumn,habit,undefined,version==='v3'?undefined:version)
   return version==='7'&&lod<2?paintAtlas(geo,'oak',seed):geo
 }
 if(version&&id==='oak')return ironwoodOak(lod,seed,autumn,habit)
 if(isNeedle(id)){
   const [height,width]={pine:[10.4,.82],fir:[11.2,.8],cedar:[8.3,.93],larch:[10.1,.77],snowpine:[9.4,.81]}[id]
   const [h,w,extra,lean]=traits[habit]
   const snow=id==='snowpine'
   return crownpine(lod,{seed,v4:true,habit:snow?'snow':habit,height:height*h,spread:width*w,
     tiers:snow?7+extra:undefined,lean:snow?lean*height:undefined,skirt:id==='pine'?.38:id==='cedar'?.28:undefined,
     palette:field?fieldNeedles(id,autumn):id==='larch'&&autumn?larch:undefined})
 }
 const f=forms[id],g=new PaintedMesh(),[height,width,extra,lean,fork,twist]=traits[habit]
 const old=id==='elderFig',rose=id==='cherry'||id==='lilac',palm=id==='palm',dead=id==='dead',cactus=id==='cactus'
 const heroic=old||habit==='hero',far=lod>=3
 const H=f.h*height,W=f.w*width,rand=(i:number)=>hash2(i,seed,1597)
 const R=H*(old?.101:cactus?.096:palm?.032:id==='birch'?.033:.067)*(habit==='hero'?1.23:1)
 const hues=(field?fieldPigment(id,autumn):undefined)??(autumn&&f.fall?f.fall:f.leaf)
 const a0=rand(41)*TAU,bend=f.turn*twist
 const speed=old?.43:palm?.9:.74
 const wind=(y:number)=>lod<2?Math.max(0,y/H-.18)**2*speed:0
 const paint=woodland&&!cactus?new BarkPaint(id,seed):undefined
 const uv=(v:number)=>.026+.948*v
 function vertex(p:P,tile:number,u:number,v:number,c:number,shade:number,tip=0,drift=false){
   const index=g.vertex(p,c,shade,(tile%4+uv(u))/4+(drift?2:0),(Math.floor(tile/4)+uv(v))/4,wind(p[1]),lod<2?tip:0)
   // Flowers share cell 10 but carry tip motion. Keep petals and vines intact.
   if(paint&&(tile===10||tile===11)&&!tip&&!drift&&c!==0x79843a&&c!==0xe3c570){
     paint.sample(p[0],p[1],p[2],(tile%4+uv(u))/4,shade,16).toArray(g.c,index*3)
   }
   return index
 }
 // Parallel transport keeps the carved bark ribs continuous through elbows.
 function limb(points:P[],radii:number[],sides:number,col=f.bark,tile=id==='birch'?11:cactus?15:10){
   let last:number[]=[],side:P=[0,0,1]
   points.forEach((p,i)=>{
     const axis=dir(points[Math.max(0,i-1)],points[Math.min(i+1,points.length-1)])
     if(Math.abs(axis[0]*side[0]+axis[1]*side[1]+axis[2]*side[2])>.97)side=[1,0,0]
     const across=unit(cross(axis,side))
     side=unit(cross(across,axis))
     const row=Array.from({length:sides+1},(_,j)=>{
       const a=TAU*j/sides+.1*i
       const rib=cos(a*5-.31*i),r=radii[i]*(1+.13*rib)
       const q=p.map((x,k)=>x+r*(side[k]*cos(a)+across[k]*sin(a))) as P
       return vertex(q,tile,j/sides,i/(points.length-1),col,(.84+.32*rib+.17*sin(a))*(i?1:.76))
     })
     if(i)g.join(last,row,false)
     last=row
   })
   if(!far)g.cap(last.slice(0,-1))
 }
 // Fold each spray over its midrib. UVs follow the curved axis, even
 // when its tip bends below a fork or trails down a pendant stem.
 function spray(base:P,a:number,len:number,w:number,drop:number,arch:number,tile:number,pal:Pigment,light:number,steps:number,hang=false,drift=false){
   let last:number[]=[]
   const splits=lod<2&&!hang&&!drift?[-1,0,1]:[-1,1]
   for(let j=0;j<=steps;j++){
     // Clip buried heels without rescaling the feathered tip.
     const crop=!hang&&!drift&&steps<=2&&tile<6
     const t=j===0&&crop?(far?.17:lod===2?.26:lod?.22:.09):j/steps,arc=Math.sin(PI*t)
     const center=out(base,a,hang?len*(t+.53*arc):len*t,arch*arc-drop*t)
     const row=splits.map(s=>{
       const lateral=s*w*(hang?1-.24*t:(crop&&j===0?.44:.68)+.32*arc)
       const p=out(center,a+PI/2,lateral,hang?0:-Math.abs(lateral)*.43)
       const k=j===steps?(light>.85?3:2):j===0?(steps===1?1:0):2
       const v=vertex(p,tile,t,.5+.5*s,pal[k],light*(.62+.36*t),hang?t*.97:t*.52,drift)
       const ang=a+s*.74
       g.leafNormals.push(v,.66*cos(ang),hang?.43:1.06-.96*t,.66*sin(ang))
       return v
     })
     if(j)g.join(last,row,false)
     last=row
   }
 }
 // Cupped flowers wrap five lobes around a golden throat.
 function bloom(p:P,a:number,r:number,pal:Pigment){
   const middle=vertex(p,10,.5,.5,0xffb342,1,.36)
   g.leafNormals.push(middle,cos(a),.9,sin(a))
   const rim=Array.from({length:15},(_,i)=>{
     const angle=i*TAU/15,l=(i%3===0?.36:1)*r
     const q=out(p,a+PI/2,l*cos(angle),l*sin(angle))
     const v=vertex(out(q,a,l*.41,0),10,.5+.26*cos(angle),.5+.24*sin(angle),pal[i%3===0?2:3],1.19,.36)
     g.leafNormals.push(v,cos(a),.55+.35*sin(angle),sin(a))
     return v
   })
   rim.forEach((v,i)=>g.index.push(middle,rim[(i+1)%rim.length],v))
 }
 const root:P=[0,-.028*H,0]
 const axis=(t:number):P=>{
   // Shape the scaffold before applying the profile's lean. Forks use this
   // same curve at every distance, so branch attachments follow the trunk.
   const curve=old ? .81*sin(t*11.6)-.28*sin(t*5)
     : id==='maple' ? -.87*sin(t*8.1)+.41*t
     : id==='wisteria' ? .94*sin(t*10.3)-.28*t
     : rose ? -.72*sin(t*8.9)+.23*sin(t*15.2)
     : palm ? .51*sin(t*5.2) : sin(t*8.8)
   const crook=H*.078*bend*curve*Math.min(1,t*5)
   return [H*lean*t+crook+H*(palm?.104:0)*t*t,H*t,.048*H*bend*sin(t*7+a0)*t]
 }
 const crownBase=Math.max(.19,1-f.rise+fork+(id==='lilac'?.065:0))
 const top=palm?.84:cactus?.99:dead?1:.89
 const sections=far?2:lod===2?4:lod===1?6:heroic?13:10
 const spine=Array.from({length:sections+1},(_,i)=>i?axis(top*i/sections):root)
 limb(spine,spine.map((_,i)=>R*(cactus?i===sections?.18:i===sections-1?.77:1-.19*i/sections:palm?1.1-.37*i/sections:(1-.91*i/sections)*(i===0?1.68:i===1?1.12:1))),
   far?3:lod===2?5:lod===1?7:heroic?14:11)
 if(!cactus&&lod<2){
   const n=lod?4:heroic?10:7
   for(let i=0;i<n;i++){
     const a=a0+i*TAU/n,l=R*(id==='lilac'?1.23+.68*rand(i):2.6+2.2*rand(i))
     const p=out(axis(.12),a,R*.56,0),q=out(root,a,l*.34,H*.082),r=out(root,a+.21,l*.7,H*.047),s=out(root,a+.25,l,0)
     limb(lod?[p,q,s]:[p,q,r,s],lod?[R*.55,R*.43,.01]:[R*.56,R*.45,R*.23,.01],lod?3:5)
     if(!lod&&i%2===0)spray(out(q,a,0,R*.41),a+.26,l*.53,R*.55,R*.83,R*.06,0,moss,.76,2)
   }
   if(old||habit==='hero'){
     for(const a of [a0,a0+PI]){
       const path=spine.slice(0,-1).map((p,i)=>out(p,a+i*.39,R*(.97-.75*i/sections),0))
       limb(path,path.map((_,i)=>R*(.38-.32*i/sections)),lod?3:6,0x966039)
     }
     const hollow=out(axis(.19),1.42,R*.94,0)
     const center=vertex(hollow,10,.45,.45,0x250f15,.41)
     const rim=Array.from({length:14},(_,i)=>{
       const theta=i*TAU/14
       const p=out(hollow,1.42+PI/2,R*.41*cos(theta),R*.71*sin(theta))
       return vertex(out(p,1.42,.12*R,0),10,.5+.3*cos(theta),.5+.3*sin(theta),0x49261e,.65)
     })
     rim.forEach((v,i)=>g.index.push(center,v,rim[(i+1)%rim.length]))
     if(!lod)for(let j=0;j<4;j++){
       const p=out(axis(.12+j*.048),.48+j*.21,R*.86,0)
       spray(p,.63,R*.61,R*.46,R*.1,.12*R,0,moss,.89,2)
       spray(p,.58,R*.27,R*.2,R*.91,0,7,moss,1.05,3,true)
     }
   }
 }
 if(lod===0&&!cactus&&!palm){
   // Raised grain follows the same trunk curve and root flare.
   for(let i=0;i<(heroic?6:4);i++){
     const a=i*2.4+a0
     const path=spine.slice(0,Math.ceil(sections*.72)).map((p,j)=>
       out(p,a+.38*sin(j*.77+i),R*(j===0?1.55:(1-.91*j/sections)*.96),0))
     limb(path,path.map((_,j)=>R*(.112-.089*j/path.length)),3,id==='birch'?0xbcaa86:rose?0x8d4543:0xab683f)
   }
 }
 const count=Math.max(3,f.n+extra)
 if(cactus){
   if(!far)bloom(spine[sections],1.24,R*.59,ivory)
   if(!lod)for(let k=0;k<9;k++){
     const a=k*TAU/9
     for(let j=1;j<9;j++){
       const p=out(spine[j],a,R*(1-.19*j/sections),0)
       limb([p,out(p,a,R*.24,R*.17)],[R*.065,.002],3,0xe3c570)
     }
   }
   for(let i=0;i<Math.min(5,count);i++){
     const a=a0+i*2.4,p=axis(.23+.32*rand(i)),q=out(p,a,W*.76,.07*H),s=out(q,a,W*.09,H*(.18+.24*rand(77+i)))
     const cap=out(s,a,0,R*.41)
     if(far)limb([p,q,s,cap],[R*.63,R*.67,R*.5,.02],3)
     else {
       limb([p,mix(p,q,.65),q,mix(q,s,.26),s,cap],[R*.57,R*.56,R*.62,R*.61,R*.49,R*.14],lod?6:12)
       bloom(cap,a,R*.39,ivory)
     }
   }
 }else for(let i=0;i<count;i++){
   const t=i/(count-1),a=a0+i*(id==='maple'?2.71:2.397)+.48*(rand(i+90)-.5)
   const reach=W*(1-f.taper*t+.19*sin(t*PI))*(.83+.25*rand(80+i))*(habit==='windswept'?1+.35*cos(a):1)
   const base=axis(palm?top:crownBase+t*(top-crownBase))
   const endY=H*(crownBase+(.89-crownBase)*t+.054+.139*(rand(i+46)-.5))
   const end=out(base,a,reach*(old?.98:id==='maple'?.94:.83),endY-base[1])
   const elbow=out(mix(base,end,.51),a+PI/2,reach*(rand(i+62)-.5)*.32,(id==='maple'?-.078:-.036)*H)
   const hook=out(mix(elbow,end,.56),a-.65,.069*W,id==='wisteria'?.044*H:0)
   const r=R*(.47-.24*t)
   if(palm){
     if(lod<2){
       const path=Array.from({length:lod?4:7},(_,k)=>{
         const u=k/(lod?3:6)
         return out(base,a,W*(.69+.38*rand(i))*u,H*(.115*sin(PI*u)-(.28-.4*t)*u))
       })
       limb(path,path.map((_,j)=>R*.24*(1-j/path.length)),3,0x79843a)
       if(!lod&&i%2===0)limb([base,out(base,a,R*.7,-R*.42),out(base,a,R*.76,-R*1.32)],[R*.32,R*.73,R*.25],7,0x875128)
     }
     spray(base,a,W*(.69+.38*rand(i)),W*.24,H*(.28-.4*t),H*.115,8,hues,1,far?2:lod===2?4:8)
     continue
   }
   if(far&&!dead){
     // Join the skyline clusters to the trunk even in silhouette.
     const left=out(base,a-PI/2,r*1.12,0),right=out(base,a+PI/2,r*1.12,0)
     const j=vertex(end,10,.5,.89,f.bark,.72)
     const k=vertex(out(base,a,0,r*1.45),10,.4,.1,f.bark,.96)
     g.index.push(j,k,vertex(left,10,.25,.2,f.bark,.69),j,vertex(right,10,.76,.2,f.bark,.8),k)
   }
   if(!far||dead){
     if(lod>=2)limb([base,elbow,end],[r,r*.61,r*.1],3)
     else limb([base,elbow,hook,end],[r,r*.72,r*.47,r*.16],lod?4:heroic?7:5)
   }
   if(dead){
     if(!far)for(const side of [-1,1]){
       const mid=out(elbow,a+side,.18*W,.08*H)
       limb([elbow,mid,out(mid,a+side*1.7,W*.16,.056*H)],[r*.54,r*.23,.012],lod?3:5)
     }
     continue
   }
   const radius=W*(id==='cypress'?.68:.485)*(.93+.22*rand(i+52)-.17*t)
   const lifts=id==='cypress'?1.45:rose?.81:old?.63:.74
   const lobes=far?1:lod===2?2:lod===1?2:heroic?4:3
   for(let k=0;k<lobes;k++){
     const yaw=a+k*2.4+.43*rand(i*42+k)
     const tip=k?out(end,yaw,radius*.62,radius*(rand(300+i*7+k)-.58)*.92):end
     if(k&&lod<2)limb([hook,mix(end,tip,.38),tip],[r*.46,r*.29,.012],lod?3:4)
     const span=radius*(k?.74:1)*(far?1.15:lod===2?1.08:1)
     if(!lod&&k===0){
       const cap=out(tip,yaw,0,span*lifts*.59)
       for(let j=0;j<3;j++)spray(cap,yaw+TAU*j/3,span*.55,span*.39,span*.09,span*.073,f.tile,hues,1.13,1)
     }
     const fans=lod===4?3:lod===3?4:lod===2?(k?3:4):lod===1?(k?4:5):7
     for(let j=0;j<fans;j++){
       const b=yaw+j*TAU/fans+.31*rand(42*i+7*k+j)
       const light=(.78+.23*t+.29*rand(96*i+j+k))*(k?.80:1)*(.9+.16*cos(b+1.96))
       const drop=span*lifts*(.64+.6*rand(31*i+j))
       const start=out(tip,b,0,span*lifts*(.57+.083*cos(b+i)))
       spray(start,b,span*(.84+.24*rand(48*i+j)),span*(far?.86:lod===2?.73:lod===1?.6:.62),drop,span*.18,f.tile,hues,light,lod===0?2:1)
       if(!lod&&k===0&&j%2===0){
         const bud=out(start,b,.69*span,-drop*.49)
         if(id==='apple'||rose){
           const r=span*(id==='apple'?.28:.19)
           const seat=out(start,b,span*.57,span*.097-drop*.49)
           limb([tip,seat],[span*.032,span*.014],3)
           bloom(seat,b,r*.86,id==='apple'?ivory:hues)
         }else spray(bud,b+.28,span*.54,span*.25,drop*.52,span*.05,f.tile,hues,light,1)
       }
     }
   }
   if(f.pendant){
     const flower=id==='wisteria'||rose
     const n=far?1:lod===2?2:lod?3:5
     if(flower||i%2===0)for(let j=0;j<n;j++){
       const b=a+1.17*(j/(n-1||1)-.5)*2
       const p=out(end,b,radius*(.46+.31*rand(i*9+j)),0)
       const length=H*(rose?.079+.048*t:flower?.164:.12)*(.68+1.33*rand(218+i*7+j))
       spray(p,b,length*.1,H*(far?.068:lod===2?.053:.042),length,0,flower?6:7,f.pendant,.93,far?1:lod?2:4,true)
       if(flower&&lod<2){
         for(let m=0;m<(lod?3:7);m++){
           const u=.12+m*(lod?.28:.125),angle=b+m*2.4
           const mid=out(p,b,length*.1*(u+.53*sin(PI*u)),-length*u)
           const size=H*(.026-.013*u)
           spray(out(mid,angle,0,size*.8),angle,size*1.3,size,size*1.65,0,12,f.pendant,.94+.24*u,1,true)
         }
       }
     }
   }
   if(!lod&&(rose||(fallen&&(autumn||id==='maple')))){
     const p=out(end,a,.35*radius,-.14*H)
     spray(p,a,H*.019,H*.012,H*.013,0,rose?12:13,hues,1.1,1,false,true)
     if(fallen)for(let j=0;j<3;j++)spray(out(root,a+j,W*(.19+.74*rand(i*3+j)),H*.031),a,.16,.11,0,.023,13,hues,.92,1)
   }
 }
 const geo=g.build()
 geo.scale(1,H/geo.boundingBox!.max.y,1)
 for(const key of ['treeMotion','normal','color']){
   const attr=geo.attributes[key],signed=key==='normal',max=signed?127:255
   const values=signed?new Int8Array(attr.array.length):new Uint8Array(attr.array.length)
   for(let i=0;i<values.length;i++)values[i]=Math.round(max*Math.max(signed?-1:0,Math.min(1,attr.array[i])))
   geo.setAttribute(key,new BufferAttribute(values,attr.itemSize,true))
 }
 return geo
}

export function plantLevels(id:Botanical,seed:number,autumn:boolean,compact:boolean,habit=habits[((seed%8)+8)%8],fallen=false,version:OakVersion=oakVersion,field=false){
 const level=(i:number)=>botanical(id,i,seed,autumn,habit,fallen,version,field)
 const close=level(1)
 return [compact?close:level(0),close,level(2),level(3),level(4)]
}
