import * as THREE from 'three/webgpu';
import type { MeleeWeapon } from '../sim/Melee';
import { GeoAcc, UNIT } from '../world/Geo';
import type { RigVariant } from './creatures/CharacterRig';
import { expressiveHead, gazeAxis } from './creatures/Faces';
import { FIGURE } from './creatures/Figure';
import { finish } from './creatures/Finish';
import { KIT, type CharacterId } from './creatures/Fox';
import { breeches, CUT, gauntlet } from './creatures/Limbs';
import { fin, fine, LOD, loft, quad, ring, transformSince, tri, type Paint, type V3 } from './creatures/Sculpt';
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
  return id==='axe'?.25:id==='maul'?.24:id==='longsword'?.144:0;
}

// Build the bevel, enamel and inset as adjacent facets of a single solid.
// Rows run from bottom to top, points from left to right. Collapse the end
// rows to make sharp tips on the sabre and both horns of the crescent.
function facets(a:GeoAcc,rows:V3[][],tones:number[]){
  for(const side of [-1,1]){
    const strips=rows.map(row=>row.map(([x,y,z]):V3=>[x,y,z*side]));
    for(let j=1;j<strips.length;j++){
      const lo=strips[j-1],hi=strips[j];
      tones.forEach((paint,i)=>{
        if(side>0)quad(a,lo[i],lo[i+1],hi[i+1],hi[i],paint);
        else quad(a,lo[i+1],lo[i],hi[i],hi[i+1],paint);
      });
    }
  }
}

/** A raised strip of two-tone champlevé. The dark edge sinks into the
 * surface, the brighter border catches the light on the return swing. */
function enamel(a:GeoAcc,rows:number[][],d:Dye,pearl=false){
  facets(a,rows.map(([x,y,z,w])=>{
    const at=(u:number,v:number):V3=>[x+u*w,y,z+v*w];
    return [at(-1,-.32),at(-.82,.05),at(-.63,.08),at(0,.22),at(.63,.08),at(.82,.05),at(1,-.32)];
  }),[brass,pearl?ivory:gold,d.body,d.light,pearl?edge:rim,brass]);
}

// A stepped gold bezel around a faceted stone. Both faces can appear in
// first person during a reverse swing. The bright centre survives shade.
function jewel(a:GeoAcc,x:number,y:number,z:number,w:number,h:number,d:Dye){
  for(const side of [-1,1]){
    const tiny=w<.04;
    const cut=(t:number,lift:number)=>ring('z',[x,y,(z+lift)*side],t*w,t*h,tiny?4:6);
    if(tiny){
      loft(a,[cut(.92,-.014),cut(1,0),cut(.72,.009)],(_,n)=>n.y>.25?rim:gold);
      loft(a,[cut(.72,.009),cut(.39,.014)],(_,n)=>n.y>.31?ivory:n.y<-.32?d.body:d.jewel,
        {capEnd:[x,y,(z+.018)*side]});
      continue;
    }
    loft(a,[cut(.91,-.022),cut(1,0),cut(.82,.012),cut(.68,.011)],
      (p,n)=>n.y>.29?rim:Math.abs(p.z)<z?brass:gold);
    loft(a,[cut(.69,.01),cut(.61,.014)],d.shadow);
    const start=a.col.length;
    loft(a,[cut(.62,.013),cut(.32,.023)],(_,n)=>
      n.y>.22?ivory:n.y<-.17?d.body:n.x>.13?d.light:d.jewel,{capEnd:[x,y,(z+.029)*side]});
    for(let i=start;i<a.col.length;i++)a.col[i]*=1.25;
  }
}

