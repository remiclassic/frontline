import { Color } from 'three/webgpu';
import { UNIT, type GeoAcc } from './Geo';
import { tenement, type DistrictSite } from './District';
import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import { gonfalon } from './WonderCraft';
import { roadDist } from './Layout';

type Lot=[x:number,z:number,yaw:number,w:number,d:number,kind:number];
const parcels:Record<string,Lot[]> = {
  // The tide market lies off the main vehicle route, between the old
  // customs houses and the boat road. The two rear plots face the clock.
  coast:[
    [-12.3,15.45,.36,5.6,3.9,6],[-7.2,14.19,.36,4.6,3.3,2],[-8,26.85,-2.78,5.8,4,11],
    [7.8,2,.25,6.4,4.6,8],[14.3,.2,.09,6.45,4.1,7],[24,10,-.83,6.6,4.25,2],
  ],
  // Pinewatch keeps the south-east road and both lanes through the stalls open.
  frost:[
    [-38.56,12.6,.37,4.16,3.3,10],[-33.5,11.6,.37,5.51,3.8,1],[-43.8,29,-2.77,5.5,3.6,4],
    [-38.2,27.5,-2.77,5.8,4.3,6],[-32.45,24.5,-2.77,6.26,4.2,0],[-24.5,24.45,-2.82,6.28,4.6,5],
    [-14,-1,-.46,6.6,4.1,8],[-7,-1.4,-.35,5.1,4.05,10],[-.6,11.8,-1.57,5.96,3.2,4],
  ],
  // The wind towers flank the well, facing in from the corners of Old Market.
  dust:[
    [-15,-4,.27,6.6,3.6,1],[-8.8,-5.4,.27,5.6,4.1,6],[-19,11,-2.88,6.2,4,5],
    [-12.6,9,-2.88,6.4,4.06,2],[-6,7.3,-2.88,6.44,3.7,11],
    [5,-18,-.31,6.5,3.9,8],[12,-18,-.31,6.52,3.7,1],[17.6,-.4,-1.29,5.5,3.15,9],[22.8,8,-1.25,6.2,3.25,10],
  ],
  // Sloping chalet terraces sit on either side of the cableway. The
  // gondola, open platform and its approach from the south remain free.
  alpine:[
    [-220,-119,.97,7.5,6,8],[-222,-129.4,1.24,7.55,6.6,6],[-216,-139,.84,6.6,5.5,11],
    [-200,-125,-.61,7.7,5,10],[-192,-132,-.44,8,6,0],[-183.4,-132,-.26,6.25,6.1,5],
    [-200,-152,-.14,7,5.2,2],[-185,-159,-.32,7.9,5.6,3],
  ],
  frostbite:[
    [-32.4,48,.87,7.2,5.9,8],[-34,55.2,1.26,6.5,4.6,11],[-10.8,27.8,.48,6.5,4.2,1],
    [-2.3,28,.63,6.6,4.4,10],[4.3,26,.14,6.35,4.3,2],[-37,32,1.57,6.8,4.2,2],[-19,58,-2.57,6.5,4,5],
  ],
  ashwick:[
    [-17.9,24.8,1.57,6.22,4.45,5],[-18,31.1,1.57,5.47,3.2,2],[-16.44,-13,1.57,7.8,5.5,10],
    [-16,-21,1.57,7.5,4.8,8],[19,-8.8,-1.57,6.53,4.88,1],[18,-26.4,-1.57,7.1,4.18,2],
    [19,28,-1.57,6.82,5.49,10],[19,35,-1.57,6.81,5.32,1],[19,42,-1.57,6.53,4.3,2],
    [24,20.4,-1.57,5.81,3.13,7],[-32,54.2,1.1,7.75,5,8],
  ],
  // Keep both orchard walls, supply vehicles, rear doors and the fork
  // at the west alley. The old freestanding stalls become covered courts.
  kingsfall:[
    [-193.2,26.95,0,5.7,3.15,2],[-186,23.8,.07,5.7,3.6,6],[-184.86,46.5,3.13,5.28,4.2,10],
    [-169,19.8,.05,5.16,3.1,2],[-155.4,17,.1,5.45,3.1,8],[-141,12.6,.3,6.35,3.25,4],
    [-130.6,49,-3.14,6.22,4.3,3],
  ],
};

