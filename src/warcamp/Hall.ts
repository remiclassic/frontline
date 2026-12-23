import * as T from 'three/webgpu';
import {GeoAcc,UNIT} from '../world/Geo';
import {MAT_STONE,MAT_WOOD} from '../world/Colliders';
import {transformSince} from '../render/creatures/Sculpt';
import {site} from './Places';
import {Architecture,finish} from './IronwildArchitecture';
import {architectureKit,ironwildPalette} from './IronwildKit';
import {ceremony} from './IronwildCeremony';
import {furnishings} from './IronwildProps';
import {pennon} from './IronwildCloth';
import {turned} from './Heroic';
import type {Workshop,Inscribe} from './Settlement';

const {gold,brass,heart,oak,dark,red,ink}=ironwildPalette;
const sides=[-1,1],pi=Math.PI,cream=0xe5b17b;
const cases=[-3.28,-5.351,-7.422];

export function buildHall(w:Workshop,sign:Inscribe){
  const p=site('hall'),f=w.frame(p.x,p.z,p.yaw);
  const solid=(x:number,z:number,l:number,d:number,h:number,y=0,m=MAT_STONE)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,p.yaw,f.y0+y,f.y0+h,m);
  w.paths.push([...f.w(0,-5.29),4.54,5.11]);
  solid(0,-9.29,9.6,.26,5.421);
  solid(0,-5.29,11.16,9.856,9.537,5.411,MAT_WOOD);
  solid(0,-8.61,2.22,1.28,1.36);
  for(const s of sides){
    solid(s*4.8,-5.29,.27,8,5.421);
    solid(s*3.695,-1.22,2.21,.29,5.421);
    for(const z of cases)solid(s*3.311,z,1.087,1.102,1.228,0,MAT_WOOD);
    solid(s*2.57,-.91,.66,.71,4.8,0,MAT_WOOD);
    for(const z of [-1.99,-8.437])solid(s*2.287,z,.63,.63,1.34);
  }
  if(!GeoAcc.geometryEnabled)return;
  sign(f,p.name,0,4.58,-.154,5.09);
  const a=w.miniature?w.acc(p.x,p.z):new Architecture(),start=a.vertexCount;
  const kit=architectureKit(()=>a),{b,stone,rod,disc,casement,garden,roof,hangingLamp,arch}=kit;
  const {champion,brazier,laurel,display}=ceremony(a,kit);
  const {shield}=furnishings(a,kit);
  const turn=(first:number,x:number,y:number,z:number,yaw=0)=>
    transformSince(a,first,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
  const wall=(x:number,y:number,z:number,l:number,h:number,d:number)=>
    b(x,y,z,l,h,d,cream,0,UNIT.box,0,finish.plaster,0);
  function windowAt(x:number,y:number,z:number,l:number,h:number,yaw=0){
    const n=a.vertexCount;
    casement(l,h,false);
    b(0,-h*.19,.22,l,.067,.08,heart);
    turn(n,x,y,z,yaw);
  }
  function tower(x:number){
    const z=-5.96,t=a.vertexCount;
    const profile=(points:number[][],c:number)=>turned(a,'y',x,0,z,points,8,c,pi/8);
    profile([[5.16,1.61],[5.72,1.72],[10.37,1.63],[10.64,1.811]],cream);
    for(let i=0;i<8;i++){
      const r=(i+.5)*pi/4;
      b(x+1.656*Math.cos(r),8.075,z+1.656*Math.sin(r),.206,5.17,.206,heart);
    }
    for(const h of [5.65,10.13,10.437])profile([[h-.14,1.718],[h,1.945],[h+.14,1.912]],heart);
    profile([[10.49,2.088],[10.625,2.153],[10.751,2.046]],brass);
    for(let i=0;i<6;i++){
      const y=10.695+i*.486,r=2.066-i*.3;
      profile([[y-.071,r+.012],[y+.018,r+.026]],0x162b42);
      profile([[y+.018,r+.026],[y+.076,r],[y+.55,r-.352]],i%2?0x234762:0x305b73);
      for(let j=0;j<8;j++){
        const angle=j*pi/4;
        const n=a.vertexCount;
        b(i%2?.114:-.115,y+.239,.924*r-.104,.029,.519,.032,0x162b42,0,UNIT.box,-.528,finish.slate);
        turn(n,x,0,z,angle);
      }
    }
    profile([[13.545,.367],[13.683,.405],[13.785,.243],[14.226,.208],[14.43,.01]],gold);
    if(a instanceof Architecture)a.tierSince(t,0);
    for(const h of [7.229,9.75])profile([[h-.06,1.684],[h+.08,1.694]],heart);
    windowAt(x+Math.sign(x)*1.55,8.456,z,.644,1.784,Math.sign(x)*pi/2);
  }

  // The roof meets solid gable ends above the open hammerbeam ceiling.
  wall(0,2.721,-9.29,9.762,5.45,.29);
  for(const z of [-.862,-9.298]){
    b(0,7.361,z,11.51,4.322,.535,cream,0,UNIT.prism,0,finish.plaster,0);
    b(0,5.249,z,10.366,.53,.79,heart);
    for(const s of sides){
      b(s*1.148,6.795,z+.251,.26,3.14,.363,heart);
      rod(s*.18,5.365,s*1.187,7.886,z+.336,.174,oak);
      rod(s*2.959,5.367,s*1.131,7.775,z+.437,.219,heart);
      rod(s*4.39,5.249,s*2.815,7.202,z+.219,.171,heart);
    }
  }
  roof(5.699,9.625,.766,-.368,-10.13,9,37,'gable');
  for(const s of sides){
    tower(s*3.82);
    wall(s*4.8,2.761,-5.29,.284,5.535,8.23);
    wall(s*3.695,2.667,-1.22,2.264,5.35,.305);
    b(s*4.789,5.392,-5.254,.555,.637,9.56,heart);
    for(const y of [.427,1.117,3.132,4.791])b(s*4.827,y,-5.29,.397,.219,8.33,heart);
    for(let i=0;i<5;i++){
      const z=-1.282-2*i;
      b(s*4.8,2.77,z,.523,5.56,.353,heart);
      for(let j=0;j<2;j++)stone(s*4.8,.203+j*.39,z,.727,.424,.637,i*2+j);
      if(i<4){
        windowAt(s*4.953,2.23,z-1,1.051,1.39,s*pi/2);
        for(let n=0;n<2;n++)stone(s*4.807,.309,z-.5-n,.456,.62,.99,n+i);
      }
      rod(s*4.748,4.427,s*2.823,5.866,z,.223,oak);
      rod(s*4.845,5.568,0,9.273,z,.274,heart);
    }
    for(const x of [2.584,4.813]){
      const u=x*s;
      b(u,2.69,-.941,.543,5.36,.641,heart);
      b(u,2.721,-.618,.307,4.518,.073,oak);
      for(let i=0;i<2;i++)stone(u,.239+i*.448,-.948,.913-i*.122,.483,.906-i*.103,i+3);
      for(const y of [.927,3.817,4.991]){
        b(u,y,-.937,.646,.19,.763,brass);
        disc(u,y,-.532,.114,.087,gold);
      }
      rod(u,4.012,u+(x>4?-s:s)*.995,5.132,-.828,.244,heart);
    }
    windowAt(s*3.702,2.105,-1.02,1.398,1.594);
    windowAt(s*1.947,6.292,-.541,.904,1.343);
    garden(s*3.707,1.019,-.688,1.725,9);
    for(const y of [.488,3.219])b(s*3.711,y,-.986,2.142,.194,.317,heart);
    hangingLamp(s*2.823,3.491,-.127);
    f.hang?.(s*2.823,3.974,-.128,.476);
    for(const z of [-1.99,-8.437]){
      brazier(s*2.287,z);
      const [x,v]=f.w(s*2.287,z);
      w.world.pendants.push({x,y:f.y0+1.51,z:v,fire:true});
    }
    for(let j=0;j<3;j++){
      const z=cases[j],n=a.vertexCount;
      display(j);
      turn(n,s*3.311,0,z,-s*pi/2);
      b(s*4.565,2.757,z,.416,5.496,.375,heart);
      b(s*3.846,4.429,z,1.76,.134,.126,brass);
      pennon(a,kit,s*3.393,4.379,z+.068,.986);
    }
    const n=a.vertexCount;
    shield(0,2.581,0);
    turn(n,s*4.532,0,-4.291,-s*pi/2);
  }
  // Rear elevation faces the gate path. Mirror the upper light and braces.
  for(const s of sides){
    windowAt(s*1.934,6.306,-9.613,.897,1.313,pi);
    rod(s*3.985,5.37,s*2.674,6.792,-9.643,.21,heart);
    rod(s*2.433,1.128,s*4.691,4.978,-9.497,.184,heart);
    b(s*4.765,2.688,-9.389,.403,5.27,.42,heart);
    for(const y of [1.029,4.685])b(s*2.398,y,-9.46,4.812,.194,.306,heart);
    for(const z of [-2.124,-4.239,-6.324,-8.411]){
      b(s*4.597,2.582,z,.251,5.118,.223,oak);
      b(s*4.58,1.193,z,.326,.151,.354,brass);
    }
    for(const y of [1.18,3.771])b(s*4.604,y,-5.294,.266,.179,7.964,heart);
    b(s*3.345,2.613,-9.086,.215,4.959,.295,heart);
    rod(s*2.106,3.156,s*3.285,4.668,-9.042,.185,oak);
    b(s*2.823,3.886,-.525,.174,.158,1.094,heart);
  }
  b(0,2.79,-9.508,.282,4.84,.321,heart);
  for(const s of sides){
    rod(0,1.089,s*2.368,4.655,-9.519,.162,heart);
    windowAt(3.601*s,2.768,-9.714,1.088,1.598,pi);
  }
  const rear=a.vertexCount;
  pennon(a,kit,0,7.763,0,1.468);
  turn(rear,0,0,-9.799,pi);
  garden(3.714,5.132,-.368,1.786,13,true);
  garden(4.009,4.871,-.397,1.241,7,true);
  const crest=a.vertexCount;
  pennon(a,kit,0,8.235,.106,1.892);
  laurel(0,6.147,.29,.685);
  if(a instanceof Architecture)a.tierSince(crest,0);
  // Tapered sign ends frame the shared text atlas.
  b(0,4.575,-.49,5.689,1.148,.53,ink);
  for(const s of sides){
    b(0,4.58+s*.551,-.194,5.445,.104,.207,gold);
    b(s*2.719,4.58,-.263,.818,.818,.248,brass,pi/4);
    b(s*2.713,4.58,-.138,.681,.681,.084,dark,pi/4);
    disc(s*2.794,4.58,-.08,.193,.137,gold);
    b(s*2.538,2.013,-1.208,.354,4.057,.888,heart);
    rod(s*2.528,3.411,s*1.797,4.066,-.833,.203,oak);
    for(let j=0;j<4;j++)stone(s*(.609+j*1.22),.284,-9.449,1.217,.59,.437,j);
    b(s*2.367,2.755,-9.442,.346,5.3,.288,oak);
  }
  for(let i=0;i<20;i++)b(0,.018,-.956-i*.429,9.584,.074,.427,i%2?0x83523b:0x966041,0,UNIT.box,0,finish.planks,0);
  b(0,.068,-4.29,2.887,.024,7.512,red,0,UNIT.box,0,finish.cloth,0);
  for(const s of sides){
    for(const u of [1.263,1.395])b(s*u,.085,-4.29,u>1.3?.077:.026,.014,7.502,gold);
    for(const z of [-.686,-7.866])b(s*.637,.085,z,1.279,.012,.044,gold);
  }
  for(const z of [-2.64,-5.668]){
      const n=a.vertexCount;
      laurel(0,0,0,.519);
      transformSince(a,n,new T.Matrix4().makeRotationX(-pi/2).setPosition(0,.1,z));
  }
  for(let i=-2;i<=2;i++)stone(i*.952,-.062,-.347,.947,.183,.652,8+i);
  for(const s of sides){
    for(let j=0;j<3;j++)stone(s*(2.556+j*.837),.319,-9.032,.824,.544,.365,j);
    for(const h of [.724,4.792])b(s*3.399,h,-9.065,2.683,.219,.334,heart);
  }
  arch(0,2.997,-8.965,1.959,.392);
  for(const s of sides)b(s*1.963,1.218,-8.996,.395,2.581,.51,heart);
  b(0,2.379,-9.068,3.543,4.626,.173,0x51283a,0,UNIT.box,0,finish.cloth,0);
  const statue=a.vertexCount;
  champion();
  turn(statue,0,0,-8.61);
  if(a instanceof Architecture){
    a.tierSince(statue,0);
    a.occlude(true);
  }
  turn(start,p.x,f.y0,p.z,p.yaw);
  if(a instanceof Architecture){
    const mesh=a.mesh();
    mesh.name='Ironwild Hall';
    // Keep the full carving range for the entrance and display cases on low quality.
    mesh.geometry.userData.lowDetailScale=.235;
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(mesh.geometry);
  }
}
