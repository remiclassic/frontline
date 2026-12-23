import { Matrix4 } from 'three/webgpu';
import { UNIT, type GeoAcc } from '../world/Geo';
import { aidSign, campDetails, standard, type Frame } from '../world/CampDetails';
import { hash, loft, quad, ring, shade, transformSince, tri, type V3 } from './creatures/Sculpt';
import { CULTURE } from './creatures/Culture';

const oak=0x83492b, cedar=0xb5713a, wood=0x482923, iron=0x3a4144, sand=0xeab978;
const red=CULTURE.nwc.primary, scarlet=0xce382e, gold=0xf3b049, linen=0xffefca, teal=0x20685e;
const sides=[-1,1], tau=Math.PI*2;

/** All batches have their own local ground origin. Keep entrances towards +Z. */
function place(a:GeoAcc,x:number,z:number,yaw:number,scale:number,build:()=>void) {
  const start=a.vertexCount;
  build();
  transformSince(a,start,new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeScale(scale,scale,scale)).setPosition(x,0,z));
}

function beam(a:GeoAcc,p:V3,q:V3,w:number,color:number) {
  const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],d=Math.hypot(dx,dy,dz);
  a.box(p[0]+dx/2,p[1]+dy/2,p[2]+dz/2,w,w,d+w*.18,color,-Math.asin(dy/d),Math.atan2(dx,dz));
}

function mast(a:GeoAcc,x:number,z:number,h:number,base=0) {
  a.prim(UNIT.cyl,x,(base+h)/2,z,.18,h-base,.18,wood);
  for(const y of [h-1.58,h-.2])a.prim(UNIT.cyl,x,y,z,.25,.23,.25,gold);
  a.prim(UNIT.ico,x,h+.14,z,.39,.59,.39,gold);
}

function barrel(a:GeoAcc,x:number,z:number,y=0) {
  const edge=(h:number,r:number)=>ring('y',[x,y+h,z],r,r,10);
  loft(a,[edge(0,.57),edge(.69,.68),edge(1.42,.56)],cedar,{capEnd:true});
  for(const [h,r] of [[.15,.614],[.7,.693],[1.27,.608]])loft(a,[edge(h-.06,r),edge(h+.06,r)],iron);
  a.prim(UNIT.cyl,x+.2,y+1.43,z,.16,.05,.16,oak);
}

