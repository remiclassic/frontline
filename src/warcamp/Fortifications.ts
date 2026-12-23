import {paintTimber} from './DirectionalTimber'
import {timberDistrict} from './TimberDistrict'
import {integrated,finishes} from './WorldStandard'
import {Finish,Surface,paintedSheet} from './TimberFinish'
import {attribute, diffuseColor, positionLocal, sin, time, vec3} from 'three/tsl'
import * as T from 'three/webgpu'
import { GeoAcc, UNIT } from '../world/Geo'
import { quad, tri, shade, type V3 } from '../render/creatures/Sculpt'
import { hash2 } from '../core/math'
import { MAT_WOOD } from '../world/Colliders'
import { flowingFlag } from '../world/Standards'
import { CROWN_GATE } from './Places'
import type { Workshop, Inscribe } from './Settlement'

export const tiers = {
 timber:{wall:'palisade',gate:'crown',cloth:finishes.cloth,trim:finishes.trim},
 reinforced:{wall:'braced',gate:'reinforced'},
 bastion:{wall:'masonry',gate:'bastion'},
 citadel:{wall:'royal',gate:'citadel'}
} as const
type Colors={cloth:number,trim:number}
const sides=[-1,1], {timber:wood,oak,weathered:recess,iron,brass}=finishes
const pi=Math.PI

