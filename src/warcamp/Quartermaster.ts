import * as T from 'three/webgpu';
import { GeoAcc,UNIT } from '../world/Geo';
import { MAT_WOOD,MAT_STONE } from '../world/Colliders';
import { transformSince } from '../render/creatures/Sculpt';
import { hash2 } from '../core/math';
import { site,BUILDING_OFFSET } from './Places';
import type { Workshop,Inscribe } from './Settlement';
import {QuartermasterHall,quartermasterWash} from './QuartermasterFinish';
import { Architecture,cutBlock,finish } from './IronwildArchitecture';
import { architectureKit,ironwildPalette } from './IronwildKit';
import { canopy,pennon } from './IronwildCloth';
import { furnishings } from './IronwildProps';
import { supplyKit } from './IronwildSupply';
import { atelier } from './IronwildAtelier';
import { mannequin } from './AvenueGuilds';
import { hewn } from './Heroic';
import { reliefs } from './IronwildReliefs';

const {oak,heart,iron,brass,gold,red,dark,lit}=ironwildPalette;
const green=0x235747,plaster=0xe3b286,pi=Math.PI,sides=[-1,1];

// Keep the two former builders' footprint, aisle and support boxes. The
// balcony has no stair or playable floor. Fern remains on the street.
export function buildQuartermaster(w:Workshop,sign:Inscribe){
  const p=site('market'),f=w.frame(p.x,p.z,p.yaw),stall=-BUILDING_OFFSET.stalls;
  const box=(x:number,z:number,l:number,d:number,y:number,h:number,material=MAT_WOOD)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,p.yaw,f.y0+y,f.y0+y+h,material);
  w.paths.push([...f.w(0,stall),3.5,5.05]);
  box(-2.392,stall,3.44,1.21,-.246,1.139);
  box(2.392,stall,3.162,1.16,0,.843);
  box(.49,-5.25,9.48,4.2,3.94,3.2);
  box(.49,-7.21,9.47,.24,0,3.74);
  for(const s of sides){
    box(s*2.199,-2.596,.178,.178,0,3.86,MAT_STONE);
    box(.49+s*4.66,-5.25,.2,4.08,0,3.71);
    const post=2.392+s*(9*.447/2-.149);
    box(post,stall+.488,.12,.131,0,2.472);
    box(post,stall-1.16,.123,.144,0,3.099);
    for(const t of sides)box(s*2.44+t*.614,-6.127,1.178,.834,-.128,.889);
  }
  if(!GeoAcc.geometryEnabled)return;
  sign(f,'Quartermaster',0,3.109,-1.154,3.823);
  const a=w.miniature?w.acc(p.x,p.z):new QuartermasterHall(),start=a.vertexCount;
  const kit=architectureKit(()=>a),{b,rod,disc,beam,roof,stone,casement,windowBay,garden,hangingLamp}=kit;
  const {barrel,crate}=furnishings(a,kit),{folded}=atelier(a,kit);
  const {chest,sack,bedroll,pack,rope,flask,ledger,scrolls,counter}=supplyKit(a,kit);
  function place(from:number,x:number,y:number,z:number,yaw=0,l=1,h=1,d=1){
    transformSince(a,from,new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(l,h,d)).setPosition(x,y,z));
  }
  const wall=(x:number,y:number,z:number,l:number,h:number,d:number)=>
    b(x,y,z,l,h,d,plaster,0,UNIT.box,0,finish.plaster);
  // Continuous warehouse behind an overhanging symmetrical gallery.
  wall(.49,1.881,-7.21,9.47,3.735,.237);
  wall(.069,5.058,-5.191,9.594,2.633,4.196);
  b(.244,3.711,-4.841,9.96,.249,4.998,heart,0,UNIT.box,0,finish.plain,0);
  for(const s of sides){
    const x=.49+s*4.66;
    wall(x,1.898,-5.25,.218,3.76,4.098);
    for(const z of [-3.27,-5.252,-7.214]){
      beam(x,1.988,z,.187,3.841,.196);
      stone(x,.353,z,.532,.746,.613,Math.round(z*3));
      beam(.07+s*4.779,5.119,z,.166,2.546,.213);
    }
    for(const h of [.813,3.664,6.198]){
      b(.197+s*(h<2?4.608:4.728),h,-5.243,.559,.235,4.577,heart);
      b(.211,h,-7.36,9.776,.267,.311,heart);
    }
    for(const z of [-4.247,-6.246]){
      stone(x,.324,z,.417,.706,1.509,Math.round(z*8));
      for(const h of [1.976,5.049]){
        const bay=a.vertexCount;
        windowBay(0,0,0);
        place(bay,h<3?x+s*.134:.069+s*4.899,h,z,s*pi/2);
      }
    }
    for(let j=0;j<5;j++)stone(.49+s*(.47+j*.932),.35,-7.337,.938,.749,.448,j+7);
    for(const h of [1.981,5.05]){
      const rear=a.vertexCount;
      windowBay(0,0,0);
      place(rear,.21+s*2.74,h,-7.491,pi);
      rod(.21+s*.08,h-1.089,.21+s*1.742,h+1.049,-7.542,.174,heart);
      for(const u of [1.823,4.462])b(.21+s*u,h,-7.414,.212,2.912,.326,heart);
    }
    const end=a.vertexCount;
    b(0,7.094,0,5.372,1.629,.271,plaster,0,UNIT.prism,0,finish.plaster);
    b(0,7.112,.114,.213,1.821,.211,heart);
    for(const t of sides)rod(t*.192,7.665,t*2.273,6.362,.159,.17,heart);
    b(0,6.329,.173,5.522,.186,.21,heart);
    place(end,.069+s*4.734,0,-5.263,s*pi/2);
  }
  const ridge=a.vertexCount;
  b(0,7.094,.069,5.372,1.629,9.4,plaster,0,UNIT.prism,0,finish.plaster,0);
  roof(2.862,7.963,.58,5.237,-5.237,5,20,'store');
  place(ridge,0,0,-5.263,pi/2);
  for(const s of sides){
    const x=s*2.183;
    wall(x,7.096,-3.363,1.807,1.475,2.293);
    b(x,8.095,-3.36,2.027,.962,2.378,plaster,0,UNIT.prism,0,finish.plaster);
    const crown=a.vertexCount;
    roof(1.217,0,.878,.13,-2.651,3,9,'dormer');
    place(crown,x,8.576,-2.134,0,1,.814,1);
    b(x,8.666,-1.761,.473,.568,.496,gold,0,reliefs.socket);
    const window=a.vertexCount;
    casement(.713,.814,false);
    place(window,x,7.136,-2.118);
    for(const t of sides){
      b(x+t*.853,7.116,-2.116,.205,1.438,.232,heart);
      b(x+t*.786,6.439,-2.113,.34,.473,.492,iron,0,hewn(1,0,true,true));
      disc(x+t*.786,6.439,-1.831,.093,.093,gold);
    }
  }
  // The middle window reflects the sky between the two occupied bays.
  for(const j of [-1,0,1]){
    const window=a.vertexCount;
    casement(1.604,1.409,true,j===0);
    place(window,j*3.118,5.102,-2.991);
  }
  for(const s of sides){
    for(const x of [1.564,4.623]){
      b(s*x,5.072,-2.933,.261,2.631,.338,heart,0,hewn(1,s));
      b(s*x,6.047,-2.949,.33,.159,.403,brass);
    }
    for(const t of sides)rod(s*1.564,4.267,s*1.564+t*.72,6.129,-2.861,.164,oak);
    rod(s*4.612,4.792,s*4.038,6.008,-2.859,.16,heart);
  }
  beam(0,6.298,-2.433,10.257,.262,.477);
  for(const x of [-4.849,-3.041,-1.346,1.346,3.041,4.849]){
    b(x,6.297,-2.35,.362,.529,.747,iron,0,hewn(1,0,true,true));
    disc(x,6.289,-1.943,.114,.109,gold);
  }
  // Load-bearing balcony with four crossing braces and through bolts.
  for(let i=0;i<6;i++)b(0,3.891,-3.308+i*.251,9.792,.173,.246,oak);
  beam(0,3.789,-1.903,10.023,.277,.395);
  b(0,4.562,-1.91,9.742,.138,.189,oak);
  for(let j=-2;j<=2;j++){
    const x=j*2.332;
    b(x,4.216,-1.905,.192,.929,.22,heart,0,hewn(1,j));
    b(x,4.606,-1.904,.233,.149,.258,j%2?iron:brass);
    b(x,3.789,-1.809,.44,.438,.443,iron,0,hewn(1,0,true,true));
    disc(x,3.789,-1.566,.104,.094,gold);
    b(x,3.474,-2.502,.223,.178,1.59,oak,0,UNIT.box,-.436);
    if(j===2)continue;
    rod(x+.1,3.924,x+2.246,4.533,-1.913,.126,heart);
    b(x+1.168,4.224,-1.748,2.248,.161,.149,0x137359,-.277,hewn(0,3),0,finish.plain);
    disc(x+1.164,4.232,-1.66,.079,.057,gold);
  }
  for(const s of sides){
    garden(4.771*s,3.817,-1.861,1.436,7,true);
    b(s*4.669,4.553,-2.543,.146,.142,1.34,oak);
    for(const x of [2.199,4.839]){
      const z=x<3?-2.596:-3.276;
      beam(x*s,2.063,z,.295,3.593,.363);
      for(let j=0;j<2;j++)stone(x*s,.156+.323*j,z,.791-j*.111,.355,.802-.086*j,j+3);
      for(const h of [.705,3.398]){
        b(x*s,h,z,.58,.187,.683,brass,0,hewn(1,1,true,true));
        disc(s*x,h,z+.381,.094,.059,iron);
      }
      b(x*s,3.699,-2.602,.291,.292,1.67,heart);
    }
    const upright=2.392+s*(9*.447/2-.149);
    for(const z of [stall+.488,stall-1.16]){
      b(upright,1.271,z,.12,2.542,.131,heart);
      for(const h of [.16,2.379])b(upright,h,z,.158,.102,.173,brass);
    }
    const canvas=a.vertexCount;
    canopy(a,kit,9,s<0?0x23705a:0xa8213d);
    place(canvas,s*2.591,-.188,-3.473,0,.722,.957,1.161);
    hangingLamp(s*2.243,2.272,-1.946);
    const [x,z]=f.w(s*2.243,-1.946);
    w.world.pendants.push({x,y:f.y0+2.272,z,fire:false});
  }

  const canopyRoof=a.vertexCount;
  roof(2.582,0,.532,0,-2.379,4,7,'awning');
  place(canopyRoof,0,4.183,-1.645,0,1,.735,1);
  b(0,3.656,-1.504,5.01,1.054,.299,dark,0,UNIT.prism);
  b(0,4.186,-1.207,.348,.411,.357,brass,0,reliefs.socket);
  b(0,3.106,-1.368,4.128,.833,.318,heart,0,hewn(0,4));
  for(const s of sides){
    b(0,3.108+s*.389,-1.061,3.948,.072,.106,brass);
    b(s*1.964,3.106,-1.083,.119,.737,.114,gold);
    for(const h of [2.788,3.424]){
      b(s*1.934,h,-1.042,.201,.184,.108,brass,0,hewn(0,0,true,true));
      disc(s*1.934,h,-.963,.083,.06,iron);
    }
    rod(0,4.235,s*2.604,3.225,-1.245,.057,gold);
  }
  // The supply cube sits above the name board on its own dark inset.
  for(const s of sides){
    rod(0,3.967,s*.216,3.863,-1.276,.038,gold);
    rod(s*.216,3.863,0,3.758,-1.276,.038,gold);
    rod(s*.216,3.863,s*.216,3.654,-1.276,.038,gold);
    rod(s*.216,3.654,0,3.543,-1.276,.038,gold);
  }
  rod(0,3.758,0,3.543,-1.276,.038,gold);

  // Stockroom doors, manifest boards and warehouse pack tables.
  b(0,1.416,-7.017,2.051,2.848,.16,heart);
  b(0,2.827,-6.988,2.286,.201,.321,oak);
  for(const s of sides){
    const x=s*.449;
    b(x,1.337,-6.878,.871,2.602,.128,green,0,hewn(1,s));
    b(x,.558,-6.786,.699,.867,.072,0x1e4337);
    b(x,1.841,-6.795,.626,1.092,.059,lit);
    b(x,1.841,-6.737,.058,1.106,.062,heart);
    b(x,1.841,-6.733,.618,.063,.064,heart);
    b(s*.139,1.086,-6.705,.087,.241,.102,brass);
    beam(s*1.028,1.484,-6.982,.158,2.916,.205);
    for(const z of [-5.205,-6.773]){
      beam(s*4.018,1.761,z,.164,3.525,.198);
      rod(s*4.018,2.809,s*3.224,3.593,z,.164,heart);
      if(s===1)b(0,3.546,z,8.236,.207,.214,oak);
    }
    for(const h of [.836,1.803,2.778])b(s*2.452,h,-6.332,2.582,.135,.993,oak,0,hewn(0,5));
    for(const t of sides)b(s*2.456+t*1.211,1.48,-6.273,.151,2.971,.781,heart);
    crate(s*1.918,.012,-6.148);
    crate(s*2.986,.012,-6.148);
    b(s*2.429,1.31,-6.91,2.351,2.558,.162,heart);
    for(const t of sides){
      b(s*2.372+.562*t,2.336,-6.772,.849,.697,.063,0xe7bd84,t*.056);
      disc(s*2.372+.562*t,2.604,-6.72,.073,.062,red);
      for(let i=0;i<4;i++)b(s*2.372+.562*t,2.432-i*.086,-6.727,.443+.1*Math.sin(i),.021,.021,heart);
    }
    for(let j=0;j<3;j++)b(s*(1.653+.753*j),.651,-5.703,.681,.266,.084,oak);
    hangingLamp(s*1.289,2.791,-5.365);
    barrel(s*3.868,-5.311,.334,.902);
    // Keep the stockroom's reinforced cases under the rear shelves.
    for(const h of [.362,1.306])b(s*2.428,h,-4.925,3.17,.114,.486,oak);
    for(const t of sides)b(s*2.392+t*1.633,1.418,-4.982,.131,2.861,.178,heart);
    hangingLamp(s*3.797,1.978,-3.63);
  }
  chest(-2.693,.912,-6.176,true);
  ledger(1.841,.911,-6.059);
  scrolls(2.811,.917,-6.141);
  pack(3.082,1.374,-4.931);
  bedroll(-2.936,1.371,-4.912,0x87314a);
  flask(-3.593,1.372,-4.832);
  for(let j=0;j<3;j++)folded(-1.747,1.439+.123*j,-4.866,[green,red,0x405579][j]);
  // Provisions, arranged around an accessible stretch of counter.
  counter(-2.392,stall,false);
  chest(-2.983,.012,-2.861);
  sack(-2.847,1.018,-3.828);
  pack(-1.563,1.017,-4.119);
  bedroll(-3.591,1.009,-4.047,0x344976);
  bedroll(-3.571,1.334,-4.047,0x96323d);
  flask(-2.272,1.012,-3.877);
  for(let j=0;j<3;j++)b(-2.795+.334*j,1.155,-4.392,.256,.279,.256,j===1?red:green,0,UNIT.cyl);
  barrel(-4.492,-3.802,.399,.929);

  // Requisitions. Build the existing equipment mannequin in the same local
  // frame as the merged district and keep the rack clear of the center aisle.
  counter(2.392,stall,true);
  const figure=a.vertexCount;
  mannequin({...f,y0:0,w:(u,v)=>[u,v],
    box:(x,y,z,l,h,d,c)=>b(x,y+h/2,z,l,h,d,c),
    cyl:(x,y,z,r,h,c)=>b(x,y+h/2,z,r*2,h,r*2,c,0,UNIT.cyl),
    beam:(x,y,u,v,z,k,c)=>rod(x,y,u,v,z,k,c)
  },a,0,0,false);
  b(0,1.508,-.061,.091,.103,.041,gold,.786,reliefs.socket);
  place(figure,1.353,-.035,stall,0,1.136,1.15,1.136);
  ledger(2.123,1.013,-3.723);
  scrolls(3.158,1.021,-3.984);
  rope(3.502,1.963,-4.175);
  pennon(a,kit,2.653,.985,-3.157,.59);
  chest(4.826,0,-4.642);
  crate(4.863,.786,-4.669);
  // Slate apron at the original grade. Preserve wheel and NPC routes.
  for(let row=0;row<15;row++)for(let j=-5;j<=5;j++){
    const k=hash2(row,j,87),x=(j+row%2*.463)*.851+.186,z=1.212-row*.563;
    if(row<2&&Math.abs(x)>3.33&&k<.58)continue;
    b(x,-.024,z,.839,.087+.017*k,.548,k>.5?0x94817b:0x776d75,0,cutBlock(row+3*j,false,true),0,finish.stone,1);
  }
  for(const s of sides)for(let i=0;i<11;i++){
    const k=hash2(i,s,6),x=s*(4.356+.827*k),z=-3.11+.764*Math.cos(3*i);
    stone(x,.024,z,.144+.19*k,.139,.17,i);
    for(const t of sides)b(x+t*.066,.096,z+.072,.091,.217+.176*k,.096,
      t>0?0x799833:0x507328,t*.483,UNIT.cone4,0,finish.plain,2);
  }
  if(a instanceof QuartermasterHall)a.shadeShop(stall);
  place(start,p.x,f.y0,p.z,p.yaw);
  if(a instanceof Architecture){
    const mesh=a.mesh();
    if(a instanceof QuartermasterHall)quartermasterWash(mesh,p,f.y0,stall);
    mesh.name='Ironwild Quartermaster';
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(mesh.geometry);
  }
}