/** The inner and outer chalk arcs enclose a clear running lane at radius 8. */
function drillYard(a:GeoAcc) {
  const arc=(r:number,h:number,t:number):V3=>[Math.sin(t)*r,h,Math.cos(t)*r];
  const rim=(r:number,h:number)=>ring('y',[0,h,0],r,r,64);
  loft(a,[rim(14.6,-.36),rim(14,.12)],0xc18a58,{capEnd:true});
  for(let i=0;i<64;i++) {
    const angle=i*tau/64,next=(i+1)*tau/64;
    const strip=(r:number,w:number,h:number,c:number)=>
      quad(a,arc(r,h,angle),arc(r+w,h,angle),arc(r+w,h,next),arc(r,h,next),c);
    strip(0,6.81,.126,sand);
    strip(6.8,2.4,.129,shade(0xdba265,.97+hash(i)*.04));
    strip(9.2,3.76,.126,sand);
    if(i%4!==0)for(const r of [6.8,9.1])strip(r,.13,.147,0xffda94);
    for(let j=0;j<3;j++){
      const t=angle+hash(i+j*237)*tau/64,r=1.2+hash(i*3+j+199)*11.7;
      tri(a,arc(r+.05,.141,t),arc(r-.08,.141,t+.021),arc(r,.141,t+.056),j===1?0xc7925f:0xfad294);
    }
  }
  // Paired rails and individually split stakes leave the gateway open.
  for(let i=1;i<32;i++){
    const t=i*tau/32;
    a.box(...arc(13.67,1.47,t),.45,3.3,.49,wood,0,t);
    a.box(...arc(13.67,3.12,t),.56,.17,.56,cedar,0,t);
    if(i===31)continue;
    for(const h of [.53,2.27]){
      for(const r of [13.43,13.93])beam(a,arc(r,h,t),arc(r,h,t+tau/32),.19,oak);
    }
    for(let j=0;j<6;j++){
      const angle=t+(j+.5)*tau/192,h=2.39+.26*hash(i*6+j),color=shade(cedar,.76+.28*hash(431+i*6+j));
      a.box(...arc(13.68,h*.5,angle),.442,h,.29,color,0,angle);
      a.prim(UNIT.prism,...arc(13.68,h+.178,angle),.441,.36,.29,shade(color,1.12),0,angle);
    }
  }
  for(const t of [Math.PI/2,Math.PI,Math.PI*1.5])mast(a,13.7*Math.sin(t),13.7*Math.cos(t),5.6,2.88);
  for(const s of sides) {
    const x=s*2.64;
    a.box(x,2.4,13.48,.72,5.1,.86,wood);
    a.box(x,.38,13.48,.95,1.02,1.09,0xb39878);
    for(const h of [.93,3.94,4.91])a.box(x,h,13.48,.845,.167,.964,gold);
    beam(a,[x,3,13.49],[s*1.28,4.12,13.49],.34,cedar);
    beam(a,[s*3.57,4.18,13.49],[0,5.92,13.49],.38,wood);
    beam(a,[s*3.57,4.35,13.49],[0,6.09,13.49],.11,gold);
    standard(a,x,4.21,14.02,0,1.58,red);
    standard(a,...arc(14.11,2.72,s*.49),s*.49,1.25,red);
  }
  a.box(0,4.08,13.49,7.4,.42,.66,oak);
  a.box(0,4.95,13.49,.32,2.09,.32,cedar);
  a.prim(UNIT.ico,0,5.05,13.81,1.12,1.29,.34,gold);
  a.prim(UNIT.ico,0,5.05,13.96,.58,.76,.21,red);
  // The disks are angled upwards so the painted rings also read from overhead.
  for(const t of [-.77,-.432,-.094]){
    place(a,11.34*Math.sin(t+Math.PI),11.34*Math.cos(t+Math.PI),t,1,()=>{
      for(const s of sides)beam(a,[s*.93,.12,.91],[s*.36,3.09,-.46],.21,wood);
      beam(a,[0,.12,-1.31],[0,3.17,-.45],.24,oak);
      a.box(0,1.04,.36,1.98,.197,.17,cedar);
      const angle=1.01;
      for(const [i,c] of [wood,linen,scarlet,linen,scarlet,linen,red].entries()) {
        const d=[3.15,2.91,2.65,2.06,1.54,.95,.5][i],offset=i?.22+i*.045:.105;
        a.prim(UNIT.cyl16,0,2.65+offset*Math.cos(angle),offset*Math.sin(angle),d,i?.048:.31,d,c,angle,0,0,.04);
      }
    });
  }
  for(const angle of [.312,.64,-1.581]){
    place(a,11.24*Math.sin(angle+Math.PI),11.24*Math.cos(angle+Math.PI),angle,1,()=>{
      for(let i=0;i<3;i++){
        const x=i===2?0:i*1.71-.86, y=i===2?2.05:.76;
        a.box(x,y,0,1.69,1.26,1.42,i===2?0xffd862:0xe3a030);
        for(const s of sides)a.box(x+s*.54,y,0,.091,1.303,1.46,0x956132);
      }
    });
  }
  for(const angle of [1.15,1.46,1.77]){
    place(a,11*Math.sin(angle+Math.PI),11*Math.cos(angle+Math.PI),angle-1.1,1,()=>{
      a.box(0,1.32,0,.29,2.61,.29,oak);
      a.box(0,1.86,0,2.3,.23,.25,wood);
      a.prim(UNIT.cyl,0,1.67,0,.96,1.11,.96,0xd5a360);
      a.prim(UNIT.ico1,0,2.7,0,.817,.876,.852,0xf0c175);
      a.prim(UNIT.cyl,0,2.24,0,.77,.254,.78,red);
    });
  }
}

/** Bow the fabric inwards above the scalloped edge, in alternating bolts
 * of the Golden Crown's red and undyed linen. Small clinic tents use teal. */
