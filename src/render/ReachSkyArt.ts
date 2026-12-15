import * as T from 'three/webgpu';
import { TAU } from '../core/math';
import { UNIT } from '../world/Geo';
import { Forge } from './Ironwork';
import { fin, loft, plate, ring, transformSince, type V3 } from './creatures/Sculpt';

const ink=0x191c2d,iron=0x3a4054,rim=0x747e91,bronze=0x91502d,brass=0xd58a3a,gold=0xffcc72;
const red=0xb5332d,burgundy=0x652133,ivory=0xf8e4b4,navy=0x152741,blue=0x1e5682;
const leather=0x773e28,half=Math.PI/2;
const ember=new T.Color(4.1,.33,.085),flame=new T.Color(3.8,1.78,.25);
const jade=new T.Color(.23,2.52,2.39),light=new T.Color(3.7,1.95,.6);
const mirror=new T.Matrix4().makeScale(-1,1,1);
const signs=[-1,1];

export function metal(shape:(a:Forge)=>void){
  const a=new Forge(0,true);
  shape(a);
  return a.metal();
}
export function enamel(shape:(a:Forge)=>void){
  const a=new Forge(0,false);
  shape(a);
  return a.build();
}

function rib(a:Forge,p:V3,q:V3,d:number,color:number){
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],w=Math.hypot(x,z);
  a.box((p[0]+q[0])*.5,(p[1]+q[1])*.5,(p[2]+q[2])*.5,d,d,Math.hypot(w,y),color,
    -Math.atan2(y,w),Math.atan2(x,z));
}

// Common axis for the glass engines, hanging pilot car and ward housings.
function disc(a:Forge,x:number,y:number,z:number,d:number,l:number,c:number|T.Color){
  a.prim(UNIT.cyl,x,y,z,d,l,d,c,half);
}

/** Crimson canvas, a riveted beak and a pair of feathered wings. The Roc
 * is distinguished by its keeled passenger car and raised double tail. */
export function flier(a:Forge,roc:boolean){
  const hull=roc?burgundy:red;
  const keel=[[-6.45,.54,.54,-.03],[-5.36,1.04,.92,0],[-2.52,1.34,1.32,.24],
    [-.52,1.45,1.35,.23],[1.92,1.04,.94,.12],[4.67,.37,.5,.24],[6.35,.13,.26,.51]];
  loft(a,keel.map(([z,r,h,y])=>ring('z',[0,y,z],r,h,10)),(p,n)=>
    p.z< -5.55?bronze:n.y<-.55?ink:n.y<-.14?brass:n.y>.53?hull:iron,{capStart:true,capEnd:true});
  const glass=[[-5.13,.11,.16,.85],[-3.41,.81,.86,1.22],[-2.09,1.08,.94,1.31],[-.77,.8,.45,1.31]];
  loft(a,glass.map(([z,w,r,y])=>ring('z',[0,y,z],w,r,8)),
    (p,n)=>n.y>.42?0x677283:p.y>1.32?0x262435:bronze,{capEnd:true});
  for(const [z,w,h,y] of glass.slice(1)){
    const r=(scale:number):V3[]=>ring('z',[0,y,z+scale*.05],w+.033,h+.047,8);
    loft(a,[r(-1),r(1)],gold);
  }
  disc(a,0,0,-6.23,1.44,.51,ink);
  disc(a,0,0,-6.54,1.24,.33,brass);
  disc(a,0,0,-6.72,.95,.24,burgundy);
  // The keel breaks up the silhouette from underneath.
  if(roc){
    loft(a,[[-4,.34,.39],[-1.8,1.12,1.36],[1.49,1.06,1.03],[3.5,.14,.24]]
      .map(([z,w,h])=>ring('z',[0,-.86,z],w,h,8)),(p,n)=>n.y<-.66?burgundy:iron,
      {capStart:true,capEnd:true});
    fin(a,[0,-1.46,-2.42],[0,-1.66,1.99],[0,-2.86,.87],.59,brass);
  }else{
    fin(a,[0,1.08,.91],[0,.71,5.64],[0,2.77,5.73],.24,red);
    rib(a,[0,1.08,.91],[0,2.77,5.73],.17,gold);
  }
  for(const sign of signs){
    const first=a.vertexCount;
    // The leading edge sweeps back and up. The trailing feathers project
    // below it and remain visible from ground level and the side.
    const tipY=roc?1.96:1.24;
    plate(a,[[.84,.41,-2.82],[1.16,.33,1.36],[5.51,.48,2.09],[8.13,tipY,1.08],
      [6.29,.72,-.96],[4.33,.4,-1.72]],[0,1,0],.46,hull,roc?red:burgundy,brass);
    rib(a,[.82,.41,-2.82],[6.29,.72,-.96],.28,brass);
    rib(a,[6.29,.72,-.96],[8.13,tipY,1.08],.26,gold);
    for(let i=0;i<5;i++){
      const x=2.18+i*1.08,y=.46+i*.05;
      const wingTip:V3=[x+1.25,.14+i*i*.06,2.84+i*.29+(roc?.73:0)];
      fin(a,[x,y,.43],[x+1.68,y+.06,.81],wingTip,.38,i%2?red:hull);
      rib(a,[x,y,.43],wingTip,.16,i%2?ivory:brass);
    }
    // Spoked bearing rings around the two lift engines.
    disc(a,4.68,.36,-.82,1.81,3.49,iron);
    disc(a,4.68,.36,-1.41,1.92,1.86,hull);
    for(const z of [-2.61,-.4,.83])disc(a,4.68,.36,z,2,.29,brass);
    disc(a,4.68,.36,-2.82,1.78,.28,ink);
    disc(a,4.68,.36,.99,1.7,.38,ink);
    for(let i=0;i<8;i++){
      const t=i*TAU/8;
      a.box(4.68+.92*Math.sin(t),.36+.92*Math.cos(t),-.13,.17,.18,2,bronze,0,0,-t);
    }
    rib(a,[.68,-.68,-.83],[4.41,-.31,-1.29],.21,rim);
    fin(a,[.82,1.11,-4.61],[.34,1.14,-4.74],[1.9,1.67,-2.88],.15,gold);
    fin(a,[.69,.41,-6.42],[.34,.76,-6.42],[1.61,1.13,-3.06],.18,ivory);
    fin(a,[.26,.47,3.67],[.26,.51,6.23],[3.38,1.25,6.95],.29,hull);
    rib(a,[.26,.47,3.67],[3.38,1.25,6.95],.19,gold);
    if(roc){
      fin(a,[.84,.52,4.21],[1.77,.62,6.55],[2.12,2.96,6.96],.28,red);
      rib(a,[.84,.52,4.21],[2.12,2.96,6.96],.22,gold);
      fin(a,[.41,1.33,-.8],[.96,.75,2.14],[1.17,2.94,2.74],.28,ivory);
    }
    if(sign<0)transformSince(a,first,mirror);
  }
}

