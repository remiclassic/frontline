import type { ArsenalItem } from '../../core/Arsenal';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fin, loft, mix, ring, shade, type V3 } from '../creatures/Sculpt';
import { closed } from './Tailoring';

const gold=0xedb14f, dark=0x292630, wood=0x7a4131, bone=0xffebba;

/** Lacquer follows the character's dye. Heraldry and beast crystals retain their
 * own colours so a collection still reads as a set with a single paint job. */
export function enamel(item:ArsenalItem,finish?:number[]){
  const paint=finish?.[0]??mix(item.color,[wood,dark,0x355058,0x44593d][item.variant%4],.4);
  return [paint,finish?.[1]??mix(dark,paint,.36),finish?.[2]??mix(dark,paint,.15)];
}

/** A brass rim with a faceted jewel, visible from either profile. */
function badge(a:GeoAcc,x:number,y:number,z:number,r:number,color:number){
  a.prim(UNIT.cyl,x,y,z,r*2,6,r*2,gold,0,0,Math.PI/2);
  a.prim(UNIT.ico,x+Math.sign(x)*3,y,z,r*.92,r*1.67,r*1.67,color);
}
function band(a:GeoAcc,z:number,r:number,width:number,c:number){
  a.prim(UNIT.cyl,0,11,z,r*2,width,r*2,c,Math.PI/2);
}

export function sidearm(a:GeoAcc,item:ArsenalItem,tint:number){
  const {variant:v,id,color}=item;
  for(const s of [-1,1]){
    a.box(19*s,32,-102,3,13,113,dark);
    a.box(21*s,32,-105,2,3,99,gold);
    for(let i=0;i<1+v%4;i++)a.box(22*s,32,-137+i*10,3,23,5,item.color,-.36);
    badge(a,s*21,24,-56,10,tint);
    a.box(s*18,-86,10,4,14,38,tint,-.19);
    if(id==='copperhead'||id==='silverclaw'){
      const n=id==='silverclaw'?3:1;
      for(let i=0;i<n;i++)fin(a,[s*17,7,-163+i*20],[s*18,4,-144+i*20],
        [s*20,-32+i*5,-170+i*20],9,id==='silverclaw'?0xc1dfec:gold);
    }else if(id==='minnow'||id==='bluejay'){
      for(let j=0;j<3;j++)fin(a,[s*17,2,-143+j*24],[s*17,17,-117+j*24],
        [s*28,33-j*12,-71+j*23],7,j===1?gold:color);
    }else if(id==='rosehip'){
      for(let j=0;j<5;j++){
        const t=j*Math.PI*2/5;
        a.prim(UNIT.ico,s*23,24+14*Math.sin(t),-56+14*Math.cos(t),8,15,15,0xdf6860);
      }
    }
  }
  if(id==='pebble'||id==='brassjack'){
    const size=id==='pebble'?49:71;
    a.prim(UNIT.cyl,0,10,-85,size,51,size,dark,0,0,Math.PI/2);
    for(const s of [-1,1])badge(a,s*27,10,-85,size*.38,tint);
  }else if(id==='rosehip'||id==='minnow'||id==='bluejay'){
    a.box(0,-12,-132,31,16,64,tint).box(0,-17,-145,34,10,10,gold);
  }
}

