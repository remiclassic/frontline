import {Vector3 as V,CatmullRomCurve3} from 'three/webgpu'
import {hash2,TAU} from '../core/math'
import {PaintedMesh} from './Crownpine'
import {oakCrown,type OakStudy} from './OakCrown'
import type {OakDesign} from './BotanicalProfiles'
import {habits,traits} from './BotanicalProfiles'
import {finishOak,skyline} from './IronwoodOak'
import {assembleOak,type Shoot} from './OakAssembly'
import {oakSpray,oakVertex} from './OakSpray'
import type {Growth} from './CrownGrowth'

const {sin,cos,max,min}=Math
const v=(x:number,y:number,z:number)=>new V(x,y,z)
const polar=(a:number,r:number,h:number)=>v(r*cos(a),h,r*sin(a))
export type OakPlan='woodland'|'forest'|'ornamental'
// Each scaffold starts inside a leader station and travels through a
// shoulder and two changes of direction before reaching the shoot.
const forks=[
 [3,-1.56,3.77,.56,-3.94,4.45,.81,1.47],
 [4,1.81,4.5,-.47,3.67,5.87,-.84,1.62],
 [4,-.24,4.81,-1.97,-1.26,5.78,-3.14,1.84],
 [5,-1.95,5.34,.13,-3.17,6.43,-.24,1.81],
 [5,1.45,5.06,1.78,3.23,4.94,2.05,1.16],
 [6,1.42,6.15,-1.64,1.78,7.15,-2.59,1.87],
 [6,-1.21,6.32,1.97,-1.86,6.48,2.76,1.58],
 [7,1.84,6.89,.43,2.5,7.79,1.04,1.73],
 [7,-.91,7.21,-.7,-1.44,7.91,-.55,1.8],
 [8,.98,8.27,-.71,.37,8.87,-.57,1.61],
]
// A camera-oriented relief follows the silhouette with three depth ridges.
// UVs use the same projection as the distant single-plane bake.
function forestOak(habit:Growth,autumn:boolean,seven=false){
 const mesh=new PaintedMesh(),h=9.8*traits[habit][0],slot=habits.indexOf(habit)*2
 let prev:number[]=[]
 for(const [y,left,right,depth] of [[-.015,-.34,.34,0],[.25,-.29,.32,.04],[.36,-.75,.75,.1],[.61,-.84,.84,.19],[.82,-.71,.69,.12],[1.02,-.39,.38,0]]){
  const row=[left,-.19,.16,right].map((x,i)=>mesh.vertex([x*h,y*h,h*depth*(seven?.38:1)*[0,.65,1,-.12][i]],0xffffff,1,
   (slot%4+(autumn?4:0)+.5+x/2.04)/8,1-(Math.floor(slot/4)+.5-(y-.5)/2.04)/4))
  if(prev.length)mesh.join(prev,row,false)
  prev=row
 }
 const g=mesh.build()
 g.userData.oakPortrait=true
 return g
}
export function oakMaster(lod:number,seed=66,autumn=false,habit:Growth='mature',
 plan:OakPlan=habit==='slender'||habit==='windswept'?'forest':habit==='dense'||habit==='broad'?'ornamental':'woodland',design?:OakDesign,study:OakStudy={}){
 const seven=design==='7',finish=seven&&!study.volume
 const six=seven||design==='6',refine=six&&!study.composition&&!study.shading
 if(six&&lod===2&&!study.crossed)return forestOak(habit,autumn,seven)
 if(lod>=2){
  const g=skyline(habit,autumn)
  if(design&&!study.crossed){
   g.setIndex(Array.from(g.index!.array.slice(0,g.index!.count/2)))
   g.userData.oakPortrait=true
  }
  return g
 }
 const five=six?'5C':design==='5A'||design==='5B'||design==='5C'?design:undefined
 const shoots:Shoot[]=[]
 const mesh=new PaintedMesh(),rand=(i:number)=>hash2(i,seed,1043)
 const [height,width,,lean,fork,twist]=traits[habit]
 const young=habit==='young',old=habit==='elder'||habit==='hero'
 const girth=young?.57:old?1.18:habit==='slender'?.72:1
 const tall=plan==='forest',wide=plan==='ornamental'
 const roots=design?young?4:old?6:5:young?5:old?8:6
 const rootAngle=(j:number)=>j*TAU/roots+.38*(rand(j+60)-.5)
 const reach=(j:number)=>girth*(design?1.35+1.04*rand(j+31):.91+.82*rand(j+31))
 function wood(path:V[],radii:number[],sides:number,kind='branch'){
  const bole=kind==='bole',root=kind==='root'
  const spline=new CatmullRomCurve3(path)
  const steps=six&&lod?(bole?12:root?3:path.length-1):(path.length-1)*(bole?[4,3,2][lod]:!lod&&sides>=6?six?2:design&&kind==='branch'?3:2:1)
  let side=v(0,0,1),last:number[]=[]
  for(let i=0;i<=steps;i++){
   const t=i/steps,axis=spline.getTangent(t),p=spline.getPoint(t)
   if(Math.abs(axis.dot(side))>.98)side=v(1,0,0)
   const across=axis.clone().cross(side).normalize()
   side=across.clone().cross(axis).normalize()
   const f=t*(path.length-1),j=min(path.length-2,Math.floor(f))
   const size=radii[j]+(radii[j+1]-radii[j])*(f-j)
   const row:number[]=[]
   for(let k=0;k<=sides;k++){
    const a=k*TAU/sides+t*1.68,groove=cos(6*a-8*t+.75*sin(a*3+t*9))
    const ridge=.72*groove+.37*sin(3*a+t*7)+.28*sin(9*a-t*11)
    const swell=five?.04*sin(a*2+4*t)*sin(13*t)+.062*cos(7*a+6*t)*Math.exp(-((t-.32)**2)*94):0
    const scar=finish?.048*sin(9*a+4*t)*Math.exp(-((t-.24)**2)*85):0
    const r=size*(1+scar+swell+(refine?.104+.031*sin(14*t+a):.119)*ridge+.047*sin(2*a+4*t))
    const q=p.clone().addScaledVector(side,r*cos(a)).addScaledVector(across,r*sin(a))
    if(bole&&p.y<2.05){
     const u=min(1,(2.05-p.y)/2.35),b=Math.PI/2-a
     let d=0,bend=0
     for(let m=0;m<roots;m++){
      const delta=b-rootAngle(m)
      const influence=Math.exp((cos(delta)-1)*(11+17*u+8*rand(m)))
      d+=influence*reach(m);bend+=influence*(rand(103+m)-.5)
     }
     const angle=b+(design?.8:.52)*u*bend+.15*sin(4*u)
     q.lerp(p.clone().add(polar(angle,r+d*(refine?.64:design?.49:1)*u**2.16,.09*u*d)),min(1,4*u))
    }
    const shade=(.84+.38*ridge+.13*sin(a-1.9))*max(.36,min(1,.52+q.y*.64))
    row.push(oakVertex(mesh,q,root?15:14,k/sides,root?t:1-t,finish&&q.y<.28+.17*cos(a*3)&&cos(a*5+t*3)>.19?0x829043:refine&&sin(a*2+5*t)+cos(11*t)>.81?0xb47a53:five?0xc48b63:0xb98465,shade*.79))
   }
   if(i)mesh.join(last,row,false)
   last=row
  }
  mesh.cap(last.slice(0,-1))
 }
 const trunk=[v(0,-.32,0),v(-.29,.57,.06),v(.08,1.7,.2),v(.69,2.93,-.04),v(.28,3.91,-.27),v(-.38,4.82,.12),v(-.46,5.88,.22),v(.27,6.75,.08),v(.42,7.59,-.32),v(.3,8.69,-.52)]
 trunk.forEach((p,i)=>{p.x*=twist;p.y+=tall?max(0,i-1)*.18:wide?-.08*i:0})
 wood(trunk,(design?[1.39,1.135,.86,.92,.76,.65,.5,.42,.3,.08]:[1.21,1,.76,.85,.69,.64,.5,.42,.3,.08]).map(r=>r*girth),(six?[23,9]:design?[28,14]:[36,22,12])[lod],'bole')
 if(lod<2)for(let j=0;j<roots;j++){
  const a=rootAngle(j),length=reach(j)*(finish&&j%2===0?1.18:1),bend=(rand(103+j)-.5)*.52
  const pt=(t:number,h:number,delta=0)=>polar(a+bend*t+(finish?.24:refine?.19:.12)*sin(t*4)+delta,girth*.51+length*t,h)
  if(design){
   const heel=pt(.22,.62),split=pt(.64,.16,five?.085*sin(j*4):0),toe=pt(.98,-.039,five?.19*cos(j):.06)
   wood([trunk[2].clone().lerp(trunk[1],.38),heel,pt(.47,.32),split,toe,pt(1.09,-.27)],
    [.36,.48,.32,.211,.118,.043].map(r=>r*girth*(.88+.22*rand(j+42))),lod?5:8,'root')
   if(!lod&&j%2===0)wood([split,pt(.81,.075,-.13),pt(.94,-.18,-.22)],[.15,.09,.026],5,'root')
   continue
  }
  const foot=pt(.7,.11),calf=pt(.39,.33)
  wood([trunk[1],calf,foot,pt(1.02,.016),pt(1.27,-.24)],[.41,.34,.217,.123,.036].map(x=>x*girth),lod?4:7,'root')
  if(!lod&&j%2===0)wood([foot,pt(.96,.07,.18),pt(1.23,-.19,.31)],[.16,.117,.042],5,'root')
 }
 if(!lod){
  // Raised lip around a healed wound in the low fork.
  const p=v(.19*twist,2.18,.19+(design?.868:.79)*girth)
  let last:number[]=[]
  for(const [size,z] of [[1.24,-.25],[.83,.077],[.55,.041],[.33,-.049]]){
   const ring=Array.from({length:13},(_,j)=>{
    const a=j*TAU/12,x=.21*size*cos(a),y=.34*size*sin(a)
    return oakVertex(mesh,p.clone().add(v(x+y*.43,y,z)),14,.29+x*.26,.29+y*.22,0xc48d67,size<.62?.19:.87)
   })
   if(last.length)mesh.join(last,ring,false)
   last=ring
  }
  mesh.cap(last.slice(0,-1))
 }
 const stem=mesh.index.length
 const buds:{p:V,r:number,a:number,id:number}[]=[]
 forks.forEach(([station,x,y,z,tx,ty,tz,r],i)=>{
  if(young&&[0,2,6].includes(i)||tall&&[0,4].includes(i))return
  const lift=tall?1.04+.26*sin(i):wide?-.5:0
  const rise=lift+fork*(9-i)+(rand(i+23)-.5)*.55
  const base=trunk[station],sweep=habit==='windswept'?.26*ty:0
  const tip=v(tx*(tall?.74:wide?1.18:1.055)+sweep,ty+rise,tz+(rand(i+13)-.5)*.46)
  const elbow=v(x+sweep*.5,y+rise*.62,z)
  if(tall&&i===7)tip.add(v(1.09,.91,-.37))
  if(wide&&i===6)tip.add(v(.86,-.52,.43))
  if(design){
   if(i===4)tip.add(v(-.38,.31,.27))
   if(i===0)tip.add(v(design==='B'?-.34:-.11,.05,.08))
   if(i===1)tip.x+=design==='B'?.47:.28
   if(i===2)tip.z-=.39
   if(i===6)tip.z+=.21
   if(i===8)tip.x-=.18
   if(i===7)tip.x-=.34
   if(i===9){tip.y-=design==='B'?.5:.38;tip.x+=design==='B'?.35:0}
   if(i===6)tip.add(v(.28,.37,-.27))
  }
  if(five){
   tip.x*=.95
   tip.y+=i===0?.46:i===4?.19:i===7?-.27:i===9?-.14:0
   if(i===6)tip.x+=.48
   if(i===9)tip.y-=.46
   if(i===7)tip.y+=.27
   if(i===1)tip.z+=.57
  }
  if(six){
   // Low west, east reach, rear saddle, west shoulder, pendulous east,
   // rear leader, foreground shoulder, high east, high west, summit.
   const [dx,dy,dz]=[[-.15,-.96,.42],[.14,-.27,-.28],[-.21,-.52,-.4],[-.24,.26,-.65],[.18,-1.06,.18],[.15,.12,-.32],[-.59,-.32,.44],[.28,.11,.18],[-.28,.23,-.24],[-.42,1.47,.57]][i]
   tip.add(v(dx,dy,dz))
   elbow.add(v(dx*.63,dy*.84,dz*.76))
  }
  if(seven){
   // Lift the pendants into the lateral arms and pull the high forks inward.
   tip.add(v([.18,-.22,.1,.34,-.26,-.19,.28,-.31,.27,-.02][i],[.59,.14,.34,-.04,.53,-.12,.09,-.23,-.08,.06][i],.19*sin(i*4)))
  }
  const shoulder=base.clone().lerp(elbow,.37).add(v(0,.42,i%2?.36:-.28))
  const crook=elbow.clone().lerp(tip,.47).add(v(.07,i===0?-.57:-.24,i%2?-.25:.32))
  const collar=base.clone().lerp(trunk[station-1],.56)
  const d=girth*(.455-.023*i)
  if(design){
   const lip=base.clone().lerp(shoulder,.7)
   const root=collar.clone().lerp(base,.13)
   lip.y+=.12
   if(i===0){elbow.y+=.13;crook.y-=.06}
   if(i===1)shoulder.z+=.19
   const path=lod?[root,shoulder,elbow,crook,tip]:[root,lip,shoulder.clone().lerp(elbow,.29),elbow,crook,tip]
   wood(path,(lod?[1.38,1.12,.71,.38,.11]:[1.34,1.31,.93,.68,.42,.065]).map(f=>d*f),lod?5:8)
  }else wood([collar,base,shoulder,elbow,crook,tip],
   [1.11,1.43,.94,.65,.46,.1].map(f=>d*f),[9,6][lod])
  const a=Math.atan2(tip.z-elbow.z,tip.x-elbow.x)
  const side=a+(i%2?-1:1)*(1.24+.57*rand(40+i))
  const off=elbow.clone().add(polar(side,1.1,1.04+.63*rand(89+i)))
  if(six)off.lerp(tip,.46).add(v(.12*sin(i),[-.27,.42,-.27,.52,-.78,.74,.08,.33,.59,.76][i],.26*cos(i)))
  if(seven)off.add(v(.24*cos(i*3),[.49,-.26,.31,.34,.4,-.38,.36,-.48,.21,-.57][i],.32*sin(i*5)))
  const bridge=elbow.clone().lerp(off,.46).add(v(.12,.16,-.17))
  if(five||!design||study.allShoots||[0,2,5,7].includes(i)||design!=='C'&&[1,6].includes(i))wood([elbow,bridge,off],[d*(finish?.97:refine?.89:.74),d*.4,.036],lod?4:6)
  if(five||!lod&&(!design||study.allShoots||design==='B'&&i%3===0)){
   const twig=crook.clone().lerp(tip,.77).add(polar(side,.54,.46))
   wood([crook,crook.clone().lerp(twig,.58).add(v(.08,.18,0)),twig],[d*.49,.071,.02],4)
   if(five)shoots.push({origin:twig,heading:a+(i%2?1:-1)*.85,id:20+i,size:.93})
  }
  if(five){
   const reach=(wide?1.13:tall?.89:1)*r/1.17
   shoots.push({origin:tip,heading:a,id:i,size:reach},{origin:off,heading:side,id:i+10,size:reach*.86},
    {origin:crook,heading:a+(i%2?1.74:-1.83),id:30+i,size:reach})
  }
  buds.push({p:tip,r,a,id:i})
  buds.push({p:off,r:r*.76,a:side,id:i+10})
 })
 const skeleton=mesh.index.length
 if(five){
  assembleOak(mesh,shoots,five,lod,seed,autumn,study.noCore,six,study,seven)
  return finishOak(mesh,stem,skeleton,skeleton,width,height,lean)
 }
 if(design){
  oakCrown(mesh,buds,design,lod,seed,autumn,study)
  return finishOak(mesh,stem,skeleton,skeleton,width,height,lean)
 }
 // Shoulder, leading edge, inner bridge and understorey form each crown.
 // Satellite shoots inherit their source limb's azimuth, never a tier.
 for(const {p,r,a,id} of buds){
  const primary=id<10,scale=r*(wide?1.13:tall?.93:1)*(habit==='dense'?1.06:plan==='woodland'?1.072:1)
  const sites=primary?
   [[0,.07,.29,.92],[-1.17,.58,.02,.715],[1.38,.53,.105,.69],[.14,.64,-.09,.68],[-2.51,.46,.28,.69],[.73,.26,-.085,.93]]:
   [[0,.04,.15,.94],[1.47,.43,-.09,.73],[-.92,.45,.035,.74]]
  const n=lod===1?primary?4:2:sites.length
  for(let k=0;k<n;k++){
   const [offset,d,h,size]=sites[k],key=id*8+k
   const bearing=a+offset+.36*(rand(266+key)-.5)
   const center=p.clone().add(polar(bearing,d*scale,scale*(h+.18*(rand(303+key)-.5))))
   if(k===0)center.y-=.14*scale
   const radius=scale*(lod===1?size*1.09:size)
   const sun=(.71+.37*rand(711+id))*(k===0?1.14:k===5?.54:k===3?.81:1.02)
   oakSpray(mesh,'shell',center,radius,bearing+.23*(rand(key+112)-.5),key,sun,autumn,lod)
  }
 }
 return finishOak(mesh,stem,skeleton,skeleton,width,height,lean)
}