// A narrow side street follows the terrain, with a dark mortar bed and
// staggered courses of wide stones all sharing one spatial batch.
function walk(site:DistrictSite,x:number,z:number,endX:number,endZ:number,w:number,palette:number[]) {
  const a=site.acc(x,z), yaw=Math.atan2(z-endZ,endX-x), c=Math.cos(yaw),s=Math.sin(yaw);
  const length=Math.hypot(endX-x,endZ-z), rows=Math.ceil(length/.777), cols=Math.ceil(w/1.31);
  site.reserve((x+endX)/2,(z+endZ)/2,length/2,w/2+.19,yaw);
  const p=(u:number,v:number,lift:number):V3=>{
    const X=x+u*c+v*s,Z=z+v*c-u*s;
    return [X,site.h(X,Z)+lift,Z];
  };
  for(let i=0;i<rows;i++) {
    const l=length*i/rows,r=length*(i+1)/rows;
    const edge=(j:number)=>(Math.max(0,Math.min(cols,j-(i%2)*.5))/cols-.5)*w;
    for(let j=0;j<cols+(i%2);j++) {
      const b=edge(j),t=edge(j+1), k=(i*7+j*3+i*j)%palette.length;
      quad(a,p(l,b,.031),p(l,t,.031),p(r,t,.031),p(r,b,.031),0x564844);
      const h=.045+.004*k;
      quad(a,p(l+.018,b+.016,h),p(l+.018,t-.016,h),p(r-.018,t-.016,h),p(r-.018,b+.016,h),palette[k]);
    }
  }
}

const warm=new Color(1.72,.91,.32), timber=0x532f25, gold=0xedbb5e;

// A chain of short beams follows the slung rope rather than a straight
// chord. The anchors carry the full load at each end.
function rope(a:GeoAcc,from:V3,to:V3,drop:number,diameter:number,ink:number,count=8) {
  const at=(t:number):V3=>[from[0]+(to[0]-from[0])*t,
    from[1]+(to[1]-from[1])*t-4*t*(1-t)*drop,from[2]+(to[2]-from[2])*t];
  for(let i=0;i<count;i++){
    const [x,y,z]=at(i/count),[u,v,w]=at((i+1)/count);
    const run=Math.hypot(u-x,w-z);
    a.box((x+u)/2,(y+v)/2,(z+w)/2,Math.hypot(run,v-y)+.012,diameter,diameter,ink,
      0,Math.atan2(z-w,u-x),Math.atan2(v-y,run));
  }
  return at;
}

function hangingLight(a:GeoAcc,[x,y,z]:V3,cap:number,scale=1) {
  const k=scale;
  a.box(x,y-.155*k,z,.053*k,.31*k,.053*k,timber);
  a.prim(UNIT.cone,x,y-.371*k,z,.662*k,.271*k,.662*k,cap);
  a.prim(UNIT.cyl6,x,y-.721*k,z,.43*k,.477*k,.43*k,warm);
  for(const h of [.516,.941])a.prim(UNIT.cyl6,x,y-h*k,z,.515*k,.071*k,.515*k,gold);
  a.prim(UNIT.ico,x,y-1.039*k,z,.165*k,.206*k,.165*k,cap);
}

/** Raised courts have a ring of trees outside their shops, at the
 * junctions of walks. The spurs behind them break the flat roofline. */
const groves:Record<string,number[][]>={
  alpine:[[-216,-114,1.08],[-212,-119,.7],[-192,-122,1.02],[-180,-127,.75],
    [-222,-139,1.38],[-225,-145,1],[-218,-150,1.26],[-194,-145,1.32],[-189,-141,.91],[-202,-164,1.48]],
  frostbite:[[-24,-6,1.35],[-35,24,1.18],[-39,21,.91],[-28,17,1.38],[-39,42,1.11],
    [-25,50,.68],[-14,56,.54],[.4,35,.74],[6,37,1.27],[5,20,1.14]],
  frost:[[-31,1,1.12],[-31,16,.76],[-17,26,1.04],[-3,3,1.18],[-12,-11,1.35],[-16,-14,.94]],
  coast:[[-15.94,17.19,.89],[-6.19,26.35,1.1],[2.71,1.6,1.1],[3,-2.37,.82],[21,4,1.15]],
  dust:[[-4.26,-5.72,.92],[-6.16,-13,1.11],[1.4,-14,.71],[19,6.71,.91]],
  ashwick:[[-17.63,43.88,1.09],[-27.63,29.7,.96],[25.82,43.29,1.08],[19,51.38,.91],[-18.9,-29,1.11],[24,-31,.94]],
};

