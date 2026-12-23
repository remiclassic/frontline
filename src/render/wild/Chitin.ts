import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fin, loft, ring, type Paint } from '../creatures/Sculpt';

const ink=0x241d2c, amber=0xffaa32, ivory=0xffe3ac;
const sides=[-1,1];

// Local -Z is forward. These cross sections follow the thorax and abdomen
// from neck to tail. The upper shell overhangs the soft ventral plates.
type Station=[z:number,y:number,w:number,h:number];
function shell(a:GeoAcc,sections:Station[],paint:number|Paint,n=8) {
  loft(a,sections.map(([z,y,w,h])=>ring('z',[0,y,z],w,h,n,{below:h*.65})),
    paint,{capStart:true,capEnd:true});
}

/** Narrow abdomen and serrated flame-red wing cases, or a broad, flattened
 * head shield and overlapping blue iron scales on the larger tunnel guard. */
export function carapace(iron:boolean) {
  const a=new GeoAcc(), ridge=iron ? 0x358487 : 0xff7d2b;
  if(iron){
    shell(a,[[-.54,.04,.29,.14],[-.32,.03,.48,.25],[.07,0,.5,.28],
      [.4,0,.38,.18],[.56,-.02,.2,.12]],ink,12);
    for(let i=0;i<4;i++){
      const z=-.4+i*.215, h=.23-.028*i, w=.51-i*.041;
      shell(a,[[z,.05,w*.8,h],[z+.11,.05,w,h*1.27],[z+.32,.045,w*.84,h]],
        (p,n)=>n.y<.05 ? 0x27334a : p.z>z+.25 ? 0x78bed0 : i%2 ? 0x326071:0x28455c,12);
      for(const s of sides) {
        fin(a,[s*w*.85,.16,z+.02],[s*w*.95,.04,z+.21],[s*w*1.34,.26,z+.39],.106,0x5c8b9e);
        fin(a,[s*w*.82,.16,z+.02],[s*w*.52,.25,z+.11],[s*w*.88,.2,z+.26],.059,0xd69745);
        a.prim(UNIT.ico,s*w,-.024,z+.14,.08,.073,.16,amber);
      }
    }
  } else {
    shell(a,[[-.39,.01,.19,.13],[-.2,.02,.31,.21],[.05,0,.21,.17],
      [.29,-.034,.32,.17],[.57,-.022,.16,.13],[.71,.042,.043,.043]],ink);
    for(const s of sides){
      loft(a,[ring('z',[s*.11,.07,-.15],.11,.1,7),
        ring('z',[s*.19,.086,.19],.179,.16,7),
        ring('z',[s*.17,.125,.45],.128,.121,7)],
        (p,n)=>n.y<.1 ? 0x742638 : Math.abs(p.x)<.146 ? 0xf9af38 :
          p.z>.41 ? 0x972034 : 0xd63d27,{capEnd:[s*.29,.2,.745]});
      for(let i=0;i<3;i++){
        const z=i*.139;
        fin(a,[s*.27,.06,z],[s*.22,.243,z+.08],[s*(.44-i*.058),.16,z+.25],.041,i===1?0xffcb5d:0x9d2721);
      }
    }
  }
  shell(a,[[-.57,.004,.146,.1],[-.39,.022,iron?.36:.235,.194],[-.23,.032,.22,.125]],
    (p,n)=>n.y<-.2?ink:n.y>.55?ridge:iron?0x31485b:0x9d2525);
  for(const s of sides){
    a.prim(UNIT.ico1,s*.154,.106,-.551,.239,.145,.157,ink,0,-s*.54,s*.44);
    fin(a,[s*.05,.116,-.55],[s*.23,.116,-.37],[s*.32,.281,-.349],.078,ridge);
    if(!iron) {
      loft(a,[ring('y',[s*.16,.138,-.428],.027,.031,4),
        ring('y',[s*.215,.249,-.441],.019,.021,4)],ink,{capEnd:[s*.41,.37,-.378]});
    }
  }
  return a.build();
}

