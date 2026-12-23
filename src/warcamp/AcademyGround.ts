import {quad,tri,type V3} from '../render/creatures/Sculpt'
import {hash2} from '../core/math'
import {UNIT} from '../world/Geo'
import {Architecture,finish} from './IronwildArchitecture'
import type {lodgeArt} from './LodgeArt'
import {laneFloor} from './AcademyLayout'

const noise=(i:number,j:number)=>hash2(i,j,818)
const basinX=-.5,basinZ=-2.5
export function paving(){
 const cells:{x:number,z:number,w:number,h:number,seed:number}[]=[]
 let edge=1.38
 for(let i=0;edge> -12.34;i++){
   const h=.627+.4*noise(i,41),z=edge-h/2
   const half=2.57+.49*noise(i,14)+.21*Math.cos(z*.93)
   const count=i%3===0?5:4
   const boundaries=Array.from({length:count+1},(_,j)=>half*(2*j/count-1)+(j&&j<count?.54*(noise(i,j)-.5):0))
   for(let j=0;j<count;j++){
     const x=(boundaries[j]+boundaries[j+1])*.5,w=boundaries[j+1]-boundaries[j]
     if((j===0||j===count-1)&&noise(i,42+j)<.27)continue
     // Keep the wet hollow open. The narrow flat shelf is inside the
     // intersection of the water plane with the terrain triangles.
     if(Math.abs(x-basinX)<w*.5+.38&&Math.abs(z-basinZ)<h*.5+.23)continue
     cells.push({x,z,w:w-.027,h:h-.033,seed:19*i+j})
   }
   edge-=h
 }
 return cells
}
export function approachGround(a:Architecture,art:ReturnType<typeof lodgeArt>){
 const {b}=art
 // A painted seam bed, subdivided on the same diagonals as Terrain.
 // Never bridge the depression with a single planar decal.
 const bed=a.vertexCount
 for(let i=0;i<23;i++)for(let j=0;j<42;j++){
   const X=(i-12)/3.2-.5,Z=-12.5+j/3.2
   const half=3.07+.16*Math.cos(Z*1.73)+.19*Math.cos(Z*.62)
   if(Math.abs(X+.156)>half+noise(i,j)*.43)continue
   const point=(u:number,v:number):V3=>{
     const x=X+u/3.2,z=Z+v/3.2
     return [x,laneFloor(x,z)+.005,z]
   }
   const p=point(0,0),q=point(1,0),r=point(1,1),s=point(0,1)
   const damp=1-Math.min(1,Math.hypot(X+.5,Z+2.5)*.66)
   const value=(.79+noise(i,j)*.18)*(1-.38*damp)
   const tone=Math.abs(X)>2.54?0x966739:0x815539
   tri(a,p,s,q,tone,value);tri(a,q,s,r,tone,value)
 }
 a.paint(bed,3,(x,_,z)=>[x/8,z/14+.39])
 const cells=paving()
 for(const {x,z,w,h,seed} of cells){
   const n=a.vertexCount
   const crown=.035+.014*noise(seed,44)
   const face=[[-.5,-.32],[-.394,-.5],[.382,-.5],[.493,-.37],[.5,.302],[.38,.5],[-.321,.5],[-.5,.31]]
   const ring=(scale:number,y:number)=>face.map(([u,t],i):V3=>{
     const X=x+w*(u*scale+.034*(noise(seed,i)-.5)),Z=z+h*(t*scale+.022*(noise(i,seed)-.5))
     return [X,laneFloor(X,Z)+y+.009*(noise(seed,i+22)-.5),Z]
   })
   const top=ring(.89,crown),lip=ring(.966,crown-.023),foot=ring(.966,-.049)
   const tone=[0x986744,0x845339,0x896055,0x97694f,0x6c4943,0xb07a4b,0xa47860][seed%7]
   const centre:V3=[x,laneFloor(x,z)+crown+.009,z]
   for(let i=0;i<8;i++){
     const j=(i+1)%8
     tri(a,centre,top[j],top[i],tone,.91+.105*noise(seed,i))
     quad(a,top[i],top[j],lip[j],lip[i],i<4?0xd1a776:0x765349)
     quad(a,lip[i],lip[j],foot[j],foot[i],0x563d35)
   }
   a.paint(n,3,(u,_,v)=>[(u-x)/w*(seed%2?1:-1),(v-z)/h])
   // Dry-brush accents and fissures lie on the triangle being marked.
   for(let j=0;j<6;j++){
     const i=(seed+j*3)%8,p=top[i],q=top[(i+1)%8]
     const point=(s:number,t:number):V3=>[0,1,2].map(k=>
       centre[k]*(1-s)+s*(p[k]*(1-t)+q[k]*t)+(k===1?.002:0)) as V3
     const v=.39+noise(seed,j)*.48
     tri(a,point(v,.12),point(v,.94),point(v+.046,.75),j%2?0x80584c:0xce9e6e)
     if(!j&&seed%3===1){
       tri(a,point(.39,.49),point(.98,.47),point(.99,.56),0x513c39)
       tri(a,point(.71,.5),point(.74,.52),point(.54,.86),0x513c39)
     }
   }
 }
 // Reflect the sky in the lowest rut. Seat each wet mud lip on its
 // own heightfield sample, and close the water edge against that lip.
 const rim:V3[]=[],mud:V3[]=[],outer:V3[]=[]
 for(let i=0;i<27;i++){
   const t=2*Math.PI*i/27,r=.86+.14*noise(i,90)
   const dx=.611*r*Math.cos(t),dz=.346*r*Math.sin(t)
   rim.push([basinX+dx,-.116,basinZ+dz])
   const u=basinX+dx*1.12,v=basinZ+dz*1.12
   mud.push([u,Math.max(-.113,laneFloor(u,v)+.008),v])
   const x=basinX+dx*1.28,z=basinZ+dz*1.28
   outer.push([x,laneFloor(x,z)+.007,z])
 }
 for(let i=0;i<rim.length;i++){
   const k=(i+1)%rim.length,p=rim[i],q=rim[k]
   tri(a,[basinX,-.116,basinZ],q,p,i<12?0x465673:0x7093b7)
   quad(a,p,q,mud[k],mud[i],0x593c33)
   quad(a,mud[i],mud[k],outer[k],outer[i],0x735341)
 }
 for(let j=0;j<8;j++){
   const x=basinX-.24+noise(j,9)*.27,z=basinZ-.142+.035*j
   const w=.09+.22*noise(j,65)
   tri(a,[x,-.114,z],[x+w*.38,-.114,z+.016],[x+w,-.114,z],j%2?0xe7dac3:0x9daecd)
 }
 // Keep planting outside all cut stones and clear of the ready tables.
 for(let i=0;i<382;i++){
   const s=i%2?1:-1,z=.8-noise(i,31)*20.6
   const x=s*(z> -10?2.68+noise(i,7)*2.53:5.51+noise(i,8)*1.22)
   if(z< -5.83&&z> -9.15&&Math.abs(x)>3.11)continue
   if(z< -10&&(s<0||Math.abs(z+15)<2.08||Math.abs(z+13)<.73))continue
   if(cells.some(c=>Math.abs(c.x-x)<c.w*.5+.23&&Math.abs(c.z-z)<c.h*.5+.14))continue
   const k=.49+noise(i,6)*.73
   const f=laneFloor(x,z)
   b(x,f+.008,z,k*.796,.079,.513,0x919046,0,UNIT.ico,0,finish.leaf)
   for(let j=0;j<7;j++){
     const u=x+(noise(i,j)-.5)*.412,v=z+(noise(i,j+21)-.5)*.234
     const dx=(noise(i,j+49)-.5)*.44,h=k*(.091+noise(i,j+16)*.207)
     const tip:V3=[u+dx,f+h,v-.103],base:V3=[u,f+.029,v]
     const edge:V3=[u-.041,f,v],right:V3=[u+.048,f,v]
     tri(a,edge,base,tip,0x65902a)
     tri(a,base,right,tip,j%2?0xafb73a:0x879632)

     if(i%6===0&&j%2===0){
       b(u+dx,f+h,v-.103,.079,.123,.079,j===2?0xdabaff:0x764abb,j,UNIT.ico)
       b(u+dx,f+h+.055,v-.103,.064,.071,.071,0xd1b1fe,-j,UNIT.ico)
     }
   }
 }
 for(let i=0;i<126;i++){
   const x=(noise(i,1)-.5)*11,z=-12.84-noise(i,21)*18
   if(x< -4.25&&z< -20&&z> -25)continue
   if(Math.abs(Math.abs(x)-2)<.41||Math.abs(z+20.71)<.34||Math.abs(z+30)<.39)continue
   b(x,-.004,z,.35+noise(i,4)*1.81,.033,.27+noise(i,3)*.73,[0xb78a5e,0xbc9165,0x926944,0xd1aa75][i%4],0,UNIT.ico,0,finish.stone)
 }
}
