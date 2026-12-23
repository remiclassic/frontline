import {livingEnabled} from '../living/Traits'
import {academyWash} from './AcademyFinish'
import {integrated} from './WorldStandard'
import {turned} from './Heroic'
import {quad,type V3} from '../render/creatures/Sculpt'
import {markStreet} from '../render/StreetDetail'
import {UNIT} from '../world/Geo'
import {MAT_STONE,MAT_WOOD} from '../world/Colliders'
import {Architecture,finish} from './IronwildArchitecture'
import {lodgeArt} from './LodgeArt'
import {ironwildPalette} from './IronwildKit'
import {pennon} from './IronwildCloth'
import {ceremony} from './IronwildCeremony'
import {artisanKit} from './IronwildArtisan'
import {furnishings} from './IronwildProps'
import type {Workshop,Inscribe} from './Settlement'

export {academyPreview} from './AcademyLayout'
import {approachGround} from './AcademyGround'
import {laneFloor} from './AcademyLayout'
import {gateCarving} from './AcademyCarving'
import {towers,towerZ} from './AcademyLayout'

const {iron,ink,steel,gold,brass,heart,hot,lit}=ironwildPalette
const oak=0x975837,wine=0x992128,pi=Math.PI,sides=[-1,1]
export function academy(w:Workshop,sign:Inscribe){
 // The sign and masonry sit on the undisturbed gate shoulders. Sampling
 // the centre of the worn path here would lower the whole compound twice.
 const f={...w.frame(-42,-7,0),y0:4}
 w.paths.push([-52,-20,4.5,12.5])
 // Local X relative to the firing line, Z in camp coordinates.
 function solid(x:number,z:number,l:number,d:number,h:number,y=0,material=MAT_WOOD){
   w.col.addBox(x-42,z,l/2,d/2,0,f.y0+y,f.y0+y+h,material)
 }
 const a=new Architecture(true),art=lodgeArt(a),{kit,b,turn,tier,lamp}=art
 const carving=gateCarving(a,art)
 const {stone,rod,disc,strap}=kit,{laurel}=ceremony(a,kit)
 const {garden,barrel}=artisanKit(a,kit),{crate}=furnishings(a,kit)
 const cut=(x:number,y:number,z:number,l:number,h:number,d:number,c=oak,r=0)=>b(x,y,z,l,h,d,c,r)
 function blade(x:number,y:number,z:number,r:number,k:number){
   const n=a.vertexCount
   b(0,.25*k,0,.103*k,.77*k,.079*k,steel)
   b(0,.69*k,0,.145*k,.19*k,.106*k,steel,0,UNIT.cone4)
   cut(0,-.27*k,0,.074*k,.32*k,.078*k,heart)
   cut(0,-.117*k,0,.41*k,.065*k,.11*k,gold)
   disc(0,-.43*k,0,.125*k,.092*k,brass)
   for(let i=n*3;i<a.pos.length;i+=3)for(const data of [a.pos,a.nor]){
     const u=data[i],v=data[i+1]
     data[i]=u*Math.cos(r)-v*Math.sin(r);data[i+1]=u*Math.sin(r)+v*Math.cos(r)
   }
   turn(n,x,y,z)
 }
 function shield(x:number,y:number,z:number,k:number){
   for(const [i,c] of [ink,gold,wine].entries()){
     const d=(1-i*.092)*k
     disc(x,y,z+i*.061,d,.15,c)
     cut(x,y-.22*d,z+i*.061,.66*d,.66*d,.134,c,.785)
   }
   laurel(x,y-.22*k,z+.216,k*.37)
   for(const s of sides)blade(x,y-.02*k,z+.25,s*.78,k*.55)
 }
 function tower(x:number,z:number){
   solid(x,z,3.56,3.52,.36,4.56)
   for(const s of sides){
     if(x*s>0)solid(x+s*1.48,z,.17,3.06,.92,4.92)
     solid(x,z+s*1.48,3.18,.17,.92,4.92)
     cut(x+s*.42,2.54,z+1.78,.13,5.08,.15)
     for(const t of sides)solid(x+s*1.22,z+t*1.22,.31,.31,7.89)
   }
   for(let i=0;i<16;i++)cut(x,.23+i*.303,z+1.79,.92,.095,.126,brass)
   solid(x,z+1.78,.94,.15,5.0)
   solid(x,z,3.6,3.98,.25,7.5)
   for(const s of sides)for(const t of sides){
     cut(x+s*1.22,3.91,z+t*1.22,.31,7.89,.31,heart)
     strap(x+s*1.22,4.54,z+t*1.22,.34,.33,.34)
     rod(x+s*1.2,3.30,x+s*.19,4.75,z+t*1.22,.25,oak)
   }
   cut(x,4.74,z,3.56,.36,3.52)
   for(const s of sides){
     cut(x,5.76,z+s*1.48,3.34,.18,.2)
     if(x*s>0)cut(x+s*1.48,5.76,z,.2,.18,3.1)
     cut(x+s*.93,8.06,z,2.21,.19,4.07,wine,-s*.42)
     cut(x+s*.93,8.06,z+2.05,2.54,.157,.135,brass,-s*.42)
     cut(x+s*1.91,7.56,z,.19,.28,4.22,heart)
   }
   cut(x,8.54,z,.23,.24,4.28)
   cut(x,9.12,z,.09,1.4,.09,iron)
   cut(x+.58,9.58,z,1.2,.41,.06,wine,.09)
   pennon(a,kit,x,5.86,z-1.36,1.42)
 }
 // Fold each suspended length between its two brass pins.
 function swag(x:number,end:number,y:number,drop:number){
   const n=a.vertexCount
   const p=(u:number,v:number):V3=>{
     const sag=Math.sin(pi*u)
     return [x+(end-x)*u,y-sag*(drop+.22*v)-.083*v,-7.32+.084*sag+.061*Math.sin(5*v)]
   }
   for(let j=0;j<14;j++)for(let k=0;k<5;k++){
     const u=j/14,v=k*.2,t=(j+1)/14
     quad(a,p(u,v),p(u,v+.2),p(t,v+.2),p(t,v),[0x591221,0x861829,0xa42634,0x781128,0xaf7635][k])
   }
   markStreet(a,n,'cloth',y,.038)
 }
 swag(-1.61,1.61,4.32,.38)
 for(const s of sides){
   swag(s<0?-4:1.61,s<0?-1.61:4,4.45,.49)
   disc(1.61*s,4.234,-7.14,.22,.19,brass)
 }
 // Lintel, crest, paired stone bastions.
 solid(0,-8,13,.8,1,4.34)
 carving.stock(0,4.8,-8, .81,13.42,.867,-pi/2,73)
 cut(0,5.14,-8,13.2,.19,.87)
 // Recessed planks and forged end plates tie the sign to the rear sill.
 for(const s of sides){
   const u=s*3.78
   cut(u,4.833,-7.472,.548,.61,.164,iron)
   for(const t of [-1,1]){
     disc(u+t*.158,4.81,-7.35,.127,.119,brass)
     disc(u+t*.158,4.81,-7.278,.071,.057,ink)
   }
   cut(s*3.04,4.86,-8.49,.195,.948,.183,iron)
   for(const h of [4.589,5.08])disc(s*3.04,h,-8.602,.125,.09,gold)
 }
 for(const h of [4.637,4.939])cut(0,h,-8.451,5.88,.262,.147,heart)
 
 for(const s of sides){
   const x=s*4.64
   solid(x,-8,1.52,1.6,6)
   solid(s*5.97,-8,1.13,1.3,5.8)
   solid(s*3.94,-6.644,1.236,1.105,2.43)
   for(let i=0;i<9;i++)stone(s*5.97,.32+i*.66,-8,1.31,.67,1.49,i+10*s)
   carving.bastion(s)
   cut(s*4.11,6.36,-8,.106,2.58,.11,iron)
   b(s*4.11,7.78,-8,.215,.41,.215,gold,0,UNIT.cone)
   for(let j=0;j<6;j++){
     b(s*3.42,4.412-j*.092,-7.38,j%2?.056:.111,.149,.068,iron,0,UNIT.ico)
   }
   lamp(s*3.42,3.41,-7.38,1.36)
   for(const t of [-1,1]){
     cut(s*3.42+t*.237,3.41,-7.106,.048,.621,.063,iron)
     cut(s*3.42,3.41+t*.307,-7.11,.611,.071,.103,iron)
   }
   for(const t of [-1,1])rod(s*3.42,4.09,s*3.42+t*.292,3.83,-7.35,.047,iron)
   // Each iron bowl seats on its own coping stone. Taper the cradle
   // below the rim so it clears the uprights on both sides.
   const bowlX=3.94*s,bowlZ=-6.644
   turned(a,'y',bowlX,1.181,bowlZ,[[0,.402],[.071,.414],[.119,.351],[.186,.237],[.324,.197],[.392,.355],[.481,.402],[.711,.588],[.762,.59]],10,0x382d32)
   for(const [y,k] of [[1.31,.363],[1.516,.304],[1.905,.609]])
     turned(a,'y',bowlX,y,bowlZ,[[-.028,k],[.038,k],[.055,k*.955]],10,brass)
   for(let j=0;j<10;j++){
     const t=(j+.5)*pi/5,u=Math.sin(t),v=Math.cos(t)
     b(bowlX+u*.51,1.824,bowlZ+v*.51,.094,.32,.107,iron,-u*.44,UNIT.box,v*.44)
     b(bowlX+u*.577,1.915,bowlZ+v*.577,.099,.1,.102,gold,0,UNIT.ico)
     const h=.335+.207*Math.cos(j*1.92)
     b(bowlX+u*.281,1.986+h*.28,bowlZ+v*.281,.255,h,.249,hot,-u*.32,UNIT.ico)
     b(bowlX+u*.246,1.974+h*.267,bowlZ+v*.246,.178,h*.89,.193,lit,-u*.39,UNIT.cone)
   }
   b(bowlX,2.197,bowlZ,.402,.829,.381,lit,.153,UNIT.ico)
   w.world.pendants.push({x:-42+bowlX,y:f.y0+2.212,z:bowlZ,fire:true})
   rod(0,5.89,s*3.31,5.14,-7.44,.29,heart)
   rod(0,6.02,s*3.31,5.29,-7.42,.077,gold)
 }
 // Splayed end shoes and a stepped cap break up the long front rim.
 for(const s of sides){
   const n=a.vertexCount
   for(let j=0;j<6;j++){
     const x=.46+j*.477
     const y=5.798-j*.11
     cut(s*x,y,-7.49,.509,.35,.247,j%2?0x583425:0x663325)
   }
   a.paint(n,0,(x,y)=>[s*x/3.6-.5,y-5.52])
   cut(s*3.436,4.806,-7.28,.327,1.415,.249,iron,-s*.14)
   for(const k of [-1,1]){
     cut(s*(3.385+.071*k),4.79+k*.571,-7.032,.281,.215,.131,brass,-s*.127)
     disc(s*(3.385+.071*k),4.79+k*.571,-6.94,.112,.108,ink)
   }
 }
 cut(0,4.79,-7.43,6.86,1.27,.39,heart)
 for(const s of sides){

   for(let j=0;j<4;j++)stone(s*5.72,.177+j*.358,-6.823,1.58-.058*j,.363,.814,j*23+s)
   solid(s*5.72,-6.823,1.55,.815,1.442,0,MAT_STONE)
 }
 for(const s of sides){
   cut(0,4.79+s*.583,-7.19,6.97,.112,.14,brass)
   cut(s*3.36,4.79,-7.15,.22,1.35,.2,brass,-s*.15)

 }
 sign(f,'Training Grounds',0,4.79,-.249,6.1,'foundry')
 carving.crest()
 // Rear curtain with a raised central standard.
 if(!integrated())for(let j=0;j<33;j++){
   const x=(j-16)*.49,h=4.2+1.88*Math.exp(-x*x/13)+.14*Math.cos(j*3)
   cut(x,h*.5,-33.7,.51,h,.43,j%2?heart:oak)
   b(x,h+.26,-33.7,.67,.59,.59,oak,0,UNIT.cone4)
 }
 if(!integrated())for(const y of [1,3.83])cut(0,y,-33.38,16.5,.28,.28,heart)
 for(const s of sides){
   cut(s*2.23,3.31,-33.2,.43,6.77,.44)
   strap(s*2.23,6.3,-33.2,.49,.34,.46)
   tower(towers[s>0?1:0]+42,towerZ)
 }
 // Raised rear gallery. The slalom and the longest lesson run underneath.
 for(let j=0;j<24;j++)cut((j-11.5)*.431,4.8,towerZ,.424,.24,1.79,j%3?oak:heart)
 solid(0,towerZ,10.34,1.79,.24,4.68)
 for(const s of sides){
   cut(0,4.677,towerZ+s*.72,10.49,.199,.202,heart)
   cut(0,5.725,towerZ+s*.832,10.51,.136,.124,oak)
   solid(0,towerZ+s*.832,10.49,.132,.89,4.92)
   for(let i=-3;i<=3;i++){
     cut(i*1.56,5.241,towerZ+s*.832,.144,1.24,.148,heart)
     cut(i*1.56,5.827,towerZ+s*.832,.185,.092,.19,brass)
   }
   pennon(a,kit,s*3.55,5.71,towerZ+.961,1.082)
 }
 pennon(a,kit,0,6.71,-33.01,3.22)
 // West annex. Keep the slalom and the north road outside the walls.
 if(!integrated())for(let i=0;i<46;i++){
   const h=2.35+.16*Math.cos(i)
   cut(-13.4,h/2,-9-i*.5,.39,h,.5,i%2?heart:oak)
   b(-13.4,h+.18,-9-i*.5,.56,.47,.67,oak,0,UNIT.cone4)
 }
 // Keep each palisade span's bounds clear of the adjacent mill sail sweep.
 for(let bay=0;bay<23;bay++)solid(-13.4,-31.25+bay,.4,1,2.5)
 if(!integrated())for(const y of [.49,1.89])cut(-13.17,y,-20.25,.16,.21,23,heart)
 for(let j=0;j<7;j++)stone(-13+j*1.48,.35,-32,1.5,.89,.85,j)
 solid(-10,-32,7,.86,.8)
 for(const x of [-12.14,-7.42]){
   cut(x,.325,-24.55,.17,1.55,.19,heart)
   solid(x,-24.55,.18,.23,1.1)
 }
 cut(-9.78,.51,-24.55,4.99,.12,.21,iron)
 solid(-9.78,-24.55,4.99,.2,.56)
 solid(-10,-14,.5,.5,1.8)
 const cx=-9.9
 b(cx,.005,-14,7.49,.28,7.49,0x766459,0,UNIT.cyl16,0,finish.stone)
 b(cx,.151,-14,6.65,.05,6.65,0xaa7650,0,UNIT.cyl16)
 solid(cx,-14,5.5,5.5,.175,0,MAT_STONE)
 for(let j=0;j<24;j++){
   const n=a.vertexCount
   stone(0,.13,3.46,.901,.21,.52,j)
   cut(0,.19,2.46,.654,.02,.086,0xe7bd80)
   turn(n,cx,0,-14,j*pi/12)
 }
 for(const x of [-13,-7]){
   cut(x,1.52,-18.6,.22,3.12,.24)
   solid(x,-18.6,.25,.25,3)
 }
 cut(-10,3,-18.6,6.44,.31,.34,heart)
 for(const x of [-12,-8]){
   cut(x,2.46,-18.6,.057,.87,.057,iron)
   b(x,1.34,-18.6,.65,1.57,.65,0x502d27,0,UNIT.cyl)
   for(const y of [.62,1.97])b(x,y,-18.6,.693,.123,.693,brass,0,UNIT.cyl)
   solid(x,-18.6,.64,.64,2.12)
 }
 for(const z of [-22,-28]){
   const x=z===-22?-11.91:-8.98
   for(const s of sides)cut(x+s*1.29,.59,z,.2,1.4,.32,heart)
   for(let j=0;j<4;j++)cut(x,.141+j*.263,z,2.71,.254,.19)
   for(let j=0;j<5;j++)b(x-1.19+j*.61,1.14,z,.88,.44,.71,0xad9568,.08*Math.sin(j),UNIT.ico1)
   if(z===-22){
     for(const side of sides)cut(x+side*1.29,-.51,z,.21,1.32,.34,heart)
     for(let j=0;j<4;j++)cut(x,-.128-j*.262,z,2.74,.27,.202,heart)
   }
   solid(x,z,2.94,.48,z===-22?2.51:1.32,z===-22?-1.19:0)
 }
 for(let j=0;j<6;j++){
   stone(-12,.1+j*.098,-25-j*.48,2.39,.22+j*.196,.52,j)
   if(!j)stone(-12,-.34,-25,2.39,.72,.489,22)
   solid(-12,-25-j*.48,2.4,.48,.21+j*.196,0,MAT_STONE)
 }
 cut(-12,.55,-29,2.5,1.15,2.9,heart)
 solid(-12,-29,2.5,2.9,1.13)
 for(const x of [-13,-11]){
   cut(x,2.47,-29,.29,2.81,.32);solid(x,-29,.3,.32,3.87)
 }
 cut(-12,3.81,-29,2.66,.35,.4)
 // Breach house. The stair landing opens into a firing slit overlooking the cut.
 for(const s of sides){
   for(const [y,h] of [[1.63,1.03],[3.54,.71]]){
     cut(-12+1.17*s,y,-29,.18,h,3.12,heart)
     solid(-12+1.17*s,-29,.18,3.12,h,y-h/2)
   }
   cut(-12+s*.868,2.49,-27.58,.63,2.71,.19)
   solid(-12+s*.868,-27.58,.63,.19,2.71,1.13)
   cut(-12+s*1.15,2.48,-30.41,.24,2.7,.26,iron)
 }
 cut(-12,2.5,-30.48,2.52,2.72,.16,heart)
 solid(-12,-30.48,2.52,.16,2.72,1.13)
 cut(-12,4,-29,3.09,.22,3.68,wine)
 solid(-12,-29,3.09,3.68,.22,3.89)
 lamp(-12,3.36,-30.08,.89)
 for(const s of sides){
   cut(-9.25,-.39,-22.5+s*1.61,3.27,.58,.145,heart)
   solid(-9.25,-22.5+s*1.61,3.27,.145,.58,-.68)
   for(let j=0;j<5;j++)cut(-10.76+.75*j,-.41,-22.5+s*1.5,.107,.83,.13)
 }
 for(let i=0;i<9;i++)cut(-10.48+i*.306,-.989,-22.5,.291,.114,.677,i%2?oak:heart)
 solid(-9.25,-22.5,2.75,.67,.12,-1.049)
 for(const s of sides)for(let j=0;j<4;j++){
   cut(-9.25,-.139-j*.231,-22.5+s*1.45,3.53,.227,.1,j%2?heart:oak)
 }
 cut(-9.78,-.39,-24.55,4.99,.87,.191,heart)

 tier(0,0)
 const skyline=a.vertexCount
 function dummy(x:number,z:number){
   cut(x,1.06,z,.18,2.11,.17)
   cut(x,.21,z,1.18,.22,.72,heart)
   cut(x,1.56,z,2.11,.15,.15)
   for(const s of sides){
     rod(x+s*.44,.24,x,.81,z,.12,oak)
     b(x+s*.41,1.6,z,.46,.43,.51,iron,0,UNIT.dome)
     b(x+s*.41,1.61,z,.49,.09,.54,brass,0,UNIT.cyl)
   }
   b(x,1.35,z,.81,.96,.61,iron,0,UNIT.ico1)
   b(x,1.77,z,.52,.14,.53,wine,0,UNIT.cyl)
   b(x,2,z,.42,.44,.42,heart,0,UNIT.cyl)
   b(x,2.08,z,.56,.56,.56,iron,0,UNIT.dome)
   b(x,2.09,z,.59,.07,.59,brass,0,UNIT.cyl)
   disc(x,1.39,z+.296,.43,.062,wine);disc(x,1.39,z+.34,.2,.04,gold)
   solid(x,z,.78,.64,2.17)
 }
 dummy(-11.89,-14);dummy(-8.24,-15);dummy(6.89,-23);dummy(-9,-30)
 for(const s of sides){
   for(const z of [-13,-20.71,-30]){
     // Leave the tower ladders and the stone ring unobstructed.
     const x=s*(z===-30?4.8:z===-13&&s<0?5.46:6.91)
     for(let j=0;j<3;j++)stone(x,.15+j*.29,z,.82,.31,.84,j)
     cut(x,.95,z,.98,.14,.97,heart)
     solid(x,z,.87,.85,1)
     sign(f,Math.round(-7-z)+' M',x,.68,z+7.35,.84,'foundry')
     for(let j=0;j<12;j++)if(.48+j*.5<Math.abs(x)-.67)cut(s*(.48+j*.5),.034,z,.36,.022,.089,0xe2bf88)
   }
   for(let i=0;i<16;i++)cut(s*2,.031,-13.54-i*1.06,.061,.021,.55,0xe2bf88)
   const u=s*7.96
   for(const t of sides){
     cut(u+t*1.33,1.54,-7,.18,3.21,.21)
     cut(u+t*1.33,1.96,-9,.18,4.01,.21)
     rod(u+t*1.33,2.33,u+t*.63,3.11,-7,.17,oak)
   }
   for(let i=0;i<9;i++){
     const v=u-1.36+i*.34
     b(v,3.54,-8,.35,.107,2.99,i%2?wine:0x801c2e,0,UNIT.box,.39,finish.cloth)
     b(v,2.93,-6.63,.35,.29,.09,wine)
     b(v,2.763,-6.63,.46,.22,.128,brass,0,UNIT.cone4,pi)
   }
   cut(u,2.92,-6.79,3.21,.18,.21)
   solid(u,-7.68,3.01,2.55,3.46)
   cut(u,.89,-7,2.6,.19,.86)
   for(const t of sides)cut(u+t,.46,-7,.22,.91,.62,heart)
   // Blades rest on the bench in a slotted rack.
   for(const t of sides)cut(u+t*1.068,1.317,-7,.139,.685,.161,heart)
   cut(u,1.501,-7.138,2.126,.129,.149,heart)
   cut(u,1.501,-6.863,2.126,.129,.149,oak)
   for(let j=-2;j<=2;j++)blade(u+j*.359,1.591,-7,-.13,1.265)
   barrel(u+s*.881,-5.757,.46,1.28)
   crate(u-s*.254,0,-5.819)
   shield(u-s*.478,.709,-5.254,1.029)
   solid(u,-5.707,2.59,1.109,1.17)
   garden(s*5.57,.078,-6.089,1.424,5)
   if(s>0)for(const z of [-10.21,-18.49,-25.72])garden(6.82,.078,z,1,4)
 }
 approachGround(a,art)
 for(let i=0;i<2;i++){
   cut(-10,.49+i*.29,-10+i*.58,4.42,.17,.52)
   for(const s of sides)cut(-10+s*1.91,.27+i*.15,-10+i*.58,.24,.54+i*.3,.44,heart)
 }
 solid(-10,-9.71,4.73,1.12,.82)
 // Quartermaster's repair station and the drillmaster's tally board.
 const desk=6.82
 cut(desk,.96,-14.85,2.08,.17,.94)
 solid(desk,-14.85,2,.84,1)
 for(const s of sides){
   cut(desk+s*.8,.48,-14.85,.21,.93,.64,heart)
   b(desk+s*.35,1.115,-14.81,.126,.72,.126,0xf7dfa3,0,UNIT.cyl,pi/2)
 }
 cut(desk,1.057,-14.81,.74,.023,.69,0xe7c594)
 cut(desk+.62,1.092,-14.66,.54,.057,.073,heart,.08)
 cut(desk+.84,1.155,-14.66,.15,.24,.14,iron)
 for(let j=0;j<4;j++)b(desk-.69,1.058+.051*j,-14.83,.43,.05,.43,0xb78451,0,UNIT.cyl16)
 // The local lab mounts these exact two props separately so they can break.
 if(w.miniature||!livingEnabled()){
   barrel(desk+.45,-16.16,.451,1.11)
   solid(desk+.45,-16.16,.85,.86,1.11)
   crate(5.97,0,-16.14)
 }
 cut(-9.93,1.65,-18.78,2.48,1.27,.19,heart)
 cut(-9.93,1.65,-18.661,2.29,1.13,.079,0x283737)
 solid(-9.93,-18.78,2.46,.21,2.32)
 for(const s of sides)cut(-9.93+s*.98,.62,-18.78,.15,1.23,.19,oak)
 sign(f,'Company scores',-9.93,1.992,-11.69,1.88,'foundry')
 for(let j=0;j<3;j++){
   const h=1.724-j*.214
   cut(-10.79,h,-18.6,.12,.12,.023,gold,.785)
   for(let k=0;k<12-j*3;k++)cut(-10.56+k*.131,h,-18.598,.024,.142,.023,0xd8caa1,k%5===4?1.23:.13)
 }
 for(let j=0;j<17;j++){
   const x=2.11+.64*Math.sin(j*35),z=-8.5+.51*Math.cos(j*47)
   b(x,laneFloor(x,z)+.069,z,.038,.113,.038,brass,0,UNIT.cyl6,pi/2)
 }
 tier(skyline,1)
 const detail=a.vertexCount
 for(let i=0;i<158;i++){
   const z=-2-i*.19,x=(i%2?1:-1)*(3.5+2.74*Math.sin(i*17)**2)
   if(z> -6||z< -12.5&&!(x< -4.5&&z> -25&&z< -20))b(x,laneFloor(x,z)+.019,z,.119,.073,.098,0x8a745e,i,UNIT.ico)
 }
 tier(detail,2)
 a.occlude(true)
 a.indirect((x,y,z)=>.154+.17*Math.max(0,1-Math.abs(z+8)*.32))
 for(let i=0;i<a.pos.length;i+=3){
   const x=Math.abs(a.pos[i]),y=a.pos[i+1],z=a.pos[i+2]
   const fire=Math.max(0,1-((x-3.94)**2+(y-2.21)**2+(z+6.644)**2)*.255)
   const lantern=Math.max(0,1-((x-3.42)**2+(y-3.41)**2+(z+7.38)**2)*.61)
   const glow=.73*fire*fire+.39*lantern*lantern
   const warmGround=Math.max(0,1-((x-3.96)**2+(z+6.38)**2)*.127)*Math.max(0,1-Math.abs(y)*3)
   const sky=Math.max(0,a.nor[i+1])*.025
   const seat=Math.max(0,1-Math.abs(y)*1.95)*Math.max(0,1-((x-4.56)**2+(z+7.5)**2)*.18)
   const verge=y<.38&&z> -12.7&&x>2.69&&a.col[i+1]>a.col[i]*1.025
   if(verge){
     a.col[i]+=.069;a.col[i+1]+=.098;a.col[i+2]+=.01
   }
   const shade=(.79+.21*Math.min(1,Math.max(0,y)*3))*(a.nor[i+1]<-.4?.58:1)*(1-.48*seat)
   const earth=y<.105&&z> -12.4&&x<3.7&&!verge
   const variation=earth?.91+.13*Math.sin(x*2+z*.61)+.076*Math.cos(z*1.37+x):1
   if(earth){
     a.col[i]=a.col[i]*variation+.017
     a.col[i+1]=a.col[i+1]*variation+.016
     a.col[i+2]=a.col[i+2]*variation+.024
   }
   a.col[i]=a.col[i]*shade+.58*glow+.197*warmGround+sky+.009
   a.col[i+1]=a.col[i+1]*shade+.18*glow+.067*warmGround+sky+.006
   a.col[i+2]=a.col[i+2]*shade+.032*glow+sky*1.36+.008
 }
 turn(0,-42,f.y0,0)
 const mesh=a.mesh(),g=mesh.geometry
 academyWash(mesh,f.y0)
 mesh.name='Ironwild Academy'
 g.userData.skyline=skyline
 g.userData.detailScale=.44
 g.userData.lowDetailScale=.31
 let count=0
 mesh.onBeforeShadow=()=>{count=g.drawRange.count;g.setDrawRange(0,Math.min(count,skyline))}
 mesh.onAfterShadow=()=>g.setDrawRange(0,count)
 w.world.scenery.add(mesh)
 if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(g)
}