export function engineLights(a:Forge){
  for(const s of signs){
    disc(a,s*4.68,.36,-2.98,1.31,.13,ember);
    disc(a,s*4.68,.36,1.16,1.45,.16,flame);
    a.prim(UNIT.ico,s*4.68,.36,1.38,1.14,1.14,1.48,ember)
      .prim(UNIT.ico1,s*.91,.58,-4.69,.37,.41,1.37,flame,-.19,s*.26);
    for(const i of [-1,0,1])a.box(s*1.34,.21,-.77+i*.43,.2,.77,.19,ember);
  }
  disc(a,0,0,-6.91,.84,.22,flame);
}
export function rotor(a:Forge){
  for(let i=0;i<4;i++){
    const from=a.vertexCount;
    plate(a,[[-.15,0,0],[.21,0,0],[.45,1.87,.03],[.28,2.49,0],[-.09,2.54,0],[-.18,2.09,0]],
      [0,0,1],.12,iron,ink,bronze);
    a.box(.13,2.11,0,.52,.28,.17,gold);
    transformSince(a,from,new T.Matrix4().makeRotationZ(i*half));
  }
  disc(a,0,0,0,.88,.55,brass);
  a.prim(UNIT.cone,0,0,-.42,.86,.81,.86,red,-half);
}

/** A rising ring of runes around the charge. The projectile is far
 * smaller than its halo, leaving the hand behind it readable. */
export function corona(a:Forge){
  for(let j=0;j<12;j++){
    const t=j*TAU/12;
    a.box(Math.sin(t)*1.29,Math.cos(t)*1.29,0,.34,j%3?.13:.49,.18,j%3?ember:flame,0,0,-t);
  }
  a.prim(UNIT.ico1,0,0,0,1.68,1.68,1.68,ember).prim(UNIT.ico,0,0,-.46,1.42,1.42,1.64,flame);
}
export function comet(a:Forge){
  a.prim(UNIT.ico1,0,0,0,2.81,2.81,2.81,ember)
    .prim(UNIT.ico,0,0,0,1.96,1.96,3.81,flame);
  for(let i=0;i<4;i++){
    const t=i*half;
    a.prim(UNIT.cone,1.12*Math.sin(t),1.12*Math.cos(t),2.21,.84,5.32,.84,i%2?ember:flame,half);
  }
}