function courts(site:DistrictSite) {
  const id=site.map.id, tropical=id==='coast'||id==='dust';
  const species=tropical?'palm':id==='ashwick'?'broad':id==='alpine'?'fir':'snowpine';
  for(const [x,z,k] of groves[id]??[]) {
    if(!site.clear(x,z,1.3,1.3,0)||roadDist(x,z)<4.45)continue;
    const y=site.h(x,z);
    site.plant(species,x,y-.08,z,k,1,x*.73,1,1,1);
    site.solid(x,y-.21,z,k*.46,k*4.78,k*.46,0);
    for(let j=0;j<5;j++) {
      const r=.65+.3*(j%2),u=x+r*Math.cos(j*2.392),v=z+r*Math.sin(j*2.392);
      site.plant(j%2?'rock':'bush',u,site.h(u,v)-.152,v,.69+.11*j,.67,j,1,1,1);
    }
  }
}

// Paired landing lamps and timber bollards are aligned with the river,
// clear of the southern ford, millwheel and collapsible bridge section.
function landings(site:DistrictSite) {
  // Paired lofts on the old western dye house share its destruction
  // range. The ground-level casement and entrances stay unobstructed.
  const house=site.shells.find(q=>q.kind==='house'&&Math.hypot(q.x+36,q.z-39)<2);
  if(house && site.adorn) {
    const {x,y,z,w,h,d}=house, a=site.adorn(x,z), yaw=house.yaw-Math.PI*.5;
    const s=Math.sin(yaw),c=Math.cos(yaw);
    for(const k of [-1,1]) {
      const at=(u:number,t:number,v:number):V3=>[x+c*(u+k*d/4)+s*v,y+t,z-s*(u+k*d/4)+c*v];
      const ink=k===1?0x274969:0x894333;
      const front=w*.5+.146;
      a.prim(UNIT.prism,...at(0,h+1.39,0),d*.5,3.34,w+.77,ink,0,yaw);
      a.box(...at(0,h-.14,front),d*.5,.37,.58,timber,0,yaw);
      for(const t of [-1,1]){
        a.box(...at(2.7*t,h*.5,front-.145),.224,h,.238,timber,0,yaw);
        a.box(...at(1.19*t,h-1.54,front),1.54,2.11,.31,timber,0,yaw);
        a.box(...at(1.19*t,h-1.54,front+.17),1.17,1.72,.13,warm,0,yaw);
        a.box(...at(1.19*t,h-1.47,front+.25),.14,1.97,.09,timber,0,yaw);
      }
      gonfalon(a,at(0,h+.77,front+.37),yaw,1.19,3.07,ink,'wheel');
    }
  }
  for(const side of [-1,1]) {
    const a=site.acc(side*12,40);
    site.path(13.48*side,41.5,2.11,12.16);
    for(let i=0;i<12;i++) {
      const x=side*11.46,z=29.6+i*2.05,y=site.h(x,z);
      a.box(x,y-.221,z,.471,.58,2.04,0x817269);
      a.box(x,y+.126,z,.579,.172,2.029,0xc4ae91);
      const bollard=side*9.3;
      if(i%2) {
        a.box(bollard,y-.78,z,.42,2.26,.42,timber);
        for(const h of [.08,.25])a.box(bollard,y+h,z,.46,.092,.46,0xbd8d5c);
        if(i>1) {
          const h=site.h(x,z-4.1);
          rope(a,[bollard,y+.16,z],[bollard,h+.16,z-4.1],.396,.079,0xdeaf60,5);
        }
      }
      if(i%5===1&&site.clear(x,z,.77,.77,0)) {
        const blue=0x294161;
        site.solid(x,y,z,.428,3.82,.428,0);
        a.box(x,y+.796,z,.629,1.4,.629,0x78635a);
        a.box(x,y+1.49,z,.766,.22,.766,0xc4ae91);
        a.box(x,y+2.64,z,.202,2.18,.202,blue);
        a.box(x,y+3.91,z,.719,.936,.719,warm);
        for(const k of [-1,1])for(const t of [-1,1])a.box(x+k*.366,y+3.95,z+t*.366,.108,1.046,.108,blue);
        for(const h of [3.42,4.47])a.box(x,y+h,z,.931,.169,.931,gold);
        a.prim(UNIT.cone4,x,y+4.84,z,1.45,.716,1.45,blue,0,.785);
      } else if(i%3===0) {
        a.box(x,y+.368,z,.642,.452,1.78,0x815442);
        for(let j=-2;j<=2;j++) {
          a.prim(UNIT.ico,x,y+.664,z+j*.337,.742,.725,.556,0x5e8a43);
          a.prim(UNIT.ico,x+.114*Math.sin(j),y+.987,z+j*.337,.381,.428,.379,j%2?0xf28ad4:0xffdf99);
        }
      }
    }
  }
}

