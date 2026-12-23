import { Color } from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { loft, quad, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';
import { frostBuildings,frostBridges } from './Frostfall';
import type { FrostWorks } from './FrostfallWorks';
import { frostSurfaces } from './FrostfallSurfaces';

type Lot=typeof frostBuildings[number];
const iron=0x323644,slate=0x485266,brass=0xbb8751,bronze=0x785141,ash=0xa2988c;
const chalk=0xd9c7aa,snow=0xe3e9f1,wood=0x664337,cream=0xf6d7a3,wine=0x8c3433;
const both=[-1,1];
const ochre=new Color(2.4,1.05,.29),ember=new Color(2.23,.42,.09);

/** Stamped brass lanterns use the same HDR paint and baked illumination
 * field as the Warcamp fire pits. The top ring sits on its support. */
export function frostLantern(a:GeoAcc,x:number,y:number,z:number,size:number){
  const h=size;
  a.prim(UNIT.cyl6,x,y-.18*h,z,.065*h,.38*h,.065*h,iron);
  a.prim(UNIT.cone,x,y-.38*h,z,.79*h,.32*h,.79*h,bronze);
  a.prim(UNIT.cyl6,x,y-.89*h,z,.53*h,.75*h,.53*h,ochre);
  for(const v of [.55,1.19,1.32])a.prim(UNIT.cyl6,x,y-v*h,z,.68*h,.098*h,.68*h,iron);
  for(const s of both)a.box(x+s*.254*h,y-.87*h,z,.048*h,.72*h,.08*h,brass);
}

/** Snow-capped brass station clock above the ramps to Lantern Yard.
 * The tube arms meet the brackets of the existing pair of hanging lamps. */
export function stationClock(a:GeoAcc,x:number,y:number,z:number){
  const h=y-.438;
  // An entrance train shed straddles each ramp. Its cast ribs land on
  // the existing parapets, outside the stairs and the train envelope.
  const dir=z>0?-1:1;
  // Lantern towers bracket the departure clock. Snow catches on each
  // horizontal return, keeping the tiers distinct in night lighting.
  for(const side of both){
    const u=x+side*4.81;
    a.box(u,y-2.34,z,.62,7.54,.64,slate);
    for(const h of [-4.71,-1.73,.73,1.49,3.54]){
      const d=h>1?1.65:1.1;
      a.box(u,y+h,z,d,.26,d,bronze);
      a.box(u,y+h+.156,z,d+.084,.099,d+.087,snow);
    }
    a.box(u,y+2.51,z,1.15,1.81,1.15,ochre);
    for(const sx of both)for(const sz of both)a.box(u+.574*sx,y+2.44,z+.574*sz,.15,1.89,.15,iron);
    a.prim(UNIT.cone4,u,y+4.439,z,2.814,1.641,2.814,slate,0,.785);
    a.prim(UNIT.cone4,u,y+4.775,z,2.074,1.244,2.074,snow,0,.785);
    a.prim(UNIT.ico,u,y+5.573,z,.27,.78,.27,brass);
  }
  for(let j=0;j<4;j++){
    const depth=z+dir*(.26+j*3.34);
    for(const side of both){
      const u=x+side*4.81;
      a.box(u,y-3.36,depth,.33,5.67,.34,iron);
      for(const t of [-5.04,-1.27,-.72])a.box(u,y+t,depth,.54,.24,.56,brass);
      a.box(u-.58*side,y-1.15,depth,.23,1.93,.25,iron,0,0,side*.81);
      if(!j)continue;
      a.box(u,y-.54,depth-dir*1.67,.52,.33,3.39,iron);
      a.box(u,y-.29,depth-dir*1.67,.56,.16,3.37,snow);
    }
    for(let i=0;i<12;i++){
      const point=(k:number):V3=>[x+4.81*Math.cos(k*Math.PI/12),y-.49+2.34*Math.sin(k*Math.PI/12),depth];
      const p=point(i),q=point(i+1),dx=p[0]-q[0],dy=p[1]-q[1],angle=Math.atan2(dy,dx);
      a.box((p[0]+q[0])/2,(p[1]+q[1])/2,depth,Math.hypot(dx,dy)+.08,.24,.31,bronze,0,0,angle);
      if(j>0&&i!==5&&i!==6){
        a.box((p[0]+q[0])/2,(p[1]+q[1])/2+.11,depth-dir*1.67,Math.hypot(dx,dy)+.05,.12,3.32,
          i<2||i>9?snow:0x486274,0,0,angle);
      }
    }
    if(j>0)for(const s of both)a.box(x+s*1.24,y+1.76,depth-dir*1.67,.18,.18,3.4,iron);
  }
  a.box(x,y,z,3.668,.167,.163,iron);
  a.box(x,y+.114,z,3.7,.096,.185,snow);
  a.prim(UNIT.cyl16,x,h,z,1.987,.286,1.987,bronze,Math.PI/2);
  a.prim(UNIT.cyl16,x,h,z,1.811,.322,1.811,brass,Math.PI/2);
  a.prim(UNIT.cyl16,x,h,z,1.621,.342,1.621,cream,Math.PI/2);
  a.prim(UNIT.ico,x,h+.933,z,1.37,.259,.533,snow);
  for(const side of both){
    a.box(x+side*1.194,y-.325,z,1.18,.099,.124,brass,0,0,.606*side);
    const v=z+side*.188;
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      a.box(x+Math.sin(t)*.682,h+.682*Math.cos(t),v,.064,i%3?.149:.218,.048,iron,0,0,-t);
    }
    a.box(x+side*.091,h+.189,v,.087,.553,.065,iron,0,0,-side*.478);
    a.box(x-side*.254,h-.153,v,.67,.068,.066,iron,0,0,side*.529);
    a.prim(UNIT.ico,x,h,z+side*.234,.175,.175,.122,wine);
  }
}

