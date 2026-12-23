import * as T from 'three/webgpu';
import {GeoAcc,sharedMat,UNIT} from '../world/Geo';
import {loft,ring,shade} from '../render/creatures/Sculpt';
import {bell} from '../render/BlackwakeDepths';
import {lodgeArt} from '../warcamp/LodgeArt';
import {artisanKit} from '../warcamp/IronwildArtisan';
import {furnishings} from '../warcamp/IronwildProps';
import {Architecture} from '../warcamp/IronwildArchitecture';
import {academyWash} from '../warcamp/AcademyFinish';
import {tussock} from '../warcamp/CampFlora';
import {flameBed} from '../warcamp/BenchArt';

export function supply(kind:'crate'|'barrel'){
 const a=new Architecture(true),{kit,turn}=lodgeArt(a);
 if(kind==='crate')furnishings(a,kit).crate(5.97,0,-16.14);
 else artisanKit(a,kit).barrel(7.27,-16.16,.451,1.11);
 a.occlude(true);
 a.indirect((_x,_y,z)=>.154+.17*Math.max(0,1-Math.abs(z+8)*.32));
 turn(0,-42,4,0);
 const mesh=a.mesh();
 academyWash(mesh,4);
 const x=kind==='crate'?-36.03:-34.73,z=kind==='crate'?-16.14:-16.16;
 mesh.geometry.translate(-x,-4,-z);mesh.position.set(x,4,z);
 return mesh;
}
export function prop(kind:'rock'|'boulder'|'bell'|'lantern'|'hive'|'grass'|'fire'|'scrap'|'bee'|'berry'){
 const a=new GeoAcc();
 if(kind==='grass'||kind==='fire')return new T.Mesh(kind==='grass'?tussock():flameBed(),sharedMat);
 if(kind==='rock'||kind==='boulder'){
   const shape=(y:number,r:number)=>ring('y',[y*.17,y,0],r,r*.78,10,{jitter:.16,rot:y*.48});
   loft(a,[shape(-.33,.31),shape(-.2,.52),shape(.09,.55),shape(.32,.39),shape(.39,.19)],
    (p,n)=>shade(p.y>.25?0x949677:p.y>-.05?0x746e63:0x564442,.96+n.x*.22),{capEnd:true,capStart:true});
   for(let i=0;i<8;i++)a.prim(UNIT.ico1,.21*Math.cos(i),.35,.16*Math.sin(i),.18,.096,.15,i%2?0x97a54b:0x678045);
 }else if(kind==='berry'){
   for(let i=0;i<3;i++)a.prim(UNIT.ico1,.049*Math.cos(i*2.09),0,.049*Math.sin(i*2.09),.115,.128,.116,0xd3374b);
   a.prim(UNIT.ico1,.043,.071,0,.17,.034,.065,0x8db65d,0,.27,.32);
 }else if(kind==='bee'){
   a.prim(UNIT.ico1,0,0,0,.094,.069,.072,0xf4ae32);
   a.prim(UNIT.cyl,0,0,0,.074,.023,.074,0x432632,0,0,1.57);
   for(const s of [-1,1])a.prim(UNIT.ico1,0,.045,s*.045,.048,.026,.107,0xffebb9,s*.6);
 }else if(kind==='scrap'){
   for(let i=0;i<12;i++)a.box(.134*Math.sin(i*.524),.07,.134*Math.cos(i*.524),.048,.095,.092,0xcd7937,0,i*.524);
   a.prim(UNIT.cyl16,0,.07,0,.27,.088,.27,0xffbd43);
   a.prim(UNIT.cyl,0,.117,0,.134,.092,.134,0x43535c);
 }else{
   const {lamp}=lodgeArt(a);
   a.box(-.61,1,0,.16,2.1,.16,0x83452b);
   a.box(-.21,2,0,1.16,.156,.192,0xb16a35);
   a.box(-.38,1.75,0,.106,.638,.137,0x663d2d,0,0,-.78);
   for(const y of [.18,.33,1.91,2.06])a.box(-.61,y,0,.189,.074,.197,0xe39e3d);
   a.prim(UNIT.cyl,0,1.79,0,.057,.4,.057,0x604434);
   if(kind==='bell')bell(a,a,0,1.12,0,.61,0xf6bb43);
   else if(kind==='lantern')lamp(0,1.23,0,.95);
   else{
     for(let i=0;i<6;i++){
       const y=.93+i*.119,r=.24+.14*Math.sin(i*.61);
       const curve=(h:number,k:number)=>ring('y',[0,y+h,0],r*k,r*k,16,{jitter:.04});
       loft(a,[curve(-.07,.84),curve(0,1),curve(.07,.91)],(p,n)=>shade(i%2?0xc97e28:0xeca039,1+n.x*.21),{capStart:true,capEnd:true});
     }
     a.prim(UNIT.ico1,0,1.13,.35,.14,.17,.076,0x432321);
   }
 }
 return new T.Mesh(a.build(),sharedMat);
}