/** Each shoulder can splinter independently from the crown. The queen
 * carries a gold, three-point diadem above an exposed dark green hood. */
export function guardPlate(part:number,queen:boolean){
  const a=new GeoAcc();
  if(part===0){
    if(queen){
      for(let j=-1;j<=1;j++){
        loft(a,[ring('y',[j*.12,.11,-.401],.114,.104,6),
          ring('y',[j*.167,.294,-.424],.077,.106,6)],
          (p,n)=>n.z<-.1?0xffdf78:0xb56d1e,
          {capEnd:[j*.264,j===0?.647:.513,-.289]});
      }
    }else{
      shell(a,[[-.58,.124,.086,.069],[-.402,.181,.231,.13],[-.265,.16,.297,.111]],
        (p,n)=>n.y>.27?0x5396a9:0xdba561);
      fin(a,[0,.152,-.534],[0,.244,-.257],[0,.349,-.621],.124,ivory);
    }
  }else{
    const s=part===1?1:-1;
    loft(a,[
      ring('y',[s*.27,.13,-.26],.16,.18,7),
      ring('y',[s*.39,.36,-.21],.101,.12,7),
    ],(p,n)=>n.z<-.21?ivory:0xb78355,{capEnd:[s*.45,.56,-.04]});
    if(queen)for(let i=0;i<3;i++){
      const z=-.32+.096*i;
      fin(a,[s*.234,.145,z],[s*.314,.083,z+.142],[s*.633,.457,z+.29],.124,amber);
    }
  }
  return a.build();
}

export function queenShell(){
  const a=new GeoAcc();
  shell(a,[[-.554,.017,.175,.132],[-.389,.056,.28,.199],[-.291,.013,.392,.259],
    [-.073,.035,.396,.29],[.211,-.001,.208,.158],[.457,.082,.176,.166]],
    (p,n)=>n.y<-.25?ink:n.y>.38?0x458455:0x173835,12);
  for(const s of sides){
    a.prim(UNIT.ico1,s*.154,.106,-.551,.239,.145,.157,ink,0,-s*.54,s*.44);
    fin(a,[s*.086,.131,-.531],[s*.262,.083,-.38],[s*.307,.264,-.264],.114,0x71aa42);
    for(let i=0;i<4;i++){
      const z=-.269+i*.111;
      fin(a,[s*.228,.218,z],[s*.306,-.093,z],[s*.471,.133,z+.23],.129,i%2?0x21684e:0x678f39);
    }
    // Veined translucent-looking wing covers, folded along the gaster.
    loft(a,[ring('z',[s*.259,.209,-.09],.149,.064,6),
      ring('z',[s*.453,.334,.386],.219,.057,6)],
      (p,n)=>n.y>.1?0x72a889:0x305b49,{capEnd:[s*.536,.307,.89]});
  }
  return a.build();
}

export function eggSac(){
  const a=new GeoAcc();
  shell(a,[[.051,.092,.176,.164],[.284,.134,.359,.377],[.601,.105,.357,.34],
    [.831,.013,.197,.169],[.981,-.126,.043,.057]],
    (p,n)=>n.y<-.143?0x813329:0xff8c26,12);
  for(let i=0;i<4;i++){
    const z=.19+i*.158,r=i===0?.34:i===3?.317:.391;
    shell(a,[[z,.109,r*.941,r],[z+.071,.142,r,r],[z+.1,.134,r*.947,r*.99]],
      (p,n)=>n.y<.16?0x22292c:0x255442,12);
  }
  return a.build();
}