/** The crew seat and the turntable are one casting. The open back of
 * the chair is visible on approach, and the split yoke clears the camera
 * as the two lanterns and cable reel elevate together around the eye. */
export function dais(a:Forge){
  a.prim(UNIT.cyl16,0,-2.14,0,2.66,.38,2.66,ink)
    .prim(UNIT.cyl16,0,-1.94,0,2.61,.14,2.61,brass)
    .prim(UNIT.cyl16,0,-1.81,0,2.32,.2,2.32,iron)
    .prim(UNIT.cyl,0,-1.52,0,1.19,.5,1.19,navy)
    .prim(UNIT.cyl,0,-1.31,0,1.44,.13,1.44,brass);
  for(let i=0;i<16;i++){
    const t=TAU*i/16;
    a.box(1.23*Math.sin(t),-2.05,1.23*Math.cos(t),.23,.26,.29,i%4?iron:blue,0,t);
    a.prim(UNIT.cyl6,.98*Math.sin(t),-1.7,.98*Math.cos(t),.17,.095,.17,gold);
  }
  a.cast(0,-1.18,0,2.57,.31,1.23,blue);
  a.cast(0,-.98,.05,1.13,.22,.98,leather);
  a.cast(0,-.58,.54,1.08,1.11,.24,navy,.12);
  a.cast(0,-.58,.42,1.01,1.02,.21,leather,.12);
  disc(a,0,-.55,.702,.55,.08,brass);
  disc(a,0,-.55,.749,.45,.06,navy);
  a.box(0,-.55,.78,.24,.24,.06,gold,0,0,.785);
  for(const s of signs){
    a.cast(1.17*s,-.52,0,.31,1.56,.69,blue);
    a.cast(1.17*s,-.74,0,.37,.57,.73,brass);
    a.cast(.61*s,-1.3,-.79,.71,.21,.74,iron,-.44);
    for(let i=0;i<3;i++)a.box(.61*s,-1.18,-.8+.18*i,.59,.063,.036,brass,-.44);
    a.drum(s*1.14,0,0,.84,.51,bronze);
    a.drum(s*1.2,0,0,.68,.53,gold);
    a.drum(s*1.23,0,0,.5,.54,iron);
    a.prim(UNIT.cyl6,1.52*s,0,0,.32,.068,.32,brass,0,0,half);
  }
}

/** A pair of nested lift sleeves with exposed bronze rams. The collar
 * meets the moving seat at local Y=1, and the wide shoe stays on deck. */
export function riser(a:Forge){
  a.prim(UNIT.cyl16,0,.059,0,2.47,.146,2.47,ink)
    .prim(UNIT.cyl16,0,.14,0,2.41,.048,2.41,brass)
    .prim(UNIT.cyl16,0,.34,0,1.95,.37,1.95,navy)
    .prim(UNIT.cyl16,0,.533,0,2.08,.076,2.08,bronze)
    .prim(UNIT.cyl16,0,.566,0,2.11,.027,2.11,gold)
    .prim(UNIT.cyl,0,.728,0,1.46,.381,1.46,iron)
    .prim(UNIT.cyl,0,.825,0,1.56,.061,1.56,brass)
    .prim(UNIT.cyl16,0,.94,0,1.88,.153,1.88,navy);
  for(let i=0;i<8;i++){
    const t=TAU*i/8,x=Math.sin(t),z=Math.cos(t);
    a.box(.976*x,.302,.976*z,.196,.357,.17,iron,0,t);
    a.prim(UNIT.cyl6,.826*x,.742,.826*z,.152,.327,.152,gold);
  }
}

/** Twin ward projectors. The top half of the sight stays open. Layered
 * instrument faces, slit windows and raised flutes read from the seat. */