function sword(a:GeoAcc,curved:boolean,h:number,d:Dye){
  const profile=curved
    ? [[0,.042],[.17,.05],[.42,.059],[.64,.075],[.76,.079],[.905,.046],[1,0]]
    : [[0,.064],[.074,.084],[.114,.065],[.52,.055],[.83,.049],[.91,.038],[1,0]];
  const section=profile.map(([t,w])=>{
    const x=curved?sabreCurve*t**3:0,y=.11+(h-.11)*t;
    const at=(u:number,v:number):V3=>[x+u*w,y,v*w];
    return [at(-1,0),at(-.61,.27),at(-.2,.34),at(-.105,.21),
      at(.105,.21),at(.2,.34),at(.72,.21),at(1,0)];
  });
  facets(a,section,[ivory,edge,steel,d.shadow,d.light,0x94acd7,ivory]);
  if(curved){
    // Pearl-edged ribbon following the changing sweep of the facets.
    enamel(a,profile.slice(0,-1).map(([t,w],i)=>
      [sabreCurve*t**3+.21*w,.11+t*(h-.11),w*.35,i===0||i===profile.length-2?0:w*.195]),d,true);
  }else{
    // A tall arched window and two shorter lancets echo the tournament hall.
    enamel(a,[[0,.194,.029,0],[0,.271,.029,.021],[0,.42,.025,.017],
      [0,.469,.024,.012],[0,.547,.024,0]],d);
    for(const s of [-1,1]){
      enamel(a,[[s*.022,.2,.029,0],[s*.036,.251,.025,.012],
        [s*.032,.354,.022,.009],[s*.024,.421,.023,0]],d);
      a.prim(UNIT.ico,0,.394,s*.03,.014,.037,.008,ivory);
    }
  }

  // The long guard sweeps into a pair of gilded wings. The shorter
  // curved blade has one continuous loop on the outside of the glove.
  const wing=(x:number,y:number,r:number)=>ring('x',[x,y,0],r*.86,r,6);
  for(const s of [-1,1]){
    const span=curved?.141:.266;
    loft(a,[wing(0,.123,.045),wing(s*span*.53,.093,.023),
      wing(s*span*.82,.12,.03),wing(s*span,.168,.014)],
      (_,n)=>n.y>.28?rim:n.y<-.2?brass:gold,{capEnd:[s*span*1.04,.194,0]});
    if(!curved){
      loft(a,[wing(s*.03,.151,.033),wing(s*.129,.147,.019),wing(s*.177,.174,.013)],
        (_,n)=>n.y>.16?rim:brass,{capEnd:[s*.203,.207,0]});
    }
  }
  if(curved){
    const arc=(x:number,y:number,w:number,tilt=0)=>
      ring('y',[x,y,0],w*Math.cos(tilt),.023,6,{lift:(_,t)=>w*Math.sin(tilt)*Math.sin(t)});
    loft(a,[arc(-.126,.142,.021),arc(-.15,.055,.018),arc(-.147,-.018,.025),
      arc(-.096,-.092,.021,1),arc(-.012,-.105,.019,1.5)],(_,n)=>n.x<-.4?rim:n.z>.25?gold:brass);
    jewel(a,-.147,-.008,.016,.028,.045,d);
    for(const s of [-1,1]){
      fin(a,[-.148,.024,s*.023],[-.134,.049,s*.023],[-.125,.127,s*.018],.012,d.light);
      for(const [x,y] of [[-.13,-.042],[-.099,-.079],[-.06,-.099]])
        a.prim(UNIT.ico,x,y,s*.022,.018,.018,.01,ivory);
    }
  }else{
    for(const s of [-1,1])for(const face of [-1,1]){
      for(let i=0;i<3;i++){
        const x=(.058+i*.048)*s, y=.107+i*.007;
        fin(a,[x,y-.014,.021*face],[x,y+.013,.021*face],
          [x+s*.059,y+.023,.019*face],.015,i%2?d.light:d.body);
      }
    }
  }
  loft(a,[ring('y',[0,.079,0],.046,.038,8),ring('y',[0,.132,0],.09,.058,8),
    ring('y',[0,.193,0],.054,.031,8)],(_,n)=>n.y>.3?gold:brass,closed);
  jewel(a,0,.137,.055,.064,.082,d);
  for(const s of [-1,1])a.prim(UNIT.ico,0,.251,s*.021,.032,.112,.017,gold);
}

