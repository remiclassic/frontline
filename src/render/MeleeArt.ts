import * as THREE from 'three/webgpu';
import type { MeleeWeapon } from '../sim/Melee';
import { GeoAcc, UNIT } from '../world/Geo';
import type { RigVariant } from './creatures/CharacterRig';
import { expressiveHead, gazeAxis } from './creatures/Faces';
import { FIGURE } from './creatures/Figure';
import { finish } from './creatures/Finish';
import { KIT, type CharacterId } from './creatures/Fox';
import { breeches, CUT, gauntlet } from './creatures/Limbs';
import { fine, LOD, loft, ring, transformSince, type V3 } from './creatures/Sculpt';
import { characterKit } from './creatures/Species';
import { drape, trainRows } from './creatures/Tailoring';

const gold=0xffc24e, rim=0xffe8a3, brass=0xb07536, ivory=0xf6f4ff;
const steel=0x6673a7, edge=0xcbd9fa, dark=0x31333b, hide=0x46291a;
const dyes=[
  {body:0x2364d2, shadow:0x122e72, light:0x4296ff, jewel:0x42ffd0},
  {body:0xd52639, shadow:0x791431, light:0xf74638, jewel:0xf33732}
];
type Dye = typeof dyes[number];
const closed={capStart:true,capEnd:true};
const parts=new Map<string,THREE.BufferGeometry>();
function piece(key:string, make:(a:GeoAcc)=>void) {
  const old=parts.get(key);
  if(old)return old;
  const a=new GeoAcc();
  make(a);
  const g=a.build();
  g.setAttribute('finish',finish(a,key));
  parts.set(key,g);
  return g;
}

// One local frame for all four silhouettes. The main glove sits at zero,
// the point is on +Y, and -X is the leading facet on the curved models.
export const tipHeight:Record<MeleeWeapon,number>={
  longsword:1.27, sabre:.962, axe:1.035, maul:1.115
};
export const sabreCurve=.158;
export function lowerGrip(id:MeleeWeapon){
  return id==='maul'?.203:id==='longsword'?.144:0;
}

function sword(a:GeoAcc,curved:boolean,h:number,d:Dye){
  // Taper the silver bevel independently of the recessed blue channel.
  const section=(t:number,w:number):V3[]=>{
    const x=curved?sabreCurve*t**3:0,y=.113+(h-.113)*t;
    return [[-1,0],[-.67, .26],[-.21,.34],[0,.19],[.21,.34],[.67,.26],[1,0],
      [.67,-.26],[.21,-.34],[0,-.19],[-.21,-.34],[-.67,-.26]]
      .map(([u,v])=>[x+w*u,y,w*v]);
  };
  const rows=curved
    ? [[0,.041],[.14,.044],[.42,.047],[.61,.053],[.78,.064],[.9,.045],[.99,.007]]
    : [[0,.07],[.053,.068],[.119,.05],[.72,.041],[.91,.035],[.99,.006]];
  loft(a,rows.map(([u,w])=>section(u,w)),(_,n)=>
    Math.abs(n.x)>.48?ivory:n.x*n.z>.19?steel:edge,
    {capStart:true,capEnd:[curved?sabreCurve:0,h,0]});
  const guard=(x:number,y:number,r:number)=>ring('x',[x,y,0],r,r*.86,6);
  for(const s of [-1,1]){
    const span=curved?.128:.209;
    loft(a,[guard(0,.103,.042),guard(s*span*.6,.104,.019),
      guard(s*span,.143,.026)],(_,n)=>n.y<-.2?brass:gold,{capEnd:true});
    a.prim(UNIT.ico,s*span,.146,0,.057,.058,.057,rim);
  }
  if(curved){
    const arc=(x:number,y:number,w:number)=>ring('y',[x,y,0],w,.016,6);
    loft(a,[arc(-.114,.142,.022),arc(-.126,.04,.016),arc(-.109,-.054,.013),
      arc(-.074,-.097,.021),arc(-.012,-.105,.034)],(_,n)=>n.x<0?gold:brass);
  }
  a.prim(UNIT.ico1,0,.124,0,.122,.152,.115,brass);
  for(const z of [-1,1]){
    a.prim(UNIT.ico,0,.127,z*.053,.077,.114,.036,rim);
    a.prim(UNIT.ico,0,.127,z*.068,.055,.076,.023,d.jewel);
    a.prim(UNIT.ico,0,.222,z*.021,.027,.108,.011,gold);
  }
}