export function cradle(a:Forge){
  a.cast(0,-.72,-.77,1.98,.31,.64,navy);
  a.box(0,-.56,-.81,1.88,.08,.46,brass);
  for(const s of signs){
    const x=s*.78;
    a.cast(x,-.21,-.13,.38,.92,.7,navy);
    a.drum(x,.01,.01,.7,.55,brass);
    a.drum(x,.01,.01,.56,.6,iron);
    a.drum(x,.01,.01,.39,.61,blue);
    disc(a,x,-.45,-.97,.43,1.51,ink);
    disc(a,x,-.45,-.81,.49,.84,blue);
    for(const j of [.45,.77,1.13]){
      disc(a,x,-.45,-j,.52,.093,brass);
      disc(a,x,-.45,-j+.044,.527,.024,gold);
    }
    // Fluted neck with a pair of copper stabilizers.
    for(let k=0;k<6;k++){
      const t=TAU*k/6;
      a.box(x+.191*Math.sin(t),-.45+.191*Math.cos(t),-1.57,.082,.103,.68,
        k%2?bronze:brass,0,0,-t);
    }
    a.cast(x,-.45,-1.97,.52,.43,.42,navy);
    disc(a,x,-.45,-2.18,.43,.13,brass);
    disc(a,x,-.45,-2.25,.35,.04,ink);
    for(const d of signs) {
      a.cast(x+d*.214,-.45,-2.1,.084,.19,.51,gold);
      a.cast(x+d*.246,-.45,-1.95,.124,.21,.28,blue);
      disc(a,x+d*.174,-.327,-1.735,.055,.076,brass);
    }
    a.box(x,-.205,-.86,.154,.035,.61,iron);
    a.box(x,-.191,-.92,.079,.032,.49,gold);
    for(const k of [-1,0,1])a.prim(UNIT.cyl6,x,-.168,-.92+k*.14,.049,.018,.049,bronze);
    const g=s*.443;
    a.cast(g,-.481,-.929,.314,.33,.28,bronze,.18);
    disc(a,g,-.481,-.82,.294,.13,brass);
    disc(a,g,-.481,-.749,.254,.025,gold);
    disc(a,g,-.481,-.729,.232,.021,ink);
    for(let k=-3;k<=3;k++){
      const t=.49*k;
      a.box(g+Math.sin(t)*.091,-.481+Math.cos(t)*.091,-.71,
        .014,k%2?.025:.039,.017,k>1?red:ivory,0,0,-t);
    }
    a.box(g+.019*s,-.444,-.701,.014,.087,.015,ivory,0,0,-s*.5);
    disc(a,g,-.481,-.7,.037,.022,brass);
    // Raised guards taper toward the rim of the operator's view.
    const upper:V3=[s*1.26,.04,-.86],lower:V3=[s*1.06,-.47,-1.09];
    fin(a,lower,[s*1.26,-.56,-.15],upper,.087,blue);
    rib(a,lower,upper,.078,brass);
  }
  // Hollow cable hawse and a graduated winch gauge.
  disc(a,0,-.52,-1.17,.331,.83,iron);
  for(const z of [-1.56,-1.41,-.95])disc(a,0,-.52,z,.382,.084,brass);
  disc(a,0,-.52,-1.611,.28,.033,ink);
  a.cast(0,-.606,-.951,.6,.49,.36,blue,-.31);
  a.box(0,-.435,-.761,.527,.151,.06,brass,-.31);
  a.box(0,-.432,-.742,.501,.125,.051,ink,-.31);
}

export function diodes(a:Forge){
  for(const s of signs){
    const x=s*.78;
    disc(a,x,-.45,-2.282,.288,.041,jade);
    disc(a,x,-.45,-1.54,.396,.43,jade);
    disc(a,x,-.45,-1.225,.508,.076,light);
    for(const d of signs)a.box(x+d*.156,-.248,-.922,.038,.039,.48,jade);
    a.box(s*1.15,-.262,-.976,.061,.29,.055,jade,.37,0,-s*.3);
  }
  for(let i=-4;i<5;i++)a.box(.053*i,-.42,-.706,.038,.076,.025,i>2?light:jade,-.31);
  disc(a,0,-.52,-1.38,.341,.33,jade);
}

/** The cable runs up local Y. The darker wrap and its bright center
 * are baked together, so they never sort across one another. */
export function cable(a:Forge){
  a.prim(UNIT.cyl6,0,.5,0,.13,1.004,.13,0xe7ffff);
  for(const s of signs)for(let j=0;j<8;j++){
    const t=j*TAU/8, next=(j+1)*TAU/8;
    rib(a,[s*.067*Math.sin(t),j/8,s*.067*Math.cos(t)],
      [s*.067*Math.sin(next),(j+1)/8,s*.067*Math.cos(next)],.046,0x487a90);
  }
}
export function socket(a:Forge){
  for(let i=0;i<16;i++){
    const t=i*TAU/16;
    a.box(Math.sin(t),Math.cos(t),0,.32,.094,.12,0xffffff,0,0,-t);
    if(i%4===0)a.box(.786*Math.sin(t),.786*Math.cos(t),0,.17,.36,.11,0xffffff,0,0,-t);
  }
}
export function glow(){
  const g=new T.CircleGeometry(1,16);
  const colors=new Float32Array(g.attributes.position.count*4).fill(1);
  for(let i=7;i<colors.length;i+=4)colors[i]=0;
  g.setAttribute('color',new T.BufferAttribute(colors,4));
  return g;
}