function crescent(a:GeoAcc,d:Dye){
  // Each horn has a separate return curve. The broad pale border and
  // tapering blue channel are visible even from across the stands.
  const outline=[
    [.467,-.173,-.173],[.523,-.26,-.207],[.605,-.326,-.209],
    [.71,-.37,-.138],[.788,-.381,.01],[.862,-.359,.012],
    [.936,-.31,-.104],[1,-.245,-.178],[1.035,-.167,-.167]
  ];
  facets(a,outline.map(([y,l,r])=>{
    const relief=Math.min(1,(r-l)*6);
    const at=(u:number,z:number):V3=>[l+(r-l)*u,y,z*relief];
    return [at(0,0),at(.185,.021),at(.35,.031),at(.407,.03),at(.47,.019),
      at(.72,.021),at(.805,.032),at(.95,.028),at(1,0)];
  }),[ivory,edge,gold,steel,d.shadow,d.body,edge,brass]);

  const cheek=(x:number,y:number,w:number,z:number)=>ring('x',[x,y,0],z,w,8);
  loft(a,[cheek(-.224,.788,.04,.038),cheek(-.097,.817,.085,.05),
    cheek(.012,.833,.109,.062),cheek(.104,.86,.056,.044),cheek(.173,.91,.033,.026)],
    (p,n)=>n.y>.33?edge:n.y<-.38?steel:p.x>.085?gold:d.shadow,
    {capStart:[-.277,.759,0],capEnd:[.221,.978,0]});
  jewel(a,-.008,.831,.061,.115,.125,d);
  // A narrow star is set into the outer cheek.
  for(const s of [-1,1]){
    a.prim(UNIT.ico,-.171,.801,s*.044,.12,.026,.018,rim,0,0,.21);
    a.prim(UNIT.ico,-.171,.801,s*.046,.031,.076,.018,gold,0,0,.21);
    // Mirrored wing feathers fan out from the star in the enamel field.
    for(const up of [-1,1]){
      for(let j=0;j<3;j++){
        const x=-.172-j*.032, y=.795+up*(.029+j*.02), z=s*(.047-.006*j);
        const tip:V3=[-.195-j*.028,.791+up*(.159-j*.014),s*.032];
        fin(a,[x+.023,y,z],[x-.014,y-up*.018,z],tip,.014,j===1?d.light:gold);
        fin(a,[x+.012,y,z+s*.004],[x-.006,y,z+s*.004],tip,.019,j===1?ivory:d.body);
      }
    }
  }
}

function hammer(a:GeoAcc,d:Dye){
  const y=.96;
  // Squared corners with a secondary bevel at each end. The faces are
  // octagonal and the dark shoulders frame a large, raised team device.
  const row=(x:number,w:number,h:number):V3[]=>
    [[-1,-.64],[-.69,-1],[.69,-1],[1,-.64],[1,.64],[.69,1],[-.69,1],[-1,.64]]
      .map(([u,v])=>[x,y+u*h,v*w]);
  for(const s of [-1,1]){
    loft(a,[row(0,.101,.139),row(.122*s,.097,.107),row(.16*s,.111,.131),
      row(.23*s,.124,.146),row(.267*s,.097,.114)],(p,n)=>
      Math.abs(p.x)>.23?edge:n.y<-.28?dark:n.y>.41?steel:d.shadow,{capEnd:true});
    loft(a,[row(.145*s,.115,.142),row(.17*s,.123,.154),row(.195*s,.121,.146)],
      (_,n)=>n.y>.4?rim:gold,closed);
    loft(a,[row(.058*s,.102,.139),row(.075*s,.104,.14),row(.084*s,.102,.134)],
      (_,n)=>n.x*s>0?brass:gold,closed);
    loft(a,[row(.267*s,.069,.083),row(.275*s,.052,.065)],
      (_,n)=>Math.abs(n.x)>.9?steel:ivory,{capEnd:true});
  }
  jewel(a,0,y,.108,.102,.126,d);
  // Chased sun rays in a squared reliquary, linked to the team's shield.
  for(const s of [-1,1]){
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6,c=Math.cos(t),u=Math.sin(t);
      const length=j%2?.113:.133;
      fin(a,[.061*c-.018*u,y+.077*u+.014*c,s*.121],
        [.061*c+.018*u,y+.077*u-.014*c,s*.121],
        [length*c,y+length*.89*u,s*.116],.017,j%2?brass:rim);
    }
    for(const x of [-.198,.198])for(const u of [-1,1]){
      a.prim(UNIT.ico,x,y+.064*u,s*.124,.038,.054,.019,brass);
      a.prim(UNIT.ico,x,y+.064*u,s*.133,.024,.034,.012,d.jewel);
    }
  }
}