// A scalloped piece of canvas is taut between end posts, with a loose
// painted valance. Fold lines break the silhouette near each roof.
function awning(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,tint:number){
  const edges=10,rand=mulberry32(Math.floor(x*137+z));
  const point=(i:number,j:number):V3=>{
    const t=i/edges,k=j/3;
    return [x+(t-.5)*w,y-k*.99-.28*Math.sin(k*Math.PI)-.36*Math.sin(t*Math.PI)+.047*Math.cos(Math.PI*i),z+k*d];
  };
  const edge=(i:number):V3=>{
    const [u,h,v]=point(i,3);
    return [u,h-.28-rand()*.2,v-Math.sign(d)*.06];
  };
  const panel=(p:V3,q:V3,r:V3,s:V3,c:number)=>{
    quad(a,p,q,r,s,c);
    quad(a,s,r,q,p,c);
  };
  for(let i=0;i<edges;i++){
    const stripe=i===0||i===9?0xd0ad7a:tint;
    for(let j=0;j<3;j++){
      panel(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),stripe);
    }
    const p=edge(i),q=edge(i+1);
    panel(point(i,3),point(i+1,3),q,p,stripe);
    if(rand()<.68){
      const [u,h,v]=point(i,0);
      a.prim(UNIT.ico,u,h+.02,v+d*.07,w*.24,.29,.48,snow);
    }
  }
  for(const j of both){
    const u=x+j*(w*.5-.096);
    a.box(u,y-.64,z+.5*d,.1,.11,Math.hypot(1,d)+.06,bronze,Math.atan(1/d));
    frostLantern(a,u,y-1.08,z+d*.96,.53);
  }
}