// A folded strip of sailcloth marks the route up from the fish market.
function pennants(a:GeoAcc,from:V3,to:V3,palette:number[]) {
  const count=Math.ceil(Math.hypot(to[0]-from[0],to[2]-from[2])/1.06);
  const cord=rope(a,from,to,1.3,.053,timber,count);
  for(let i=0;i<count;i++){
    if(i%4===2){
      hangingLight(a,cord((i+.5)/count),palette[0],.854);
      continue;
    }
    const p=cord((i+.11)/count),q=cord((i+.89)/count),tip=cord((i+.53)/count);
    tip[1]-=.76; tip[0]+=.192;
    const dye=palette[i%palette.length];
    tri(a,p,q,tip,dye);tri(a,q,p,tip,dye);
  }
}

/** A closed elevated passage between the banks beyond the bridge.
 * Its footings are independent of the collapsible span. */
function gallery(site:DistrictSite,a:GeoAcc) {
  const z=-23.6, slate=0x2b4863, stone=0xb49d8b, ink=0x756862;
  for(const side of [-1,1]) {
    const x=side*11.8;
    if(!site.clear(x,z,3.5,4.4,0))return;
  }
  for(const side of [-1,1]) {
    const x=side*11.8;
    a.box(x,5.8,z,3.42,10.8,4.4,stone);
    site.solid(x,.4,z,3.42,10.8,4.4,0);
    for(const y of [2.4,7.2,10.9])a.box(x,y,z,3.85,.47,4.68,ink);
    a.box(x,12.4,z,3.36,2.53,4.05,0xe1caaa);
    for(const u of [-1,0,1])a.box(x+u*.89,12.38,z+2.06,.47,1.47,.14,warm);
    a.prim(UNIT.cone4,x,15.54,z,6.62,4.21,6.62,slate,0,Math.PI/4);
    a.prim(UNIT.ico,x,17.7,z,.54,.61,.54,gold);
    for(const k of [-1,1]){
      a.box(x+k*1.554,12.41,z+2.087,.222,2.81,.317,timber);
      a.box(x+k*1.571,8.76,z+2.225,.408,3.44,.36,ink);
      for(let i=0;i<6;i++)a.box(x+k*1.533,3.01+.729*i,z+2.197,
        i%2?.589:.733,.682,.361,i%2?0xe2c5a3:0xc5a483);
    }
    a.box(x,13.629,z,4.31,.344,4.97,timber);
    a.box(x,13.819,z,4.47,.155,5.17,gold);
    a.box(x,11.429,z+2.103,3.13,.281,.741,slate);
    gonfalon(a,[x,10.88,z+2.4],0,1.79,4.35,0x234879,'sprig');
  }
  const point=(i:number,d:number,h=0):V3=>{
    const theta=Math.PI*(i/20-.5);
    return [Math.sin(theta)*10.16,2.01+Math.cos(theta)*4.6+h,z+d];
  };
  for(let i=0;i<20;i++) {
    quad(a,point(i,-1.57),point(i+1,-1.57),point(i+1,1.57),point(i,1.57),ink);
    for(const side of [-1,1]) {
      const j=side>0?i:i+1, k=j+side;
      const p=point(j,side*1.57),q=point(k,side*1.57);
      quad(a,p,q,[q[0],7.46,q[2]],[p[0],7.46,p[2]],stone);
      const r=(t:number,h:number)=>point(t,side*1.63,h);
      quad(a,r(j,0),r(j+side*.95,0),r(j+side*.95,.61),r(j,.61),i%2?0xd3c1a5:0xf6d8ab);
    }
  }
  a.box(0,7.46,z,20.5,.4,3.65,ink);
  a.box(0,9,z,20.51,2.9,3.22,0xe0caaf);
  a.prim(UNIT.prism,0,11.27,z,4.53,1.78,20.82,slate,0,Math.PI*.5);
  for(const side of [-1,1])for(let i=-5;i<=5;i++){
    a.box(i*1.83,8.95,z+side*1.649,1.12,1.82,.16,timber);
    a.box(i*1.83,8.95,z+side*1.738,.85,1.49,.063,warm);
    a.box(i*1.83,8.95,z+side*1.813,.091,1.51,.093,timber);
    a.box(i*1.83,9.184,z+side*1.823,.868,.101,.092,timber);
    a.box(i*1.83,7.861,z+side*1.808,1.512,.203,.532,slate);
    if(i%2===0){
      for(let k=-2;k<=2;k++){
        a.prim(UNIT.ico,i*1.83+k*.274,7.844,z+side*2.062,.408,.413,.39,0x58823c);
        a.prim(UNIT.ico,i*1.83+k*.274,7.917+.17*Math.sin(k+i),z+side*2.231,.241,.286,.242,
          k%2===0?0xe96ab6:0xd0a0fb);
      }
    }else hangingLight(a,[i*1.83,7.41,z+side*1.711],slate);
  }
  // A stepped watch gable over the single arch. Keep the original water
  // clearance and the independent, lower bridge deck in front of it.
  for(const sign of [-1,1]) {
    a.box(0,10.402,z+sign*1.745,20.41,.282,.45,timber);
    a.box(0,10.209,z+sign*1.81,20.6,.12,.342,gold);
    for(let j=0;j<4;j++) {
      const width=4.14-j*.961;
      a.box(0,10.631+j*.741,z+sign*1.604,width,.772,1.178,stone);
      a.box(0,11.01+j*.741,z+sign*1.604,width+.234,.163,1.317,slate);
    }
    gonfalon(a,[0,12.692,z+sign*2.316],sign===1?0:Math.PI,1.63,2.161,0x274674,'wheel');
  }
}

