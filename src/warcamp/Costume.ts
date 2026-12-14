import * as THREE from 'three/webgpu';
import type { CharacterId } from '../render/creatures/Fox';
import { GeoAcc, UNIT } from '../world/Geo';
import { loft, ring, quad, shade, fin, type V3 } from '../render/creatures/Sculpt';

interface Garment { onHead:boolean; geometry:THREE.BufferGeometry }
const parts=new Map<string,Garment>();
const brass=0xc88a34,gold=0xf9c756,leather=0x733822,parchment=0xf4d99c,wine=0xa22327;

/** Head space. Leave room for the eye ridges, allow the ears to move
 * independently, and sweep the quill past the left edge of the cap. */
function beret(a:GeoAcc,dye:number,plume:number) {
  const band=(x:number,y:number,z:number,w:number,d:number)=>
    ring('y',[x,y,z],w,d,12,{lift:(_,t)=>Math.sin(t)*.012});
  const rim=band(0,.248,-.012,.127,.122);
  const top=band(0,.267,-.012,.13,.125);
  loft(a,[rim,band(0,.254,-.012,.129,.125),top],(p,n)=>p.y<.255?gold:leather,{capStart:true});
  loft(a,[top,band(-.019,.292,-.009,.149,.136),band(-.042,.313,.004,.113,.093)],
    (_,n)=>n.y<-.3?shade(dye,.57):n.y>.5?shade(dye,1.31):dye,{capEnd:[-.051,.328,.006]});
  featherPin(a,plume);
}

function featherPin(a:GeoAcc,plume:number) {
  const leaf=(u:number,r:number):V3=>[-.065-.148*u,.273+.168*u-.076*u*u+r,-.139+.083*u];
  for(let i=0;i<6;i++) {
    const t=i/6, next=t+1/6;
    const h=.006+.024*Math.sin(t*Math.PI);
    const p=leaf(t,0),q=leaf(next,0);
    fin(a,p,q,leaf(t+.265,h),.004,plume);
    fin(a,q,p,leaf(t+.211,-h*.8),.004,shade(plume,.8));
    quad(a,p,q,leaf(next,.003),leaf(t,.003),gold);
  }
  a.prim(UNIT.cyl,-.058,.282,-.142,.048,.011,.048,gold,Math.PI/2);
  a.prim(UNIT.ico,-.058,.282,-.15,.031,.028,.013,wine);
}

function spectacles(a:GeoAcc) {
  for(const s of [-1,1]) {
    const frame=(r:number,z:number)=>ring('z',[s*.058,.189,z],r,r,14);
    loft(a,[frame(.055,-.14),frame(.056,-.15),frame(.051,-.152),frame(.05,-.142)],
      (_,n)=>n.y>.3?gold:brass);
    a.box(s*.121,.193,-.076,.007,.007,.143,brass,0,-s*.135);
  }
  a.box(0,.195,-.151,.026,.008,.006,gold);
}

function circlet(a:GeoAcc) {
  const row=(h:number,r:number)=>ring('y',[0,h,-.009],r,r,12);
  loft(a,[row(.244,.116),row(.265,.119),row(.278,.114),row(.289,.085)],
    (p,n)=>n.y>.7?0xe5e1ca:p.y<.26?0x418061:0xf1e5d2,{capEnd:true});
  for(let j=0;j<4;j++) {
    const t=j*Math.PI/2;
    a.prim(UNIT.ico,.014*Math.sin(t),.268+.014*Math.cos(t),-.13,.017,.028,.009,0x408857,0,0,-t);
  }
}

function medals(a:GeoAcc){
  // Follow the curve of Rowan's breastplate, clear of the sash and clasp.
  for(let i=0;i<3;i++) {
    const x=-.086-.037*i, z=-.196+.016*i;
    a.box(x,.345,z,.034,.064,.012,[wine,0x23496d,0xfceecf][i],0,.38);
    a.box(x-.003,.346,z-.008,.01,.056,.006,gold,0,.38);
    a.prim(UNIT.cyl,x-.006,.308,z-.013,.043,.013,.043,gold,Math.PI/2,0,-.38);
    a.prim(UNIT.ico,x-.009,.308,z-.021,.027,.024,.013,i===0?wine:brass,0,.38);
  }
}