function marketHall(city:FrostWorks){
  const a=city.acc(0,114);
  for(const s of both){
    const x=13.5*s,tint=s<0?wine:0x477067;
    // Upper storeys on the old tram shelters. Timber trusses support
    // the market gallery above the path to the south whistle towers.
    a.box(x,15.66,118.7,8.32,4.93,9.4,wood);
    a.prim(UNIT.prism,x,19.12,118.7,9.16,2.5,10.57,tint);
    for(const j of both){
      a.box(x+2.23*j,19.17,118.7,5.41,.32,10.8,snow,0,0,-j*.51);
      a.box(x+4.11*j,15.72,113.97,.38,5.35,.42,bronze);
    }
    a.box(x,18.31,113.88,9,.21,.66,iron);
    a.box(x+s*3,19.92,121,1,3.52,1.23,slate);
    a.box(x+s*3,21.6,121,1.23,.24,1.48,bronze);
    a.box(x+s*3,21.78,121,1.35,.22,1.54,snow);
    city.world.smokers.push({x:x+s*3,y:21.91,z:121,kind:'chimney'});
    for(let i=-2;i<=2;i++){
      const z=118.7+i*1.82;
      const u=s*9.31;
      a.box(u,15.98,z,.21,2.48,1.54,iron);
      a.box(u-.14*s,15.98,z,.087,2.22,1.29,i%2?ochre:0x99613a);
      a.box(u-.21*s,15.98,z,.085,2.29,.09,bronze);
      a.box(u-.22*s,16.34,z,.09,.12,1.54,bronze);
      a.box(x+1.52*i,15.91,113.96,1.31,2.22,.23,iron);
      a.box(x+1.52*i,15.91,113.82,1.08,1.99,.09,(s+i)%2?ochre:0x975d40);
      a.box(x+1.52*i,16.3,113.74,1.18,.14,.1,bronze);
      a.box(x+1.52*i,15.91,113.74,.08,2.14,.1,bronze);
    }
    a.box(x,14.1,113.04,8.76,.29,2.31,iron);
    a.box(x,15.13,112.03,8.67,.15,.13,brass);
    for(let j=-6;j<=6;j++)a.box(x+j*.7,14.65,112.03,.095,1.06,.097,bronze);
    for(const j of both){
      a.box(x+j*3.84,12.1,113.35,.33,4.25,.35,wood);
      a.box(x+j*3.84,13.3,112.61,.23,2.11,.23,bronze,.77);
    }
    awning(a,x,13.88,112.87,9.01,-4.87,s<0?wine:0xb77939);
    // Two open kitchens. Stacks of enamel cups, a stockpot over coals,
    // the stove flue and grocery baskets fill the warm space in the rear.
    const z=121.28;
    a.prim(UNIT.cyl,x,8.62,z,1.48,1.19,1.48,slate);
    a.prim(UNIT.cyl,x,9.24,z,1.39,.15,1.39,ember);
    a.prim(UNIT.cyl16,x,9.72,z,1.52,.93,1.52,bronze);
    a.prim(UNIT.cyl16,x,10.18,z,1.61,.14,1.61,iron);
    a.prim(UNIT.cyl16,x,10.24,z,1.48,.04,1.48,s<0?wine:0xd68f35);
    for(const j of both)a.box(x+j*.84,10,z,.32,.09,.42,iron);
    a.prim(UNIT.cyl,x,10.7,z+.84,.38,4.03,.38,iron);
    for(let i=0;i<4;i++){
      const q=x+(i-1.5)*1.66;
      a.box(q,9.52,113.4,1.41,.54,1.13,i%2?bronze:wood);
      for(const side of both){
        a.box(q,9.84,113.4+side*.52,1.4,.11,.09,brass);
        for(let j=-1;j<=1;j++){
          const u=q+j*.43,v=113.4+side*.23;
          if(s<0)a.prim(UNIT.ico,u,9.87,v,.47,.43,.38,i%2?0xda8437:0xcb4e25);
          else{
            a.prim(UNIT.cyl6,u,9.99,v,.28,.47,.28,i%2?cream:0x469888);
            a.prim(UNIT.cyl6,u,10.24,v,.23,.09,.23,iron);
          }
        }
      }
    }
    // Stall-front pennant and the courier's lanterns are legible from
    // the arrival camera. Their supports stay beside the original posts.
    a.box(s*8.82,14.05,105.56,5.44,.16,.19,brass);
    a.box(s*8.2,13.31,105.56,3.49,.15,.16,bronze,0,0,s*.43);
    a.box(s*7.63,12.57,105.99,2.39,.127,.52,wood);
    frostLantern(a,s*8.56,12.56,106.18,.98);
    frostLantern(a,s*8.36,11.71,115.04,.72);
    a.box(s*6.72,12.57,105.97,1.97,.12,.94,wood);
    for(const j of both){
      const pole=s*(13.5+j*4.31);
      a.box(pole,10.48,108.1,.15,4.96,.17,wood);
    }
  }
  // Snow on the projecting lip is discontinuous above the rope lamps.
  a.box(0,14.29,121,19.56,.4,2.63,wood);
  for(const s of both){
    const z=121+s*1.19;
    a.box(0,13.88,z,19.54,.52,.23,iron);
    a.box(0,15.64,z,19.27,.14,.15,bronze);
    for(let i=-10;i<=10;i++)a.box(i*.93,15,z,.11,1.25,.12,iron);
    for(let i=-3;i<=3;i++)a.box(i*2.68,15.73,z,2.46,.13,.2,snow);
    a.box(7.48*s,12.84,z,5.79,.39,.37,wood,0,0,s*.46);
    // A row of downward icicles marks the edge of the snow shelf.
    for(let i=-9;i<=9;i++) {
      const size=.15+.339*(.5+.5*Math.sin(i*3.41+s));
      a.prim(UNIT.cone4,i*.954,13.651-size/2,z+s*.058,.157,size,.156,0xc7dfef,Math.PI);
    }
  }
}