function freightHall(site:DistrictSite) {
  const a=site.acc(-24,36), y=site.h(-24,36), snow=0xd5e6f7;
  // Inset bays face the goods yard along its fixed corrugated wall.
  for(const x of [-29.76,-24,-18.24]) {
    a.box(x,y+2.71,42.13,5.63,5.4,.32,0x7f5c46);
    a.box(x,y+2.68,42.31,3.95,3.68,.31,timber);
    for(const k of [-1,0,1]) {
      a.box(x+1.16*k,y+2.68,42.52,.987,3.18,.16,warm);
      for(const h of [2.13,3.18])a.box(x+k*1.16,y+h,42.619,1.16,.138,.11,timber);
    }
    for(const s of [-1,1]) {
      a.box(x+2.56*s,y+3,42.42,.455,6.05,.82,timber);
      a.box(x+2.56*s,y+.91,42.42,.663,1.82,1,0x7b7177);
      a.box(x+2.56*s,y+1.86,42.42,.75,.165,1.09,snow);
    }
    a.box(x,y+.788,42.53,4.53,.32,.85,0x503f37);
    a.box(x,y+.991,42.53,4.6,.113,.92,snow);
    // Twin knees tie the lintel of each glazed bay into the stone piers.
    for(const k of [-1,1]) {
      a.box(x+1.913*k,y+4.81,42.837,1.867,.217,.25,timber,0,0,-k*.78);
      a.box(x+2.292*k,y+4.53,42.931,.29,.294,.19,gold,0,0,.785);
    }
    a.box(x,y+5.42,42.719,5.398,.294,.835,0x273d56);
    a.box(x,y+5.616,42.719,5.49,.175,.942,snow);
    hangingLight(a,[x,y+5.356,43.022],0x253d5a,.822);
  }
  walk(site,-35,46,-11,46,5.9,[0x9298aa,0xa5afbf,0x91a3be,0x9eaec3]);
  walk(site,-10.71,29,-10.71,43.05,5,[0xabb8c9,0xbbcacc,0x93a7bb]);
  // The fixed freight yard opposite the platform has two water drums,
  // one stack and a double pipe rack. All trim stays on their footprints.
  const iron=0x354c63, copper=0xa75c3b;
  for(const [x,z] of [[14,72],[23,74]]) {
    const h=site.h(x,z), steel=site.acc(x,z);
    for(const y of [.293,1.71,4.317,5.391])steel.prim(UNIT.cyl,x,h+y,z,6.568,.217,6.568,iron);
    steel.prim(UNIT.cyl,x,h+5.74,z,6.797,.211,6.797,snow);
    steel.prim(UNIT.cyl,x,h+6.06,z,1.584,.538,1.584,copper);
    steel.prim(UNIT.cyl,x,h+6.372,z,1.82,.167,1.82,snow);
    for(let i=0;i<8;i++){
      const t=i*Math.PI/4;
      steel.box(x+3.176*Math.sin(t),h+2.866,z+3.176*Math.cos(t),.152,5.151,.155,iron,0,t);
      const u=t+Math.PI/8;
      steel.box(x+2.913*Math.sin(u),h+3.084,z+2.913*Math.cos(u),1.826,.73,.219,copper,0,u);
      steel.box(x+3.037*Math.sin(u),h+3.084,z+3.037*Math.cos(u),.334,.334,.089,gold,0,u,.785);
    }
  }
  const yard=site.acc(4,76), ground=site.h(4,76);
  for(let i=0;i<7;i++){
    yard.prim(UNIT.cyl,4,ground+.448+i*3.025,76,2.814,.317,2.814,iron);
    yard.prim(UNIT.cyl,4,ground+.672+i*3.025,76,2.748,.134,2.748,copper);
  }
  const rail=site.h(-10,52);
  for(let j=-3;j<=3;j++)for(const h of [1.9,2.5])
    a.prim(UNIT.cyl,-10+j*2.206,rail+h,53,.67,.156,.67,iron,0,0,Math.PI/2);
  a.box(-10,rail+2.761,53,14,.082,.304,snow);
  const stack=site.h(-6,64), yaw=1.62;
  yard.box(-6,stack+2.625,64,2.564,.081,6.166,snow,0,yaw);
  for(const s of [-1,1]){
    const x=-6+s*1.258*Math.cos(yaw), z=64-s*1.258*Math.sin(yaw);
    for(let j=-7;j<=7;j++)yard.box(x+j*.406*Math.sin(yaw),stack+1.288,z+j*.406*Math.cos(yaw),
      .073,2.37,.117,0x564574,0,yaw);
    for(const h of [.114,2.45])yard.box(x,stack+h,z,.112,.159,6.096,iron,0,yaw);
  }
}