// Grip at the origin, muzzle down local -Z. Shared across practice rounds.
export function drillRifle(flash:boolean){
  return piece('drill-rifle:'+flash,a=>{
    function part(z:number,end:number,y:number,w:number,h:number,color:number){
      loft(a,[ring('z',[0,y,z],w,h,8),ring('z',[0,y,end],w,h,8)],color,closed);
    }
    part(-.05,.25,.05,.045,.078,hide);
    part(-.42,.06,.082,.043,.052,dark);
    part(-.37,-.11,.04,.045,.047,hide);
    part(-.19,-.11,-.034,.031,.089,steel);
    part(-.04,.03,-.015,.028,.073,hide);
    part(-.69,-.39,.09,.019,.019,steel);
    part(-.71,-.65,.09,.026,.026,brass);
    part(-.19,.01,.16,.034,.034,dark);
    part(-.2,-.17,.16,.037,.037,brass);
    if(flash)loft(a,[ring('z',[0,.09,-.96],.005,.005,6),
      ring('z',[0,.09,-.78],.105,.105,6),ring('z',[0,.09,-.71],.018,.018,6)],0xffda66);
  });
}

export function meleeArt(id:MeleeWeapon,team:0|1){
  return piece('melee:'+id+team,a=>{
    const d=dyes[team],h=tipHeight[id],low=-lowerGrip(id)-.091;
    const haft=id==='axe'||id==='maul';
    const collar=(y:number,r:number)=>ring('y',[0,y,0],r,r*.973,8);
    const band=(y:number,r:number,l:number,c:number)=>
      loft(a,[collar(y-l*.5,.028),collar(y-l*.24,r),collar(y+l*.28,r),collar(y+l*.5,.028)],
        (_,n)=>n.y>.3?rim:n.y<-.35?brass:c);
    const high=haft?.977:.112;
    loft(a,[collar(low,.031),collar(.087,.029),collar(high,.038)],(p,n)=>
      p.y<.085?hide:n.x<-.36?0xa97a4a:0x6b4226,closed);
    for(let y=low;y<.075;y+=.046){
      const twist=(at:number)=>ring('y',[0,at,0],.032,.032,8,{lift:(_,angle)=>.013*Math.sin(angle)});
      loft(a,[twist(y),twist(y+.029)],(_,n)=>n.z<0?0x36211c:0x523020);
    }
    if(haft){
      band(.134,.049,.073,brass);
      band(.624,.042,.046,brass);
      loft(a,[collar(.662,.035),collar(.699,.056),collar(.83,.069),collar(.959,.052)],
        (_,n)=>n.x>.3?steel:dark,closed);
      band(.705,.067,.056,gold);
      band(.754,.073,.04,brass);
      band(.949,.065,.062,gold);
      if(id==='axe'){
        loft(a,[collar(.962,.037),collar(.984,.052),collar(1.014,.033)],gold,
          {capEnd:[0,h,0]});
        crescent(a,d);
      }else hammer(a,d);
    }else sword(a,id==='sabre',h,d);
    band(low+.021,.04,.032,gold);
    band(.076,.04,.028,gold);
    loft(a,[collar(low-.067,.022),collar(low-.024,.054),collar(low+.013,.035)],
      (_,n)=>n.y>.22?gold:brass,{capStart:[0,low-.086,0],capEnd:true});
    jewel(a,0,low-.024,.047,.032,.045,d);
  });
}