/** Ribs with a splayed base, clipped corners and a recessed shaft. The
 * vertical joints turn into copper bands where they meet the parapet. */
function pier(a:GeoAcc,x:number,y:number,z:number,h:number,width:number,paint:number,crown:number,s:number){
  const course=(v:number,w:number):V3[]=>[
    [x-width*w,y+v,z-.34*s],[x+width*w,y+v,z-.34*s],
    [x+width*w,y+v,z+.34*s],[x+width*w*.73,y+v,z+.56*s],
    [x-width*w*.73,y+v,z+.56*s],[x-width*w,y+v,z+.34*s],
  ];
  loft(a,[course(0,1),course(1.07,1),course(1.31,.72),course(h-.6,.72),
    course(h-.24,.95),course(h,.95)],paint,{capEnd:true});
  a.box(x,y+h-.14,z,width*2.06,.21,1.22,crown);
  a.box(x,y+h+.025,z,width*2.16,.12,1.26,snow);
}

// Curved segmental arches and concentric chamfered bands are modelled
// around the transom rather than cutting into the open window beneath.
function arch(a:GeoAcc,x:number,y:number,z:number,side:number,w:number,h:number,paint:number){
  const arc=(i:number,off:number,d:number):V3=>{
    const t=Math.PI*i/8;
    return [x+(w+off)*Math.cos(t),y+(h+off)*Math.sin(t),z+d*side];
  };
  for(let j=0;j<8;j++){
    const i=j,k=i+1;
    const face=(p:V3,q:V3,r:V3,s:V3,c:number)=>side>0?quad(a,p,q,r,s,c):quad(a,s,r,q,p,c);
    face(arc(i,.19,.3),arc(k,.19,.3),arc(k,0,.3),arc(i,0,.3),j===3||j===4?brass:paint);
    face(arc(i,0,.3),arc(k,0,.3),arc(k,0,-.05),arc(i,0,-.05),bronze);
    face(arc(i,.19,-.05),arc(k,.19,-.05),arc(k,.19,.3),arc(i,.19,.3),snow);
  }
}

/** Shaped stone pediment. Each bay gets an arched, folded or stepped
 * outline. The faces follow existing parapets outside the roof routes. */