export function adorn(a:GeoAcc,item:ArsenalItem,wide:number,end:number,front:number,length:number,tint:number){
  const {family,variant:v,color}=item;
  const pale=mix(color,0xffffff,.48);
  // An enamel ridge and seal also seen from the first-person camera.
  a.box(0,39,(end+66)/2,19,4,end-69,dark);
  a.box(0,42,(end+66)/2,8,3,end-74,color);
  a.prim(UNIT.cyl6,0,43,end-28,26,4,26,gold);
  a.prim(UNIT.cyl6,0,46,end-28,18,3,18,tint);
  for(const s of [-1,1]){
    // Split chevrons and the maker's inset lozenge.
    // End the enamel before the palm on the shortest silhouettes.
    const x=s*(wide/2+1),length=item.base==='pdw'?64:135;
    a.box(x,-17,-95-length*.5,5,28,length,dark);
    a.box(x+s*3,-17,-95-length*.5,3,20,length-8,tint);
    for(let j=0;j<1+v%4;j++)a.box(x+s*5,-17,-80-length+j*length*.11,3,24,6,gold,-.43);
    badge(a,x+s*5,-16,-117,14,color);
    a.box(s*24,1,end-36,3,62,12,color,-.16);
    if(v%3===1)a.box(s*25,1,end-49,3,62,5,gold,-.16);
    if(v%3===2)fin(a,[s*25,-31,79],[s*25,-31,end-17],[s*26,-62,end-15],8,tint);
  }
  const span=length-front;
  if(family==='launcher'){
    // A floating pulse core held in a lantern-shaped brass cage.
    const radius=44+v%3*5;
    for(const [z,k,c] of [[front,1,dark],[front+12,1.05,gold],[length-18,1.12,tint],[length-6,1.15,gold]]){
      band(a,-z,radius*k,13,c);
    }
    band(a,-(length+front)/2,radius*.68,span-22,mix(color,0xffe4a5,.44));
    for(let j=0;j<6;j++){
      const angle=(j+.5)*Math.PI/3;
      a.box(Math.cos(angle)*radius,11+Math.sin(angle)*radius,-(length+front)/2,11,12,span,dark,0,0,angle);
    }
    for(let i=1;i<3+v%2;i++)band(a,-front-span*i/(3+v%2),radius*.89,7,tint);
    band(a,-length+1,radius*.85,9,dark);
    band(a,-length-4,radius*.53,5,pale);
  }else if(family==='hunt'){
    const wings=item.id==='stormwing'||item.id==='galefeather'||item.id==='nightglider'||item.id==='skylark';
    const fangs=item.id==='frostfang'||item.id==='beastbreaker'||item.id==='emberdrake';
    band(a,-front-15,32,40,tint);
    band(a,-front-34,34,7,gold);
    for(const s of [-1,1]){
      // Trophy silhouettes: wings, teeth, or layered petals of crystal.
      const n=wings?5:fangs?2:4;
      for(let j=0;j<n;j++){
        const z=-front-39+j*13;
        const tip:V3=wings?[s*(117-j*15),53-j*9,z+70-j*11]:
          fangs?[s*(45+j*11),-74+j*61,z-98+j*19]:[s*(56+j*8),63-j*28,z+39];
        fin(a,[s*20,23,z-17],[s*22,-21,z+8],tip,17,j%2?color:pale);
      }
      badge(a,s*(wide/2+4),3,-9,21,color);
      for(let j=0;j<3;j++)a.prim(UNIT.ico,s*25,4+j*10,end-38-j*29,19,24,41,j%2?pale:color);
    }
    for(let j=0;j<3;j++)band(a,-length+15+j*12,19+j*2,7,j%2?gold:color);
  }else if(family==='shotgun'){
    // Flared bell silhouette with twin decorative hoops.
    const radius=32+v%3*5;
    loft(a,[ring('z',[0,6,-front],27,23,10),ring('z',[0,6,-length],radius,radius,10)],tint,closed);
    band(a,-length+2,radius+6,13,gold);
    band(a,-length-6,radius+1,5,dark);
    band(a,-front-11,32,9,dark);
  }else {
    const heavy=family==='heavy', sniper=family==='sniper', battle=family==='battle';
    const radius=heavy?33:battle?24:sniper?19:15;
    const lengthK=heavy||sniper ? .87 : battle ? .63 : .24+v%3*.14;
    band(a,-front-span*lengthK/2,radius,span*lengthK,tint);
    for(let i=0;i<2+(heavy?4:v%3);i++){
      band(a,-front-9-(span*lengthK-16)*i/(1+(heavy?4:v%3)),radius+3,6,i%2?dark:gold);
    }
    if(sniper||family==='marksman'){
      band(a,-length+14,sniper?27:19,sniper?54:29,dark);
      for(const z of [-248,-225,-65])a.prim(UNIT.cyl,0,88,z,66,10,66,color,Math.PI/2);
    }else if(heavy||family==='light'){
      for(const s of [-1,1]){
        a.box(s*34,3,-184,12,74,129,tint);
        for(let i=0;i<6;i++)a.box(s*41,3,-238+i*21,5,59,7,i%2?dark:gold,.18);
      }
    }else if(family==='smg'||family==='carbine'){
      for(const s of [-1,1])badge(a,s*26,0,end-75,17,color);
    }
  }
}

