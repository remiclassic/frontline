import {AcornHall,acornWash} from './AcornFinish';
import {dressNormals,finishRange,ironwildBrushV1} from './IronwildBrushV1';
import {artisanKit,tenon,ferrule} from './IronwildArtisan';
import {acornGable,acornRoof,crossRoof,flareStart,roofScale} from './AcornRoof';
import * as T from 'three/webgpu';
import { GeoAcc,UNIT } from '../world/Geo';
import { MAT_WOOD,MAT_STONE } from '../world/Colliders';
import { transformSince } from '../render/creatures/Sculpt';
import { hash2 } from '../core/math';
import { site,BUILDING_OFFSET } from './Places';
import type { Workshop,Inscribe } from './Settlement';
import { Architecture,cutBlock,finish } from './IronwildArchitecture';
import { architectureKit,ironwildPalette } from './IronwildKit';
import { pennon } from './IronwildCloth';
import { furnishings } from './IronwildProps';
import { supplyKit } from './IronwildSupply';
import {socialFurniture,tavernKit} from './IronwildTavern';

import { hewn } from './Heroic';
import { reliefs } from './IronwildReliefs';

const {oak,heart,iron,brass,gold,red,dark,lit}=ironwildPalette;
const sides=[-1,1],pi=Math.PI;
export function buildAcorn(w:Workshop,sign:Inscribe){
  const p=site('tavern'),f=w.frame(p.x,p.z,p.yaw),v=-BUILDING_OFFSET.lodge;
  // The masonry hall stays inside the gate lane. The street truss fans out
  // above it. Furniture positions below drive art and gameplay together.
  const half=4.95,pier=3.817,barX=-1.228,barZ=-6.928,barWidth=1.19;
  const stoveX=3.087,stoveZ=-6.957;
  const supper=(s:number)=>({x:s*2.813,z:s<0?-4.009:-3.745});
  w.paths.push([...f.w(0,v),4.54,half+.27],[...f.w(0,1.5),2.91,5.325]);
  const box=(x:number,y:number,z:number,l:number,h:number,d:number,mat=MAT_STONE)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,p.yaw,f.y0+y,f.y0+y+h,mat);
  box(0,0,v-4,half*2,4.15,.26);
  box(0,4.14,v,11.16,3.86,9.856,MAT_WOOD);
  const {depth,height,width}=socialFurniture.upright;
  box(4.54,0,-1.43,depth,height,width,MAT_WOOD);
  box(3.54,0,-1.43,.5,.61,.95,MAT_WOOD);
  box(stoveX,0,stoveZ,2.216,2.233,1.628);
  box(stoveX,2.233,stoveZ,1.247,7.22,1.253);
  box(barX,.06,barZ,3.738*barWidth,.996,.77,MAT_WOOD);
  for(const s of sides){
    box(s*pier,0,.917,.799,3.66,.798,MAT_WOOD);
    box(s*4.719,0,.022,.744,4.11,1.368);
    box(s*half,0,-.871,.27,4.14,.508,MAT_WOOD);
    w.col.addCyl(...f.w(s*4.64,1.27),.445,f.y0,f.y0+1.142,MAT_WOOD);
    box(s*half,0,v,.27,4.15,8);
    box(s*4.439,0,-1.22,1.138,4.15,.29);
    const table=supper(s),[u,z]=f.w(table.x,table.z);
    w.col.addBox(u,z,2.569/2,.435,0,f.y0,f.y0+.73,MAT_WOOD);
    for(const t of sides)w.col.addBox(u,z+t*.983,1.28,.2105,0,f.y0+.412,f.y0+.515,MAT_WOOD);
  }
  w.col.addCyl(...f.w(-4.218,-7.807),.481,f.y0,f.y0+1.287,MAT_WOOD);
  box(4.4,0,3.04,1.74,.573,.517,MAT_WOOD);
  const [cx,cz]=f.w(stoveX,stoveZ);
  w.world.smokers.push({x:cx,y:f.y0+9.614,z:cz,kind:'chimney'});
  if(!GeoAcc.geometryEnabled)return;
  const a=w.miniature?w.acc(p.x,p.z):new AcornHall(true),start=a.vertexCount;
  const bottles:{x:number;y:number;scale:number;tint:number}[]=[];
  const tier=(from:number,n:0|1|2)=>{if(a instanceof Architecture)a.tierSince(from,n);};
  const kit=architectureKit(()=>a),{b,rod,disc,beam,casement,hangingLamp,arch}=kit;
  const {stone,barrel,garden,valance,lantern}=artisanKit(a,kit);
  const {crate,shield}=furnishings(a,kit),{chest,sack}=supplyKit(a,kit);
  const {acorn,leaf,hoop,mug,bottle,dish,pot,basket,candle,spoon,table,gameMat}=tavernKit(a,kit);
  function place(from:number,x:number,y:number,z:number,yaw=0,l=1,h=l,d=l){
    transformSince(a,from,new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(l,h,d)).setPosition(x,y,z));
  }
  function motif(x:number,y:number,z:number,k:number){
    const i=a.vertexCount;acorn();place(i,x,y,z,0,k);
  }
  function light(u:number,y:number,d:number,fire=false){
    const [x,z]=f.w(u,d);
    w.world.pendants.push({x,y:f.y0+y,z,fire});
  }
  const wall=(x:number,y:number,z:number,l:number,h:number,d:number)=>
    b(x,y,z,l,h,d,0xd59c71,0,UNIT.box,0,finish.plaster);
  sign(f,'The Copper Acorn',0,4.085,.853,5.462);
  for(let j=-9;j<=9;j++)b(0,.017,v+j*.434,10.01,.083,.428,j%2?oak:0x654036);
  wall(0,2.07,v-4,10.02,4.14,.26);
  for(const z of [-.513,v-4]) {
    b(0,6.02,z,10.22,4,.315,0xc8875f,0,acornGable(z> -1),0,finish.plaster,0);
    b(0,4.119,z,z> -1?12.49:10.27,.674,.951,heart);
    for(const s of sides){
      if(z> -1)rod(s*5.272,4.098,0,7.743,z+.194,.191,heart);
      beam(s*1.42,5.394,z,.334,2.773,.578);
      rod(s*1.392,6.257,s*3.477,4.139,z,.237,heart);
    }
  }
  const roofStart=a.vertexCount;
  // The battens are repeated rigid cuts. Bake the verge flare into each
  // instance matrix, leaving the curved shingle courses in the district.
  const compact=typeof navigator!=='undefined'&&navigator.maxTouchPoints>0;
  const lips:T.Matrix4[]=[];
  acornRoof(kit,w.miniature||compact?undefined:(x,y,z,l,r)=>{
    const t=Math.min(1,Math.max(0,1-z/flareStart));
    const flare=roofScale(z);
    const [u,v]=f.w(x*flare,z+t*.691);
    lips.push(new T.Matrix4().makeRotationY(p.yaw)
      .scale(new T.Vector3(flare,1,1)).multiply(new T.Matrix4().makeRotationZ(r))
      .scale(new T.Vector3(l,.052,.064)).setPosition(u,f.y0+y,v));
  });
  // Widen the projecting front bays. The rear eave returns inside the
  // Quartermaster setback. Transform normals with the slope of the flare.
  for(let k=3*roofStart;k<a.pos.length;k+=3){
    const z=a.pos[k+2],t=Math.max(0,Math.min(1,1-z/flareStart));
    const x=a.pos[k],w=roofScale(z);
    a.pos[k]*=w;
    a.pos[k+2]+=t*.691;
    const nx=a.nor[k]/w,ny=a.nor[k+1];
    const nz=t>0&&t<1?(a.nor[k+2]-nx*x*.29/-flareStart)/(1-.691/flareStart):a.nor[k+2];
    const norm=Math.hypot(nx,ny,nz)||1;
    a.nor[k]=nx/norm;a.nor[k+1]=ny/norm;a.nor[k+2]=nz/norm;
  }
  const cross=a.vertexCount;
  crossRoof(kit);place(cross,0,7.663,-4.681,pi/2,1.105,1,1.17);
  for(const s of sides){
    const end=a.vertexCount;
    // Close the returns where the transverse loft rises above the main slope.
    for(const u of sides)b(u*2.678,4.49,-1.633,.16,1.96,3.15,heart,0,UNIT.box,0,finish.plain,0);
    b(0,6.11,-1.596,5.656,1.418,3.44,0xbe895c,0,UNIT.prism,0,finish.plaster,0);
    b(0,4.246,-.388,5.522,2.414,1.031,0xd59c71,0,UNIT.box,0,finish.plaster,0);
    for(const u of [-1,1]){
      b(u*1.319,4.929,0,.195,1.903,.329,heart);
      const window=a.vertexCount;casement(.829,.951,false);place(window,u*1.171,4.879,.145);
    }
    place(end,s*5.259,.844,-4.681,s*pi/2,1.105,1,1);
  }
  for(const s of sides){
    const x=s*half;
    // Unbevelled sheathing reaches the outer porch post. The two wall
    // plates overlap at the flare and tuck behind the original belt timber.
    b(x,2.065,-4.6,.27,4.13,8.98,0xd59c71,0,UNIT.box,0,finish.plaster,0);
    b(x,2.07,-4.73,.192,4.14,9.244,0xb47951,0,UNIT.box,0,finish.plain,0);
    b(x,4.052,-6.054,.316,.338,6.696,heart,0,UNIT.box,0,finish.plain,0);
    b(x,4.18,-1.543,.345,.568,2.852,heart,0,UNIT.box,-.164,finish.plain,0);
    b(x,3.813,-.736,.414,.209,1.36,heart,0,UNIT.box,0,finish.plain,0);
    wall(s*4.439,2.072,-1.22,1.138,4.144,.29);
    // Raking buttress and stepped plinth below the wider collar beam.
    rod(s*(s<0?4.854:5.744),.799,s*5.114,3.958,-.016,.544,heart);
    for(let j=0;j<3;j++)stone(s*(s<0?4.806:5.57-.121*j),.232+j*.456,-.018,1.223-.138*j,.479,1.297,j+7);
    rod(s*4.79,2.592,s*6.377,3.882,-.061,.354,heart);
    for(let j=0;j<5;j++){
      const z=-1.29-j*2;
      beam(x,2.028,z,.456,4.13,.273);
      for(let k=0;k<2;k++)stone(x,.199+k*.391,z,.65,.419,.571,j+k);
      if(j===4)continue;
      for(const t of sides){
        const i=a.vertexCount;casement(1.035,1.218,false);
        place(i,x+s*t*.162,2.069,z-1,t*s*pi/2);
        tier(i,2);
      }
      stone(x,.369,z-1,.422,.715,1.582,j);
      rod(s*4.65,2.937,s*3.579,4.058,z,.183,heart);
    }
    for(const h of [.842,3.813])b(x,h,v,.414,.21,8.375,heart);
    const truss=a.vertexCount;
    for(const u of [pier,4.958]){
      const z=u===pier?.907:.108;
      b(s*u,2.364,z,.695,3.789,.759,0x482124,0,tenon());
      for(const h of [1.34,3.411]){
        b(s*u,h,z,.708,.103,.763,oak);
        disc(s*u,h,z+.396,.111,.076,heart);
      }
      for(let j=0;j<2;j++)stone(s*u,.278+j*.517,z,1.174-j*.139,.546,1.227-j*.11,j+2+(s>0?1:0));
      for(const h of [1.087,4.014]){
        b(s*u,h,z,.883,h>2?.709:.207,.94,h>2?iron:brass,0,ferrule());
        for(const t of sides){
          disc(s*u+t*.214,h,z+.493,.15,.117,gold);
          if(h>2)b(s*u,h+t*.295,z+.465,.773,.052,.056,brass);
        }
      }
      b(s*u,3.999,-.565,.496,.507,3.302,heart);
      rod(s*u,2.711,s*(u-1.041),3.846,z,.33,heart);
      b(u*s,3.699,z,.846,.097,.902,brass);
    }
    tier(truss,0);
    for(const [u,y,z,l,h] of [[2.132,5.253,-.178,1.144,1.139],[3.49,2.073,-9.465,1.411,1.391]]){
      const i=a.vertexCount;casement(l,h,false);place(i,s*u,y,z,z<-9?pi:0);
      tier(i,z<-9?1:0);
      const bloom=a.vertexCount;
      garden(s*u,y-h/2-.103,z+(z<-9?-.18:.548),l+.288,5,u===2.132);
      tier(bloom,z<-9?2:1);
    }
    for(let j=0;j<5;j++)stone(s*(.478+j*.961),.321,-9.382,.958,.689,.521,j+3);
    beam(s*2.133,2.041,-9.299,.208,4.061,.519);
    const lamp=a.vertexCount;lantern();place(lamp,s*4.849,2.687,1.145,0,1.436);
    tier(lamp,0);
    light(s*4.849,2.687,1.145);
    rod(s*4.849,2.997,s*4.849,3.703,1.145,.063,iron);
  }
  // Gable seal, bright copper over a recessed walnut escutcheon.
  const seal=a.vertexCount;
  b(0,5.541,-.852,2.147,.284,2.147,dark,0,UNIT.cyl,pi/2);
  for(let i=0;i<12;i++){
    const q=(i+.5)*pi/6;
    b(1.019*Math.sin(q),5.548+1.019*Math.cos(q),-.551,.559,.193,.311,i%3?0x934327:brass,-q,ferrule(),0,i%3?finish.copper:finish.brass,0);
  }
  for(const t of sides){
    b(1.379*t,5.178,-.617,.293,2.014,.439,0x432222);
    b(1.379*t,6.086,-.591,.38,.311,.512,brass,0,reliefs.socket);
    rod(.005,4.467,.611*t,4.842,-.318,.148,brass);
  }
  const foliage=a.vertexCount;
  for(const s of sides)leaf(s);
  place(foliage,0,5.429,-.198,0,1.104);
  hoop(0,5.548,-.336,.947,0x692513);
  motif(0,5.511,.035,1.29);
  for(const t of sides){
    disc(t*1.019,5.55,-.366,.109,.127,brass);
    disc(t*1.019,5.55,-.292,.052,.064,iron);
  }
  place(seal,0,.28,.625,0,1.075,1,1.12);
  const board=a.vertexCount;
  b(0,3.847,-.117,5.249,1.028,.546,dark,0,hewn(0,7));
  tier(seal,0);
  const rim=a.vertexCount;
  for(const s of sides){
    b(0,3.847+s*.436,.301,4.965,.093,.122,brass);
    b(s*2.454,3.847,.309,.124,.843,.131,brass);
    for(const t of sides){
      b(s*2.389,3.847+t*.347,.339,.274,.274,.154,brass,.785,reliefs.socket);
      disc(s*2.389,3.847+t*.347,.454,.105,.089,iron);
    }
  }
  tier(rim,0);
  place(board,0,.238,.66,0,1.137,1,1);
  const awning=a.vertexCount;
  valance();
  for(let k=awning*3;k<a.pos.length;k+=3){
    const x=a.pos[k],d=Math.min(1,Math.max(0,(a.pos[k+2]+.56)/1.61));
    a.pos[k+1]-=Math.max(0,3.04-a.pos[k+1])*d*.481+d*(.103*(1-x*x/7.25)+.019*Math.sin(6*x));
    a.pos[k+2]+=.034*Math.sin(x*4.8)*d;
  }
  place(awning,0,.094,.243,0,1.541,.986,1.857);
  const hem=a.vertexCount;
  if(a instanceof AcornHall){
    dressNormals(a,awning,.92);
    finishRange(a,awning,'canvas',ironwildBrushV1);
  }
  if(a instanceof Architecture)a.paint(awning,8,(x,y)=>[x/8.45,(y-3.08)/1.43]);
  tier(awning,0);
  for(const t of sides){
    b(4.076*t,3.097,1.911,.32,.375,.661,brass,0,reliefs.socket);
    rod(3.787*t,3.018,3.258*t,3.315,.964,.183,heart);
  }
  const bracket=a.vertexCount;
  b(6.03,3.564,-.911,2.079,.214,.273,heart,-.036);
  rod(5.07,2.616,6.1,3.534,-.936,.166,oak);
  for(const s of sides){
    for(let j=0;j<3;j++)hoop(6.804+s*.359,3.421-j*.115,-.911,.078,iron);
    b(6.804,2.537+s*.563,-.908,1.117,.091,.244,brass);
    b(6.804+s*.555,2.537,-.908,.09,1.119,.249,brass);
  }
  b(6.804,2.537,-.918,1.128,1.128,.204,dark);
  const badge=a.vertexCount;
  motif(6.804,2.498,-.75,.624);
  place(bracket,-.405,-.137,1.923);
  tier(bracket,0);
  tier(badge,1);
  const fireStart=a.vertexCount;
  // Refractory arch and battered courses taper into the existing flue.
  for(let j=0;j<21;j++){
    const width=j<5?1.849:j<8?1.531:1.097;
    for(const t of sides)stone(-3.22+t*width*.25,.201+.399*j,-7.94,width*.498,.412,1.175,j+t);
  }
  for(const y of [7.892,8.491])stone(-3.22,y,-7.94,1.391,.231,1.422,17);
  b(-3.22,8.339,-7.94,1.284,.137,1.283,brass);
  const opening=a.vertexCount;
  for(const s of sides){
    stone(-3.22+s*.827,.433,-7.141,.357,.746,.492,5+s);
    b(-3.22+s*.776,1.761,-7.094,.241,.323,.552,iron,0,ferrule());
  }
  stone(-3.22,1.661,-7.013,.372,.419,.381,3);
  arch(-3.22,.902,-7.114,.778,.543);
  b(-3.22,.701,-7.313,1.284,1.198,.059,dark);
  disc(-3.22,1.01,-7.32,1.264,.051,dark);
  stone(-3.22,.125,-7.049,2.077,.204,.849,7);
  b(-3.22,1.959,-7.131,2.043,.198,.577,oak,0,hewn(0,3));
  const mantle=a.vertexCount;
  motif(-3.22,2.312,-7.106,.472);
  const flames=a.vertexCount;
  for(let j=-2;j<=2;j++){
    b(-3.22+j*.133,.298,-6.991,.134,.144,.493,heart,j*.128,UNIT.cyl,pi/2);
    const h=.267+.326*hash2(j,4,6);
    b(-3.22+j*.118,.358+h*.47,-7.022,.231,h,.274,ironwildPalette.hot,j*.104,UNIT.cone4);
    b(-3.22+j*.113,.391+h*.21,-6.908,.134,h*.61,.129,lit,-j*.12,UNIT.ico);
  }
  tier(opening,0);
  // The tiny mantel copy of the crest is only readable from inside.
  tier(mantle,1);
  tier(flames,0);
  light(stoveX,.77,stoveZ+1.123,true);
  basket(-4.269,.074,-6.841,true);
  pot(-3.838,2.064,-7.132);
  place(fireStart,stoveX+3.22*1.135,0,stoveZ+7.94,0,1.135,1.102,1);
  const notices=a.vertexCount;
  // The pinboard is scenery. Keep the existing notice and quest routes independent.
  b(3.267,2.176,-9.042,1.984,1.409,.188,heart);
  for(const s of sides){
    b(3.267,2.176+s*.684,-8.926,2.121,.103,.117,oak);
    b(3.267+s*.953,2.176,-8.926,.118,1.32,.117,oak);
  }
  for(let j=0;j<4;j++){
    const x=2.642+(j%2)*.562,y=1.903+Math.floor(j/2)*.566;
    b(x,y,-8.919,.458,.485,.023,j===1?0xddac72:0xffdda6,(j-2)*.045,UNIT.box,0,finish.plain);
    disc(x,y+.175,-8.889,.053,.035,brass);
    for(let k=0;k<4;k++){
      const u=x-.139+.032*Math.sin(k+j),h=y+.087-k*.066;
      rod(u,h,u+.192+.081*hash2(j,k,5),h+.021*Math.sin(j-k),-8.898,.012,heart);
    }
    disc(x+.147,y-.147,-8.881,.074,.025,red);
  }
  shield(3.824,2.202,-8.821);
  place(notices,-4.27,0,-8.15,-pi/2);
  tier(notices,2);
  for(const z of [-3.29,-5.29,-7.29]){
    b(0,4.191,z,9.57,.214,.197,heart);
    for(const s of sides)rod(0,5.464,s*1.461,4.229,z,.14,oak);
    b(0,5.772,z,.203,3.27,.215,heart);
  }
  // Serving rail and three recessed panels.
  const counter=a.vertexCount;
  b(0,.566,-7.14,3.723,1.008,.744,heart);
  for(let i=-7;i<=7;i++)b(i*.242,.565,-6.741,.229,.866,.071,oak,0,hewn(1,i));
  for(const h of [.174,.996])b(0,h,-6.677,3.748,.129,.143,heart);
  for(let j=-1;j<=1;j++){
    b(j*1.192,.566,-6.673,.926,.559,.068,heart,0,hewn(0,j+2));
    b(j*1.192,.566,-6.628,.817,.456,.048,0x874329,0,hewn(0,j+4));
    disc(j*1.192,.659,-6.569,.108,.071,brass);
    hoop(j*1.192,.568,-6.512,.101,iron);
    b(0,1.116,-7.14+j*.299,3.921,.146,.296,oak,0,hewn(0,6+j));
  }
  tier(counter,0);
  for(const s of sides){
    for(const x of [.617,1.812]){
      b(s*x,.616,-6.626,.154,1.087,.153,heart);
      for(const h of [.163,1.014]){
        b(s*x,h,-6.624,.191,.143,.19,brass);
        disc(s*x,h,-6.501,.061,.052,iron);
      }
    }
    const rack=a.vertexCount;
    hangingLamp(s*1.581,1.551,-7.147);
    tier(rack,1);
    const shelves=a.vertexCount;
    beam(s*1.806,1.519,-8.965,.142,2.906,.318);
    for(const h of [.861,1.554,2.239]){
      b(s*1.164,h,-8.882,1.285,.127,.528,oak);
      for(let i=0;i<4;i++){
        const n=Math.floor(hash2(i,Math.round(h*100),s)*4);
        if(n===2&&i===3)continue;
        const x=s*(.715+i*.291),y=h+.067,scale=.792+n*.138;
        const tint=[0x246556,0xb95e26,0x553957,0x337577][n];
        if(w.miniature)bottle(x,y,-8.882,tint);
        else bottles.push({x,y,scale,tint});
      }
    }
    tier(shelves,0);
  }
  const colours=a.vertexCount;
  pennon(a,kit,0,3.466,-8.907,1.857);
  tier(colours,0);
  const service=a.vertexCount;
  bottle(1.164,1.191,-7.016,0x27695e);
  mug(-1.096,1.191,-6.953);
  candle(-.689,1.191,-6.947);
  dish(.668,1.19,-7.046,brass);
  spoon(-.151,1.219,-6.951);
  tier(service,2);
  place(counter,barX,0,barZ+7.14,0,barWidth,1,1);
  barrel(-4.218,-7.807,.481,1.287);
  chest(1.528,.069,-8.258);
  for(const s of sides){
    const seat=supper(s),group=a.vertexCount;
    table(compact);
    for(const t of sides){
      b(0,.571,.981*t,2.337,.097,.381,0x762437,0,hewn(0,9),0,finish.leather);
      b(0,.566,1.172*t,2.181,.023,.024,brass);
    }
    tier(group,0);
    const meal=a.vertexCount;
    gameMat(s<0?'cards':'dice');
    dish(1.14,.854,.038,oak);
    mug(-.844,.854,.229,true);
    mug(.862,.854,-.281);
    candle(-1.16,.854,0);
    tier(meal,2);
    place(group,seat.x,.035,seat.z,pi/2);
    const wheel=a.vertexCount;
    for(let i=0;i<8;i++){
      const q=i*pi/4,x=seat.x+.474*Math.sin(q),z=seat.z+.474*Math.cos(q);
      const stave=a.vertexCount;
      b(0,0,0,.412,.092,.089,iron);
      place(stave,x,2.671,z,q);
      if(i%2)continue;
      b(x,2.713,z,.151,.183,.142,brass,0,UNIT.cyl);
      b(x,2.874,z,.097,.196,.093,lit,0,UNIT.ico);
      const chain=a.vertexCount;
      rod(0,3.373,.473,2.711,0,.039,iron);
      place(chain,seat.x,0,seat.z,q-pi/2);
    }
    hangingLamp(seat.x,2.638,seat.z);
    tier(wheel,1);
    b(seat.x,3.513,seat.z,.038,1.336,.04,iron);
    light(seat.x,2.638,seat.z);
    b(s*4.813,2.638,seat.z,.15,1.521,.661,heart);
    const flag=a.vertexCount;pennon(a,kit,0,0,0,1.561);place(flag,s*4.737,3.394,seat.z,-s*pi/2);
    tier(flag,2);
    const keg=a.vertexCount;
    barrel(s*4.64,1.27,.489,1.168);
    tier(keg,1);
    for(let i=0;i<8;i++){
      const u=s*(4.902+.784*hash2(i,s,4));
      b(u,.153,-.851+.489*Math.sin(i),.199,.386+.301*hash2(i,s,2),.214,i%2?0x578527:0x899533,.496*Math.cos(i),UNIT.cone4);
    }
    for(let j=0;j<3;j++)stone(s*(.423+j*.853),-.039,-.931,.847,.213,.659,j+4);
    b(1.113*s,.075,-2.93,.061,.012,7.118,gold);
  }
  b(0,.062,-2.93,2.376,.019,7.125,0x74112d,0,UNIT.box,0,finish.cloth);
  for(const t of sides){
    b(t*1.021,.076,-2.93,.018,.009,6.874,brass);
    for(const z of [.427,-6.351]){
      b(t*1.016,.084,z,.169,.012,.169,brass,0,UNIT.cyl,0,finish.brass);
      b(t*1.016,.093,z,.092,.01,.092,red,0,UNIT.cyl);
    }
  }
  for(const z of [-6.456,.539])b(0,.076,z,2.239,.014,.067,gold);
  for(const t of sides){
    b(4.4+.634*t,.263,3.04,.214,.497,.485,heart);
    b(4.4,.519,3.04+.123*t,1.74,.128,.239,oak,0,hewn(0,t+1));
  }
  motif(-4.64,.613,1.743,.321);
  sack(-5.062,.027,1.935);
  crate(5.61,.021,1.234);
  for(const t of sides){
    b(5.61+t*.317,.404,1.632,.094,.752,.086,iron);
    for(const y of [.124,.708])disc(5.61+t*.317,y,1.689,.079,.042,brass);
  }
  basket(5.61,.788,1.234);
  for(let j=-5;j<=5;j++)for(let k=0;k<8;k++){
    const r=hash2(j,k,13);
    b(j*.893+k%2*.324,-.026,-.318+k*.572,.876,.087+r*.012,.553,
      r>.64?0x906c65:r>.34?0x796a7b:0x716471,(r-.5)*.016,k<2?cutBlock(j+5*k,false,true):UNIT.box,0,finish.stone,0);
  }
  // A handwritten supper list, stacked kindling and trailing leaves occupy the
  // edges beside the existing outdoor supper table, away from the approach.
  const details=a.vertexCount;
  b(4.319,1.613,-.312,.856,1.043,.115,heart,0,hewn(1,9));
  b(4.319,1.613,-.231,.751,.907,.067,0x233432,0,UNIT.box,0,finish.plain);
  for(let j=0;j<4;j++){
    const y=1.863-j*.164;
    for(let k=0;k<3;k++)rod(4.057+.112*k,y,4.145+.112*k,y+.033*Math.sin(j+k),-.182,.018,0xe8d398);
    disc(4.565,y,-.176,.053,.036,gold);
  }
  place(details,.599,.131,1.084);
  for(let j=0;j<6;j++){
    const z=-2.421-j%3*.265,y=.174+.238*Math.floor(j/3);
    b(-4.31,y,z,.243,.86,.239,heart,pi/2,UNIT.cyl);
    b(-4.752,y,z,.188,.019,.185,oak,pi/2,UNIT.cyl);
  }
  bottle(-4.64,1.18,1.27,0x427269,true);
  garden(-3.424,4.102,1.063,1.137,4,true);
  for(let j=0;j<10;j++){
    const x=-3.47+Math.sin(j*.48)*.21,y=4.353-j*.117;
    for(const t of sides)b(x+.079*t,y+.047*t,1.466,.186,.312,.116,j%3?0x577128:0x909336,.671*t,UNIT.ico);
  }
  tier(details,1);
  // Attenuate pale cut faces under the porch and keep the panes amber at night.
  for(let k=start*3;k<a.pos.length;k+=3){
    const x=Math.abs(a.pos[k]),y=a.pos[k+1],z=a.pos[k+2];
    if(k>=awning*3&&k<hem*3&&a instanceof AcornHall){
      const fold=.82+.23*Math.max(0,a.nor[k+1])+.11*Math.max(0,a.nor[k+2]);
      const tension=.89+.12*Math.min(1,Math.max(0,(z+.25)/1.6));
      const shade=fold*tension*(1+.046*Math.cos(x*5.13));
      a.col[k]*=1.118*shade;a.col[k+1]*=1.103*shade;a.col[k+2]*=1.139*shade;
      continue;
    }
    if(k>=awning*3&&k<bracket*3){
      a.col[k]*=1.178;a.col[k+1]*=1.043;a.col[k+2]*=1.16;
      continue;
    }
    const pane=z>-.35&&z<.153&&x>1.49&&x<2.81&&y>4.58&&y<5.921;
    if(a.col[k]>1.24){
      if(z<-1.5&&y>1.53){a.col[k]*=.837;a.col[k+1]*=.693;a.col[k+2]*=.798;}
      if(pane){a.col[k]*=.747;a.col[k+1]*=.489;a.col[k+2]*=.254;}
      continue;
    }
    if(z<-1.62&&y<4.139){
      const fall=(d:number,r:number)=>Math.max(0,1-Math.abs(d)/r);
      const hearth=fall(a.pos[k]-stoveX,2.5)*fall(z-stoveZ-.88,2.683)*fall(y-.884,2.6);
      const glow=fall(x-2.813,1.737)*fall(z-supper(Math.sign(a.pos[k])).z,1.98)*fall(y-1.49,2.38);
      const f=.342+.616*hearth+.266*glow+.167*fall(y-1.21,.475)*fall(z+7.16,.974);
      a.col[k]*=f+.207*hearth;a.col[k+1]*=f*.867;a.col[k+2]*=f*1.217;
    }
    if(z> -1.82&&y>.83&&(x>2.475||y>4.296)&&!(x<1.522&&z>-.576)){
      const f=y>6.26?.946:y>4.35?.641:.486;
      a.col[k]*=f;a.col[k+1]*=f*.78;a.col[k+2]*=f*.934;
    }
  }
  if(a instanceof AcornHall)a.shadeHall(barX,barZ,pier,stoveX,stoveZ);
  place(start,p.x,f.y0,p.z,p.yaw);
  if(a instanceof Architecture){
    const mesh=a.mesh();mesh.name='Ironwild Acorn';
    acornWash(mesh,p,f.y0);
    // Resolve place settings at table distance. The fascia, emblem and awning
    // remain in the coarsest tier for the long sight line down the street.
    mesh.geometry.userData.detailScale=.09;
    mesh.geometry.userData.lowDetailScale=.054;
    // One shared bottle for all three shelves. Stored on the district so that
    // world culling and disposal follow the parent. No bottle shadow pass.
    const glass=new GeoAcc();
    tavernKit(glass,architectureKit(()=>glass)).bottle(0,0,0,0xc2c1be);
    // The district shader plus instance color would need 17 varyings on
    // adapters limited to 16. The small glassware only needs vertex lighting.
    // Bake a bright shoulder on the dark glass, with an amber glint under the shelf.
    for(let i=0;i<glass.col.length;i+=3){
      const key=.48+.67*Math.pow(Math.max(0,glass.nor[i+2]),5)+.23*Math.max(0,glass.nor[i+1]);
      for(let j=0;j<3;j++)glass.col[i+j]*=key;
    }
    const bottleMat=new T.MeshBasicMaterial({vertexColors:true});
    const rack=new T.InstancedMesh(glass.build(),bottleMat,bottles.length);
    rack.geometry.addEventListener('dispose',()=>rack.dispose());
    rack.name='Acorn cellar bottles';
    for(const [i,item] of bottles.entries()){
      const [x,z]=f.w(barX+item.x*barWidth,-8.882+barZ+7.14);
      rack.setMatrixAt(i,new T.Matrix4().makeScale(1,item.scale,1).setPosition(x,f.y0+item.y,z));
      rack.setColorAt(i,new T.Color(item.tint).multiplyScalar(1.467));
    }
    mesh.add(rack);
    if(lips.length){
      const edging=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xb34e4d}),lips.length);
      edging.name='Acorn verge battens';
      lips.forEach((m,i)=>edging.setMatrixAt(i,m));
      edging.geometry.addEventListener('dispose',()=>edging.dispose());
      mesh.add(edging);
    }
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(mesh.geometry);
  }
}