function pavilion(a:GeoAcc,medic:boolean) {
  const colour=medic?teal:scarlet, count=16;
  const edge=(i:number,r:number,h:number):V3=>[Math.sin(i*tau/count)*r,h,Math.cos(i*tau/count)*r];
  const roof=[[5.13,4.22],[4.08,4.59],[2.71,5.32],[1.13,6.73],[.22,8.12]];
  for(let i=0;i<count;i++){
    const canvas=medic?i%2?0xfff2d9:0xf0d7ad:i%2?0xffdb98:colour;
    if(i!==0 && i!==count-1) {
      quad(a,edge(i,4.81,.02),edge(i+1,4.81,.02),edge(i+1,4.39,4.22),edge(i,4.39,4.22),shade(canvas,.89));
      quad(a,edge(i,4.83,.18),edge(i+1,4.83,.18),edge(i+1,4.793,.59),edge(i,4.793,.59),colour);
    }
    for(let j=0;j<roof.length-1;j++){
      const panel=(u:number,v:number)=>edge(u,roof[v][0],roof[v][1]);
      quad(a,panel(i,j),panel(i+1,j),panel(i+1,j+1),panel(i,j+1),shade(canvas,.942+.019*j));
    }
    const l=edge(i,5.13,4.22),r=edge(i+1,5.13,4.22);
    quad(a,l,edge(i,5.121,3.94),edge(i+1,5.121,3.94),r,colour);
    tri(a,edge(i,5.116,3.94),edge(i+.5,5.036,3.53),edge(i+1,5.116,3.94),shade(colour,1.04));
    beam(a,l,r,.081,gold);
    a.prim(UNIT.ico,...l,.194,.335,.194,gold);
    if(i%2===1){
      beam(a,edge(i,5.05,4.17),edge(i,5.8,.16),.058,0xc69555);
      a.box(...edge(i,5.8,.24),.143,.62,.143,wood);
    }
  }
  a.prim(UNIT.cyl16,0,6.73,0,2.47,.29,2.47,colour);
  a.prim(UNIT.cyl16,0,6.85,0,2.49,.084,2.49,gold);
  a.prim(UNIT.cone,0,8.21,0,.807,1.43,.807,gold);
  mast(a,0,0,10,7.8);
  a.box(0,1.93,3.77,3.52,4,.17,0x392326);
  a.box(0,.079,5.11,3.25,.13,3.39,colour);
  for(const s of sides){
    const x=s*1.77;
    a.box(x,1.85,4.21,.2,3.86,.22,oak);
    a.box(x,1.51,6.92,.16,3.1,.16,wood);
    for(const z of [4.21,6.92])a.prim(UNIT.ico,x,z>6?3.26:3.97,z,.31,.45,.31,gold);
    beam(a,[x,3.78,4.21],[x,3.03,6.92],.13,oak);
    a.box(s*1.38,.161,5.17,.096,.04,3.31,gold);
  }
  for(let j=0;j<7;j++){
    const x=(j-3)*.53;
    a.box(x,3.486,5.515,.535,.114,3.11,j%2?linen:colour,.265);
    a.box(x,2.91,6.99,.532,.32,.056,j%2?linen:colour);
  }
}

function fence(a:GeoAcc,x:number,z:number,yaw:number) {
  place(a,x,z,yaw,1,()=>{
    for(const t of [-1,0,1]){
      a.box(t*2.92,.66,0,.23,1.49,.23,wood);
      a.prim(UNIT.cone4,t*2.92,1.49,0,.33,.27,.33,cedar,0,.785);
    }
    for(const h of [.44,1.13])a.box(0,h,0,6.1,.18,.182,oak);
  });
}

/** Adapt the playable Warcamp infirmary and its cloth sign to this local
 * scene. The same canvas, drapes, beams, lanterns and bedding are used. */
function localFrame(a:GeoAcc):Frame & {groundedBox:Frame['box']} {
  const box:Frame['box']=(x,y,z,w,h,d,c,_solid,_material,yaw)=>a.box(x,y+h/2,z,w,h,d,c,0,yaw);
  return {
    y0:0,w:(x,z)=>[x,z],box,groundedBox:box,
    cyl:(x,y,z,r,h,c)=>a.prim(UNIT.cyl,x,y+h/2,z,r*2,h,r*2,c),
    beam:(x,y,u,v,z,w,c)=>beam(a,[x,y,z],[u,v,z],w,c),
    banner:(x,y,z,s,c)=>standard(a,x,y,z,0,s,c),
    prism:(x,y,z,w,h,d,c,yaw)=>a.prim(UNIT.prism,x,y+h/2,z,w,h,d,c,0,yaw),
  };
}
function fieldHospital(a:GeoAcc) {
  campDetails(localFrame(a),a,0,'medic',linen,red);
  for(const s of sides) {
    a.box(2.87*s,2.23,0,.148,.22,7.64,red);
    // Bold, pitched roof insignia legible from the aerial camera.
    for(const [span,d] of [[1.77,.52],[.56,1.77]]) {
      a.box(1.48*s,3.028,0,span,.087,d,teal,0,0,-s*.486);
    }
  }
}