/** The palm is centred below the guard. Positive Y follows the blade so the
 * inspection lens can show the full silhouette with one quarter-turn. */
export function meleeModel(a:GeoAcc,item:ArsenalItem,tint:number){
  const {id,color}=item;
  const steel=mix(0xd6e4e6,color,.25);
  a.prim(UNIT.cyl,0,-68,0,35,146,35,wood);
  for(let i=0;i<10;i++)a.prim(UNIT.cyl,0,-129+i*13,0,38,6,38,i%3?dark:tint,-.12);
  a.prim(UNIT.cyl,0,-143,0,47,15,47,gold);
  a.prim(UNIT.ico,0,-154,0,45,34,45,color);
  a.prim(UNIT.cyl,0,-8,0,49,16,49,gold);
  if(id==='briar'||id==='sabre'||id==='dirk'||id==='winterblade'){
    const height={briar:215,sabre:466,dirk:269,winterblade:491}[id];
    const width={briar:34,sabre:31,dirk:23,winterblade:45}[id];
    const sweep=id==='sabre'?87:id==='briar'?28:0;
    const section=(f:number,w:number):V3[]=>{
      const y=f*height,z=f*f*sweep;
      return [[0,y,z-width*w],[11*w,y,z],[0,y,z+width*w],[-11*w,y,z]];
    };
    const face=id==='winterblade'?0x93e3ff:steel;
    loft(a,[section(0,.8),section(.16,1),section(.57,.88),section(.84,.67),section(1,.012)],
      (_,n)=>n.z<0?shade(face,1.14):shade(face,.72),closed);
    for(const s of [-1,1]){
      fin(a,[s*11,15,-9],[s*11,14,9],[s*9,height*.53,sweep*.28],4,tint);
      fin(a,[0,-14,0],[0,18,0],[0,s*22,s*(width+43)],27,gold);
      badge(a,s*17,3,0,14,color);
    }
    if(id==='sabre'){
      loft(a,[[18,64],[-44,87],[-98,72],[-142,4]].map(([y,z])=>ring('y',[0,y,z],13,9,8)),gold,closed);
    }
    return;
  }
  const h=id==='hatchet'?180:id==='moonhook'?278:323;
  a.prim(UNIT.cyl,0,h/2,0,34,h,34,wood);
  for(const y of [8,21,h-54,h-41])a.prim(UNIT.cyl,0,y,0,42,9,42,gold);
  if(id==='acorn'||id==='rowan'){
    const round=id==='acorn';
    const sections=[[-124,51],[-110,66],[-80,65],[-68,51],[70,51],[91,69],[122,59],[145,21]];
    loft(a,sections.map(([z,r])=>ring('z',[0,h,z],r,r*1.1,round?10:4,{rot:round?0:Math.PI/4})),tint,closed);
    for(const z of [-90,80])a.prim(UNIT.cyl,0,h,z,145,13,145,gold,Math.PI/2);
    if(round)for(let j=0;j<9;j++){
      const f=j*Math.PI*2/9;
      a.prim(UNIT.ico,57*Math.cos(f),h+57*Math.sin(f),101,35,35,52,wood);
    }
    for(const s of [-1,1])badge(a,s*(round?54:39),h,0,33,color);
  }else{
    const axe=id==='timber'||id==='hatchet', hook=id==='moonhook';
    const sections=axe?[[64,0,25],[30,0,33],[-33,0,32],[-93,-13,74],[-110,-16,80]]:
      hook?[[57,-55,3],[53,4,23],[4,20,29],[-62,4,32],[-115,-60,16],[-127,-116,2]]:
      [[118,-51,3],[62,-12,25],[0,0,32],[-61,-6,22],[-140,-42,2]];
    loft(a,sections.map(([z,y,r],i)=>ring('z',[0,h+y,z],i===sections.length-1?3:20,r,8)),
      (p,n)=>p.z<-91||Math.abs(n.y)>.85?steel:tint,closed);
    a.prim(UNIT.cyl,0,h,0,58,80,58,dark);
    for(const s of [-1,1])badge(a,s*28,h,0,20,color);
  }
}
