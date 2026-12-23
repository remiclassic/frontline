import {TailorHall,tailorWash} from './TailorFinish';
import * as T from 'three/webgpu';
import { GeoAcc,UNIT } from '../world/Geo';
import { MAT_STONE,MAT_WOOD } from '../world/Colliders';
import { transformSince } from '../render/creatures/Sculpt';
import { hash2 } from '../core/math';
import { standard } from '../world/CampDetails';
import { site, BUILDING_OFFSET } from './Places';
import type { Workshop,Inscribe } from './Settlement';
import { Architecture,cutBlock,finish } from './IronwildArchitecture';
import { architectureKit,ironwildPalette } from './IronwildKit';
import { canopy,pennon } from './IronwildCloth';
import { furnishings } from './IronwildProps';
import { atelier,bolts,fabricRoll } from './IronwildAtelier';
import { hewn } from './Heroic';
import { reliefs } from './IronwildReliefs';

const {oak,heart,iron,brass,gold,red,dark,lit}=ironwildPalette;
const pine=0x235452,plaster=0xf5c99b,claret=0x872436,pi=Math.PI,sides=[-1,1];

// Tailor local X points toward the sewing table. The original stockroom
// stays closed, while the full walk from Needle to the back doors stays open.
export function buildTailor(w:Workshop,sign:Inscribe){
  const p=site('tailor'),f=w.frame(p.x,p.z,p.yaw);
  const solid=(x:number,z:number,l:number,d:number,top:number,base=0,mat=MAT_WOOD)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,p.yaw,f.y0+base,f.y0+top,mat);
  w.paths.push([...f.w(0,-BUILDING_OFFSET.stalls),3.5,5.05]);
  solid(-.49,-5.25,9.47,4.2,8.42,3.72);
  solid(-.49,-7.21,9.47,.24,3.74);
  solid(0,-2.393,3.36,1.534,.21,-.08,MAT_STONE);
  solid(-.49,-5.09,9.47,3.86,.21,-.09,MAT_STONE);
  for(let j=0;j<2;j++)solid(0,-1.391+.47*j,3.38,.47,.21-.105*j,-.08,MAT_STONE);
  for(const t of sides){
    solid(-.49+t*4.66,-5.25,.23,4.08,3.74);
    solid(1.591*t,-1.379,.357,.749,.398);
    solid(t*1.91,-2.27,.38,.48,3.54);
    solid(t*4.82,-1.99,.38,.45,3.65);
    solid(t*3.39,-5.97,2.52,1.41,1.53);
    solid(t*3.49,-3.76,2.38,.65,2.83);
  }
  solid(-3.47,-1.73,2.52,1.07,1.04);
  if(!GeoAcc.geometryEnabled)return;
  sign(f,'Tailor',0,3.228,-.19,2.986);
  const a=w.miniature?w.acc(p.x,p.z):new TailorHall(),start=a.vertexCount;
  const kit=architectureKit(()=>a),{b,rod,disc,beam,roof,stone,windowBay,casement,garden,hangingLamp}=kit;
  const {barrel,crate}=furnishings(a,kit),{shears,uniform,folded}=atelier(a,kit);
  function place(from:number,x:number,y:number,z:number,yaw=0,l=1,h=1,d=1){
    transformSince(a,from,new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(l,h,d)).setPosition(x,y,z));
  }
  const panel=(x:number,y:number,z:number,l:number,h:number,d:number)=>
    b(x,y,z,l,h,d,plaster,0,UNIT.box,0,finish.plaster);
  function light(x:number,y:number,z:number){
    hangingLamp(x,y,z);
    const [u,v]=f.w(x,z);
    w.world.pendants.push({x:u,y:f.y0+y,z:v,fire:false});
  }

  panel(-.49,2.013,-7.219,9.47,3.719,.244);
  b(-.49,3.738,-5.196,9.684,.244,4.389,heart);
  panel(-.39,5.234,-5.224,9.416,2.862,4.118);
  for(const s of sides){
    const x=-.49+s*4.66;
    panel(x,1.96,-5.25,.204,3.61,4.058);
    for(const h of [.92,3.83,6.568]){
      b(x,h,-5.25,.457,.298,4.522,heart);
      b(-.49,h,-7.38,9.55,.286,.34,heart);
    }
    for(const z of [-3.24,-5.24,-7.21]){
      beam(x,3.611,z,.206,6.114,.253);
      stone(x,.427,z,.651,.862,.633,Math.round(z*19));
    }
    for(const z of [-4.23,-6.28]){
      for(const h of [2.155,5.147]){
        const idx=a.vertexCount;
        windowBay(0,0,0);
        place(idx,x+s*.172,h,z,s*pi/2);
      }
      stone(x,.381,z,.432,.761,1.487,Math.round(z*14));
    }
    for(let j=0;j<5;j++){
      const u=-.49+s*(.445+j*.938);
      stone(u,.371,-7.32,.951,.764,.522,j+7);
      if(j%2===0)b(u,3.731,-7.415,.238,5.788,.331,heart);
    }
    for(const h of [2.116,5.161]){
      const idx=a.vertexCount;
      windowBay(0,0,0);
      place(idx,-.49+s*2.791,h,-7.513,pi);
    }
    rod(-.49+s*.43,4.014,-.49+s*2.201,6.383,-7.548,.202,oak);
    const g=a.vertexCount;
    b(0,7.602,0,5.913,2.142,.326,plaster,0,UNIT.prism,0,finish.plaster);
    b(0,7.53,0,.253,2.211,.52,heart);
    for(const t of sides)rod(t*.216,8.318,t*2.261,6.669,.191,.161,heart);
    b(0,6.565,.153,5.721,.19,.281,heart);
    place(g,x,0,-5.91,s*pi/2);
  }

  const ridge=a.vertexCount;
  b(0,7.595,0,5.909,2.148,9.32,plaster,0,UNIT.prism,0,finish.plaster,0);
  roof(2.981,8.702,.704,5.267,-5.267,5,9,'cross');
  place(ridge,-.399,0,-5.91,pi/2);
  b(0,7.681,-3.934,7.162,2.337,3.09,plaster,0,UNIT.prism,0,finish.plaster);
  roof(3.684,8.999,.646,-1.951,-5.281,6,7,'gable');
  for(const s of sides){
    rod(0,9.121,s*3.71,6.722,-1.53,.064,brass);
    // Side returns close the junction between the eave and the bay.
    b(4.012*s,6.472,-3.059,.287,.706,.478,heart,0,hewn(1,s));
    b(4.012*s,6.25,-3.059,.314,.133,.499,brass);
  }
  for(const y of [3.893,6.557])beam(-.347,y,-2.991,9.672,.23,.384);
  for(const x of [-4.893,-3.579,-.116,1.068,3.335,4.113])
    b(x,5.214,-3.025,.221,2.718,.343,heart);
  for(const s of sides){
    b(s*1.491,7.27,-2.362,.196,1.358,.234,heart);
    rod(s*.711,7.994,s*2.909,6.654,-2.286,.202,heart);
    rod(s*3.388,6.481,s*4.046,5.688,-2.873,.194,oak);

    b(s*1.713,6.562,-2.351,.401,.279,.118,iron);
    disc(s*1.713,6.562,-2.267,.101,.073,brass);
  }
  b(0,6.578,-2.313,6.869,.233,.414,heart);
  const loft=a.vertexCount;
  casement(.632,.793,false);
  place(loft,0,7.596,-2.317);
  pennon(a,kit,0,6.986,-1.932,.756);
  const right=a.vertexCount;
  casement(1.282,1.297);
  place(right,2.011,5.314,-2.984);
  for(const s of sides){
    const x=2.011+s*1.006;
    b(x,5.302,-2.948,.366,1.48,.214,pine,0,hewn(1,s));
    for(const h of [4.881,5.752]){
      b(x,h,-2.804,.408,.123,.094,iron);
      disc(x+s*.125,h,-2.744,.054,.062,brass);
    }
  }

  // Project the face more than a metre beyond the loft. Each return has
  // its own local glass plane, projecting sill and leadwork.
  const bx=-2.092;
  for(const t of [-1,0,1]){
    const leaf=a.vertexCount;
    casement(t?.939:1.628,1.471);
    b(0,-.991,.041,t?1.318:2.015,.219,.525,pine,0,hewn(0,4));
    b(0,.979,.041,t?1.369:2.164,.174,.657,claret,0,cutBlock(3,true),.124,finish.roof);
    place(leaf,bx+t*1.245,5.492,t?-2.438:-1.931,t*1.026);
  }
  for(const s of sides){
    b(bx+s*.697,4.207,-2.552,.174,.233,1.535,heart,0,UNIT.box,-.537);
    b(bx+s*.886,4.421,-1.806,.101,.201,.207,brass);
  }
  b(bx,6.481,-2.456,2.59,.179,1.419,claret,0,cutBlock(7,true),.121,finish.roof);

  // Chimney stack laid in alternating courses on the far roof shoulder.
  for(let i=0;i<9;i++)stone(-4.652,6.687+.342*i,-5.182,.811,.37,.792,i+5);
  stone(-4.652,9.657,-5.182,1.016,.286,1.052,4);
  b(-4.652,9.859,-5.182,.724,.195,.751,brass);

  // Porch and shopfront. The two awnings leave a clear central gable.
  for(const s of sides){
    for(const x of [1.91,4.82]){
      const leg=a.vertexCount;
      beam(s*x,2.214,-1.97,.291,3.404,.32);
      stone(s*x,.226,-1.97,.776,.49,.877,4);
      stone(s*x,.594,-1.97,.685,.343,.769,8);
      for(const y of [.813,2.623,3.602]){
        b(s*x,y,-1.97,.575,.198,.623,brass,0,hewn(1,0,true,true));
        disc(s*x,y,-1.649,.098,.061,iron);
      }
      b(s*x,3.653,-2.557,.327,.322,1.934,heart);
      if(x<2)place(leg,0,0,-.3);
    }
    rod(s*4.817,2.842,s*3.952,3.67,-1.996,.226,heart);
    beam(3.361*s,3.68,-1.971,3.312,.216,.359);
    const wing=a.vertexCount;
    canopy(a,kit,7);
    place(wing,3.349*s,-.016,-2.004,0,.536,1,1.036);
    garden(s*3.901,3.984,-1.958,1.957,8,true);
    pennon(a,kit,4.883*s,2.544,-1.546,.546);
    b(1.829*s,2.974,-1.542,.129,.118,1.587,iron);
    light(s*1.829,2.446,-.814);
    for(let j=0;j<5;j++){
      const x=s*(1.772+.722*j);
      b(x,3.924,-2.642,.736,.191,1.494,j%2?pine:0x374763,0,cutBlock(8+j,true),.208,finish.roof);
    }
  }

  roof(2.363,4.592,.551,-.544,-3.378,4,11,'awning');
  b(0,3.911,-.372,4.48,1.267,.211,dark,0,UNIT.prism);
  for(const t of sides){
    rod(0,4.647,t*2.427,3.312,-.119,.056,gold);
    b(t*1.154,4.096,-.191,.18,.147,.342,brass,-t*.506);
    disc(t*1.154,4.095,-.011,.074,.055,gold);
  }
  b(0,4.595,-.141,.376,.507,.394,gold,0,reliefs.socket);
  b(0,3.205,-.382,3.733,.788,.283,heart,0,hewn(0,2));
  for(const s of sides){
    b(0,3.224+s*.311,-.099,3.127,.071,.092,brass);
    b(s*1.548,3.224,-.135,.134,.563,.147,gold);
    for(const y of [2.987,3.452]){
      b(s*1.498,y,-.069,.227,.152,.081,brass);
      disc(s*1.491,y,-.013,.074,.057,iron);
    }
  }
  shears(0,3.861,-.127);

  // Worn thresholds and aisle. Only the continuous support slabs collide.
  for(let i=0;i<2;i++){
    const n=4+i,l=(3.359+i*.14)/n;
    for(let j=0;j<n;j++)b((j+.5-n*.5)*l,.11-i*.105,-1.391+.47*i,l-.011,.2,.491,
      j%3?0xa69186:0x817986,0,cutBlock(j+i*7,false,true),0,finish.stone,0);
  }
  for(let i=0;i<3;i++)for(let j=-1;j<=1;j++)
    b(j*1.113,.106,-1.882-i*.511,1.109,.208,.507,0x987e72,0,cutBlock(i*3+j,false,true),0,finish.stone);
  for(let i=0;i<8;i++)for(let j=-5;j<5;j++)
    b(-.49+(j+.5)*.939,.122,-3.417-i*.483,.928,.174,.477,j%3?0x97857b:0x857879,0,cutBlock(i+j,false,true),0,finish.stone);
  for(let i=0;i<4;i++)for(let j=-2;j<=2;j++){
    const k=hash2(i,j,73);
    b((j+.226*(i%2))*.698,.004,-.457+i*.457,.682,.064+.022*k,.443,
      k>.5?0x938378:0x746970,0,cutBlock(i+3*j,false,true),0,finish.stone,1);
  }
  b(0,.222,-4.943,1.604,.024,3.481,red);
  for(const s of sides){
    b(s*.73,.239,-4.943,.042,.012,3.434,gold);
    b(0,.239,-4.943+s*1.654,1.495,.012,.047,gold);
  }
  for(const s of sides){
    b(1.591*s,.182,-1.379,.357,.432,.749,0x847779,0,cutBlock(7+s),0,finish.stone);
    b(1.591*s,.073,-.877,.357,.279,.52,0xa28c7e,0,cutBlock(3+s),0,finish.stone);

  }
  const crest=a.vertexCount;
  standard(a,0,0,0,0,.811,red);
  for(let i=crest;i<a.vertexCount;i++)a.pos[i*3+2]=i<crest+UNIT.box.attributes.position.count?-.062:a.pos[i*3+2]*.625;
  transformSince(a,crest,new T.Matrix4().makeRotationX(-pi/2).setPosition(0,.247,-4.961));

  // Glazed double doors to the stockroom.
  b(0,3.539,-4.611,4.928,.208,.276,heart);
  hangingLamp(0,2.976,-4.611);
  b(0,3.207,-6.909,2.562,.219,.32,oak);
  b(0,1.648,-7.007,2.276,2.979,.18,dark);
  for(const s of sides){
    const x=s*.488;
    b(x,1.607,-6.883,.931,2.744,.156,claret,0,hewn(1,7));
    b(x,.856,-6.795,.736,.985,.09,red);
    b(x,2.163,-6.782,.684,1.172,.067,lit);
    b(x,2.163,-6.707,.063,1.251,.07,heart);
    for(const h of [1.949,2.389])b(x,h,-6.702,.702,.061,.061,heart);
    b(x,1.493,-6.699,.903,.105,.121,heart);
    b(s*.183,1.204,-6.659,.084,.399,.099,gold,0,UNIT.cyl);
    for(const h of [1.072,1.365])disc(s*.183,h,-6.71,.143,.16,brass);
    beam(s*1.106,1.721,-6.901,.183,3.12,.21);

    pennon(a,kit,s*1.678,3.074,-6.824,.746);
    b(s*1.373,3.576,-5.15,.211,.228,3.948,heart);
    hangingLamp(s*1.372,2.998,-5.317);
    b(s*2.892,.596,-6.947,3.409,.844,.142,heart,0,hewn(0,2));
    for(const h of [1.021,3.095])b(s*2.917,h,-6.879,3.515,.113,.158,oak);
    for(const t of sides)b(s*3.248+t*.989,2.083,-6.822,.139,2.194,.264,heart);
    // A spool rail and a pinned paper pattern beside each cutting board.
    b(s*3.26,2.868,-6.708,2.075,.083,.325,oak);
    for(let j=0;j<7;j++){
      const x=s*(2.524+.236*j);
      b(x,3.011,-6.644,.147,.235,.147,bolts[j],0,UNIT.cyl,0,finish.cloth);
      for(const h of [2.917,3.112])b(x,h,-6.644,.184,.031,.184,brass,0,UNIT.cyl);
    }
    b(s*1.724,1.561,-6.759,.477,.624,.025,0xe0b784,.144*s);
    disc(s*1.701,1.81,-6.718,.069,.054,red);
    rod(s*1.611,1.454,s*1.792,1.662,-6.729,.021,heart);
    for(const z of [-4.226,-6.29]){
      const interiorPane=a.vertexCount;
      windowBay(0,0,0); // inset facing the cutting table
      place(interiorPane,-.49+s*4.49,2.082,z,-s*pi/2);
    }
    const pane=a.vertexCount;
    casement(1.386,1.199,false);
    place(pane,3.282*s,2.177,-3.392);
    b(s*3.235,1.419,-3.429,2.334,2.787,.217,heart);
    b(s*3.274,3.139,-3.392,2.467,.203,.425,oak);
    for(let j=0;j<3;j++){
      const u=s*(2.569+j*.722);
      b(u,1.296,-3.126,.402,1.277+j*.135,.393,bolts[j+2],0,UNIT.cyl,0,finish.cloth);
      b(u,2.018+j*.069,-3.126,.098,.223,.098,oak,0,UNIT.cyl6);
    }
    for(const z of [-5.51,-6.35])for(const t of sides)
      b(s*3.145+t*.897,.677,z,.149,.898,.173,heart);
    b(s*3.145,1.176,-5.912,2.171,.174,1.106,oak,0,hewn(0,6));
    crate(s*3.27,.214,-5.928);
    for(let j=0;j<4;j++)folded(3.702*s,1.312+j*.113,-5.886,bolts[j]);
    for(let j=0;j<6;j++)b(s*(2.579+j*.294),2.224,-6.824,.253,1.165,.248,
      bolts[j],0,UNIT.cyl,0,finish.cloth);
    b(s*3.302,1.566,-6.823,2.063,.125,.448,heart);
    barrel(s*5.193,-2.63,.37,.936);
    for(let j=0;j<8;j++){
      const k=hash2(j,s,26),x=s*(4.45+.92*k),z=-1.618+.609*Math.sin(j*4);
      stone(x,.066,z,.204+k*.147,.164,.244,j+7);
      for(const t of sides)b(x+t*.081,.18,z,.131,.241+k*.182,.106,
        t>0?0x8c9b36:0x59712b,-t*.396,UNIT.cone4,0,finish.plain,2);
    }
  }
  uniform(-2.616,1.262,-5.919,pine);
  // Open order ledger on the reception counter.
  for(const s of sides){
    b(2.629+s*.191,1.301,-5.803,.387,.063,.471,0x502d27,s*.101);
    b(2.629+s*.19,1.344,-5.803,.366,.051,.447,0xffdda1,s*.101);
    for(let j=0;j<5;j++)b(2.629+s*.19,1.372,-5.948+j*.063,.282,.009,.013,heart,s*.101);
  }
  // Window display, kept clear of Needle and the entrance steps.
  const counter=-3.491;
  b(counter,.526,-1.751,2.375,.862,.942,heart,0,hewn(0,1));
  b(counter,.983,-1.751,2.513,.182,1.056,oak,0,hewn(0,6));
  for(let j=-1;j<=1;j++){
    const x=counter+.736*j;
    b(x,.467,-1.237,.649,.589,.112,oak,0,hewn(1,j,false,true));
    b(x,.451,-1.166,.527,.432,.053,heart);
    disc(x,.615,-1.122,.109,.069,gold);
    for(const t of sides)b(x+t*.344,.537,-1.167,.069,.908,.094,brass);
  }
  const coat=a.vertexCount;
  uniform(-2.788,1.066,-1.739,red);
  if(a instanceof Architecture)a.weave(coat,-2.788,1.066);
  const rolls=a.vertexCount;
  for(let j=0;j<3;j++){
    for(let i=0;i<2-j%2;i++)fabricRoll(a,-4.134+i*.409+(j%2)*.204,1.261+.344*j,-1.752,.196,.969,bolts[(i+2*j)%5]);
    folded(-3.351,1.122+.126*j,-1.896,bolts[5-j]);
  }
  if(a instanceof Architecture){
    a.weave(rolls,-3.919,1.077);
    // Warm reflected light on the display, cool shade under the loft and sills.
    if(a instanceof TailorHall)a.shadeShop();
  }
  place(start,p.x,f.y0,p.z,p.yaw);
  if(a instanceof Architecture){
    const mesh=a.mesh();
    tailorWash(mesh,p,f.y0);
    mesh.name='Ironwild Tailor';
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(mesh.geometry);
  }
}