/** Faceted linen hangs from the bib over the belt. A pocket holds the
 * quartermaster's tally, the camp cook's spoon or the smith's rivets. */
function apron(a:GeoAcc,dye:number,trim:number,kind:'tally'|'spoon'|'studs') {
  const section=(u:number,y:number,z:number):V3[]=>[
    [-u,y,z+.047],[-u*.56,y,z+.011],[-.018,y-.005,z-.007],
    [u*.61,y+.005,z+.012],[u,y,z+.041]
  ];
  const bib=section(.127,.403,-.194), seam=section(.128,.38,-.194);
  const waist=section(.178,.198,-.213), knee=section(.196,-.105,-.258);
  const edge=section(.196,-.135,-.258);
  const run=(top:V3[],bottom:V3[],base:number)=>{
    for(let i=0;i<4;i++)quad(a,bottom[i],top[i],top[i+1],bottom[i+1],shade(base,[.78,1,.9,.84][i]));
  };
  run(bib,seam,trim);run(seam,waist,dye);run(waist,knee,dye);run(knee,edge,trim);
  for(const s of [-1,1]) {
    a.box(s*.1,.442,-.15,.022,.126,.023,leather,.59);
    a.prim(UNIT.ico,s*.101,.385,-.182,.031,.03,.021,gold);
    a.prim(UNIT.ico,s*.079,.081,-.263,.019,.02,.011,brass);
  }
  a.box(0,.029,-.237,.208,.136,.038,shade(dye,.65),.128);
  a.box(0,.089,-.245,.21,.019,.036,trim);
  if(kind==='tally') {
    a.box(.009,.154,-.236,.131,.139,.009,parchment,.118,0,.113);
    for(let i=0;i<4;i++)a.box(.012,.148+i*.014,-.245+i*.001,.083-.006*i,.004,.005,leather,0,0,.113);
    a.prim(UNIT.cyl,-.042,.128,-.25,.043,.011,.043,wine,Math.PI/2);
    for(let i=0;i<3;i++)a.box(.036,.294-i*.027,-.219,.07,.009,.009,gold,0,0,.32+i*.03);
  } else if(kind==='spoon') {
    a.box(.029,.174,-.23,.022,.199,.018,0xba743e,.12,0,-.247);
    a.prim(UNIT.ico,.054,.279,-.218,.078,.126,.037,0xcd8841,0,0,-.23);
  } else {
    for(let j=0;j<3;j++)a.prim(UNIT.cyl6,(j-1)*.052,.202,-.234,.03,.018,.03,gold,Math.PI/2);
  }
}