function camp(a:GeoAcc,medical:boolean) {
  if(medical) {
    place(a,0,-1.7,0,1.56,()=>fieldHospital(a));
    mast(a,0,-1.7,8.9,5.43);
    for(const s of sides){
      place(a,s*7.809,-2.9,-s*.233,.501,()=>pavilion(a,true));
      // Cots and rolled blankets under the side pavilions.
      for(let j=0;j<2;j++){
        const x=s*(6.9+j*1.8);
        a.box(x,.53,3.08,1.45,.316,3.74,oak);
        a.box(x,.774,3.08,1.407,.182,3.67,linen);
        a.box(x,.886,3.69,1.434,.147,2.41,teal);
        a.box(x,1,1.76,1.17,.283,.65,0xf7e5be);
        for(const t of sides)for(const k of sides)a.box(x+t*.643,.38,3.08+k*1.79,.16,.89,.16,wood);
      }
      place(a,s*4.51,5.3,-s*.16,1.32,()=>aidSign(localFrame(a),a));
    }
  } else {
    place(a,0,-1.9,0,1,()=>pavilion(a,false));
    for(const s of sides){
      place(a,s*8.22,-.26-1.3*s,-s*.47,.561,()=>pavilion(a,false));
      barrel(a,s*5.34,3.86);
      barrel(a,s*6.54,4.63);
      a.box(s*3.48,1.96,5.67,.18,4.03,.18,wood);
      standard(a,s*3.48,3.81,5.84,0,1.51,red);
    }
  }
  for(const s of sides)fence(a,s*6.87,6.96,.147*s);
}

/** Blue split shingles, strapped oak doors and a stone foundation. */
function boathouse(a:GeoAcc) {
  const blue=0x365c8e, stone=0xc6ac87;
  a.box(0,.43,0,10.08,1.54,9.24,stone);
  a.box(0,2.87,0,9.76,3.48,9.04,0xf6dcac);
  a.prim(UNIT.prism,0,6.35,0,9.86,3.55,9.08,0xecd4a3);
  for(const s of sides){
    const x=s*4.9,z=s*4.57;
    for(const h of [1.16,3.97,4.58]){
      a.box(0,h,z,10.4,.32,.36,wood);
      a.box(x,h,0,.34,.32,9.18,wood);
    }
    for(let i=-2;i<=2;i++){
      a.box(x,2.72,i*2.26,.41,3.92,.37,oak);
      a.box(i*2.43,2.72,z,.39,3.92,.41,oak);
      if(i!==2)beam(a,[x,1.26,i*2.26],[x,3.93,i*2.26+2.26],.22,wood);
    }
    for(let i=-2;i<=2;i++){
      const h=3.48-.716*Math.abs(i*1.64);
      a.box(i*1.64,4.61+h*.5,z,.218,h,.274,oak);
    }
    beam(a,[-5,4.39,z],[0,8.11,z],.43,wood);
    beam(a,[5,4.39,z],[0,8.11,z],.43,wood);
    for(const t of sides){
      beam(a,[t*2.83,4.71,z],[t*1.66,6.74,z],.225,wood);
      a.box(t*3.64,2.68,z,1.36,1.82,.22,wood);
      for(const j of sides)for(const k of sides)a.box(t*3.64+j*.271,2.68+k*.34,z+s*.116,.445,.616,.12,0xffba5a);
      a.box(t*3.64,1.73,z,1.65,.22,.52,cedar);
    }
    a.box(s*1.21,2.014,4.83,2.38,3.94,.3,wood);
    for(let i=0;i<7;i++)a.box(s*(.224+i*.34),2.01,5.01,.324,3.84,.08,i%2?0x915032:oak);
    for(const h of [.37,3.66])a.box(s*1.21,h,5.14,2.38,.21,.131,iron);
    beam(a,[s*.14,.476,5.147],[s*2.27,3.51,5.147],.16,cedar);
    a.prim(UNIT.ico,s*.32,1.91,5.29,.32,.33,.24,gold);
    // Overlapping shingle courses on either side of the central ridge.
    const theta=Math.atan(.72);
    a.box(s*2.87,6.046,0,7.124,.31,10.56,0x203456,0,0,-s*theta);
    for(let i=0;i<8;i++) {
      const u=.359+i*.716;
      for(let j=-6;j<6;j++) {
        a.box(s*u,8.362-.72*u,(j+.5)*.879,.914,.148,.874,
          shade(blue,.88+.29*hash(i*16+j+s*151)),0,0,-s*(theta-.066));
      }
    }
    for(const q of sides)beam(a,[0,8.42,q*5.31],[s*5.88,4.2,q*5.31],.28,cedar);
    a.box(s*5.69,4.103,0,.32,.44,10.85,wood);
    a.box(s*5.79,4.239,0,.25,.138,10.96,gold);
    // Peaked dormers on both slopes, with a small mullioned loft window.
    const z0=1.22;
    a.box(s*2.61,6.47,z0,1.45,1.14,2.12,oak);
    a.prim(UNIT.prism,s*2.27,7.44,z0,2.24,1.1,2.18,0xd0b28a,0,Math.PI/2);
    for(const t of sides) {
      a.box(s*2.08,7.458,z0+t*.614,2.99,.15,1.77,0x234068,t*.77);
      a.box(s*3.54,7.458,z0+t*.614,.129,.166,1.77,cedar,t*.77);
      a.box(s*3.343,6.59,z0+t*.371,.124,.68,.563,0xffc368);
    }
    a.box(s*2.08,8.1,z0,3.12,.12,.19,gold);
    standard(a,s*4.87,4.16,4.952,0,1.34,red);
  }
  a.box(0,8.41,0,.45,.36,11.29,cedar);
  for(let i=-5;i<=5;i++)a.box(0,8.62,i,.26,.131,.941,gold);
  standard(a,0,6.64,4.91,0,1.64,CULTURE.tidewater.primary);
}