export function eyes(iron:boolean) {
  const a=new GeoAcc();
  for(const s of sides){
    const fire=iron?0xffb236:0xffea55;
    a.prim(UNIT.ico1,s*.168,.101,-.608,.164,.059,.081,fire,0,-s*.54,s*.47);
    a.prim(UNIT.ico,s*.106,.041,-.614,.052,.037,.041,fire);
    a.prim(UNIT.ico,s*.181,.119,-.643,.038,.026,.021,0xffffd4);
    if(iron)for(let k=0;k<3;k++)a.prim(UNIT.ico,s*(.492-k*.039),-.025,-.26+k*.207,.095,.074,.091,fire);
  }
  return a.build();
}

// One moving jaw on each side of the head. Ironclaw has a forked, plated
// pincer. Razorbug's mandible curves down and back like the tip of a sickle.
export function mandible(iron:boolean,s:number) {
  const a=new GeoAcc();
  if(iron) {
    shell(a,[[.08,0,.114,.129],[-.08,-.006,.156,.155],[-.209,.02,.117,.15],[-.26,.04,.078,.09]],
      (p,n)=>n.y>.54?0x518b96:0x273d55);
    loft(a,[ring('z',[s*.029,.04,-.16],.13,.1,6),ring('z',[s*.074,.051,-.297],.094,.083,6)],
      (p,n)=>n.y>.2?ivory:0xc48742,{capEnd:[-s*.096,.138,-.438]});
    fin(a,[-s*.019,.031,-.103],[-s*.07,.065,-.22],[-s*.213,.067,-.272],.089,ivory);
    fin(a,[s*.097,.017,0],[s*.085,.065,-.189],[s*.194,.189,-.152],.081,0xca9640);
  } else {
    loft(a,[ring('z',[0,0,.05],.064,.09,5),
      ring('z',[s*.064,-.013,-.118],.058,.058,5),
      ring('z',[s*.036,.02,-.193],.031,.045,5)],
      (p,n)=>p.z>-.094?0x8a3023:ivory,{capEnd:[-s*.089,.077,-.28]});
    fin(a,[s*.025,-.042,-.056],[s*.026,.015,-.155],[-s*.061,0,-.144],.036,0xffba51);
  }
  return a.build();
}

export function leg(iron:boolean,upper:boolean){
  const a=new GeoAcc(), w=(iron?.092:.058)*(upper?1:.88);
  loft(a,[ring('y',[0,0,0],.82*w,w,5),ring('y',[0,.31,0],w,1.23*w,5),
    ring('y',[0,1,0],w*(upper?.85:.21),w*(upper?.96:.21),5)],
    (p,n)=>p.y>.8&&!upper?ivory:n.x>.21 ? (iron?0x396370:0x8f3426) : ink,{capStart:true,capEnd:true});
  if(upper) a.prim(UNIT.ico,0,1,0,w*2.24,.32,w*2.24,iron?0xde9638:0xf35522);
  else fin(a,[0,.03,w*.61],[0,.39,w*.76],[0,.31,w*2.15],w*.99,iron?0x81bcc6:0xf78531);
  return a.build();
}

/** At distance one low-detail silhouette replaces the individual bones. */
export function silhouette(iron:boolean){
  const a=new GeoAcc(), top=iron?0x427a8e:0xd94026, w=iron?.46:.33;
  shell(a,[[-.58,0,.19,.16],[-.29,0,w,iron?.34:.23],[.21,0,w,.23],[.65,.056,.087,.08]],
    (p,n)=>n.y>.1?top:ink,6);
  for(const s of sides){
    for(let i=-1;i<=1;i++){
      const k=s*(w+.17), z=i*.34;
      fin(a,[s*w*.65,-.042,z],[s*w*.67,.07,z],[k,.125,z],.103,ink);
      fin(a,[k,.13,z-.059],[k,.13,z+.059],[k*1.22,-.44,z*1.54],.062,ink);
    }
    fin(a,[s*.109,.089,-.47],[s*.248,-.059,-.41],[s*.16,.04,-.8],.13,ivory);
    if(iron)fin(a,[s*.23,.14,-.47],[s*.36,.21,-.27],[s*.46,.56,-.09],.14,ivory);
  }
  return a.build();
}