/** A small belt bag with a different trade at each post. */
function pouch(a:GeoAcc,dye:number,kind:'herbs'|'orders'|'gear'|'thread') {
  const herbs=kind==='herbs';
  const x=herbs?.079:.09, z=herbs||kind==='thread'?-.135:-.171;
  const row=(y:number,w:number,d:number)=>ring('y',[x,y,z],w,d,8,{rot:Math.PI/8});
  loft(a,[row(-.043,.093,.045),row(-.021,.114,.073),row(.118,.109,.073),row(.143,.1,.064)],
    (p,n)=>n.y<-.1?leather:p.y>.119?brass:dye,{capStart:true,capEnd:true});
  a.box(x,.059,z-.07,.028,.153,.014,leather);
  a.prim(UNIT.ico,x,.056,z-.083,.036,.036,.022,gold);
  if(herbs) {
    for(let i=0;i<7;i++) {
      const u=(i-3)/3,b=x+u*.057,h=.264+.081*Math.sin(i*2.19),top=b+.065*u;
      const root:V3=[b,.125,z], point:V3=[top,h,z-.021];
      const w=b+.035*u, y=.12+(h-.12)*.58;
      fin(a,root,[w-.026,y,z-.022],point,.012,i%2?0x648736:0x37663d);
      fin(a,root,[w+.027,y,z-.011],point,.009,i%2?0xa8c752:0x75a143);
      if(i!==2 && i!==5)a.prim(UNIT.ico,top,h,z-.025,.033,.048,.034,i%2?0xf2bc47:0xce86ef);
    }
  } else if(kind==='thread') {
    for(let j=0;j<3;j++) {
      const u=x+(j-1)*.058, h=.178+.023*(j%2);
      a.prim(UNIT.cyl,u,h,z,.056,.103,.056,[wine,0xd8ac47,0x8a519f][j]);
      a.prim(UNIT.cyl,u,h+.057,z,.065,.014,.065,parchment);
      a.prim(UNIT.cyl6,u,h+.064,z,.024,.005,.024,leather);
    }
  } else if(kind==='orders') {
    for(const s of [-1,1]) {
      const h=s>0?.187:.212;
      a.prim(UNIT.cyl,bundle(s,h),h,z,.068,.189,.068,parchment,0,0,-s*.22);
      a.prim(UNIT.cyl,bundle(s,h),h,z,.071,.032,.071,wine,0,0,-s*.22);
      a.prim(UNIT.cyl,bundle(s,h)+s*.019,h+.093,z,.042,.009,.042,0xbc8345,0,0,-s*.22);
    }
  } else {
    for(let i=0;i<8;i++) {
      const t=i*Math.PI/4;
      a.box(x+Math.sin(t)*.067,.064+Math.cos(t)*.067,z-.082,.027,.036,.021,gold,0,0,-t);
    }
    a.prim(UNIT.cyl,x,.064,z-.085,.138,.017,.138,brass,Math.PI/2);
    a.prim(UNIT.cyl,x,.064,z-.096,.083,.014,.083,0x343948,Math.PI/2);
    a.prim(UNIT.cyl6,x,.064,z-.107,.037,.015,.037,gold,Math.PI/2);
    for(let i=0;i<3;i++)a.prim(UNIT.cyl6,x+(i-1)*.054,.133,z,.042,.12+i*.05,.042,0x939590);
  }
  function bundle(side:number,h:number){return x+side*(.039+(h-.116)*.18);}
}

/** One cached piece, parented to a moving joint and culled with its owner. */
export function costume(role:string,id:CharacterId):Garment|undefined {
  const key=role+' '+id;
  const part=parts.get(key);
  if(part)return part;
  const a=new GeoAcc();
  let onHead=false;
  switch(role) {
    case 'Welcoming officer':onHead=true;beret(a,wine,parchment);break;
    case 'Drill captain':onHead=true;beret(a,0x243547,0xc83427);break;
    case 'Huntsmaster':onHead=true;featherPin(a,0xffa048);break;
    case 'Royal archivist':onHead=true;spectacles(a);break;
    case 'Camp medic':onHead=true;circlet(a);break;
    case 'Campaign marshal':medals(a);break;
    case 'Tailor':pouch(a,0x305756,'thread');break;
    case 'Quartermaster':apron(a,0x237266,0xe7b868,'tally');break;
    case 'Innkeeper':apron(a,0xe7cca0,wine,'spoon');break;
    case 'Camp cook':apron(a,0xffefcb,0x6a9b81,'spoon');break;
    case 'Smith':apron(a,0x894526,0x43282a,'studs');break;
    case 'Mechwright':apron(a,0x524032,0xcb7432,'studs');break;
    case 'Hoist operator':onHead=true;beret(a,0x365964,gold);break;
    case 'Herbalist':pouch(a,0x9c512d,'herbs');break;
    case 'Royal courier':case 'Dispatch clerk':pouch(a,wine,'orders');break;
    case 'Map reader':case 'Roster keeper':pouch(a,0x456279,'orders');break;
    case 'Mechanic':case 'Workshop foreman':pouch(a,0x87432d,'gear');break;
    default:return;
  }
  const built={geometry:a.build(),onHead};
  parts.set(key,built);
  return built;
}
