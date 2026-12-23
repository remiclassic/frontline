import {quad,tri,type V3} from '../render/creatures/Sculpt'
import {hash2} from '../core/math'
import {UNIT} from '../world/Geo'
import {markStreet} from '../render/StreetDetail'
import {Architecture} from './IronwildArchitecture'
import {lodgeArt} from './LodgeArt'
import {ironwildPalette} from './IronwildKit'
import {ceremony} from './IronwildCeremony'

const {iron,ink,brass,gold}=ironwildPalette
const pi=Math.PI
const rand=(i:number,j:number)=>hash2(i,j,417)
export function gateCarving(a:Architecture,art:ReturnType<typeof lodgeArt>){
 const {b,kit,turn,stone}=art
 const {disc,rod}=kit
 const {laurel}=ceremony(a,kit)
 // Saw cuts, an asymmetric chamfer and a wandering stripe of exposed sapwood.
 function stock(x:number,y:number,z:number,width:number,length:number,depth:number,r:number,seed:number){
   const first=a.vertexCount
   const profile=[[-.5,.31],[-.36,.5],[.32,.5],[.5,.34],[.5,-.32],[.35,-.5],[-.36,-.5],[-.5,-.38]]
   const stations=[0,.056,.192,.37,.53,.568,.72,.913,1]
   const points=stations.map((t,j)=>profile.map(([u,v],k):V3=>[
     width*(u+.045*(rand(seed+j,k)-.5)+(j===5&&k===2?-.139:0)),
     length*(t-.5),depth*(v+.04*(rand(seed+k,j)-.5)-(j===5&&k===2?.088:0))
   ]))
   const tones=[0xb07343,0x794125,0xa76131,0x573225,0x794226,0x4a2d23,0x663721,0x4b291c]
   for(let j=1;j<points.length;j++)for(let i=0;i<8;i++){
     const u=points[j-1],v=points[j],k=(i+1)%8
     quad(a,u[i],u[k],v[k],v[i],tones[i])
   }
   for(let i=0;i<8;i++){
     const k=(i+1)%8
     tri(a,[0,-length/2,0],points[0][k],points[0][i],0x49291c)
     tri(a,[0,length/2,0],points[8][i],points[8][k],0xb57746)
   }
   a.paint(first,0,(u,v)=>[v/length,u/width])
   for(let i=0;i<31;i++){
     const u=rand(seed,i)*.56-.295,t=rand(seed+17,i)*.95-.49
     const len=Math.min(.49-t,.062+rand(i,seed+9)*.35)
     const w=(i%5===0?.032:.015)*width
     const at=(k:number,d:number):V3=>[(u+.012*Math.sin(k*6+i)+.028*k)*width+d,(t+len*k)*length,depth*.524]
     for(let j=0;j<5;j++){
       const l=j/5,h=l+.2
       quad(a,at(l,0),at(l,w*Math.sin(pi*l)),at(h,w*Math.sin(pi*h)),at(h,0),i%3?0x46251c:0xc88049)
     }
   }
   // A torn shoulder exposes a pale split above a deep, tapered check.
   for(const side of [-1,1]){
     const point=(u:number,v:number,d=0):V3=>[side*width*u,length*v,depth*(.528+d)]
     const line=[[.321,-.29],[.22,-.232],[.231,-.206],[.128,-.14],[.147,-.114],[.078,-.032]]
     for(let i=1;i<line.length;i++){
       const [u,v]=line[i-1],[m,n]=line[i]
       const size=.034-i*.005
       for(const edge of [-1,1]){
         const p=point(u,v),q=point(m,n),r=point(m+size*edge,n),s=point(u+size*edge,v)
         if(edge*side===1)quad(a,s,r,q,p,0x321f1a)
         else quad(a,p,q,r,s,0xb7713c)
       }
     }
   }
   for(let i=first*3;i<a.pos.length;i+=3)for(const data of [a.pos,a.nor]){
     const u=data[i],v=data[i+1]
     data[i]=u*Math.cos(r)-v*Math.sin(r);data[i+1]=u*Math.sin(r)+v*Math.cos(r)
   }
   turn(first,x,y,z)
 }
 function arms(x:number,y:number,z:number,k:number){
   laurel(x,y-.23*k,z,.44*k)
   for(const s of [-1,1]){
     const point=(v:number,u:number):V3=>[x+(s*v+u)*k,y+(v-s*u)*k,z+.067+s*.012]
     // A long flat triangle would disappear into the pleats. Split both
     // bevels along the cutting edge to follow the cloth underneath.
     for(let i=0;i<12;i++){
       const v=-.108+i*.04,t=v+.04
       const width=(u:number)=>.027+.007*Math.sin(u*7)+.005*Math.cos(u*15)
       quad(a,point(v,-width(v)),point(v,0),point(t,0),point(t,-width(t)),0xffdb75)
       quad(a,point(v,0),point(v,width(v)),point(t,width(t)),point(t,0),0xd48a32)
     }
     tri(a,point(.372,-.04),point(.372,.04),point(.441,0),0xffdf89)
     rod(x-s*.233*k,y-.233*k,x-s*.093*k,y-.093*k,z+.04,.051*k,brass)
     rod(x-s*.23*k,y-.034*k,x-s*.04*k,y-.224*k,z+.081,.044*k,gold)
     disc(x-s*.246*k,y-.246*k,z+.065,.084*k,.072,gold)
   }
 }
 function crest(){
   b(0,5.897,-7.384,1.09,.71,.451,iron)
   const shape=[[-.84,.41],[-.39,.49],[0,.68],[.39,.49],[.84,.41],[.72,-.21],[.53,-.46],[0,-.81],[-.53,-.46],[-.72,-.21]]
   const edge=shape.map(([u,v]):V3=>[u,6.07+v,-7.19])
   for(let i=0;i<edge.length;i++){
     const u=edge[i],v=edge[(i+1)%edge.length]
     quad(a,u,v,[v[0],v[1],-7.404],[u[0],u[1],-7.404],iron)
     tri(a,[0,6.07,-7.404],[u[0],u[1],-7.404],[v[0],v[1],-7.404],0x643824)
   }
   for(const [j,c] of [ink,brass,0x391a21,0x781526].entries()){
     const k=1-j*.053
     const face=shape.map(([u,v]):V3=>[k*u,6.07+k*v,-7.19+j*.048])
     for(let i=0;i<face.length;i++)tri(a,[0,6.07,-7.14+j*.048],face[(i+1)%face.length],face[i],c)
   }
   arms(0,6.037,-6.932,1.28)
   for(const s of [-1,1])for(const [u,v] of [[.732,.326],[.591,-.242],[.294,.466]]){
     disc(u*s,6.07+v,-6.992,.068,.073,brass)
   }
 }
 function standard(s:number){
   const x=s*5.54
   b(x,4.65,-6.86,.105,2.16,.105,iron,pi/2,UNIT.cyl)
   for(const t of [-1,1]){
     disc(x+t*.99,4.65,-6.77,.155,.14,brass)
     b(x+t*.65,4.59,-6.85,.18,.26,.22,brass)
   }
   for(const t of [-1,1]){
     b(x+t*.59,4.69,-7.092,.106,.129,.654,iron)
     b(x+t*.59,4.69,-6.806,.156,.22,.125,brass)
     disc(x+t*.59,4.69,-6.724,.093,.072,ink)
   }
   const n=a.vertexCount
   const cols=[-.5,-.46,-.38,-.31,-.18,-.08,0,.09,.19,.27,.39,.46,.5]
   const rows=[0,.14,.43,.68,.84,.91,.96,1]
   const p=(i:number,j:number):V3=>{
     const u=cols[i],v=rows[j]
     const torn=v===1&&i%5===3?.145:0
     return [x+1.71*u+s*.073*v*v,4.625-v*(2.932-.96*Math.abs(u)*v)+torn,
       -6.85+(.034+.131*Math.abs(u))*Math.sin(21*u+.62*v)+.024*Math.cos(12*u+v)+.102*v]
   }
   for(let i=0;i<12;i++)for(let j=0;j<7;j++){
     const color=i===0||i===11||j===6?0xe8ac52:[0x641328,0x83172a,0x991c2e,0x65122a,0x530f21][(i+2)%5]
     quad(a,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),color)
   }
   a.paint(n,8,(u,v)=>[(u-x)/1.9,(v-3.1)/3.24])
   // Seat the metallic embroidery on the actual triangles, including the
   // valleys of the cloth. Keep a small relief for the overlapping blades.
   const embroidery=a.vertexCount
   arms(x,3.36,-6.552,1.44)
   for(let i=embroidery*3;i<a.pos.length;i+=3){
     const X=a.pos[i],Y=a.pos[i+1]
     for(let j=n*3;j<embroidery*3;j+=9){
       const U=a.pos[j],V=a.pos[j+1],dx=a.pos[j+3]-U,dy=a.pos[j+4]-V
       const ex=a.pos[j+6]-U,ey=a.pos[j+7]-V,det=dx*ey-dy*ex
       if(Math.abs(det)<1e-7)continue
       const u=((X-U)*ey-(Y-V)*ex)/det,v=(dx*(Y-V)-dy*(X-U))/det
       if(u<-.001||v<-.001||u+v>1.001)continue
       a.pos[i+2]=a.pos[j+2]*(1-u-v)+u*a.pos[j+5]+v*a.pos[j+8]+.073+.28*(a.pos[i+2]+6.552)
       break
     }
   }
   markStreet(a,n,'cloth',4.65,.044)
 }
 function tail(s:number){
   const n=a.vertexCount
   const p=(i:number,t:number):V3=>{
     const u=i/16
     return [s*(4.1+2.57*u),7.38+.123*Math.sin(7*u)-.224*u+t*(.76-.69*u),-8+.227*Math.sin(10*u)]
   }
   for(let j=0;j<16;j++)for(const t of [-.5,0]){
     const l=p(j,t),h=p(j+1,t),u=p(j+1,t+.5),v=p(j,t+.5)
     quad(a,l,h,u,v,t?0x8a1824:0xad2032);quad(a,v,u,h,l,0x791225)
   }
   a.paint(n,8,(u,v)=>[(s*u-5.37)/2.57,(v-7.29)/1.02])
   markStreet(a,n,'cloth',7.78,.216)
 }
 function bastion(s:number){
   const x=4.64*s
   stock(x,3.56,-8,1.05,4.94,1.08,0,31+s)
   stock(s*3.78,3.58,-7.93,.5,2.58,.62,s*.79,24+s)
   for(const t of [-1,1]){
     rod(x,2.91,x+t*.366,3.31,-7.457,.069,brass)
     rod(x,3.189,x+t*.366,3.59,-7.448,.043,brass)
   }
   disc(x,3.722,-7.409,.265,.138,iron)
   disc(x,3.722,-7.327,.149,.061,brass)
   for(const h of [1.59,4.72,5.59]){
     b(x,h,-8,1.22,.382,1.28,iron)
     for(const t of [-1,1]){
       b(x,h+t*.177,-8,1.24,.057,1.295,brass)
       disc(x+t*.389,h,-7.321,.189,.144,ink)
       disc(x+t*.389,h,-7.236,.126,.066,brass)
     }
   }
   for(let j=0;j<4;j++){
     const bed=.203+.392*j
     stone(x,bed,-8,1.421-.068*j,.399,1.506-.052*j,23*j+s)
     const u=3.94*s,v=.156+j*.29
     stone(u,v,-6.644,1.256-.067*j,.311,1.123,j+43*s)
     const front=-6.072
     for(let k=0;k<6;k++){
       const left=u+rand(j+31,k)*.69-.417,mid=v+.185*(rand(k,j+6)-.5)
       tri(a,[left,mid,front],[left+.105,mid+.012,front],[left+.021,mid+.041,front],k%2?0x988375:0x645455)
     }
     const y=v-.129
     quad(a,[u-.35,y,front],[u-.214,y+.086,front],[u-.193,y+.077,front],[u-.318,y,front],0x40353a)
     tri(a,[u-.219,y+.07,front],[u-.21,y+.083,front],[u-.257,y+.231,front],0x4c3d39)
     tri(a,[u-.203,y+.082,front],[u-.124,y+.146,front],[u-.187,y+.08,front],0x503c33)
   }
   stone(x,5.92,-8,1.453,.223,1.471,41+s)
   stone(x,6.31,-8,1.394,.646,1.41,61+s)
   for(let j=0;j<15;j++){
     const u=x+(rand(j,s)-.5)*1.38,v=rand(j+7,s)*1.167
     b(u,v,-7.287,.122,.11,.089,0x536329,j,UNIT.ico)
   }
   // Rear joinery is visible when leaving the range.
   for(const y of [1.59,4.72,5.59])for(const t of [-1,1]){
     disc(x+.39*t,y,-8.686,.191,.157,ink)
     disc(x+.39*t,y,-8.762,.131,.082,brass)
   }
   standard(s);tail(s)
 }
 return {stock,bastion,crest}
}