// Clockwise, from the top of the escutcheon. The hand sits slightly above
// the centre of the kite so its long point clears the sightline in guard.
const kiteOutline=[
  [0,.342],[.166,.325],[.278,.289],[.32,.205],[.31,.014],[.255,-.203],[.151,-.407],
  [0,-.587],[-.151,-.407],[-.255,-.203],[-.31,.014],[-.32,.205],[-.278,.289],[-.166,.325]
];

function shieldPanel(a:GeoAcc,kite:boolean,d:Dye){
  const outline=kite?kiteOutline:ring('z',[0,0,0],.255,.255,24);
  // Trace a continuous section from the lining over the rolled lip and
  // back to the enamel. The inner lip is visible from the eye camera.
  const section=(s:number,z:number)=>outline.map(([x,y]):V3=>[x*s,y*s,z]);
  let row=section(0,-.115);
  const band=(s:number,z:number,paint:Paint|number)=>{
    const next=section(s,z);
    for(let i=0;i<row.length;i++){
      const j=(i+1)%row.length;
      quad(a,row[i],row[j],next[j],next[i],paint);
    }
    row=next;
  };
  band(.78,-.099,p=>Math.abs(p.x)>.09?0x6b4226:hide);
  band(.82,-.094,brass);
  band(.912,-.092,d.shadow);
  band(.956,-.075,gold);
  band(1,-.088,brass);
  band(1,-.119,(_,n)=>n.y>.28?edge:steel);
  band(.963,-.137,(_,n)=>n.y>-.24?ivory:edge);
  band(.893,-.141,gold);
  band(.855,-.132,brass);
  band(.825,-.141,d.shadow);
  band(0,-.158,p=>Math.abs(p.x)<.39*Math.abs(p.y)?d.shadow:d.body);
}

function sunBoss(a:GeoAcc,d:Dye){
  // Eight gilt rays, folded down into the blue or crimson field.
  for(let i=0;i<8;i++){
    const t=Math.PI*i/4;
    const point=(r:number,offset:number,z:number):V3=>
      [r*Math.sin(t+offset),r*Math.cos(t+offset),z];
    const tip=point(i%2?.176:.204,0,-.143),root=point(.075,0,-.181);
    const left=point(.105,-.335,-.149),right=point(.105,.335,-.149);
    tri(a,left,tip,root,rim);
    tri(a,root,tip,right,gold);
  }
  const cut=(r:number,z:number)=>ring('z',[0,0,z],r,r,12);
  loft(a,[cut(.109,-.146),cut(.108,-.163),cut(.096,-.177),cut(.081,-.172)],
    (p,n)=>p.z>-.163?brass:n.y>.22?rim:gold);
  loft(a,[cut(.081,-.172),cut(.069,-.193),cut(.038,-.207)],
    (_,n)=>n.y>.28?ivory:n.y<-.24?steel:edge);
  loft(a,[cut(.038,-.207),cut(.026,-.211)],(_,n)=>n.y>.12?d.jewel:d.light,
    {capEnd:[0,0,-.214]});
}