function riverDocks(a:GeoAcc) {
  place(a,-3.4,-.56,0,1,()=>boathouse(a));
  mast(a,-3.4,-2.9,10.4,8.26);
  for(let i=0;i<23;i++){
    const x=1.595+i*.519;
    a.box(x,.142,0,.503,.218,3.89,shade(cedar,.93+.17*hash(i+9)));
  }
  for(const s of sides) {
    a.box(7.27,-.061,s*1.646,12.04,.33,.28,wood);
    for(let i=0;i<5;i++){
      const x=2.94+i*2.46,z=s*1.832;
      a.prim(UNIT.cyl,x,-.276,z,.475,2.84,.471,oak);
      a.prim(UNIT.cyl,x,1.181,z,.572,.147,.565,0xe1b67b);
      a.prim(UNIT.cyl,x,.881,z,.497,.22,.497,iron);
      if(i<3) {
        const m:V3=[x+1.23,.58,z];
        beam(a,[x,.83,z],m,.098,0xe3b67f);
        beam(a,m,[x+2.46,.83,z],.098,0xe3b67f);
      }
    }
  }
  barrel(a,2.31,3.085);
  barrel(a,3.56,3.35);
  barrel(a,2.76,4.26);
  // A small timber hoist beside the mooring.
  a.box(4.21,2.49,-3.09,.459,5.334,.469,wood);
  a.box(5.41,4.54,-3.09,4.15,.367,.37,oak);
  beam(a,[4.21,2.68,-3.09],[6.196,4.45,-3.09],.257,cedar);
  for(const h of [.394,2.37,4.84])a.box(4.21,h,-3.09,.571,.242,.576,gold);
  a.prim(UNIT.cyl,7.12,4.53,-3.09,.774,.48,.774,iron,Math.PI/2);
  a.box(7.41,3.26,-3.09,.073,2.56,.071,0xc69d6e);
  a.box(7.41,1.8,-3.09,1.048,.975,.98,cedar);
  for(const s of sides)a.box(7.41+s*.35,1.8,-3.09,.103,1.01,1.021,wood);
}

/** The boat is separate so the hull, rigging and sail all follow the swell.
 * +X is the bow. Local Y zero is the waterline. */
