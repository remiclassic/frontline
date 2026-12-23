import {scenicFir} from './BotanicalStamps';
import { Color } from 'three/webgpu';
import { loft, quad, tri, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';
import { gonfalon } from './WonderCraft';
import { cascade } from './Orchard';
import type { WonderSite } from './Wonders';

type Site = Pick<WonderSite, 'h' | 'map' | 'acc'>;
type Solid = (x:number, y:number, z:number, w:number, h:number, d:number, yaw:number)=>void;

const stone = 0x928781, lintel = 0xc3ac91, deep = 0x605968, gold = 0xf6bb57;
const roof = 0x384666, oak = 0x492f32, cloth = 0x98263a, glow = new Color(3.8,1.54,.19);

/** A gate with two flanking galleries. The skew leaves room for the bend
 * of the road to the river. Only the footings touch the navigation plane. */
function valleyGate(w:Site, solid:Solid) {
  const x=4.3, z=-12.6, yaw=.34-Math.PI/2, y=w.h(x,z);
  const a=w.acc(x,z), c=Math.cos(yaw), s=Math.sin(yaw);
  const p=(u:number,v:number,d=0):V3=>[x+u*c+d*s,y+v,z-u*s+d*c];
  const stonework=(u:number,v:number,d:number,width:number,height:number,depth:number,
    color:number|Color, closed=false)=>{
    a.box(...p(u,v,d),width,height,depth,color,0,yaw);
    if(closed)solid(...p(u,v-height*.5,d),width,height,depth,yaw);
  };
  const arch=(mid:number,r:number,spring:number,rise:number,top:number,depth:number,blocks:number)=>{
    const point=(i:number,d:number,t=0):V3=>{
      const theta=(i/blocks-.5)*Math.PI;
      return p(mid+Math.sin(theta)*(r+t),spring+Math.cos(theta)*(rise+t),d);
    };
    const D=depth*.5;
    for(let i=0;i<blocks;i++) {
      quad(a,point(i,D),point(i,-D),point(i+1,-D),point(i+1,D),i%2?deep:0x716472);
      for(const face of [1,-1]) {
        const d=D*face, j=i+(face<0?1:0), k=j+face;
        const t=(i:number):V3=>{const [x,,z]=point(i,d);return [x,y+top,z]};
        quad(a,point(j,d),point(k,d),t(k),t(j),stone);
        // Voussoirs fan out from the spring line and stand proud of the wall.
        const key=i===(blocks-1)/2, lip=d+face*(key?.37:.22), width=key?.93:.6;
        const tone=key?0xe9ca95:[lintel,0xab947d,0xd7bfa1,0xcbb49a][i%4];
        const j1=j+.027*face,k1=k-.027*face;
        quad(a,point(j1,lip),point(k1,lip),point(k1,lip,width),point(j1,lip,width),tone);
        quad(a,point(j1,lip),point(j1,lip,width),point(j,d,width),point(j,d),deep);
        quad(a,point(k1,lip,width),point(k1,lip),point(k,d),point(k,d,width),0x7f6f6e);
        quad(a,point(j,d),point(k,d),point(k1,lip),point(j1,lip),deep);
        quad(a,point(j1,lip,width),point(k1,lip,width),point(k,d,width),point(j,d,width),tone);
        // A second narrow roll of stone inside the entrance catches the sun.
        if(r>4) {
          const edge=lip+face*.09;
          quad(a,point(j1,edge,.07),point(k1,edge,.07),point(k1,edge,.18),point(j1,edge,.18),0xedd5b5);
          quad(a,point(j1,lip),point(k1,lip),point(k1,edge,.07),point(j1,edge,.07),0x7e655b);
          quad(a,point(j1,edge,.18),point(k1,edge,.18),point(k1,lip,.25),point(j1,lip,.25),0xe7d0b6);
        }
      }
    }
    // Approximate the curved soffit with a few overhead-only collision bands.
    const count=r>4?9:5;
    for(let j=0;j<count;j++){
      const n=2*(j+.5)/count-1, bottom=spring+rise*Math.sqrt(1-n*n);
      solid(...p(mid+r*n,bottom),2*r/count,top-bottom,depth,yaw);
    }
    for(const [h,size,col] of [[-.14,.34,deep],[.12,.28,lintel],[.34,.19,stone]]){
      stonework(mid,top+h,0,2*r+.18,size,depth+.42,col);
    }
    for(const sign of [-1,1]) {
      for(let j=0;j<Math.floor(1.7*r);j++) {
        const u=mid+r*((2*j+1)/Math.floor(1.7*r)-1);
        stonework(u,top-.41,sign*(D+.15),.32,.52,.5,0xa59687);
        stonework(u,top+.81,sign*(D-.13),.66,.88,.58,stone);
        stonework(u,top+1.24,sign*(D-.13),.76,.14,.68,lintel);
      }
    }
  };
  arch(0,5.86,3.4,3.89,8.91,2.64,17);
  arch(-11.14,2.84,3.21,2.12,6.31,1.95,11);
  // The east return steps behind the working clock, connecting the tower to
  // the last pier without building a second wall across its doorway.
  arch(12.69,1.48,3.04,1.7,5.78,1.96,7);

  const beacon=(u:number,v:number,d:number)=>{
    stonework(u,v,d,.42,.67,.44,glow);
    for(const h of [-.38,.38]) stonework(u,v+h,d,.57,.12,.56,oak);
    a.prim(UNIT.cone4,...p(u,v+.61,d),.91,.42,.92,0x764528,0,yaw+Math.PI/4);
    for(const sx of [-.22,.22]) stonework(u+sx,v,d+.215,.068,.76,.073,oak);
    stonework(u,v-.6,d-.27,.19,.39,.79,oak);
  };
  const tower=(u:number,width:number,depth:number,height:number,cap:boolean)=>{
    const D=depth*.5;
    stonework(u,(height-.7)/2,0,width,height+.7,depth,stone,true);
    for(const [base,h,margin,col] of [
      [.32,.83,.39,deep],[.83,.25,.52,lintel],[1.09,.32,.24,0xad9885],[3.4,.27,.32,lintel],
      [height-.7,.26,.36,deep],[height-.19,.77,.62,0xa6907a],[height+.24,.19,.84,lintel],
    ]) stonework(u,base,0,width+margin,h,depth+margin,col);
    for(const side of [-1,1]) {
      for(let j=0;j<height-1.6;j++){
        stonework(u+(width*.5-.19)*side,1.6+j*.94,0,.54,.87,depth+(j%2?.17:.094),j%2?0xb7a99c:0xa29387);
      }
      for(const face of [-1,1]) {
        stonework(u+side*width*.29,height-.88,D*face,.26,.86,.54,deep);
        stonework(u+side*width*.29,height+.72,(D-.09)*face,.65,.92,.68,stone);
        stonework(u+side*width*.29,height+1.18,(D-.09)*face,.76,.16,.8,lintel);
      }
    }
    beacon(u,2.62,D+.45);
    gonfalon(a,p(u,height-.5,D+.45),yaw,width*.88,height-4.24,cloth,'star');
    for(const h of [2.36,5.03,7.39])if(h<height-1){
      stonework(u,h,-D,.31,1.18,.08,0x302d36);
      stonework(u,h-.64,-D,.6,.12,.34,lintel);
    }
    if(!cap)return;
    const H=height+1.52;
    stonework(u,H,0,width*.91,2.37,depth*.89,0xc8b497);
    for(const k of [-1,1]){
      stonework(u,H,D*.9*k,width*.71,1.67,.08,oak);
      stonework(u,H,D*.93*k,width*.59,1.32,.085,glow);
      stonework(u,H,D*.95*k,.16,1.34,.09,oak);
      stonework(u+width*.458*k,H,0,.116,1.73,depth*.6,oak);
      stonework(u+width*.483*k,H,0,.082,1.39,depth*.48,glow);
    }
    stonework(u,H+1.12,0,width+.79,.26,depth+.76,oak);
    for(const [base,height,w] of [[1.21,1.36,1.64],[1.79,2.55,1.07]]){
      a.prim(UNIT.cone4,...p(u,H+base+height*.5),w*(width+.48),height,w*(width+.48),roof,0,yaw+Math.PI/4);
    }
    stonework(u,H+4.57,0,.105,1.66,.11,gold);
    const tip=p(u+.85,H+4.72,.12);
    tri(a,p(u,H+5.26),p(u,H+4.68),tip,cloth);
    tri(a,p(u,H+4.68),p(u,H+5.26),tip,cloth);
  };
  tower(-7.08,2.44,3.2,10.35,true);
  tower(6.86,2,3.15,9.71,false);
  tower(-15.31,2.68,3.1,8.28,true);
  tower(15.51,2.68,3.1,7.68,false);
  gonfalon(a,p(0,9.6,1.79),yaw,1.74,2.35,cloth,'spire');
  stonework(0,9.093,1.42,11.77,.211,.39,deep);
  stonework(0,9.284,1.473,11.77,.183,.461,lintel);
  for(const side of [-1,1]){
    cascade(a,...p(4.991*side,9.41,1.668),1.672,yaw,side<0?3.265:1.783,'lilac');
    for(let j=0;j<4;j++) {
      const u=(1.326+1.17*j)*side;
      stonework(u,8.849,1.444,.298,.382,.446,0x917d72);
      stonework(u,9.011,1.475,.504,.164,.498,lintel);
    }
    for(let j=0;j<3;j++){
      const h=8.96-.26*j;
      const tip=p(side*(2.891-j*.471),h+.438,1.79);
      const base=p(.766*side,h-.077,1.79),top=p(.766*side,h+.138,1.79);
      tri(a,base,top,tip,gold);tri(a,top,base,tip,gold);
    }
    for(const [u,h,b] of [[5.34,6.52,.97],[5.53,7.19,.64],[5.03,7.87,1.42],[4.39,7.19,1.45],[4.36,8.48,.94],[2.34,8.38,1.03]]){
      stonework(side*u,h,1.338,b,.593,.12,(h*10|0)%2?0x9d8f85:0xa29688);
    }
    stonework(3.36*side,8.27,1.36,.31,.91,.17,deep);
    stonework(3.36*side,8.27,1.46,.14,.67,.06,glow);
    stonework(4.63*side,5.31,0,.063,1.75,.076,gold);
    beacon(4.63*side,4.67,0);
  }
}

// The mountain district is outside the playable square. A ragged cliff
// carries a green lower shelf, an arcade, a walled town and the high keep.
// These silhouettes share one static batch without shadow or gameplay work.
function highWard(a:GeoAcc) {
  const at=(u:number,h:number,d=0):V3=>[414-d,h,12+u];
  const rect=(u:number,h:number,d:number,w:number,H:number,depth:number,color:number|Color)=>
    a.box(...at(u,h,d),depth,H,w,color);
  const rock=[0x514f63,0x727182,0x6d6a78,0x58566c,0x525666];
  const rubble=(u:number,d:number,w:number,r:number,top:number)=>{
    const contour=(h:number,width:number,i:number)=>Array.from({length:11},(_,j)=>{
      const t=j*Math.PI*2/11, k=width*(1+.094*Math.cos(4*t+i));
      return at(u+w*Math.sin(t)*k,h,d+r*Math.cos(t)*k);
    });
    loft(a,[contour(-18,1.34,0),contour(top*.46,1.19,1),contour(top*.83,.99,2),contour(top,1,2)],
      (_,n)=>rock[Math.abs(Math.round(n.z*7))%5]);
    loft(a,[contour(top-1,1,2),contour(top+2,.99,2)],0x5f7747,{capEnd:true});
  };
  rubble(-9,-13,139,53,78);
  rubble(4,-24,65,47,130);
  rubble(10,12,53,34,103);
  rubble(-59,21,26,39,86);
  rubble(117,3,25,30,100);
  for(let i=0;i<14;i++)rubble(i*11-65,37+Math.sin(i*3)*14,6+(i%5),12,53+(i*31)%43);

  // The span crossing the notch has an actual open soffit when seen from below.
  const pier=(u:number,y:number,w:number,h:number,depth:number,peak=0)=>{
    const color=0xcebb9d;
    rect(u,y+h*.5,depth,w,h,w,color);
    rect(u,y+h-3,depth,w+2,3,w+2,0x6b5861);
    rect(u,y+h-.67,depth,w+3,2,w+3,0xe3cb9e);
    for(const k of [-1,1]){
      rect(u+k*w*.22,y+h-9,depth+w*.51,1.34,7,.65,0x463445);
      if(peak)rect(u+k*w*.22,y+h-8,depth+w*.545,.83,5,.51,glow);
    }
    if(peak) {
      a.prim(UNIT.cone4,...at(u,y+h+peak*.5,depth),w*1.75,peak,w*1.75,roof,0,Math.PI*.25);
      rect(u,y+h+peak+1,depth,.86,7,.86,gold);
      const banner=[at(u,y+h+peak+4,depth),at(u,y+h+peak,depth),at(u+9,y+h+peak+1,depth+2)] as const;
      tri(a,...banner,cloth);
      tri(a,banner[1],banner[0],banner[2],cloth);
    }else for(const side of [-1,1])rect(u+side*w*.39,y+h+1,depth,3,3,w+2,color);
  };
  rect(84,110,4,74,6,8,0xaf9680);
  for(let i=0;i<3;i++){
    const u=56+i*19;
    rect(u,83,4,5,49,7,0x998679);
    for(const side of [-1,1])a.box(...at(u+side*4,104,4),7,4,11,0xb09783,side*-.82);
  }
  pier(117,98,17,32,5,17);
  rect(5,135,-11,94,19,30,0xaaa1a1);
  rect(0,149,-19,52,33,25,0xe1c097);
  a.prim(UNIT.prism,...at(0,172,-19),29,17,56,roof);
  for(const [u,h,w,d,peak] of [[-43,25,15,-4,13],[-28,41,11,-27,23],[-10,30,11,-2,0],
    [15,71,19,-15,28],[33,49,12,-21,17],[48,23,13,-5,0]]){
    pier(u,127,w,h,d,peak);
  }
  rect(0,111,27,89,19,13,0xb7a28b);
  for(let i=0;i<19;i++)rect(-43+i*4.8,121,32,2.9,3.4,3,0xe4cda3);
  for(const [u,h,d] of [[-41,25,25],[-17,21,32],[17,25,29],[38,28,26]])pier(u,100,11,h,d);
  for(let i=0;i<28;i++){
    const u=-68+(i*23)%127, h=9+(i*13)%17;
    const isHigh=Math.abs(u)<42;
    if(!scenicFir(a,...at(u,(isHigh?98:76)+h*.5,33+i%7),h))a.prim(UNIT.cone,...at(u,(isHigh?98:76)+h*.5,33+i%7),7.5,h,7.5,i%2?0x1c433d:0x2a5140);
  }
}

export function districtGate(site:Site, vista:GeoAcc, solid:Solid) {
  if(site.map.id!=='valley')return;
  valleyGate(site,solid);
  highWard(vista);
}