/** Pilgrim Market's original tables and storage remain in place. Each row
 * gets a folded canvas loggia on the stall side of the low garden walls. */
function pilgrimage(site:DistrictSite) {
  for(const [x,z,endX,endZ,cloth] of [[-178,25,-170,24.6,0x993033],[-177,46,-165,45,0x20665a]]) {
    const side=z<36?1:-1, a=site.acc(x,z), h=site.h(x,z), slope=site.h(endX,endZ)-h;
    const p=(t:number,y:number,v:number):V3=>[x+(endX-x)*t,h+y+slope*t,z+(endZ-z)*t+v*side];
    for(const t of [0,1]) {
      a.box(...p(t,2.47,.51),.217,5.18,.217,timber);
      for(const h of [.483,2.875,4.738])a.box(...p(t,h,.51),.304,.117,.31,gold);
      a.box(...p(t,.242,.51),.454,.568,.462,0x735046);
      a.box(...p(t,3.58,1.261),.162,.17,2.133,0x84552f,-side*.753);
      a.box(...p(t,4.275,1.69),.258,.242,3.56,timber,side*.431);
      a.box(...p(t,3.672,3.04),.28,.484,.28,gold);
      a.box(...p(t,3.191,3.04),.39,.604,.39,warm);
      a.box(...p(t,2.84,3.04),.46,.132,.46,timber);
      a.box(...p(t,5.09,.51),.328,.258,.328,gold);
    }
    const cord=rope(a,p(0,3.767,3.256),p(1,3.767,3.256),.484,.047,timber,12);
    for(const t of [.167,.5,.833])hangingLight(a,cord(t),cloth,.805);
    const count=x===-178?11:15;
    for(let j=0;j<count;j++) {
      const l=(j-.5)/(count-1),r=(j+.5)/(count-1);
      const tone=j%3===1?0xffdca2:cloth;
      const panel=(v:number,y:number,w:number,u:number)=>{
        const q=p(l,y,v),end=p(r,y,v),s=p(l,u,w),d=p(r,u,w);
        quad(a,q,end,d,s,tone);
        quad(a,s,d,end,q,tone);
      };
      panel(.33,4.935,1.74,4.134);panel(1.74,4.134,3.25,3.8);
      panel(3.25,3.8,3.27,3.47);
      const q=p(l,3.47,3.27),s=p(r,3.47,3.27),d=p((l+r)/2,3.262,3.31);
      tri(a,q,s,d,tone);tri(a,s,q,d,tone);
    }
  }
}