function foxCrest(a:GeoAcc){
  // One mirrored half of the relief. The planes meet at the brow and
  // ridge of the muzzle, with dark eye slits under the golden mask.
  for(const side of [-1,1]){
    const at=(x:number,y:number,depth=.148):V3=>[side*x,y,-depth];
    const face=(p:V3,q:V3,r:V3,color:number)=>{
      if((q[0]-p[0])*(r[1]-p[1])<(r[0]-p[0])*(q[1]-p[1]))tri(a,p,q,r,color);
      else tri(a,p,r,q,color);
    };
    const crown=at(0,.132),brow=at(.086,.094,.166),ear=at(.192,.206,.142);
    const temple=at(.163,.026),tuft=at(.214,-.044),jaw=at(.139,-.072);
    const chin=at(.158,-.116),centre=at(0,.031,.184),bridge=at(0,-.09,.196);
    const inner=at(.028,-.078,.182),outer=at(.134,.005,.166),eye=at(.085,-.075,.174);
    const mouth=at(.034,-.164,.166),nose=at(0,-.208,.15),snout=at(0,-.151,.187);
    face(ear,brow,temple,gold);
    face(crown,brow,centre,rim);
    face(brow,temple,outer,brass);
    face(brow,outer,centre,gold);
    face(centre,outer,inner,rim);
    face(centre,inner,bridge,side>0?gold:rim);
    face(inner,outer,eye,dark);
    face(outer,temple,tuft,gold);
    face(outer,tuft,jaw,rim);
    face(outer,jaw,eye,ivory);
    face(eye,jaw,chin,edge);
    face(eye,chin,mouth,ivory);
    face(eye,mouth,inner,edge);
    face(inner,mouth,bridge,gold);
    face(bridge,mouth,snout,brass);
    face(mouth,chin,nose,rim);
    face(mouth,snout,nose,dark);
    // Two halves of the descending lozenge follow the taper of the kite.
    face(at(0,-.24,.15),at(.053,-.301,.147),at(0,-.447,.143),side>0?gold:rim);
  }
}

function shieldGrip(a:GeoAcc,kite:boolean){
  const handle=(y:number,w:number)=>ring('y',[0,y,0],w,w,8);
  loft(a,[handle(-.124,.033),handle(0,.03),handle(.124,.033)],0x96603a,closed);
  for(let i=-2;i<=2;i++){
    const wrap=(y:number)=>ring('y',[0,y,0],.0325,.0325,8,{lift:(_,t)=>.008*Math.sin(t)});
    loft(a,[wrap(.032*i-.008),wrap(.032*i+.008)],0x523020);
  }
  for(const s of [-1,1]){
    // Leather reinforcement under each end of the handle. The four
    // studs catch light when the fighter turns the shield away.
    const span=kite?.208:.142;
    const strap=(x:number,z:number,h:number)=>ring('x',[x,s*.121,z],.012,h,6);
    loft(a,[strap(-span,-.1,.023),strap(0,-.105,.041),strap(span,-.1,.023)],0x36211c,closed);
    for(const x of [-span+.022,span-.022]){
      const stud=(z:number,w:number)=>ring('z',[x,s*.121,z],w,w,6);
      loft(a,[stud(-.104,.021),stud(-.085,.018)],(_,n)=>n.y>.14?rim:brass,
        {capEnd:[x,s*.121,-.076]});
    }
    const mount=(z:number,w:number,h:number)=>ring('z',[0,s*.121,z],w,h,8);
    loft(a,[mount(-.118,.067,.048),mount(-.081,.059,.042),mount(-.071,.041,.031)],
      (_,n)=>n.z>.32?brass:dark);
    loft(a,[mount(-.071,.041,.031),mount(-.01,.041,.029),mount(.021,.032,.023)],
      (_,n)=>n.y>.26?edge:steel,{capEnd:[0,s*.121,.031]});
    loft(a,[handle(s*.083,.028),handle(s*.095,.039),handle(s*.11,.035)],
      (_,n)=>n.y>.3?rim:gold);
  }
}

/** Grip centre is the left glove's origin, +Y is up and the crest faces -Z. */
export function shieldArt(kind:'buckler'|'kite',team:0|1){
  return piece('melee:'+kind+team,a=>{
    const d=dyes[team];
    shieldPanel(a,kind==='kite',d);
    if(kind==='kite')foxCrest(a);
    else sunBoss(a,d);
    shieldGrip(a,kind==='kite');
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

/** A plain sleeve running to the first-person shoulder behind the lens.
 * No flared shoulder cup to block the view during a swing. */
export function elbowCuff(id:CharacterId,team:0|1) {
  return piece('lists:cuff:'+id+team,a=>{
    const r=CUT[id].sleeve[2],len=FIGURE[id].arm;
    const at=(t:number,w:number)=>ring('y',[0,-len*t,0],r*w,r*w,8);
    loft(a,[at(0,1.11),at(.808,1.139),at(1,1)],dyes[team].body,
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
