import {ForgeHall,forgeWash} from './ForgeFinish';
import { furnishings } from './IronwildProps';
import {reliefs} from './IronwildReliefs';
import {hewn,turned} from './Heroic';
import { cameraPosition, cos, distance, positionGeometry, sin, smoothstep, time, vec3 } from 'three/tsl';
import { LOOK, worldMat } from '../render/Look';
import { drillRifle } from '../render/MeleeArt';
import { Architecture, cutBlock, finish } from './IronwildArchitecture';
import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { standard } from '../world/CampDetails';
import { MAT_STONE, MAT_WOOD } from '../world/Colliders';
import { architectureKit, ironwildPalette } from './IronwildKit';
import { shade, transformSince, loft, ring, tri } from '../render/creatures/Sculpt';
import { hash2 } from '../core/math';
import { site } from './Places';
import type { Workshop, Inscribe } from './Settlement';

const {oak,heart,dark,ink,iron,steel,brass,gold,red,hot,lit}=ironwildPalette;
const sides=[-1,1],pi=Math.PI;

// All dimensions in metres from Burr's walk-up point. Sculpt locally then
// rotate the whole batch once, preserving the district's primitive LOD tags.
export function ironwild(w:Workshop,sign:Inscribe){
  const p=site('armory'),f=w.frame(p.x,p.z,p.yaw);
  const shell=w.miniature?w.acc(p.x,p.z):new ForgeHall();
  let a=shell;
  const [cx,cz]=f.w(0,-5.29);
  w.paths.push([cx,cz,4.54,5.11]);
  const solid=(x:number,z:number,width:number,depth:number,h:number,y=0)=>
    w.col.addBox(...f.w(x,z),width/2,depth/2,p.yaw,f.y0+y,f.y0+y+h,MAT_WOOD);
  // One support slab per run, independent of mortar, bevels and LOD.
  const rise=.105,run=.417,lip=-1.115,deck=4*rise,lift=deck-.06;
  const treadZ=(i:number)=>lip+(i+.5)*run;
  w.col.addBox(...f.w(0,(lip-9.41)/2),4.78,(lip+9.41)/2,p.yaw,f.y0-.15,f.y0+deck,MAT_WOOD);
  for(let i=0;i<4;i++){
    w.col.addBox(...f.w(0,treadZ(i)),2.19,run/2,p.yaw,f.y0-.09,f.y0+deck-i*rise,MAT_STONE);
  }
  solid(-1.88,-1.46,1,.34,1+lift);
  solid(0,-9.29,9.6,.26,3.83);
  solid(0,-5.29,11.16,9.856,2.86,3.83);
  for(const s of sides){
    solid(s*4.8,-5.29,.27,8,3.83);
    solid(s*3.695,-1.22,2.21,.29,3.83);
    solid(s*2.852,-3.44,1.971,.977,1.1+lift);
    solid(s*3.75,-.58,2,1,1);
    solid(s*3.95,-5.95,1.05,3,2+lift);
  }
  solid(-3.28,-8,2.4,2,3.8);
  solid(1.4,-8.7,5.4,.92,1+lift);
  const [x,z]=f.w(-3.28,-7.85);
  w.world.smokers.push({x,y:f.y0+8.19,z,kind:'chimney'});
  if(!GeoAcc.geometryEnabled)return;
  sign(f,'Armory',0,3.42,.783,2.96);

  for(const [u,h,v] of [[-3.28,1.38+lift,-6.68],[2.7,2.33,.49],[-2.18,2.66,.421]]){
    const [x,z]=f.w(u,v);
    w.world.pendants.push({x,y:f.y0+h,z,fire:v<0});
  }
  const start=a.vertexCount;
  const elevation=new T.Matrix4().makeTranslation(0,lift,0);
  const raise=(from:number)=>transformSince(a,from,elevation);
  const {b,rod,disc,strap,beam,stone,windowBay,roof,arch,hangingLamp}=architectureKit(()=>a);
  hangingLamp(-2.18,2.66,.421);
  rod(-2.18,3.07,-2.64,3.284,.189,.09,iron);
  hangingLamp(2.7,2.32,.498);
  for(const t of sides){
    hangingLamp(t*1.37,2.89,-4.34);
    b(t*1.37,3.41,-4.34,.077,.392,.076,iron);
  }
  roof(6.14,6.83,.484,-.97,-10.47,9,31);
  roof(4.06,7.38,.772,1.57,-1.74,7);
  b(0,3.72,-5.31,9.67,.23,8.24,dark);
  b(0,3.864,-9.69,10.12,.27,.748,heart);
  b(0,5.27,-5.43,11.88,2.96,8.48,heart,0,UNIT.prism);
  b(0,5.535,-.66,8.38,3.47,2.12,0x725642,0,UNIT.prism);
  beam(0,3.52,-.42,9.98,.58,1.46);
  for(const s of sides){
    const x=s*2.7;
    for(const u of [x,s*4.86]){
      // The blacksmith's sign occupies local Z -0.025 in front of this post.
      const setback=u===-2.7?.32:0;
      beam(u,1.93,-.79-setback,.51,3.94,1.86);
      b(u,2.19,.13-setback,.473,2.292,.098,0x936749);
      for(const edge of sides)b(u+edge*.176,2.17,.181-setback,.021,2.262,.012,0xc08b54);
      strap(u,.91,-.79,.746,.32,1.94);
      strap(u,3.51,-.79,.801,.49,1.97);
      b(u,.36,-.77,.76,.84,2.03,ink);
      for(let j=0;j<2;j++){
        const n=1+j,d=(2.63-j*.145)/n;
        for(let k=0;k<n;k++)stone(u,.149+j*.487,-.77+(k-(n-1)/2)*d,1.25-j*.139,.504,d-.009,Math.round(u*33)+j*3+k);
      }
      for(const t of sides)for(const h of [.842,.971])disc(u+.2*t,h,.203,.071,.077,steel);
    }
    rod(x,2.41,s*1.63,3.45,s<0?-.383:-.05,.449,oak);
    rod(s*2.61,2.53,s*1.89,3.267,s<0?-.226:.102,.039,brass);
    for(const u of [1.19,1.36,1.53,1.7,1.87,2.04,2.21,2.38,2.55,2.72,2.89]){
      const h=2.84-u*.75;
      b(s*u,3.86+h*.5,.417,.163,h,.074,u<2.35?0x77573e:0x654936);
    }
    rod(s*.07,6.66,s*3.55,4.02,.45,.339,dark);
    rod(s*.73,4,s*1.41,5.28,.46,.275,heart);
    // Boxed-out bays under deep angled eyebrows, with three reveal planes.
    b(s*1.77,4.49,.486,1.295,1.345,.274,ink);
    b(s*1.77,4.46,.603,1.187,1.21,.202,heart);
    windowBay(s*1.77,4.49,.621);
    for(const t of sides){
      const x=s*1.77+t*.505;
      beam(x,4.483,.751,.13,1.081,.219);
      for(const h of [4.038,4.886])strap(x,h,.772,.159,.094,.224);
      const pitch=-t*.338;
      b(s*1.77+t*.338,5.106,.777,.88,.191,.924,iron,pitch);
      b(s*1.77+t*.338,5.177,.778,.891,.099,.97,0x64738a,pitch);
      b(s*1.77+t*.338,5.09,1.268,.865,.096,.086,brass,pitch);
      b(s*1.77+t*.371,3.821,.77,.109,.344,.358,heart);
    }
    beam(s*1.77,3.936,.77,1.396,.128,.683);
    for(let i=0;i<6;i++){
      const u=.693+.505*i;
      b(s*u,6.635-u*.747,.763,.181,.26,.691,heart,-s*.64);
      b(s*u,6.635-u*.747,1.121,.146,.175,.065,oak,-s*.64);
    }
    beam(s*2.51,4.29,.389,.23,1.074,.298);
    beam(s*1.112,4.76,.45,.215,1.903,.271);

    beam(s*1.78,3.87,.49,1.46,.171,.48);
    for(let k=0;k<4;k++)b(s*(1.154+k*.462),3.624,.548,.158,.198,.23,heart);
    b(s*3.79,1.78,-1.21,2.16,3.47,.28,0x502d27);
    // Street-facing return: broken bond, a wandering drip line and a
    // reversed corner slate. The continuous deck stays in the far LOD.
    b(s*3.991,3.879,-.55,3.014,.28,2.67,0x283449,0,UNIT.box,.24,finish.roof);
    b(s*3.979,3.56,.704,3.126,.261,.284,heart,0,hewn(0,s));
    b(s*3.979,3.68,.842,3.162,.086,.139,brass);
    for(let i=0;i<5;i++){
      const n=i%2?7:6;
      const edge=(j:number)=>j===0?2.49:j===n?5.61:2.49+(j-(i%2)*.5)*.52;
      for(let j=0;j<n;j++){
        const k=hash2(i*13+j,s,134),z=.565-i*.504+k*.066;
        b(s*(edge(j)+edge(j+1))*.5,4.022-z*.283+k*.058,z,
          edge(j+1)-edge(j)-.006,.124+.045*k,.685+k*.127,[0x394466,0x455078,0x364166][j%3],
          .084*(k-.5),reliefs.shakes[(i+j+(s+1))%3],.314+k*.104,finish.slate,1);
      }
    }
    for(const x of [3.08,4.57,5.369]){
      b(s*x,3.407,.309,.226,.454,.988,oak,0,hewn(2,s));
      b(s*x,3.424,.802,.266,.323,.143,iron,0,reliefs.buckle);
      disc(s*x,3.426,.893,.096,.096,brass);
    }
  }
  // Recessed inner arch and splayed entrance knees.
  for(const t of sides){
    const kneeZ=t<0?-.264:.18;
    rod(t*2.62,t<0?2.397:2.185,t*1.53,3.303,kneeZ,.327,oak);
    b(t*2.455,t<0?2.564:2.436,kneeZ+.194,.378,.273,.185,iron,t*.74,hewn(0,1,true));
    b(t*3.96,3.402,-.918,2.535,.238,.396,heart,0,hewn(0,3));
  }
  // Tenoned cheeks connect the projecting nameplate to the lintel.
  b(0,3.43,.553,3.26,.697,.403,dark);
  b(0,3.433,.693,3.472,.824,.167,ink);
  for(const t of sides){
    b(0,3.43+t*.352,.824,3.06,.063,.102,brass);
    b(0,3.43+t*.39,.782,2.821,.026,.083,ink);
  }
  for(const side of sides){
    strap(side*1.579,3.43,.756,.183,.64,.277);
    const column=side*2.69;
    // Mirrored scalloped knees below the sign beam.
    b(column,3.064,.391,.86,.76,.563,oak,0,side>0?reliefs.oppositeShoe:reliefs.shoe);
    b(column,3.438,.402,.735,.602,.63,ink);
    b(column,3.445,.589,.676,.555,.299,iron);
    beam(side*2.69,3.46,.439,.54,.49,.34);
    rod(side*2.67,2.566,side*1.997,3.208,.405,.221,heart);
    rod(side*2.67,2.594,side*1.997,3.236,.524,.135,oak);
    rod(side*2.66,2.518,side*1.96,3.184,.533,.041,ink);
    strap(side*2.685,1.046,.273,.659,.237,.227);
    b(column,3.46,.752,.926,.712,.209,brass,0,reliefs.escutcheon);
    b(column,3.46,.824,.87,.646,.151,iron,0,reliefs.escutcheon);
    for(const h of [3.323,3.596])for(const t of sides)disc(side*2.69+t*.264,h,.914,.119,.115,gold);
    for(const t of sides){
      b(side*1.467,3.42+t*.244,.902,.285,.103,.061,brass,t*side*.74);
      disc(side*1.346,3.42,.912,.082,.043,gold);
    }
    b(side*1.76,5.08,.384,1.34,.138,.39,heart);
  }
  // Carved backboard, suspended standard and protruding crosshead.
  beam(0,5.075,.523,1.406,2.425,.275);
  b(0,6.28,.8,1.75,.19,.492,heart);
  const hangingFlag=(x:number,y:number,z:number,size:number)=>{
    const start=a.vertexCount;
    standard(a,x,y,z,0,size,red);
    if(a instanceof Architecture)a.banner(start,x,y,size);
  };
  hangingFlag(0,6.26,1.104,1.285);
  for(const s of sides){
    rod(s*.302,4.73,s*.796,5.323,.65,.174,oak);
    b(s*.708,5.578,.797,.103,1.392,.16,heart);
    b(s*.695,6.242,1.115,.087,.156,.128,brass);
  }
  for(const s of sides){
    const angle=s*.826;
    b(-s*.055,4.181,1.228+s*.072,.188,1.171,.112,steel,angle,reliefs.blade);
    b(s*.405,3.752,1.228+s*.072,.112,.319,.104,heart,angle,hewn(1,0));
    b(s*.321,3.839,1.268+s*.072,.469,.154,.15,gold,angle,reliefs.guard);
    disc(s*.524,3.648,1.237+s*.072,.149,.147,brass);
  }

  // Projecting timber returns close the side eaves.
  for(const side of sides){
    b(side*4.263,3.439,-.421,1.61,.174,2.109,heart);
    for(let j=0;j<4;j++)b(side*(3.19+j*.51),3.409,.449,.162,.233,.494,dark);
  }
  // Continuous backing behind the individual side planks.
  for(const s of sides)b(s*4.8,1.87,-5.255,.14,3.72,8.14,heart,0,UNIT.box,0,finish.plain,0);
  // Deep reveals, return walls and gusseted rear truss.
  b(0,1.9,-9.29,9.72,3.8,.26,0x635249);
  for(let j=0;j<19;j++){
    const z=-1.33-j*.435;
    b(0,.015+lift,z,9.6,.09,.431,shade(oak,.68+.31*hash2(j,3,8)));
    for(const s of sides)b(s*4.8,1.85,z,.28,3.78,.433,j%3?0x654f41:0x584636);
  }
  for(const s of sides){
    for(const y of [.65,2.93,3.58]){
      b(s*4.81,y,-5.3,.49,.19,8.57,dark);
      b(0,y,-9.45,9.72,.19,.19,heart);
    }
    for(let i=0;i<6;i++){
      const z=-1.76-i*1.408;
      stone(s*4.82,.205,z,1.048,.614,1.398,i+5);
      stone(s*4.82,.648,z+.14,.886,.352,1.406,i+15);
    }
    for(let i=0;i<9;i++){
      const z=-1.58-i*.936;
      if(i%2===0){
        b(s*4.81,1.93,z,.6,3.71,.32,heart);
        b(s*4.81,2.87,z,.68,.34,.44,iron);
        rod(s*4.69,2.65,s*3.49,3.64,z,.22,oak);
        b(0,3.55,z,9.48,.22,.27,heart);
      }else{
        b(s*4.95,2.13,z,.19,1.47,1.29,dark);
        b(s*5.04,2.16,z,.09,1.21,1.06,lit);
        b(s*5.11,2.16,z,.12,1.28,.074,iron);
        b(s*5.11,2.31,z,.12,.083,1.19,iron);
        b(s*5.1,1.46,z,.31,.14,1.39,oak);
      }
    }
    const rear=a.vertexCount;
    for(const u of [1.25,4.65])beam(s*u,1.91,9.49,.34,3.82,.35);
    windowBay(s*2.31,2.13,9.49);
    rod(s*4.65,3.6,s*.04,6.45,9.65,.26,dark);
    rod(s*4.55,2.85,s*3.13,.7,9.55,.21,heart);
    for(let i=0;i<5;i++)stone(s*(i+.5)*.98,.26,9.46,.96,.64,.52,i+3);
    transformSince(a,rear,new T.Matrix4().makeRotationY(pi));
  }
  for(const s of sides){
    rod(s*.82,4.11,s*1.89,5.34,-9.751,.157,oak);
    strap(s*4.65,3.36,-9.5,.424,.321,.489);
    for(let j=0;j<3;j++)b(s*(1.56+j*.38),4.37,-9.714,.068,.666,.091,heart);
  }
  standard(a,0,5.76,-10.1,pi,1.31,red);
  hangingFlag(0,3.42,-8.94,1.54);
  // Broken-bond granite treads. Each course has a recessed riser,
  // overhanging bullnose and fine picked edge above the dark drip groove.
  b(0,.138,-5.26,9.53,.424,8.29,ink);
  for(let i=0;i<4;i++){
    const top=deck-i*rise,z=treadZ(i),n=3+i%2;
    b(0,top*.5-.021,z+.028,4.29,top+.007,run+.049,0x302831);
    const seam=(j:number)=>-2.173+4.346*j/n+(j===0||j===n?0:(hash2(i,j,95)-.5)*.238);
    for(let j=0;j<n;j++){
      const left=seam(j),right=seam(j+1),x=(left+right)*.5,width=right-left-.011;
      const seed=i*19+j,k=hash2(seed,5,103);
      const tone=[0xa09588,0x847d7b,0x93888a,0x857972][Math.floor(k*4)];
      b(x,top-.137,z,width,.198,run-.006,tone,0,cutBlock(seed,false,true),0,finish.stone,0);
      b(x,top-.054,z+.026+k*.017,width,.108,run+.062,shade(tone,1.105),0,cutBlock(seed+3,false,true),0,finish.stone,1);

      b(x,top-.092,z+run*.5+.046,width*.946,.014,.013,ink,0,UNIT.box,0,finish.plain,2);
    }
    for(const t of sides){
      const x=t*2.415;
      stone(x,top*.5+.061,z,.688,top+.245,run+.035,241+t+i*9);
      b(x,top+.228,z,.666,.215,.451,0xa3998f,0,cutBlock(i*2+t),.245,finish.stone);
      if(i===0||i===3){
        b(x,top+.262,z,.676,.198,.117,iron,0,UNIT.box,.245);
        for(const u of sides)b(x+u*.149,top+.371,z,.062,.044,.062,gold,0,UNIT.cyl6);
      }
    }
  }
  b(0,.074+lift,-4.41,2.21,.018,6.35,red);
  for(const s of sides){
    b(s*1.017,.086+lift,-4.41,.045,.012,6.32,gold);
    b(0,.086+lift,-4.41+s*3.06,2.05,.012,.04,gold);
    for(let i=0;i<12;i++){
      const k=hash2(i,s,1);
      b(s*(5.25+k*.36),.07,-1.21-i*.74,.31+k*.41,.18+k*.33,.55,0x786b65,0,UNIT.ico);
      for(let j=-1;j<=1;j++)b(s*5.39,.19,-1.1-i*.74,.14,.29+k*.36,.12,j?0x758338:0xa89636,j*.52,UNIT.cone4);
    }
  }
  // Fan the approach into the road. Vary the widths and break the outer
  // course into small remnants rather than terminating on a straight seam.
  for(let row=0;row<4;row++){
    const n=[8,7,9,6][row],span=[4.27,4.51,4.68,4.29][row];
    const edge=(j:number)=>span*(j/n-.5)+.218*(hash2(row,j,323)-.5);
    for(let j=0;j<n;j++){
      const k=hash2(row,j,431),x=(edge(j)+edge(j+1))*.5;
      const depth=row===3?.165+.224*k:.395+.037*k;
      const z=.762+.402*row+(row===3?-.113+.132*k:.016*k);
      const tone=[0x968575,0x756a63,0xa8947e,0x857a72,0x968881][Math.floor(k*5)];
      b(x,-.052+.011*k,z,edge(j+1)-edge(j)-.014,.168,depth,tone,(k-.5)*.016,
        cutBlock(row*11+j,false,true),0,finish.stone,1);
    }
  }
  for(const s of sides)for(let i=0;i<15;i++){
    const k=hash2(i,s,74),x=s*(2.19+k*.35),z=.748+i*.085;
    b(x,.003,z,.057+k*.124,.056+.051*k,.119,0x806f5e,k,UNIT.ico,0,finish.stone,2);
  }
  // Broken apron only. The amber soil fans tuck under the paving and fade
  // into small moss islands. Keep the central approach and smith lane clear.
  const tuft=(x:number,y:number,z:number,k:number)=>{
    for(let j=-2;j<=2;j++){
      const lean=.086*j,h=(.24-.053*Math.abs(j))*(.76+k);
      tri(a,[x-.046,y,z+j*.035],[x+.046,y,z+j*.035],
        [x+lean,y+h,z+.065],j%2?0x91a541:0x556739);
    }
  };
  for(const t of sides){
    for(let j=0;j<7;j++){
      const k=hash2(j,t,784),x=t*(2.335+.356*k),z=.593+.235*j;
      b(x,-.05+k*.012,z,.688+k*.331,.122,.59,0xb38a56,0,cutBlock(j),0,finish.plain,1);
      if(j%2===0){
        b(x,.009,z,.385,.066,.264,0x757634,0,cutBlock(j+2),0,finish.plain,2);
        tuft(x,.042,z,k*.69);
      }
    }
    for(let i=0;i<6;i++){
      const k=hash2(i,t,193),x=t*(5.23+.62*k),z=.46+i*.146;
      b(x,.028,z,.962-.361*k,.276+.55*k,.783,0x746b6a,.26*(k-.45),cutBlock(4+i),0,finish.stone,1);
      tuft(x+t*.31,.044,z+.284,k);
      b(x+t*.218,.038,z+.28,.538,.147,.422,0x647438,0,cutBlock(i),0,finish.plain,2);
    }
  }
  for(const [x,z] of [[-1.83,1.354],[1.79,1.737],[-1.48,2.02],[.913,1.969]]){
    b(x,.018,z,.207,.049,.133,0x7c8237,0,cutBlock(2),0,finish.plain,2);
    tuft(x,.035,z,.027);
  }
  const rug=a.vertexCount;
  standard(a,0,0,0,0,1.13,red);
  // Sink the hanging rod into the runner and flatten its embroidery.
  for(let i=rug;i<a.vertexCount;i++)a.pos[i*3+2]=i<rug+UNIT.box.attributes.position.count?-.06:a.pos[i*3+2]*.55;
  transformSince(a,rug,new T.Matrix4().makeRotationX(-pi/2).setPosition(0,.096+lift,-3.41));

  const {crate,shield,barrel,armor}=furnishings(a,architectureKit(()=>shell));
  // Loose apron stones and tufts keep clear of the interactive smith bench.
  for(const s of sides){
    for(let j=0;j<7;j++){
      const k=hash2(j,s,87),x=s*(4.681+k*.628),z=.431+j*.143;
      stone(x,.031,z,.236+k*.35,.175+k*.21,.291,j+12);
      for(const t of sides)b(x+t*.135,.206,z+.122,.119,.227+k*.34,.121,
        j%2?0x929137:0x526c39,t*.594,UNIT.cone4,0,finish.plain,2);
    }
  }
  // Left receiving bay. The live smith's station occupies the apron.
  beam(-4.94,1.36,.76,.273,2.72,.296);
  stone(-4.94,.196,.76,.634,.641,.655,13);
  strap(-4.94,.51,.76,.282,.19,.282);
  rod(-4.94,1.96,-4.34,2.58,.74,.135,heart);
  for(let j=0;j<7;j++){
    const x=-4.82+j*.333;
    b(x,3.035,-.18,.341,.075,1.98,j%2?0x992128:red,0,UNIT.box,.325);
    b(x,2.658,.753,.34,.175,.07,j%2?0x992128:red);
    b(x,2.575,.753,.346,.037,.083,brass);
  }
  b(-3.82,2.68,.69,2.25,.109,.111,heart);
  for(const x of [-4.87,-3.84,-2.8]){
    strap(x,2.68,.745,.172,.283,.202);
    b(x,3.025,-.173,.064,.086,1.98,brass,0,UNIT.box,.325);
  }
  // The cloth slopes down from the lintel. Keep the crest on its plane.
  const canopy=a.vertexCount;
  standard(a,0,0,0,0,.742,red);
  transformSince(a,canopy,new T.Matrix4().makeRotationX(.325-pi/2).setPosition(-3.84,3.189,-.379));
  crate(-4,.06,-.63);crate(-3.51,.84,-.63);
  shield(-4.21,1.34,-.13);
  const benches=a.vertexCount;
  for(const s of sides){
    b(s*2.852,.56,-3.44,1.971,1,.977,heart);
    beam(s*2.852,1.06,-3.44,2.106,.15,1.122);
    const ax=s*2.73,az=-3.44;
    const foot=(y:number,r:number,d:number)=>ring('y',[ax,y,az],r,d,8);
    loft(a,[foot(1.136,.364,.211),foot(1.204,.29,.172),foot(1.28,.181,.12),foot(1.413,.334,.189)],iron);
    loft(a,[ring('x',[ax-s*.41,1.464,az],.082,.177,8),ring('x',[ax-s*.774,1.477,az],.018,.028,8)],steel,{capEnd:true});
    for(const t of sides){
      beam(ax+t*.787,.568,-2.96,.154,.926,.149);
      strap(ax+t*.787,.211,-2.964,.191,.143,.198);
    }
    b(s*2.73,1.47,-3.44,.89,.16,.44,steel);
    b(s*2.73,1.556,-3.44,.89,.024,.43,iron);
    for(let i=0;i<5;i++)b(s*3.49,1.19+i*.101,-3.44,.33,.096,.46,i%2?steel:brass);
    for(let i=0;i<3;i++)crate(s*3.99,.07,-4.91-i*1.15);
    for(let i=0;i<2;i++){
      const z=-5.33-i*1.25;
      b(s*4.5,1.72,z,.34,.157,.66,heart);
      const first=a.vertexCount;
      shield(0,0,0);
      transformSince(a,first,new T.Matrix4().makeRotationY(-s*pi/2).setPosition(s*4.29,1.79,z));
    }
  }
  raise(benches);
  barrel(4.486,.285,.344,.715);
  // Store against the right return, within the existing service bay.
  crate(4.12,.04,-1.19);
  const kegs=a.vertexCount;
  barrel(-4.18,-3.91,.389,1.087);
  barrel(3.45,-7.55,.385,.977);
  raise(kegs);
  beam(3.77,.81,-.56,2.08,.22,1.21);
  b(3.77,.39,-.62,1.98,.74,1.02,heart);
  armor(3.32,-.44,0xb07639);armor(4.19,-.46,0x858693);
  hangingFlag(2.98,3.26,.36,.57);
  shield(2.931,.727,.477);
  const fittings=a.vertexCount;
  // Polearms with faceted heads and brass sockets.
  for(let i=0;i<5;i++){
    const x=-2.22+i*.166,h=1.92+Math.sin(i*2)*.16;
    b(x,h/2,-1.46,.059,h,.06,oak,0,UNIT.cyl6);
    b(x,h,-1.46,.11,.175,.113,brass);
    turned(a,'y',x,h,-1.46,[[.039,.036],[.144,.093],[.201,.081],[.518,.004]],4,steel);
  }
  for(const y of [.23,.79])b(-1.88,y,-1.34,1,.112,.16,heart);

  for(const side of sides){
    const x=-1.88+.445*side;
    b(x,.533,-1.435,.136,1.001,.201,oak,-side*.091,hewn(1,side));
    b(x,.092,-1.465,.197,.188,.623,iron,0,hewn(2,1,true));
    rod(x,.203,x-side*.279,.746,-1.346,.117,oak);
  }
  // Rear weapons wall and ammunition counter.
  b(2.68,.54,-8.68,3.55,.96,.91,heart);
  beam(2.68,1.05,-8.68,3.68,.16,1);
  for(const y of [1.38,2.26])b(2.68,y,-9.03,3.66,.12,.13,oak);
  for(let i=0;i<4;i++){
    const x=1.19+i*.304;
    b(x,2.09,-8.81,.115,.97,.081,steel);
    b(x-.037,2.09,-8.76,.023,.97,.014,0xffebbf);
    b(x,2.567,-8.81,.147,.29,.098,steel,0,UNIT.ico);
    b(x,2.09,-8.763,.018,.91,.012,iron);
    b(x,1.57,-8.81,.33,.069,.119,brass);
    b(x,1.37,-8.81,.073,.329,.088,dark);
    disc(x,1.19,-8.81,.092,.091,gold);
  }
  for(let j=0;j<8;j++)b(2.55+j*.098,1.263,-8.32,.074,.24,.077,brass,0,UNIT.cyl6);
  for(let j=0;j<3;j++)b(3.84,1.19,-8.32-j*.137,.117,.59,.117,0xf2ce92,pi/2,UNIT.cyl);

  const rifle=drillRifle(false);
  for(let j=0;j<4;j++){
    const first=a.vertexCount;
    for(const [attr,key] of [['position','pos'],['normal','nor'],['color','col']] as const){
      const data=rifle.getAttribute(attr);
      for(let i=0;i<data.count;i++)a[key].push(data.getX(i),data.getY(i),data.getZ(i));
    }
    transformSince(a,first,new T.Matrix4().makeRotationFromEuler(new T.Euler(pi/2,pi/2,0,'YXZ'))
      .scale(new T.Vector3(1.34,1.34,1.34)).setPosition(2.68+j*.43,1.59,-8.79));
  }

  // Oak staves, split counter fronts and a repair bench with a clamped blade.
  for(let j=0;j<22;j++){
    const x=-4.53+j*.43;
    b(x,1.85,-9.126,.412,3.43,.036,j%3?0x654036:0x57362c);
    b(x-.18,1.85,-9.103,.012,3.39,.018,0x926045);
  }
  for(const x of [-1.12,1.12,4.43])beam(x,1.84,-9,.142,3.47,.189);
  for(let j=0;j<4;j++){
    const x=1.39+j*.866;
    b(x,.561,-8.19,.798,.785,.107,oak);
    b(x,.565,-8.128,.712,.649,.045,heart);
    strap(x,.78,-8.092,.24,.128,.075);
    b(x,.394,-8.096,.716,.041,.04,dark);
  }
  for(const y of [.17,3.49])b(0,y,-8.98,9.3,.15,.16,heart);
  crate(-1.42,.075,-8.48);
  for(const s of sides){
    const x=s*2.36;
    b(x,1.197,-3.05,.76,.056,.12,steel);
    b(x+s*.397,1.196,-3.05,.045,.11,.286,gold);
    b(x+s*.555,1.196,-3.05,.282,.087,.087,dark);
    for(const t of sides)b(x+t*.127,1.188,-3.071,.076,.16,.24,iron);
    b(x,1.056,-2.826,.33,.209,.169,iron);
    disc(x,1.055,-2.713,.122,.145,brass);
    rod(x-.138,.902,x+.138,1.21,-2.65,.037,steel);
    for(let j=0;j<6;j++)b(x+.47*s,1.144,-3.256-j*.073,.156,.009,.018,dark,.01);
  }
  raise(fittings);
  const moving=w.miniature?shell:new GeoAcc();
  // Firebox, flue and hot-air return.
  const fx=-3.28;
  const stack=a.vertexCount;
  b(fx,3.55,-7.85,1.21,7.1,1.21,ink);
  for(let j=0;j<6;j++)for(const side of sides){
    const split=j%2===0;
    stone(fx+(split?side*.36:0),4.79+j*.408,-7.85+(split?0:side*.36),split?.718:1.433,.397,split?1.433:.718,j*3+side);
  }
  b(fx,7.49,-7.85,1.25,.56,1.26,hot);
  for(let i=-2;i<=2;i++)for(const s of sides){
    b(fx+i*.298,7.49,-7.85+s*.644,.096,.581,.115,dark);
    b(fx+s*.644,7.49,-7.85+i*.298,.115,.581,.096,dark);
  }
  for(const y of [7.16,7.81,8.05]){
    b(fx,y,-7.85,1.57,.206,1.59,iron);
    b(fx,y+.105,-7.85,1.59,.037,1.612,brass);
  }
  b(fx,8.091,-7.85,1.286,.076,1.286,ink);
  for(const s of sides){
    b(fx+s*.705,8.163,-7.85,.199,.193,1.596,iron);
    b(fx,8.163,-7.85+s*.705,1.23,.193,.199,iron);
  }
  for(let j=0;j<2;j++){
    const x=fx-1.05-j*.36;
    b(x,4.18,-7.85,.29,3.26-j*.72,.29,iron,0,UNIT.cyl);
    for(const y of [5.42,5.73])b(x,y-j*.36,-7.85,.36,.115,.36,brass,0,UNIT.cyl);
  }
  transformSince(a,stack,new T.Matrix4().makeScale(1.394,1.074,1.394)
    .setPosition(-.394*fx,-.249,.394*7.85));
  for(const t of sides){
    b(fx+t*.517,8.606,-7.85,.683,.656,.773,iron,0,hewn(1,1,true));
    b(fx+t*.517,8.914,-7.85,.809,.151,.893,brass,0,hewn(1,1,true));
  }
  const hearth=a.vertexCount;
  b(fx,.53,-7.65,2.31,.96,1.79,iron);
  b(fx,1.58,-7.62,1.76,1.24,1.39,ink);
  b(fx,1.46,-6.91,1.59,.82,.055,0x481e1a);
  // The radial joints follow the firebox.
  arch(fx,1.267,-6.597,.851,.679);
  for(const s of sides){
    stone(fx+s*.994,.403,-6.666,.59,.868,.791,3+s);
    b(fx+s*.899,1.296,-6.609,.412,.091,.463,iron);
  }
  for(let j=0;j<7;j++)b(fx-.564+j*.183,1.134,-6.493,.127,.126,.182,ink,0,UNIT.ico);
  for(const s of sides)b(fx+s*.99,1.7,-7.54,.34,1.49,1.58,iron);
  for(let i=0;i<4;i++)b(fx,2.19+i*.23,-7.61,2.52-i*.31,.24,1.96-i*.14,i===0?brass:iron);
  raise(hearth);
  a=moving;
  const coals=a.vertexCount;
  for(let i=0;i<12;i++){
    const k=hash2(i,3,6);
    b(fx-.589+i*.107,1.26,-6.79,.21,.34+k*.65,.22,i%3?hot:lit,k-.5,UNIT.ico);
  }
  for(let i=0;i<6;i++)b(fx-.5+i*.19,1.72+hash2(i,3,15)*.21,-6.71,.031,.069,.028,hot,0,UNIT.ico);
  raise(coals);
  a=shell;
  const vents=a.vertexCount;
  for(const y of [.27,1.04])b(fx,y,-7.61,2.42,.16,1.97,dark);
  for(const s of sides)for(let i=0;i<4;i++)b(fx+s*(.2+i*.18),.67,-6.74,.093,.39,.09,hot);
  raise(vents);
  // Derrick supported by a transverse saddle over the right rafters.
  const mast=3.64,mz=-2.43;
  b(mast,4.86,mz,1.73,.436,1.635,heart);
  b(mast,5.49,mz,.895,2.96,.966,oak);
  for(const y of [4.96,5.43,6.62])strap(mast,y,mz,.862,.318,.927);
  for(const s of sides){
    rod(mast,5.66,mast+s*.621,4.926,mz,.251,iron);
    b(mast+s*.412,5.352,mz,.106,.871,.35,brass,s*.483);
  }
  for(let j=0;j<7;j++)disc(3.76,5.31,-2.84+j*.122,1.142,.125,j%2?iron:heart);
  for(const x of [4.09,6.47]){
    const y=6.47+(x-3.02)*.383;
    b(x,y,mz,.378,.886,.918,brass,.365);
    for(const t of sides)disc(x,y+t*.168,mz+.48,.117,.105,steel);
  }
  rod(3.02,6.47,6.882,7.944,mz,.682,oak);
  rod(mast,5.38,6.412,7.714,mz,.243,iron);
  rod(3.09,6.846,6.922,8.289,mz,.144,dark);
  function pulley(x:number,y:number){
    turned(a,'z',x,y,mz,[[-.502,.396],[-.433,.46],[-.303,.45],[-.235,.31],
      [.235,.31],[.303,.45],[.433,.46],[.502,.396]],12,iron);
    turned(a,'z',x,y,mz,[[.501,.363],[.563,.348],[.607,.306]],12,brass);
    disc(x,y,mz+.612,.487,.063,dark);
    turned(a,'z',x,y,mz,[[.638,.177],[.693,.156],[.754,.104]],8,gold);
    for(let i=0;i<6;i++){
      const r=i*pi/3;
      b(x+.228*Math.cos(r),y+.228*Math.sin(r),mz+.642,.201,.075,.063,iron,r);
    }
  }
  pulley(3.07,6.49);pulley(3.66,6.7);pulley(6.882,7.944);pulley(3.76,5.31);
  a=moving;
  for(let i=0;i<11;i++){
    const y=7.694-i*.116;
    const first=a.vertexCount;
    for(const t of sides){
      b(t*.054,0,0,.059,.149,.063,iron);
      b(0,t*.071,0,.144,.058,.063,i%3?iron:brass);
    }
    transformSince(a,first,new T.Matrix4().makeRotationY(i%2?1.18:-.33).setPosition(6.922,y,mz));
  }
  for(const s of sides)rod(6.882,6.444,6.882+s*.44,6.244,mz,.047,iron);
  rod(6.922,6.464,7.052,6.294,mz,.081,iron);
  rod(7.052,6.294,6.812,6.234,mz,.086,iron);
  rod(6.812,6.234,6.732,6.394,mz,.08,iron);
  standard(a,6.882,6.244,mz,0,.94,red);
  a=shell;
  disc(3.76,5.31,-2.04,1.19,.41,dark);
  disc(3.76,5.31,-1.79,1.035,.136,iron);
  a=moving;
  const pivot=a.vertexCount;
  for(let j=0;j<14;j++){
    const r=j*pi/7;
    b(.588*Math.cos(r),.588*Math.sin(r),0,.198,.139,.172,brass,r);
    b(.48*Math.cos(r),.48*Math.sin(r),0,.119,.237,.167,oak,r);
    if(j%2===0)rod(0,0,.51*Math.cos(r),.51*Math.sin(r),0,.083,brass);
  }
  disc(0,0,.088,.342,.166,iron);
  disc(0,0,.194,.196,.09,gold);
  transformSince(a,pivot,new T.Matrix4().makeTranslation(3.76,5.31,-1.64));
  const placement=new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x,f.y0,p.z);
  if(shell instanceof ForgeHall)shell.shadeForge();
  transformSince(shell,start,placement);
  if(shell instanceof Architecture){
    const mesh=shell.mesh();
    forgeWash(mesh,p,f.y0);
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(mesh.geometry);
  }
  if(moving===shell)return;

  // A single unshadowed draw for the moving parts. Local X separates the
  // three mechanisms, so no extra per-vertex attribute or frame loop is needed.
  const geometry=moving.build(),material=worldMat.clone();
  const v=positionGeometry,delta=v.xy.sub(vec3(3.76,5.31,0).xy);
  const near=smoothstep(17,39,distance(cameraPosition,vec3(cx,f.y0+3,cz))).oneMinus()
    .mul(LOOK.windOn).mul(LOOK.detail);
  const angle=sin(time.mul(.51)).mul(.38).mul(near);
  const gear=vec3(delta.x.mul(cos(angle)).sub(delta.y.mul(sin(angle))).add(3.76),
    delta.x.mul(sin(angle)).add(delta.y.mul(cos(angle))).add(5.31),v.z);
  const sway=v.y.negate().add(7.3).max(0).mul(sin(time.mul(1.33))).mul(.039).mul(near);
  const chain=v.add(vec3(sway,0,sway.mul(.34)));
  const flame=v.add(vec3(0,sin(v.x.mul(17).add(time.mul(8))).mul(v.y.sub(1+lift).max(0)).mul(.21).mul(near),0));
  material.positionNode=v.x.lessThan(0).select(flame,v.x.greaterThan(5).select(chain,gear));
  const motion=new T.Mesh(geometry,material);
  motion.name='Armory hoist and hearth';
  motion.applyMatrix4(placement);
  geometry.boundingSphere!.radius+=.28;
  w.world.scenery.add(motion);
}