export class Carver {
 a=new GeoAcc()
 finish=new Finish(this.a)
 wind:number[]=[]
 uv:number[]=[]
 paint(start:number,sample:(x:number,y:number,z:number)=>[number,number]){
  for(let i=start;i<this.a.vertexCount;i++){
   const [u,v]=sample(this.a.pos[i*3],this.a.pos[i*3+1],this.a.pos[i*3+2])
   this.uv[i*2]=u;this.uv[i*2+1]=v
  }
 }
 constructor(public near=true, public seed=17,public colors:Colors=tiers.timber){}
 rand(i:number,k=0){return hash2(i,k,this.seed)}
 // Work on the XY elevation and turn it around the tower.
 face(angle:number,x:number,z:number,draw:()=>void){
  const a=this.a,start=a.pos.length,c=Math.cos(angle),s=Math.sin(angle)
  draw()
  for(const p of [a.pos,a.nor])for(let i=start;i<p.length;i+=3){
   const u=p[i],v=p[i+2]
   p[i]=c*u+s*v+(p===a.pos?x:0)
   p[i+2]=c*v-s*u+(p===a.pos?z:0)
  }
 }
 bolt(x:number,y:number,z:number,r=.087){
  if(!this.near)return
  const start=this.a.vertexCount
  const vertex=(j:number,k:number,d:number):V3=>[x+Math.cos(j*pi/3)*k*r,y+Math.sin(j*pi/3)*k*r,z+d*r]
  for(let j=0;j<6;j++){
   const a=vertex(j,1.08,-.11),b=vertex(j+1,1.08,-.11)
   const c=vertex(j,.73,.54),d=vertex(j+1,.73,.54)
   quad(this.a,a,b,d,c,j<3?0xb89a71:0x53493d)
   tri(this.a,c,d,[x,y,z+r*.69],j===1?0xffdb8a:0xc59854)
  }
  this.finish.cover(start,Surface.Brass,(u,v)=>[.5+(u-x)/(2.2*r),.5-(v-y)/(2.2*r)])
 }
 beam(x:number,y:number,u:number,v:number,z:number,w:number,d:number,col:number=wood,taper=1,grain=true){
  const first=this.a.vertexCount
  const len=Math.hypot(u-x,v-y),c=(u-x)/len,s=(v-y)/len
  const key=Math.floor((x*71+y*17+z*9)*10)
  const hewn=this.near&&grain&&len>1.17&&w>.28
  if(hewn){
   col=shade(col,.961+.121*this.rand(key,91))
   taper*=.946+.089*this.rand(key,12)
  }
  const hero=hewn&&len>2.8&&w>.65&&z>2&&this.rand(key,83)>.32
  const split=hewn&&len>2.2&&this.rand(key,7)>.35
  const crook=hewn?(this.rand(key,3)-.5)*.188:0
  const P=(t:number,b:number,h:number):V3=>{
   const offset=w*(b*(1+t*(taper-1)) + crook*(1-Math.abs(2*t-1)))
   return [x+(u-x)*t-s*offset,y+(v-y)*t+c*offset,z+h*d]
  }
  const rim=this.near?[[-.5,-.3],[-.31,-.5],[.33,-.5],[.5,-.3],[.5,.28],[.31,.5],[-.31,.5],[-.5,.29]]:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
  const ring=(t:number)=>rim.map(([b,h],i)=>{
   const chip=hewn?this.rand(key+i,t*10):0
   if(hewn&&(i===4||i===7))h-=.214*chip
   if(hewn&&(i===5||i===6))b*=.655+.48*chip
   if(hero&&t===.23&&i===6)b=-.14
   if(hero&&t===.23&&i===7)h=.093
   if(t===.695&&i===5)b=.119
   if(t===.695&&i===4)h=.058
   return P(t,b,h)
  })
  const steps=hero?[0,.19,.23,.249,.5,1]:hewn&&len>3&&w>.45&&this.rand(key,63)>.48?[0,.5,.67,.695,.746,1]:hewn?[0,.5,1]:[0,1],rings=steps.map(ring)
  for(let k=1;k<rings.length;k++){
   const a=rings[k-1],b=rings[k]
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    if(split&&i===5&&k===1){
     const p=P(0,.095,.5),q=P(0,-.014,.5),r=P(hero?.16:.34,.116,.5),root=P(.03,.04,.21)
     quad(this.a,a[i],p,r,b[i],col)
     quad(this.a,q,a[j],b[j],r,col)
     tri(this.a,r,b[j],b[i],col)
     tri(this.a,p,root,r,recess);tri(this.a,root,q,r,shade(col,.54))
    }else quad(this.a,a[i],a[j],b[j],b[i],shade(col,this.near?[.73,.76,.85,.94,1.13,1,.82,.73][i]:1))
   }
  }
  const caps=this.a.vertexCount
  for(const t of [0,1]){
   const a=rings[t*(rings.length-1)]
   for(let i=2;i<a.length;i++)tri(this.a,a[0],a[i],a[i-1],shade(col,.86))
   if(hewn&&w>.49&&len>2)for(const radius of [.16,.27]){
    const end=(i:number,r:number)=>P(t+(t?1:-1)*.002/len,r*Math.cos(i*pi/4)+.031,r*Math.sin(i*pi/4)*.88+.017*this.rand(key,i))
    for(let j=0;j<7;j++)quad(this.a,end(j,radius),end(j+1,radius),end(j+1,radius+.03),end(j,radius+.03),shade(col,.62))
   }
  }
  if(col===iron||col===brass){
   this.finish.cover(first,col===iron?Surface.Iron:Surface.Brass,(a,b)=>[((a-x)*c+(b-y)*s)/len,.5-((b-y)*c-(a-x)*s)/w])
   return
  }
  if(!this.near||!grain)return
  this.finish.cover(caps,Surface.End,(a,b,h)=>[.5+((b-y)*c-(a-x)*s)/w,.5+(h-z)/d])
  const row=1+Math.floor(this.rand(key,21)*7)
  this.paint(first,(px,py,pz)=>{
   const t=((px-x)*c+(py-y)*s)/len
   const q=((py-y)*c-(px-x)*s)/w+.056*(pz-z)/d
   return [.013+.974*t,(row+.5-Math.max(-.44,Math.min(.44,q)))/8]
  })
  if(len>2.3){
   const t=.32+this.rand(key,14)*.18
   tri(this.a,P(t,.17,.505),P(t+.078,.185,.505),P(t+.039,.117,.505),shade(col,.61))
   tri(this.a,P(t,.17,.505),P(t+.078,.185,.505),P(t+.032,.198,.505),shade(col,1.22))
  }
 }
 // Hammered octagonal face, rolled lip and return behind the joint.
 plate(x:number,y:number,z:number,w=.73,h=.68){
  if(!this.near){this.a.box(x,y,z,w,h,.268,iron);return}
  const start=this.a.vertexCount
  const rim=[[-.5,-.33],[-.37,-.49],[.34,-.5],[.5,-.35],[.49,.32],[.37,.5],[-.32,.47],[-.5,.36]]
  const ring=(k:number,d:number)=>rim.map(([u,v]):V3=>[x+w*u*k,y+h*v*k,z+d])
  const a=ring(1,-.21),b=ring(1,.087),c=ring(.81,.147)
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   quad(this.a,a[i],a[j],b[j],b[i],0x484337)
   quad(this.a,b[i],b[j],c[j],c[i],i>=3&&i<=5?0x968568:0x776958)
   tri(this.a,c[i],c[j],[x,y,z+.167],shade(iron,.94+.013*i))
  }
  this.finish.cover(start,Surface.Iron,(a,b)=>[.5+(a-x)/w,.5-(b-y)/h])
  this.bolt(x,y,z+.178,Math.min(w,h)*.201)
  if(w>.7)for(const s of sides)this.bolt(x+s*w*.32,y+s*h*.29,z+.152,.039)
 }
 banner(x:number,y:number,z:number,w:number,shield=false){
  const {cloth,trim}=this.colors
  const start=this.a.vertexCount
  const fabric:V3[][]=[]
  const P=(u:number,v:number,l=0):V3=>{
   const drape=(1-4*u*u)*(.122+.044*Math.cos(4*v))
   const pleat=(.061+.032*v)*Math.cos(u*11+v*.91)+.021*Math.sin(u*19-v)+.035*Math.sin(6*v+u*u*8)
   return [x+w*u,y-w*(v+(shield?0:drape)),z+w*(shield?.092-.31*u*u:pleat+.043*v)+l]
  }
  if(shield){
   // Crown shoulders, cupped staves and a three-step gilt rim.
   const path=[[0,0],[.135,.12],[.35,.197],[.51,.158],[.469,.323],[.435,.64],[.32,.805],[0,1.02]]
   const loop=path.concat(path.slice(1,-1).reverse().map(([u,v])=>[-u,v]))
   const band=(k:number,l:number)=>loop.map(([u,v],i)=>P(k*u,.51+(v-.51)*k,l+.032*(this.rand(i,42)-.5)))
   const rings=[band(1,-.344),band(1,.048),band(.952,.131),band(.838,.139),band(.8,0)]
   for(let i=0;i<loop.length;i++){
    const j=(i+1)%loop.length
    for(let r=0;r<4;r++){
     const a=rings[r],b=rings[r+1],rimStart=this.a.vertexCount
     quad(this.a,a[i],a[j],b[j],b[i],[0x73422d,0xedb654,shade(brass,.94+.088*this.rand(i,7)),0xffcf77][r])
     this.finish.cover(rimStart,Surface.Brass,(px,py)=>[.5+(px-x)/w,(y-py)/w])
    }
    tri(this.a,rings[4][i],rings[4][j],P(0,.51),shade(cloth,.77+.16*(i%3)))
    tri(this.a,rings[0][i],rings[0][j],P(0,.51,-.36),wood)
    if(i%2||i===0)this.bolt(...band(.895,.151)[i],i===0?.089:.057)
   }
   for(const s of sides){
    this.beam(x+s*.56,y-2.24,x+s*.56,y-.84,z-.398,.31,.38,recess)
    this.plate(x+s*1.155,y-1.16,z-.23,.68,.46)
   }
  }else{
   const edge=(u:number)=>1.61-.82*Math.abs(u)+.008*Math.sin(u*41)
   const columns=[-.5,-.464,...Array.from({length:15},(_,i)=>(i-7)/16),.464,.5]
   for(let i=0;i<columns.length-1;i++){
    const u=columns[i],b=columns[i+1]
    for(let j=0;j<5;j++){
     const L=(a:number,k:number)=>P(a,k*edge(a)/5)
     const a=L(u,j),c=L(b,j+1),left=L(u,j+1),right=L(b,j)
     const color=i===0||i===columns.length-2?trim:shade(cloth,.918+.096*Math.cos(u*14+j*.35))
     tri(this.a,a,left,c,color);tri(this.a,a,c,right,color)
     if(j<4&&Math.abs(u)<.45)fabric.push([a,left,c],[a,c,right])
    }
    quad(this.a,P(u,edge(u)),P(b,edge(b)),P(b,edge(b),-.055),P(u,edge(u),-.055),0x813225)
    quad(this.a,P(u,edge(u),.013),P(b,edge(b),.013),P(b,edge(b)-.051,.013),P(u,edge(u)-.051,.013),trim)
   }
   if(this.near)this.paint(start,(px,py)=>[.52+.89*(px-x)/w,.013+.054*(y-py)/w])
   this.beam(x-w*.62,y,x+w*.62,y,z+.041,.147,.17,iron)
   this.a.prim(UNIT.cyl,x,y,z+.04,.228,.121,.228,brass,0,0,pi/2)
   this.beam(x,y,x,y-.31,z+.108,.104,.086,brass)
   for(const s of sides){
    const u=.5*s
    for(let j=0;j<5;j++){
     const a=j*edge(u)/5,d=(j+1)*edge(u)/5
     quad(this.a,P(u,a),P(u,d),P(u,d,-.05),P(u,a,-.05),brass)
     if(this.near){
      const stitch=(t:number,b:number):V3=>{
       const p=P(.464*s,edge(.464*s)*j/5),q=P(.464*s,edge(.464*s)*(j+1)/5)
       return [p[0]+s*b,p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])+.018]
      }
      for(let k=0;k<3;k++)quad(this.a,stitch(k/3,0),stitch(k/3+.176,0),stitch(k/3+.176,.014),stitch(k/3,.014),0xe6a138)
     }
    }
    this.a.prim(UNIT.cyl,x+s*w*.55,y,z-.115,.18,.62,.18,brass,pi/2)
    for(const u of [.27,.405]){
     this.a.prim(UNIT.cyl,x+s*w*u,y,z+.04,.29,.187,.29,u>.3?trim:cloth,0,0,pi/2)
     this.beam(x+s*w*u,y+.01,x+s*w*u,y-.382,z+.082,.174,.097,u>.3?brass:cloth)
    }
   }
  }
  const k=shield?.72:1,cy=shield?.49:.69
  // Clip each embroidered triangle to the underlying folds once at mesh creation.
  // Wind weights depend only on Y so the two surfaces move together.
  const mark=(a:V3,b:V3,c:V3,color:number,eye=false)=>{
   if(shield){
    tri(this.a,a,b,c,color)
    if(!eye)for(const [p,q] of [[a,b],[b,c],[c,a]]){
     quad(this.a,p,q,[q[0],q[1],z],[p[0],p[1],z],0xad6a2a)
    }
    return
   }
   const min=Math.min(a[0],b[0],c[0]),max=Math.max(a[0],b[0],c[0])
   for(const face of fabric){
    if(face.every(p=>p[0]<min)||face.every(p=>p[0]>max))continue
    let polygon=[a,b,c]
    const cross=(p:V3,q:V3,r:V3)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    for(let i=0;i<3&&polygon.length;i++){
     const p=face[i],q=face[(i+1)%3],next:V3[]=[]
     for(let j=0;j<polygon.length;j++){
      const u=polygon[j],v=polygon[(j+1)%polygon.length],du=cross(p,q,u),dv=cross(p,q,v)
      if(du>=0)next.push(u)
      if((du>=0)!==(dv>=0)){
       const t=du/(du-dv)
       next.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,0])
      }
     }
     polygon=next
    }
    const [p,q,r]=face,area=cross(p,q,r)
    const fitted=polygon.map((v):V3=>[v[0],v[1],(p[2]*cross(q,r,v)+q[2]*cross(r,p,v)+r[2]*cross(p,q,v))/area+(eye?.017:.009)])
    for(let i=2;i<fitted.length;i++)tri(this.a,fitted[0],fitted[i-1],fitted[i],color)
   }
  }
  const F=(a:number,b:number)=>P(a*k,cy+b*k,w*(shield?.059:.053))
  for(const s of sides){
   const nose=F(0,.282),ear=F(.355*s,-.178),brow=F(0,-.022),center=F(0,.056)
   center[2]+=shield?.142:.066
   mark(nose,ear,center,s===1?trim:0xe89630)
   mark(ear,brow,center,0xffda65)
   const eye=(u:number,v:number):V3=>{
    const a=u/.355,b=(v+.178*a-.056*(1-a))/.226
    return [0,1,2].map(i=>a*ear[i]+b*nose[i]+(1-a-b)*center[i]+(i===2?.009:0)) as V3
   }
   mark(eye(.06,.037),eye(.18,-.031),eye(.081,.088),0x902b24,true)
   mark(F(0,-.075),F(.124*s,-.075),F(.18*s,-.234),trim)
   mark(F(0,-.075),F(.18*s,-.234),F(0,-.151),trim)
   for(let j=0;j<8;j++){
    const t=j*.168+.05,u=.36*Math.sin(t)*s,v=.064+.35*Math.cos(t)
    const a=F(u,v),tip=F(u+.015*s,v-.093)
    mark(a,F(u-.016*s,v-.058),tip,trim)
    mark(a,tip,F(u+.027*s,v-.05),0xf6a734)
    mark(a,F(u+.093*s,v-.045),F(u+.064*s,v-.008),trim)
   }
  }
  mark(F(-.08,-.13),F(0,-.308),F(.08,-.13),trim)
  if(!shield)for(let i=start;i<this.a.vertexCount;i++)this.wind[i]=Math.max(0,y-this.a.pos[i*3+1])*.019
 }
 lamp(x:number,y:number,z:number){
  this.a.prim(UNIT.cyl6,x,y,z,.59,.76,.59,new T.Color(...finishes.lantern))
  for(const s of sides){
   this.a.prim(UNIT.cyl6,x,y+s*.38,z,.76,.106,.76,brass)
   this.beam(x+s*.29,y-.37,x-s*.29,y+.37,z+.273,.045,.065,iron)
   this.beam(x+s*.27,y-.38,x+s*.27,y+.38,z,.07,.11,iron)
  }
  this.a.prim(UNIT.cyl,x,y-.5,z,.38,.19,.38,iron)
  this.a.prim(UNIT.cone,x,y+.57,z,.86,.35,.86,iron)
  this.a.prim(UNIT.cyl,x,y+.79,z,.144,.38,.144,brass)
 }
 roof(){
  for(let side=0;side<4;side++)this.face(side*pi/2,0,0,()=>{
   const point=(u:number,t:number,h=0):V3=>{
    const r=3.11-2.87*t
    return [u*r,10.33+.71*t+2.44*t*t+.32*u**4*(1-t)+h,r]
   }
   const rows=this.near?6:3
   for(let i=0;i<rows;i++){
    const n=this.near?13-i*2:2
    for(let j=0;j<n;j++){
     const seed=i*37+j+side*113,t=i/rows,b=(i+1)/rows
     const seam=(k:number)=>2*k/n-1+(k===0||k===n||!this.near?0:(this.rand(seed-j+k,19)-.5)*.47/n)
     const u=seam(j),v=seam(j+1)
     const l=t-(this.near?.029+.033*this.rand(seed):0)
     const color=finishes.shingles[Math.floor(this.rand(seed,2)*5)]
     if(!this.near){
      quad(this.a,point(u,l),point(v,l),point(v,b),point(u,b),color)
      continue
     }
     const start=this.a.vertexCount
     const cut=(.046+.11*this.rand(seed,12))*(v-u),m=(u+v)/2,tilt=.04*(this.rand(seed,8)-.5)
     const lip=[point(u,l+.042,.134),point(u+cut,l,.135),point(m,l-.009,.184),point(v-cut,l+tilt,.148),point(v,l+.037,.13)]
     const back=[point(u,b,.029),point(m,b,.056),point(v,b,.029)]
     tri(this.a,lip[0],lip[1],back[0],color)
     quad(this.a,lip[1],lip[2],back[1],back[0],color)
     quad(this.a,lip[2],lip[3],back[2],back[1],shade(color,.93))
     tri(this.a,lip[3],lip[4],back[2],color)
     const drop=([x,y,z]:V3,h:number):V3=>[x,y-h,z]
     for(let k=0;k<4;k++){
      const a=lip[k],b=lip[k+1]
      quad(this.a,a,b,drop(b,.029),drop(a,.029),shade(color,1.14))
      quad(this.a,drop(a,.029),drop(b,.029),drop(b,.215),drop(a,.215),0x552336)
     }
     for(const j of [0,2])quad(this.a,lip[j*2],back[j],drop(back[j],.084),drop(lip[j*2],.194),0x642535)
     this.finish.cover(start,Surface.Tile,(px,py,pz)=>[(px/pz-u)/(v-u),(b-(3.11-pz)/2.87)/(b-l)])
    }
   }
   this.beam(-2.2,10.21,2.2,10.21,3,.33,.36,wood)
   for(const s of sides){
    this.beam(2*s,10.21,3.14*s,10.52,3,.38,.34,oak)

    this.plate(2.19*s,10.3,3.18,.28,.39)
   }
   for(let j=-2;j<=2;j++)this.face(pi/2,j,2.44,()=>{
    this.beam(-.99,10.19,.73,10.063,0,.398,.326,oak,.74)
    this.beam(-.51,9.64,.37,10.046,0,.294,.264,wood,.68)
    if(this.near){
     this.face(-pi/2,.744,0,()=>{
      this.beam(-.138,10.066,.138,10.066,0,.224,.057,0xc4854f)
      this.bolt(0,10.068,.03,.061)
     })
    }
   })
  })
  for(let i=0;i<4;i++)this.face(pi/4+i*pi/2,0,0,()=>{
   // Swept brass shoe follows the hip and turns up past the fascia.
   const shoe=this.a.vertexCount
   const path=[[3.86,10.43,.27],[4.14,10.49,.274],[4.37,10.62,.243],[4.52,10.83,.208],[4.57,11.069,.144]]
   const sections=path.map(([u,y,r],i)=>{
    const a=i*.357
    return Array.from({length:8},(_,j):V3=>{
     const b=(j+.5)*pi/4,d=r*Math.cos(b)
     return [u-d*Math.sin(a),y+d*Math.cos(a),r*Math.sin(b)]
    })
   })
   for(let i=1;i<sections.length;i++)for(let j=0;j<8;j++){
    const a=sections[i-1],b=sections[i],k=(j+1)%8
    quad(this.a,a[j],a[k],b[k],b[j],j===1||j===6?0xe7ac50:shade(brass,.86+i*.041))
    if(i===4)tri(this.a,b[j],b[k],[4.57,11.14,0],0xffcb68)
   }
   this.finish.cover(shoe,Surface.Brass,(x,y)=>[(x-3.7)/1.1,(11.25-y)/1.06])
   for(let j=0;j<4;j++){
    const H=(t:number)=>10.74+.39*t+2.44*t*t
    this.beam(4.42-j*1.02,H(j/4),4.42-(j+1)*1.02,H((j+1)/4),0,.27,.366,j%2?0x933b38:0x883036)
   }
  })
  const finial=this.a.vertexCount
  this.a.prim(UNIT.cone,0,13.84,0,1.18,.81,1.18,brass)
  this.a.prim(UNIT.cyl,0,13.62,0,.84,.36,.84,brass)
  this.finish.cover(finial,Surface.Brass,(x,y)=>[.5+x*.8,(14.29-y)/.98])
  this.a.prim(UNIT.cyl,0,14.30,0,.182,1.28,.182,iron)
  for(const y of [13.94,14.88])this.a.prim(UNIT.cyl,0,y,0,.33,.12,.33,brass)
  this.a.prim(UNIT.ico,0,15.03,0,.34,.4,.34,this.colors.trim)
 }
 footing(x:number,z:number){
  if(!this.near){
   this.a.prim(UNIT.cyl,x,.47,z,1.52,1.24,1.58,0x978271,0,pi/8)
   return
  }
  const block=(u:number,y:number,d:number,w:number,h:number,depth:number,col:number)=>{
   const start=this.a.vertexCount
   const id=Math.round(u*151+y*53+d*103)
   const outline=[[-.5,-.38],[-.39,-.5],[.41,-.5],[.5,-.39],[.5,.424],[.456,.51],[-.43,.5],[-.5,.413]]
   const ring=(v:number,k:number)=>outline.map(([a,b],i):V3=>{
    const nick=this.rand(id+i,4)
    return [u+(a*k+.077*(nick-.5))*w,y+h*v+.059*(this.rand(id,i)-.5),d+(b*k+.061*(this.rand(i,id)-.5))*depth]
   })
   const A=ring(.01,.939),B=ring(.113,1),C=ring(.83,.995),D=ring(.998,.887)
   const chip=5+(id&1)
   C[chip][1]-=.106;D[chip][2]-=.128
   if(y<0)tri(this.a,B[6],[u,y+.32,d+depth*.526],B[5],0x696b42)
   for(let j=0;j<8;j++){
    const k=(j+1)%8
    quad(this.a,A[j],B[j],B[k],A[k],shade(col,.67))
    quad(this.a,B[j],C[j],C[k],B[k],shade(col,.9+.15*this.rand(j,id)))
    quad(this.a,C[j],D[j],D[k],C[k],shade(col,1.07+.091*this.rand(id,j)))
    tri(this.a,D[j],D[k],[u,y+h,d],col)
   }
   this.finish.cover(start,Surface.Stone,(x,v,z)=>[.5+.81*(x-u)/w+.16*(z-d)/depth,1-(v-y)/h])
  }
  // Stagger the vertical joints over a recessed mortar core.
  this.a.box(x,.485,z,1.211,1.111,1.384,0x806d57)
  for(let i=0;i<2;i++){
   const w=i?1.34:1.49,h=i?.575:.68,y=i?.532:-.151
   const cut=(i?.26:-.23)*Math.sign(x)
   for(const s of sides){
    const width=w/2-s*cut
    block(x+s*(w-width)/2,y,z,width-.004,h,1.58-i*.1,shade(i?0xab947d:0x917966,.93+.104*this.rand(i,s)))
   }
  }
  for(let j=0;j<7;j++){
   const dx=.67*(this.rand(j,3)*2-1),r=.089+.203*this.rand(j,6)
   this.a.prim(UNIT.ico,x+dx,.057,z+.82,r,.154,r*.87,j%2?0x82715b:0x736e3b,0,j)
   if(j<3)this.a.prim(UNIT.ico,x+dx*.718,1.106,z+.557,r*1.14,.13,.216,0x879938,0,j)
   if(j<4)this.a.prim(UNIT.ico,x+dx*.58,.541,z+.746,r,.092,.119,0x85983e,0,.3)
  }
 }
 tower(){
  for(let i=0;i<4;i++)this.face(i*pi/2,0,0,()=>{
   for(let j=-3;j<=3;j++){
    this.beam(j*.644,-.28,j*.596,7.96,2.05,.664,.38,shade(wood,.68+.35*this.rand(j,i)),.93)
   }
   for(const s of sides){
    this.beam(s*1.87,.51,-s*1.82,4.85,2.32+s*.07,.55,.31,oak)
    this.beam(s*2.19,-.23,s*1.92,8.39,2.31,.939,.806,oak,.83)
    this.beam(s*1.57,7.6,s*1.57,10.23,1.96,.51,.55,oak)
    this.beam(s*1.57,8.98,s*.54,10.13,2.07,.36,.38,wood)
    this.beam(s*1.55,9.16,s*2.53,10.15,1.89,.36,.34,oak)
    this.beam(s*1.81,7.89,s*1.81,10.21,1.83,.45,.28,recess)
   }
   for(const h of [.49,2.69,7.58]){
    this.beam(-2.52,h,2.52,h,2.42,h>7?.79:.49,.52,h===.49?recess:oak)
    if(h>1)for(const s of sides){
     const x=s*(2.2-.034*h)
     this.plate(x,h,2.782,.88,h>7?.85:.61)
     this.face(pi/2*s,x+s*.377,2.592,()=>this.beam(-.248,h,.34,h,0,.446,.118,iron,1,false))
    }
   }
   this.beam(-2.28,8.23,2.28,8.23,1.84,.58,.33,wood)
   this.beam(-2.48,9.94,2.48,9.94,2,.41,.45,recess)
   this.a.box(0,9.15,1.39,1.78,1.31,.12,new T.Color(...finishes.window))
   for(const s of sides){
    this.beam(s*.96,9.26,s*.48,9.82,1.934,.225,.36,oak)
    this.beam(.87*s,8.46,.87*s,9.8,1.71,.245,.71,wood)
    for(const j of [-.45,0,.45])this.beam(j-.5*s,8.5,j+.5*s,9.77,1.63,.067,.076,wood)
   }
   this.beam(-1.11,8.5,1.11,8.5,1.94,.25,.63,oak)
   if(i%2===0)for(const s of sides)this.footing(2.22*s,2.24)
   if(i%2===0)this.banner(0,7.14,2.915,2.46)
  })
  for(const h of [7.8,9.98])this.a.box(0,h,0,5,.31,5,recess)
  this.roof()
 }
 pillar(x:number,y=0){
  this.a.prim(UNIT.cyl,x,y+.16,0,1,.56,1,0x75605a)
  for(const s of sides)this.face(s===1?0:pi,x,0,()=>{
   this.beam(0,y+.31,0,y+4.74,.3,.73,.62,oak,.88)
   for(const h of [1,3.77])this.plate(0,y+h,.651,.79,.53)
   if(this.near)for(let i=0;i<3;i++)this.a.prim(UNIT.cyl,0,y+4.19+i*.083,.33,.87,.072,.87,0xc58a53)
  })
  // The paired post ends remain blunt above the lashings.
 }
 wall(len:number,rise=0,damage=0,flag=false){
  const n=Math.round(len/.86),w=len/n
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=(t-.5)*len,y=rise*t
   const hit=Math.abs(t-.5)<.19
   if(damage===2&&hit)continue
   const variant=Math.floor(this.rand(i,112)*6)
   const h=y+4.17+this.rand(i)*.49-(damage&&hit?1.31:0)
   const col=shade(wood,.79+this.rand(i,3)*.29)
   const count=this.near?8:6,lean=.104*(this.rand(i,2)-.5)
   const ring=(v:number)=>Array.from({length:count},(_,j):V3=>{
    const a=(j+.5)*2*pi/count+lean
    const r=.984+.056*this.rand(variant,j)
    return [x+Math.cos(a)*w*(this.near?.555:.601)*r,v,Math.sin(a)*(.455+.057*this.rand(i,7))*r+lean*(v-y)*.37]
   })
   const A=ring(y-.45),B=ring(h),C=ring(y+.614)
   // Slice facets into the same perimeter as the bark. Unequal shoulders
   // rise into a short off-centre ridge left by the final pair of axe blows.
   const peak:V3=[x+.285*(this.rand(i)-.5),h+.81+.238*this.rand(i,1),lean*1.97]
   const D=B.map(([px,py,pz],j):V3=>{
    const k=.19+.32*this.rand(variant,j+2)
    B[j][1]+=.478*this.rand(i+73,j)-.134
    return [peak[0]+(px-peak[0])*k,py+.51+.194*this.rand(variant,j),peak[2]+(pz-peak[2])*k]
   })
   for(let j=0;j<count;j++){
    const k=(j+1)%count
    if(this.near)quad(this.a,A[j],C[j],C[k],A[k],shade(col,.68))
    const start=this.a.vertexCount
    quad(this.a,this.near?C[j]:A[j],B[j],B[k],this.near?C[k]:A[k],shade(col,.9+.148*this.rand(i,j)))
    if(this.near)this.paint(start,(px,py,pz)=>[
     this.rand(i,51)>.5?.038+.15*(py-y)+this.rand(i,37)*.219:.969-.158*(py-y)-this.rand(i,55)*.19,
     (1+((variant+i)%7)+.5+((px-x)*.42+pz*.43))/8
    ])
    const axe=this.a.vertexCount
    const cut=shade(0xdca765,.78+.315*this.rand(j,variant))
    if(this.near){
     const lip:V3=B[j].map((n,l)=>(n+B[k][l])*.5) as V3
     lip[1]-=.082+.244*this.rand(j,i)
     lip[0]+=(lip[0]-x)*.032;lip[2]*=1.036
     tri(this.a,B[j],lip,B[k],shade(cut,.84))
     tri(this.a,B[j],D[j],B[k],shade(cut,.924))
     tri(this.a,D[j],D[k],B[k],cut)
    }
    tri(this.a,this.near?D[j]:B[j],peak,this.near?D[k]:B[k],shade(cut,1.067))
    this.finish.cover(axe,Surface.Axe,(px,py,pz)=>[.5+(px-x)*.69+pz*.24,(peak[1]-py)/1.22])
   }
  }
  for(const s of sides)this.face(s===1?0:pi,0,0,()=>{
   const H=(x:number)=>rise*(.5+s*x/len)
   for(const h of [1,3.77]){
    const half=len/2
    const rail=(a:number,b:number)=>this.beam(a,H(a)+h,b,H(b)+h,.494,.525,.344,oak,.965)
    if(damage){rail(-half,-len*.2);rail(len*.2,half)}else rail(-half,half)
    for(const x of [-half+.64,half-.64])this.plate(x,H(x)+h,.71,.556,.569)
   }
   if(!damage&&s<0)this.beam(-len*.42,H(-len*.42)+1,len*.42,H(len*.42)+3.77,.503,.426,.293,wood)
   if(flag&&!damage)this.banner(0,3.6+rise/2,.85,1.45)
  })
 }
 platform(){
  for(const s of sides){
   this.beam(s*1.62,0,s*1.62,4.23,0,.36,.4)
   this.beam(s*1.62,1.36,0,3.03,0,.32,.31,oak)
  }
  for(let j=0;j<5;j++)this.beam(-2,3,2,3,j*.41,.19,.43,oak)
  this.beam(-1.95,4.21,1.95,4.21,0,.24,.26)
 }
 leaf(width=4.23,height=5.86){
  const n=Math.ceil(width/.52)
  for(let j=0;j<n;j++)this.beam((j+.5)*width/n,.04,(j+.5)*width/n,height,0,width/n,.28,shade(wood,.71+.28*this.rand(j)))
  for(const s of sides)this.face(s===1?0:pi,s===1?0:width,0,()=>{
   for(const y of [.45,height*.46,height-.47]){
    this.beam(0,y,width,y,.18,.32,.19,iron)
    for(let j=0;j<n;j++)this.bolt((j+.5)*width/n,y,.298)
    this.a.prim(UNIT.cyl,s===1?0:width,y,0,.46,.59,.46,brass)
   }
   this.plate(s===1?width-.21:.21,height*.46,.33,.41,.63)
   this.beam(.12,.52,width-.12,height-.51,.17,.25,.18,oak)
  })
 }
 arch(){
  for(let j=0;j<8;j++){
   // Turn each soffit plank's painted face down into the passage.
   const first=this.a.pos.length
   this.beam(-4.65,0,4.65,0,0,.637,.663,shade(wood,.84+.135*this.rand(j)),1)
   for(const p of [this.a.pos,this.a.nor])for(let i=first;i<p.length;i+=3){
    const h=p[i+1]
    p[i+1]=(p===this.a.pos?6.238:0)-p[i+2]
    p[i+2]=(p===this.a.pos?(j-3.5)*.63:0)+h
   }
  }
  for(const s of sides)this.face(s===1?0:pi,0,0,()=>{
   for(let i=0;i<3;i++)this.beam(-4.93,6.28+i*.65,4.93,6.28+i*.65,2.49,.7,.592,i===1?recess:oak)
   for(const t of sides){
    for(const [a,b,c,d] of [[4.55,3.81,3.93,5.07],[3.93,5.07,2.68,6.23],[2.68,6.23,1.64,6.48]])this.beam(t*a,b,t*c,d,2.21,.712,.637,wood)
    this.beam(t*4.49,4.41,t*2.38,6.53,2.53,.672,.54,oak,.74)
    for(const h of [4.88,5.71])this.bolt(t*(8.9-h),h,2.811,.104)
    this.beam(t*4.84,4.62,t*3.37,4.62,2.74,.29,.398,oak)
    this.plate(t*4.73,4.62,2.92,.61,.48)
    this.lamp(t*3.69,3.65,2.77)
    for(const x of [1.84,4.03])this.plate(t*x,7.51,2.84,.48,.85)
    const folds=this.a.vertexCount
    for(let i=0;i<16;i++){
     const P=(j:number,k:number):V3=>{
      const u=j/16,r=Math.sin(u*pi)
      return [t*(1.332+u*2.808),7.71-.493*r-k*(.152+.728*r),3.119+.18*r+.128*r*Math.sin(k*10+u*2)]
     }
     for(let j=0;j<7;j++)quad(this.a,P(i,j/7),P(i+1,j/7),P(i+1,(j+1)/7),P(i,(j+1)/7),shade(this.colors.cloth,[1.079,.992,.77,1.045,.94,.85,.78][j]))
    }
    this.finish.cover(folds,Surface.Cloth,(x,y)=>[(Math.abs(x)-1.33)/2.81,(7.72-y)/1.44])
    this.a.prim(UNIT.cyl,t*4.14,7.6,2.87,.27,.47,.27,brass,pi/2)
    this.bolt(t*4.14,7.6,3.16,.15)
    this.a.prim(UNIT.cyl,t*1.35,7.64,2.98,.256,.41,.256,brass,pi/2)
    this.bolt(t*1.35,7.64,3.2,.136)
   }
   this.beam(0,7.41,0,9.43,2.758,.54,.72,recess)
   for(const s of sides)this.beam(s*.98,7.65,0,9.28,2.767,.26,.416,oak)
   for(const t of sides){
    this.beam(-2.24,6.46+t*.443,2.24,6.46+t*.443,2.944,.196,.297,oak)
    this.beam(t*2.175,6.001,t*2.175,6.917,2.949,.232,.314,oak)
    for(const r of sides){
     // Mitred brass inset on the existing sign face.
     const inset=this.a.vertexCount
     const corner=(a:number,b:number,z:number):V3=>[t*(2.26-a),6.46+r*(.524-b),z]
     const outline=[[0,0],[.436,0],[.353,.154],[.106,.364],[0,.379]]
     for(let j=1;j<4;j++)tri(this.a,corner(0,0,3.124),corner(outline[j][0],outline[j][1],3.124),corner(outline[j+1][0],outline[j+1][1],3.124),brass)
     this.finish.cover(inset,Surface.Brass,(x,y)=>[(2.26-t*x)/.45,(.524-r*(y-6.46))/.38])
     this.bolt(t*2.117,6.46+r*.373,3.134,.082)
    }
   }
   this.banner(0,10.01,3.19,2.935,true)
  })
 }
}