export function trainingBoat(a:GeoAcc) {
  const blue=0x294469, hemp=0xe7c58b;
  const outline=(h:number,scale:number)=>{
    const points:V3[]=[];
    for(const s of sides)for(let i=0;i<12;i++){
      const t=s*(1-i/6), w=2.23*(1-t*t)*(.97-t*.16);
      points.push([6.14*t*scale,h+Math.pow(t,4)*.93,scale*s*w]);
    }
    return points;
  };
  for(const [lo,hi,w1,w2,c] of [
    [-1.5,.22,.56,.83,wood],[.22,.385,.83,.87,gold],[.385,1.24,.87,.99,oak],
    [1.24,1.374,.99,1,gold],[1.374,1.86,1,1.018,blue],[1.86,1.972,1.018,1.031,gold],
  ]){
    loft(a,[outline(lo,w1),outline(hi,w2)],c,{capStart:lo<0});
  }
  // Planked deck. Camber follows the upturned ends of the hull.
  for(let i=-6;i<6;i++){
    const deck=(k:number,s:number):V3=>{
      const t=k/6;
      return [6.14*1.031*t,1.972+.93*Math.pow(t,4),2.23*1.031*s*(1-t*t)*(.97-t*.16)];
    };
    quad(a,deck(i,-1),deck(i,1),deck(i+1,1),deck(i+1,-1),i%2?cedar:0xd58e53);
    for(const s of sides){
      const p=deck(i,s),q=deck(i+1,s);
      beam(a,p,q,.136,gold);
      if(i===-6||i===5)continue;
      const l:V3=[p[0],p[1]+.48,p[2]],r:V3=[q[0],q[1]+.48,q[2]];
      beam(a,p,l,.112,oak);
      beam(a,l,r,.092,gold);
      if(i===4)beam(a,q,r,.112,oak);
    }
  }
  for(const s of sides){
    // Brass roundels and the carved, curled stem and sternposts.
    for(let k=-4;k<=4;k++){
      const t=k/6,z=s*2.26*(1-t*t)*(.97-.16*t);
      a.prim(UNIT.ico,6.1*t,1.62+.93*t**4,z,.5,.465,.3,gold);
      a.prim(UNIT.ico,6.1*t,1.62+.93*t**4,z+s*.111,.275,.292,.148,red);
    }
    beam(a,[s*5.54,1.45,0],[s*6.37,3.81,0],.273,oak);
    beam(a,[s*6.37,3.75,0],[s*6.229,4.285,0],.234,gold);
    beam(a,[s*6.229,4.285,0],[s*5.884,4.169,0],.23,gold);
    a.prim(UNIT.ico,s*5.891,4.142,0,.373,.362,.334,gold);
    beam(a,[1.1,8.41,0],[s*5.875,2.923,0],.061,hemp);
    beam(a,[1.1,8.16,0],[0,2,s*2.159],.049,hemp);
  }
  // Stern cabin in the same blue and gilt livery as the boathouse.
  a.box(-2.73,2.83,0,2.58,1.664,2.47,wood);
  for(const s of sides) {
    for(let i=-1;i<=1;i++)a.box(-2.73+i*.781,2.97,s*1.242,.575,.528,.066,0xffc975);
    a.box(-2.73,3.827,s*.665,2.987,.221,1.468,blue,-s*.315);
    a.box(-2.73,3.64,s*1.382,3.071,.132,.137,gold);
  }
  a.box(-2.73,4.067,0,3.085,.154,.188,gold);
  mast(a,1.1,0,8.7,1.91);
  // Gathered canvas dips between each pair of reef ties.
  const yard=(u:number,h:number):V3=>[.65+u,h,.324+u*.286];
  beam(a,yard(-4.82,6.86),yard(4.82,6.86),.185,wood);
  for(const s of sides)beam(a,[1.1,8.26,0],yard(4.57*s,6.86),.054,hemp);
  for(let i=0;i<6;i++){
    const x=-4.53+i*1.51;
    const fold=(k:number,u:number):V3=>{
      const v=Math.sin(k*Math.PI/6);
      const p=yard(x+k*1.51/6,6.79-.37*v-u*(.37+.45*v));
      p[2]+=.11+u*.38;
      return p;
    };
    for(let k=0;k<6;k++) {
      for(const [lo,hi,c] of [[0,.35,linen],[.35,.84,0xffda9d],[.84,1,scarlet]]) {
        quad(a,fold(k,lo),fold(k,hi),fold(k+1,hi),fold(k+1,lo),c);
        quad(a,fold(k+1,lo),fold(k+1,hi),fold(k,hi),fold(k,lo),shade(c,.86));
      }
    }
    beam(a,yard(x,6.89),fold(0,1),.083,oak);
  }
}

export function trainingSite(group:'Basics'|'Squad'|'Medical'|'Vehicles',a:GeoAcc) {
  switch(group) {
    case 'Basics': return drillYard(a);
    case 'Squad': return camp(a,false);
    case 'Medical': return camp(a,true);
    case 'Vehicles': return riverDocks(a);
  }
}