// A timber wheelhouse carries the face of the lift. The sheave and timber
// ears mount on the south wall, opposite the working cables and cars.
function wheelhouse(site:DistrictSite) {
  const x=-208,z=-121.996,y=site.h(-208,-126)+6.65,a=site.acc(x,z);
  const blue=0x25405b;
  a.prim(UNIT.prism,x,y+1.216,z-.509,5.699,2.366,.961,0x923b2c);
  for(const s of [-1,1]) {
    a.box(x+s*1.481,y+.905,z,4.093,.359,.417,timber,0,0,-s*.703);
    a.box(x+s*1.481,y+1.15,z,4.321,.174,.551,0xecf9ff,0,0,-s*.703);
    a.box(x+s*1.612,y-.146,z-.366,.244,2.517,.819,timber);
    a.box(x+s*1.612,y+.273,z-.104,.285,.181,.756,gold);
    for(const t of [-1,1])a.box(x+s*.879,y+.705,z-.247,2.476,.142,.174,t===1?blue:timber,0,0,t*.811);
  }
  a.box(x,y-.912,z-.161,5.648,.303,.728,blue);
  a.box(x,y-.716,z-.148,5.572,.108,.851,gold);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    for(const [r,d,w,ink] of [[1.14,.111,.271,timber],[1.08,.226,.087,gold]]){
      a.box(x+r*Math.cos(t),y+.301+r*Math.sin(t),z+d,w,.478,.219,ink,0,0,t);
    }
    if(i<4)a.box(x,y+.301,z+.107,.112,2.14,.157,blue,0,0,t*2);
  }
  a.prim(UNIT.cyl,x,y+.301,z+.215,.634,.387,.634,gold,Math.PI/2);
  a.prim(UNIT.cyl,x,y+.301,z+.451,.365,.168,.365,blue,Math.PI/2);
}