function crescent(a:GeoAcc,d:Dye){
  const row=(x:number,y:number,w:number,r:number)=>ring('x',[x,y,0],r,w,8);
  loft(a,[row(.151,.895,.056,.041),row(.108,.895,.046,.035),
    row(.016,.895,.079,.061),row(-.062,.89,.083,.045),
    row(-.139,.863,.123,.036),row(-.217,.817,.206,.022)],
    (_,n)=>n.y>.16?edge:steel,closed);
  // A bowed cutting outline with a flared beard.
  const flare=(x:number,r:number)=>ring('x',[x,.817,0],r,.218,10,
    {lift:(_,angle)=>.059*Math.cos(angle)**2});
  loft(a,[flare(-.248,.028),flare(-.303,.004)],ivory,closed);
  for(const s of [-1,1]){
    a.prim(UNIT.ico1,-.015,.895,s*.059,.112,.155,.036,gold);
    a.prim(UNIT.ico,-.015,.895,s*.076,.074,.098,.022,d.jewel);
    a.prim(UNIT.ico,-.143,.866,s*.035,.061,.15,.019,gold);
  }
}

function hammer(a:GeoAcc,d:Dye){
  const y=.993;
  const row=(x:number,r:number)=>ring('x',[x,y,0],r,r*.89,8,{rot:Math.PI/8});
  for(const s of [-1,1]){
    loft(a,[row(0,.134),row(.106*s,.109),row(.187*s,.127),
      row(.224*s,.126),row(.242*s,.102)],(p,n)=>
      Math.abs(p.x)>.22?edge:n.y<-.22?dark:steel,{capEnd:true});
    loft(a,[row(.146*s,.132),row(.166*s,.144),row(.186*s,.134)],gold,closed);
    loft(a,[row(.04*s,.138),row(.058*s,.132)],brass,closed);
    a.prim(UNIT.ico1,0,y,s*.108,.15,.174,.053,rim);
    a.prim(UNIT.ico,0,y,s*.129,.095,.119,.035,d.jewel);
  }
}

export function meleeArt(id:MeleeWeapon,team:0|1){
  return piece('melee:'+id+team,a=>{
    const d=dyes[team],h=tipHeight[id],low=-lowerGrip(id)-.091;
    const haft=id==='axe'||id==='maul',high=haft?h-.011:.112;
    const band=(y:number,r:number,length:number,c:number)=>
      a.prim(UNIT.cyl,0,y,0,r*2,length,r*2,c);
    band((low+high)/2,.028,high-low,haft?0x8a5a36:hide);
    for(let y=low;y<.079;y+=.043)band(y,.031,.024,0x36211c);
    if(haft){
      for(const y of [.15,.195,high-.233,high-.199])band(y,.036,.029,gold);
      band(high-.124,.044,.218,dark);
      band(high-.006,.049,.032,gold);
      if(id==='axe')crescent(a,d);else hammer(a,d);
    }else sword(a,id==='sabre',h,d);
    band(low+.021,.037,.028,gold);
    band(.078,.039,.026,gold);
    a.prim(UNIT.ico1,0,low-.025,0,.098,.113,.09,brass);
    for(const s of [-1,1])a.prim(UNIT.ico,0,low-.028,s*.04,.064,.074,.027,d.jewel);
  });
}