function pediment(a:GeoAcc,x:number,y:number,z:number,s:number,w:number,h:number,kind:number){
  const p=(u:number,v:number,d:number):V3=>[x+u*w*s,y+h*v,z+d*s];
  const path=kind===0?[[-.5,.24],[-.33,.24],[-.33,.48],[-.19,.48],[-.19,.77],[-.078,.77],
    [-.078,1],[.078,1],[.078,.77],[.19,.77],[.19,.48],[.33,.48],[.33,.24],[.5,.24]]:
    kind===1?[[-.5,.22],[-.42,.22],[-.42,.51],[0,1],[.42,.51],[.42,.22],[.5,.22]]:
    Array.from({length:8},(_,i)=>[i/7-.5,.31+.59*Math.sin(i*Math.PI/7)]);
  for(let i=0;i<path.length-1;i++){
    const [u,v]=path[i],[r,t]=path[i+1];
    quad(a,p(u,0,.126),p(r,0,.126),p(r,t,.126),p(u,v,.126),kind===0?slate:bronze);
    quad(a,p(u,v,.258),p(r,t,.258),p(r,t,-.224),p(u,v,-.224),snow);
    quad(a,p(u,v-.055,.258),p(r,t-.055,.258),p(r,t,.258),p(u,v,.258),kind===0?brass:ash);
    quad(a,p(r,0,-.207),p(u,0,-.207),p(u,v,-.207),p(r,t,-.207),iron);
  }
  for(let j=-2;j<=2;j++){
    const u=j*.114,v=.736-.17*Math.abs(j);
    quad(a,p(u-.018,.09,.163),p(u+.018,.09,.163),p(u+.018,v,.163),p(u-.018,v,.163),kind===0?brass:chalk);
  }
}
function silhouette(a:GeoAcc,b:Lot) {
  const {x,z,w,d,levels,kind}=b,W=w/2,D=d/2,h=4*levels;
  const terrace=kind==='home',workshop=kind==='depot',clinic=kind==='clinic';
  const gilded=kind==='lab'||kind==='relay'||b.id==='hs-hotel';
  const color=terrace?0x946450:workshop?0x624c41:clinic?0x99968b:gilded?0x647281:ash;
  const rnd=mulberry32(x*37+z*529);
  const theatre=b.id==='cinema',hotel=b.id==='hs-hotel'||b.id==='fm-suites';
  const treasury=b.id==='vault'||b.id==='fm-trust'||b.id==='fm-exchange';
  const store=b.id==='arcade'||b.id==='fm-mall'||b.id==='fm-outfit';
  // Offset pilaster heights give each block its own rising crown. No
  // ornament spans the centre on a roof or covers a skywalk landing.
  const relief=gilded?2.43:terrace?1.78:store?1.86:clinic?1.3:.72;
  for(const s of both){
    const front=z+D*s;
    for(const j of both){
      const base=x+j*(W-.72);
      const peak=h+relief+.6*rnd();
      pier(a,base,8,front-(j>0?.31*s:0),peak,.72,color,gilded?brass:slate,s);
      const sign=j>0?5.55:1.1;
      if(peak>sign+.7)a.box(base,8+(peak+sign-.5)/2,front+.6*s,.15,peak-sign-.5,.11,brass);
      if(W>=10.5) {
        const px=x+j*7.74;
        const head=h+(gilded?relief*1.7:.49);
        pier(a,px,8,front,head,.53,color,gilded?brass:slate,s);
        a.box(px,8+head*.5,front+s*.58,.14,head-.9,.18,gilded?brass:bronze);
        if(!workshop&&(store||gilded||hotel||clinic||terrace&&rnd()>.33)){
          const h0=gilded||hotel?4.25:store?2.31:1.72;
          pediment(a,x+j*(W+7.04)*.5,8+h+.09,front,s,W-8.26,h0,
            store||gilded||hotel?0:clinic?2:1);
        }
      }
      if(terrace||clinic||b.id==='arcade')arch(a,x+5*j,8+h-1.06,front,s,2.32,.58,chalk);
      if(gilded){
        for(const k of both){
          const blade=relief*(k===-1?.65:1.03);
          a.box(base+j*.44*k,8+h+blade/2,front,.34,blade,.58,iron);
          a.box(base+j*.44*k,8+h+blade,front,.31,.27,.56,brass);
        }
      }
    }
    // A recessed portal with a cast-metal entrance grille.
    for(const j of both){
      const px=x+j*2.4;
      a.box(px,9.48,front+s*.16,.48,2.97,.51,bronze);
      a.box(px,9.82,front+s*.44,.14,2.28,.07,brass);
      a.box(px,8.34,front+s*.2,.63,.64,.72,slate);
    }
    a.box(x,11.12,front+s*1.84,5.8,.31,.18,iron);
    a.box(x,11.27,front+s*1.86,5.95,.11,.23,brass);
    a.box(x,11.37,front+s*1.87,5.99,.14,.25,snow);
    // Brass crown and porcelain bulbs on surviving theatre, hotel and
    // shopping canopies. These are below the elevated walkways.
    if(theatre||hotel||store){
      const tint=theatre?wine:hotel?bronze:0x305c60;
      const lip=front+s*1.937;
      a.box(x,11.054,lip,5.85,.282,.16,tint);
      for(let k=-8;k<=8;k++)
        a.prim(UNIT.ico,x+.326*k,11.061,lip+s*.112,.154,.157,.148,k%3?ochre:cream);
      for(const j of both){
        const u=x+2.57*j;
        a.box(u,10.646,lip,.227,.946,.199,tint);
        for(let i=0;i<4;i++)
          a.prim(UNIT.ico,u,10.327+.192*i,lip+s*.117,.111,.116,.123,ochre);
      }
    }
    if(treasury){
      for(const j of both){
        const u=x+j*2.38;
        a.prim(UNIT.cyl,u,9.48,front+s*.608,.574,2.84,.588,chalk);
        for(const k of [0,1]){
          a.prim(UNIT.cyl,u,8.21+k*2.562,front+s*.608,.799,.338,.799,slate);
          a.prim(UNIT.cyl,u,8.393+k*2.201,front+s*.608,.706,.112,.697,brass);
        }
      }
    }
    if((clinic||kind==='shop'||b.id==='hs-hotel')&&s>0)
      awning(a,x-5,11.95,front+.03,5.22,2.47,clinic?wine:b.id==='bakery'?0xb17a3e:0x48624d);
    // Projecting flutes hide the seams between broken window bays.
    for(let i=-2;i<=1;i++){
      const zz=z+(i+.5)*(d-2)/5,u=x+s*(W+.17);
      a.box(u,8+h/2,zz,.49,h,.41,color);
      if(gilded||terrace)a.box(u+.25*s,8+h/2,zz,.15,h+.82,.16,gilded?brass:ash);
    }
    a.box(x,8+h-.09,front+.33*s,w+.8,.34,.54,slate);
    a.box(x,8+h+.09,front+.36*s,w+.86,.11,.62,snow);
  }
}