// The bazaar has narrow strips of cloth between the sun walls. Their
// unequal sags leave the high prospect of the turquoise tower open.
function shadeSails(a:GeoAcc,from:V3,to:V3) {
  for(let strip=0;strip<3;strip++) {
    const width=.928-strip*.075, lift=strip===1?1.867:1.437;
    const at=(p:V3,t:number):V3=>[p[0]+strip*1.29+t,p[1]+lift,p[2]-.273*(strip*1.29+t)];
    for(const anchor of [from,to]){
      const [x,y,z]=at(anchor,0);
      a.box(x,y-.788,z,.115,1.807,.117,timber);
      a.box(x,y,z,width+.216,.106,.093,0xd79c59,0,.267);
    }
    const left=rope(a,at(from,-width*.5),at(to,-width*.5),.685,.048,timber);
    const right=rope(a,at(from,width*.5),at(to,width*.5),.685,.048,timber);
    for(let i=0;i<8;i++) {
      const l=left(i/8),r=right(i/8),u=left((i+1)/8),v=right((i+1)/8);
      const ink=i===1||i===6?0xeab45e:[0xab3430,0xffda94,0x266a65][strip];
      quad(a,l,r,v,u,ink);
      quad(a,u,v,r,l,ink);
    }
    hangingLight(a,left(.5),0xa24d27,.76);
  }
}

export function tradingDistricts(site:DistrictSite,vista:GeoAcc) {
  const region=site.map.id;
  if(!parcels[region])return;
  const fronts=new Map<number,V3>();
  for(const [i,[x,z,yaw,w,d,kind]] of parcels[region].entries()) {
    const u=(1.27-d)/2,s=Math.sin(yaw),c=Math.cos(yaw);
    if(!site.clear(x+s*u,z+c*u,w+.17,d+1.76,yaw))continue;
    tenement(site,x,z,yaw,w,d,kind);
    fronts.set(i,[x,site.h(x,z)+6.195,z]);
    if(region==='kingsfall'&&kind===2) {
      const sign=-1, u=sign*(w/2+.19), v=-d*.5;
      const a=site.acc(x,z), h=site.h(x,z);
      gonfalon(a,[x+u*c+v*s,h+8.72,z+v*c-u*s],yaw+sign*Math.PI/2,1.53,4.62,0x942337,'sprig');
    }
    if(kind===8 || kind===9) {
      const h=site.h(x,z)+(kind===8?8.82:5.85), a=site.acc(x,z);
      for(const sign of [-1,1])a.box(x+.62*s+sign*.424*c,h,z+.62*c-sign*.424*s,.106,.105,.856,timber,0,yaw);
      gonfalon(a,[x+1.013*s,h,z+1.013*c],yaw,1.24,2.51,
        region==='dust'?0x8f2f29:0x154f67,region==='coast'?'wheel':'star');
    }
  }
  courts(site);
  const first=fronts.get(0),across=fronts.get(2);
  if(first&&across){
    const a=site.acc(first[0],first[2]);
    if(region==='frost'){
      // Warm pendants punctuate the snowbound lane below the clock.
      const at=rope(a,first,across,1.161,.068,timber,14);
      for(let i=1;i<7;i++)hangingLight(a,at(i/7),0x34516c,i%2?.698:1.021);
    }
    if(region==='kingsfall')pennants(a,[first[0],first[1]+1.672,first[2]],across,[0x96243a,0xf5be64,0x20665a]);
    if(region==='coast')pennants(a,first,across,[0xb64533,0xffce6a,0x255a73]);
    if(region==='dust')shadeSails(a,[first[0]-1.183,first[1]+.352,first[2]+.32],
      [across[0]-1.192,across[1]-.072,across[2]+.28]);
  }
  if(region==='kingsfall')pilgrimage(site);
  if(region==='coast'){
    walk(site,-22,25.84,5,15.38,7.96,[0x958479,0xa89a85,0x93887b,0xb2a18d,0xaa9e96]);
  }
  if(region==='frostbite')freightHall(site);
  if(region==='ashwick'){
    gallery(site,vista);
    landings(site);
    for(const side of [-1,1])walk(site,side*13.48,30,side*13.48,53,3.43,[0x947562,0xbf9a77,0xd1b588,0xa38975]);
  }
  if(region==='alpine'){
    wheelhouse(site);
    walk(site,-206.3,-111,-206.3,-140,4.39,[0x948475,0xae9e8f,0x9f917d]);
    for(const [x,endX] of [[-221,-208.495],[-204.105,-192]])
      walk(site,x,-124,endX,-124,4.1,[0x958576,0xaf9f90,0x9e907c]);
    site.path(-206,-127,3,17);
    site.path(-206,-124,15,2.54);
  }
}