function cuirass(a:GeoAcc,id:CharacterId,d:Dye){
  const w=FIGURE[id].shoulder, at=(y:number,x:number,z:number)=>ring('y',[0,y,0],x*w,z,12);
  loft(a,[at(-.063,.98,.161),at(.12,.784,.129),at(.38,1,.167),at(.49,.967,.135),
    at(.58,.43,.107)],d.shadow,closed);
  loft(a,[at(.135,.813,.134),at(.21,.87,.151),at(.37,1.045,.185),at(.477,.96,.151),
    at(.515,.6,.126)],(p,n)=>Math.abs(p.x)>.7*w?steel:n.y>.21?d.light:d.body);
  loft(a,[at(.11,.846,.139),at(.13,.859,.143),at(.162,.858,.143)],brass);
  loft(a,[at(.03,.945,.166),at(.113,.857,.146)],hide);
  a.box(0,.074,-.159,.112,.072,.024,gold).box(0,.074,-.175,.076,.04,.012,dark);
  loft(a,[at(.462,.884,.164),at(.493,.879,.157),at(.524,.687,.147)],
    (_,n)=>n.y>.22?edge:steel);
  loft(a,[at(.49,.905,.161),at(.505,.816,.158)],gold);
  for(const s of [-1,1]){
    // Heraldic sun on the breast and back. The high collar and lower
    // bands keep both sides legible as the train swings clear.
    a.prim(UNIT.ico1,0,.333,s*.174,.165,.211,.047,gold);
    a.prim(UNIT.ico,0,.333,s*.201,.103,.147,.024,d.shadow);
    a.prim(UNIT.ico,0,.333,s*.214,.061,.105,.016,rim);
    if(fine())for(const side of [-1,1])for(let i=0;i<3;i++)
      a.prim(UNIT.ico,side*w*.55,.255+.066*i,s*(i===1?.151:.14),.023,.026,.025,gold);
  }
}

function pauldron(a:GeoAcc,id:CharacterId,d:Dye){
  const [cap,bicep,cuff]=CUT[id].sleeve,len=FIGURE[id].arm;
  const at=(t:number,r:number)=>ring('y',[0,-t*len,0],r,r,10);
  loft(a,[at(.125,bicep),at(.55,bicep),at(.78,cuff*1.16),at(1,cuff)],d.body,
    {capEnd:[0,-len-cuff*.65,0]});
  loft(a,[at(.67,cuff*1.4),at(.78,cuff*1.24)],steel);
  loft(a,[at(-.19,cap*.85),at(-.012,cap*1.34),at(.35,bicep*1.29)],
    (_,n)=>n.y>.4?edge:d.light,{capStart:[0,cap,0],capEnd:true});
  loft(a,[at(.28,bicep*1.33),at(.323,bicep*1.35),at(.37,bicep*1.3)],gold);
  loft(a,[at(.36,bicep*1.25),at(.487,bicep*1.16)],steel);
}

/** The eye camera sits between the shoulder cups. Stop the first-person
 * sleeve above the elbow so a windup never puts a cup over the lens. */
export function elbowCuff(id:CharacterId,team:0|1) {
  return piece('lists:cuff:'+id+team,a=>{
    const r=CUT[id].sleeve[2],len=FIGURE[id].arm;
    const at=(t:number,w:number)=>ring('y',[0,-len*t,0],r*w,r*w,8);
    loft(a,[at(.68,1.11),at(.808,1.139),at(1,1)],dyes[team].body,
      {capStart:true,capEnd:[0,-len-r*.65,0]});
    loft(a,[at(.703,1.16),at(.784,1.18)],brass);
  });
}

/** Follow the existing rig's ear, collar, ankle and train anchors. These
 * are separate patterns so a visit never recolours a battlefield asset. */
export function tournamentKit(id:CharacterId,team:0|1):RigVariant {
  return level=>{
    const base=characterKit(id,level),d=dyes[team], prev=LOD.level;
    const face=expressiveHead(id,characterKit(id,0).head);
    const part=(slot:string,make:(a:GeoAcc)=>void)=>piece('lists:'+id+team+level+slot,make);
    LOD.level=level;
    try {
      const cape=Array.from({length:trainRows(id)+1},(_,i)=>part('cape'+i,a=>{
        drape(a,id,KIT,i,base.capeDrop/(id==='owl'?.827:.74),[d.body,d.shadow,gold]);
        if(id==='fox')transformSince(a,0,new THREE.Matrix4().makeScale(-1,1,1));
      }));
      return {...base,head:level?base.head:face.skull,expression:face.expression,eyeAxis:gazeAxis(id),
        width:1,cape,torso:part('torso',a=>cuirass(a,id,d)),
        upperArm:part('shoulder',a=>pauldron(a,id,d)),
        foreArm:part('cuff',a=>gauntlet(a,id,KIT,[CUT[id].palm,steel,gold],'made-forgecuffs')),
        thigh:part('thigh',a=>breeches(a,id,KIT,[dark,d.body,gold],'made-greaves'))};
    } finally {LOD.level=prev;}
  };
}