export const modules={
 short:(c:Carver)=>c.wall(3),medium:(c:Carver)=>c.wall(6),long:(c:Carver)=>c.wall(9),
 inside:(c:Carver)=>corner(c,pi/2),outside:(c:Carver)=>corner(c,-pi/2),angled:(c:Carver)=>corner(c,pi/4),
 support:(c:Carver)=>c.pillar(0),slope:(c:Carver)=>c.wall(6,1.8),
 damaged:(c:Carver)=>c.wall(6,0,1),broken:(c:Carver)=>c.wall(6,0,2),
 platform:(c:Carver)=>c.platform(),wicket:(c:Carver)=>minor(c,2,3),military:(c:Carver)=>minor(c,5,4.5),
 tower:(c:Carver)=>c.tower(),banner:(c:Carver)=>c.banner(0,4,0,2),lantern:(c:Carver)=>c.lamp(0,2,0),
 crown:(c:Carver)=>{c.arch();for(const s of sides)c.face(0,s*6.87,0,()=>c.tower())}
}
function corner(c:Carver,yaw:number){
 c.pillar(0)
 c.face(0,-2.35,0,()=>c.wall(4))
 c.face(yaw,0,0,()=>c.face(0,2.35,0,()=>c.wall(4)))
}
function minor(c:Carver,width:number,h:number){
 for(const s of sides)c.pillar(s*(width/2+.35))
 c.beam(-width/2-.77,h,width/2+.77,h,0,.48,.84)
 c.face(0,-width/2,0,()=>c.leaf(width,h-.26))
}
function stores(c:Carver){
 const a=c.a
 for(const [x,h,z] of [[-.83,1.59,0],[.14,1.08,.29]]){
  for(let j=0;j<12;j++)c.face(j*pi/6,x,z,()=>{
   const stave=shade(oak,.814+.31*c.rand(j))
   c.face(pi/2,0,0,()=>{
    c.beam(.272*h,.024,.319*h,h*.5,0,.112,h*.175,stave)
    c.beam(.319*h,h*.5,.272*h,h,0,.112,h*.175,stave)
   })
   if(j%2===0)c.bolt(0,h*.74,.351*h,.036)
  })
  const hoops=a.vertexCount
  for(const t of [.14,.74,.951])a.prim(UNIT.cyl16,x,h*t,z,h*(t>.9?.655:.713),.102,h*.72,iron)
  c.finish.cover(hoops,Surface.Iron)
  a.prim(UNIT.cyl16,x,h-.046,z,.613*h,.094,.613*h,wood)
  for(let i=-1;i<=1;i++)c.beam(x-h*.22,h+.005,x+h*.22,h+.005,z+i*h*.13,.021,h*.119,oak)
 }
 const sack=a.vertexCount
 a.prim(UNIT.ico1,1.18,.464,.316,1.13,1.14,.946,0xc59765,.22,.19,.21)
 for(const s of sides){
  a.prim(UNIT.ico,1.18+s*.353,.167,.33,.511,.445,.63,0xb78751,.1,s,.61)
  a.prim(UNIT.ico,1.22+s*.129,1.051,.316,.254,.331,.259,0xc99960,0,0,-s*.68)
 }
 c.finish.cover(sack,Surface.Cloth,(x,y)=>[x-.65,1-y*.76])
 a.prim(UNIT.cyl,1.22,.937,.316,.29,.133,.28,wood)

 for(let j=0;j<4;j++)c.beam(.46,.142+j*.25,1.72,.142+j*.25,-.551,.245,.69,wood)
 for(const s of sides)c.beam(1.09+s*.54,0,1.09+s*.54,1.072,-.16,.144,.16,oak)
 c.beam(.55,.11,1.63,.97,-.095,.145,.114,oak)
}
function guardRack(c:Carver){
 const a=c.a
 for(const s of sides)c.beam(.91*s,.01,.77*s,1.72,0,.19,.54,wood)
 for(const y of [.38,1.42])c.beam(-1.08,y,1.08,y,.14,.21,.26,oak)
 for(const s of sides)for(const h of [.38,1.42])c.bolt(s*.83,h,.29,.081)
 for(let j=-1;j<=1;j++){
  const x=.44*j,h=2.57+.27*c.rand(j)
  c.beam(x,.02,x-.18,h,0,.092,.094,oak)
  for(let k=0;k<3;k++)a.prim(UNIT.cyl,x-.116,1.58+k*.053,0,.141,.049,.141,k===1?brass:iron)
  a.prim(UNIT.cone,x-.18,h+.17,0,.22,.55,.22,0xb9bbc6)
  a.prim(UNIT.cyl,x-.18,h-.05,0,.155,.19,.155,brass)
 }
 const rim=a.vertexCount
 a.prim(UNIT.cyl16,.81,.83,.49,1.62,.18,1.62,brass,pi/2-.16)
 c.finish.cover(rim,Surface.Brass)
 a.prim(UNIT.cyl16,.81,.85,.588,1.466,.12,1.466,c.colors.cloth,pi/2-.16)
 for(let j=0;j<12;j++){
  const edge=(i:number,r:number):V3=>[.81+r*Math.cos(i*pi/6),.85+r*Math.sin(i*pi/6),.66-.162*r*Math.sin(i*pi/6)]
  quad(a,edge(j,.231),edge(j,.723),edge(j+.981,.723),edge(j+.981,.231),shade(0x943739,.857+.223*c.rand(j)))
 }
 a.prim(UNIT.cyl,.81,.86,.664,.663,.113,.663,iron,pi/2-.16)
 a.prim(UNIT.ico1,.81,.86,.677,.54,.54,.32,brass)
 for(let j=0;j<12;j++)c.bolt(.81+.64*Math.cos(j*pi/6),.85+.64*Math.sin(j*pi/6),.65-.105*Math.sin(j*pi/6),.044)
}
export function timberMaterials(){

 const mat=new T.MeshLambertNodeMaterial({map:paintedSheet(),vertexColors:true,side:T.DoubleSide})
 // Local bounced light keeps sheltered chestnut and forged iron readable.
 // The bounce must carry the painted albedo, including the grain in deep shade.
 const pigment=diffuseColor.rgb.min(1)
 mat.emissiveNode=attribute('glassLight','float').mul(vec3(.73,.361,.039))
  .add(pigment.mul(vec3(...finishes.bounce)))
  .add(attribute('shelter','float').mul(pigment.mul(.257).add(vec3(.029,.018,.013))))
 mat.positionNode=positionLocal.add(vec3(0,0,sin(time.mul(2.1).add(positionLocal.x.mul(2.8)).add(positionLocal.y)).mul(attribute('flutter','float'))))

 const mesh=(c:Carver)=>{
  const g=c.a.build()
  const glass=new Float32Array(c.a.vertexCount)
  for(let i=0;i<glass.length;i++)glass[i]=Math.max(0,c.a.col[3*i]-1)
  g.setAttribute('glassLight',new T.BufferAttribute(glass,1))
  c.finish.apply(g,c.uv,'C',c.near)
  if(import.meta.env.VITE_IRONWILD_RC==='1')paintTimber(g,glass,c.finish.kinds)
  const shelter=new Float32Array(c.a.vertexCount)
  for(let i=0;i<shelter.length;i++){
   const h=c.a.pos[i*3+1],depth=Math.abs(c.a.pos[i*3+2])
   if(h>5.86&&h<6.603&&depth<2.56)shelter[i]=.69
   else if(h>9.49&&h<10.59)shelter[i]=.51
  }
  g.setAttribute('shelter',new T.BufferAttribute(shelter,1))
  const flutter=new Float32Array(c.a.vertexCount)
  c.wind.forEach((v,i)=>flutter[i]=v)
  g.setAttribute('flutter',new T.BufferAttribute(flutter,1))
  const m=new T.Mesh(g,mat)
  m.receiveShadow=true;m.castShadow=c.near
  return m
 }
 return {mat,mesh}
}
export function timberGate(w:Workshop,sign:Inscribe){
 const {z}=CROWN_GATE,root=w.world.scenery
 const {mat,mesh}=timberMaterials()
 const mobile=navigator.maxTouchPoints>0
 const district=integrated()?timberDistrict(w,mesh):null
 function bay(name:string,x:number,d:number,yaw:number,draw:(c:Carver)=>void,scale=1){
  const lod=new T.LOD()
  lod.name='Ironwild '+name
  lod.position.set(x,w.frame(x,d,yaw).y0,d);lod.rotation.y=yaw;lod.scale.setScalar(scale)
  for(const near of [true,false]){
   const c=new Carver(near,Math.round(x*7+d*29))
   draw(c)
   lod.addLevel(c.a.vertexCount?mesh(c):new T.Group(),near?0:mobile?28:45,.09)
  }
  lod.addLevel(new T.Group(),155,.05)
  root.add(lod)
 }
 function run(x:number,d:number,yaw:number,len:number,n:number){
  const f=w.frame(x,d,yaw),step=len/n
  w.col.addBox(x,d,len/2,.1965,yaw,f.y0,f.y0+2.28,MAT_WOOD)
  const ground=(u:number)=>w.frame(...f.w(u,0),0).y0-f.y0
  // Instance complete bays (logs, rails and fasteners together) on level ground.
  // Keep graded bays individually fitted between surveyed joint heights.
  if(district)district.line({x,z:d,yaw:yaw*Math.sign(x),length:len})
  else if(Array.from({length:n+1},(_,i)=>ground(i*step-len/2)).every(h=>Math.abs(h)<.01)){
   const lod=new T.LOD()
   lod.name='Ironwild wall'
   lod.position.set(x,f.y0,d);lod.rotation.y=yaw
   for(const near of [true,false]){
    const group=new T.Group()
    for(let variant=0;variant<2;variant++){
     const c=new Carver(near,Math.round(x*53+d*13)+variant)
     c.wall(step,0,0,variant===0)
     const m=new T.InstancedMesh(mesh(c).geometry,mat,Math.ceil((n-variant)/2))
     m.castShadow=near;m.receiveShadow=true
     for(let i=variant;i<n;i+=2){
      const transform=new T.Matrix4().makeScale(1,.987+.028*c.rand(i),1)
      transform.setPosition((i+.5)*step-len/2,0,0)
      m.setMatrixAt(i>>1,transform)
      m.setColorAt(i>>1,new T.Color().setScalar(.83+.23*c.rand(i,4)))
     }
     group.add(m)
    }
    const c=new Carver(near)
    for(let i=1;i<n;i++)c.pillar(i*step-len/2)
    group.add(mesh(c))
    lod.addLevel(group,near?0:mobile?28:45,.09)
   }
   lod.addLevel(new T.Group(),155,.05)
   root.add(lod)
  }else bay('wall',x,d,yaw,c=>{
   for(let i=0;i<n;i++){
    const u=i*step-len/2,h=ground(u)
    c.face(0,u+step/2,0,()=>{
     const start=c.a.pos.length
     c.wall(step,ground(u+step)-h,0,i%3===0)
     for(let j=start+1;j<c.a.pos.length;j+=3)c.a.pos[j]+=h
    })
    if(i)c.pillar(u,h)
   }
  })
  for(let i=0;i<len;i++){
   if(district&&hash2(i,x,d)<.56)continue
   const [px,pz]=f.w(i-len/2+.5,(i%2?1:-1)*(.71+.4*hash2(i,x,d))),y=w.frame(px,pz,0).y0
   w.plant(i%4?'fern':'flower',px,y,pz,.7,.76,i,1,i%4?1:.51,i%4?1:1.73)
   w.acc(px,pz).prim(UNIT.ico,px,y,pz,.48,.31,.41,0x73664c,0,i)
  }
 }
 // Short apron follows the bank rather than extending a flat road across the valley.
 for(let i=0;i<19;i++)for(let j=-3;j<=3;j++){
  const x=j*.748+(i%2-.5)*.312+(Math.abs(j)===3?.17*(hash2(i,j,8)-.5):0),d=z-2+i*.56,h=w.frame(x,d,0).y0
  const slope=(w.frame(x,d+.28,0).y0-w.frame(x,d-.28,0).y0)/.56
  w.acc(x,d).prim(UNIT.cyl,x,h-.049,d,.831,.134,.614,shade(0xad8977,.72+.36*hash2(i,j,11)),-Math.atan(slope),pi/8+.094*(hash2(i,j,14)-.5))
 }
 district?.install()
 bay('lintel',0,z,0,c=>c.arch())
 const y=w.frame(0,z,0).y0
 w.col.addBox(0,z,5.075,2.5945,pi,y+5.9,y+7.051,MAT_WOOD)
 for(const s of sides){
  sign(w.frame(0,z,s===1?0:pi),'Crown Gate',0,6.46,2.986,4.15,'crown')
  run(s*20.664,32,0,23,4)
  run(s*30,-18,pi/2,30,5)
  run(s*30,16,pi/2,24,4)
  if(!district)bay('return',s*9.063,z-2.72,pi/2,c=>c.wall(2.298))
  w.col.addBox(s*9.063,z-2.72,.2375,1.149,pi,y,y+4.77,MAT_WOOD)
  for(const outer of [false,true]){
   const x=s*(outer?27:6.87),d=outer?32:z,h=w.frame(x,d,0).y0,k=outer?.84:1
   bay('tower',x,d,0,c=>c.tower(),k)
   w.col.addBox(x,d,outer?2:2.375,outer?2:2.099,outer?pi:0,h,h+(outer?9.81:8.114),MAT_WOOD)
   const flag=flowingFlag(tiers.timber.cloth,x,true)
   flag.position.set(x,h+14.40*k,d);flag.scale.setScalar(k*1.38);root.add(flag)
  }
  for(const t of sides){
   w.col.addBox(s*4.524,z+t*2.446,.2635,.267,pi,y,y+8.772,MAT_WOOD)
   w.world.pendants.push({x:s*3.69,y:y+3.65,z:z+t*2.77,fire:false})
  }
  // Recessed dirt beds and clustered gravel at the apron and post toes.
  for(let j=0;j<56;j++){
   const edge=j<22
   const x=s*(edge?2.72+.44*hash2(j,s,91):4.27+5.14*hash2(j,s,97))
   const d=edge?z-1.6+.45*j:z+3.23+hash2(j,s,7)*1.51
   const h=w.frame(x,d,0).y0,r=.067+hash2(j,s,4)*(edge?.132:.317)
   const a=w.acc(x,d)
   a.prim(UNIT.ico,x,h-.013,d,r,r*.503,r*1.14,j%2?0x987860:0x79695b,.15,j)
   if(!edge||j%4===0)w.plant(j%3?'fern':'flower',x+.137*s,h,d+.081,.44,.483,j,1,1,.83)
  }
  for(const dx of [4.7,6.7,8.98]){
   const x=s*dx,d=z+(dx===6.7?3.72:2.72),a=w.acc(x,d)
   a.prim(UNIT.cyl,x,w.frame(x,d,0).y0-.045,d,dx===6.7?3.26:2.17,.112,1.73,0x75503c,0,s*.21)
   a.prim(UNIT.cyl,x,w.frame(x,d,0).y0-.029,d,dx===6.7?2.71:1.76,.094,1.35,0x503736,0,-s*.11)
  }
  bay('supplies',s*7,z-3.46,pi,c=>{if(c.near)stores(c)})
  bay('outfit',s*6.68,z+3.46,0,c=>{if(c.near)(s<0?stores:guardRack)(c)})
  for(let j=0;j<27;j++){
   const x=s*(4.57+hash2(j,s,4)*5.6),d=z+4.26+hash2(j,s,9)*1.09,h=w.frame(x,d,0).y0
   w.plant(j%3?'flower':'fern',x,h,d,.64,.68,j,1.3,.63,1.74)
   if(j%4===0)w.acc(x,d).prim(UNIT.ico1,x,h,d,.38,.242,.32,0x776252)
  }
  const c=new Carver()
  c.leaf()
  const door=mesh(c)
  door.name='Crown leaf '+s
  door.position.set(s*4.23,y,z-2.12);door.rotation.y=-pi/2
  door.userData.hinge=s
  root.add(door)
 }
}