// Drifts taper from each truss towards the strip of boards worn clean
// by runners. Fit the irregular edge with a single ribbon of triangles.
function bridgeSnow(city:FrostWorks){
  for(const {x,z,a,w,d,across} of frostBridges){
    const g=city.acc(x,z),r=mulberry32(x*123+z*944),length=across?w:d;
    const floor=8+4*a.levels;
    for(const s of both){
      const p=(t:number,u:number,y:number):V3=>across?[x+t*s,floor+y,z+u*s]:[x-u*s,floor+y,z+t*s];
      const n=Math.ceil(length/.87);
      let t=-length/2,w0=1.15,h=.184;
      for(let i=0;i<n;i++){
        const v=(i+1)*length/n-length/2;
        const w1=.74+r()*.69,height=.079+r()*.19;
        quad(g,p(t,1.73,h),p(v,1.73,height),p(v,w1,.028),p(t,w0,.028),i%4?0xc9d4e3:snow);
        quad(g,p(t,1.73,.014),p(v,1.73,.014),p(v,1.73,height),p(t,1.73,h),slate);
        if(i%4===0){
          quad(g,p(t,1.702,.19),p(v,1.702,.91),p(v,1.702,1),p(t,1.702,.28),bronze);
          quad(g,p(t,1.699,.28),p(v,1.699,1),p(v,1.699,.91),p(t,1.699,.19),bronze);
        }
        t=v;h=height;w0=w1;
      }
    }
  }
}

// These are traversable balconies, not railings suspended over the road.
// Stay outside the original ±2.2 metre doorway and below rooftop routes.
function balconies({world,acc}:FrostWorks,b:Lot) {
  if(b.kind!=='home'&&b.id!=='hs-refuge')return;
  const a=acc(b.x,b.z);
  for(const s of both)for(let n=1;n<b.levels-1;n++){
    const siege=b.id==='hs-ash';
    if(b.levels>4&&n%3===0&&!siege)continue;
    const side=n%2?-s:s;
    const x=b.x+5*side,y=8+4*n,z=b.z+s*b.d/2,rail=z+s*1.69;
    world.box(x,y-.22,z+s*.82,4.89,.22,1.98,0,slate,true);
    world.box(x,y+.91,rail,4.91,.12,.12,0,iron,true);
    a.box(x,y+1.075,rail,4.92,.094,.18,snow);
    for(const j of both){
      a.box(x+j*2.39,y+.96,z+s*.86,.13,.125,1.65,bronze);
      a.box(x+j*2.31,y-.58,z+s*.73,.15,.17,1.56,bronze,-s*.49);
    }
    for(let j=-4;j<=4;j++)a.box(x+j*.59,y+.49,rail,.071,.93,.078,j%2?iron:bronze);
    if(siege){
      for(let k=0;k<5;k++){
        const columns=k%2?wine:bronze;
        a.box(x+(k-2)*.89,y+.68,rail+s*.097,.86,k===2?.94:1.61,.14,columns,0,0,k%2?.07:-.09);
      }
      a.box(x,y+.79,rail+s*.22,4.21,.19,.122,ash,0,0,s*.18);
    }else{
      const u=x+side*1.14;
      a.box(u,y+.85,rail+s*.113,1.31,.59,.32,wood);
      a.box(u,y+1.17,rail+s*.113,1.36,.14,.44,snow);
      for(let j=0;j<6;j++)a.prim(UNIT.cone4,u-.48+j*.205,y+1.32,rail+s*.113,.31,.43+.24*Math.cos(j),.37,0x5b7359,0,0,.15*j-.5);
    }
  }
}

export function frostArchitecture(city:FrostWorks){
  for(const b of frostBuildings){
    silhouette(city.acc(b.x,b.z),b);
    balconies(city,b);
  }
  marketHall(city);
  bridgeSnow(city);
  frostSurfaces(city);
}
