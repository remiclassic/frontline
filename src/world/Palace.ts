import { Color } from 'three/webgpu';
import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import type { DistrictSite } from './District';
import { UNIT, type GeoAcc } from './Geo';
import { gonfalon } from './WonderCraft';

const sides=[-1,1], pi=Math.PI;
const ivory=0xffedc4, limestone=0xe3bc8b, umber=0x936348, relief=0xb6875b;
const emerald=0x075b52, deep=0x102d37, gold=0xffbd42, brass=0xbd741a;
const amber=new Color(2.14,1.11,.25);

// The masonry, windows and shaded reveals sit on the same oriented plane.
// The front projects toward positive local Z. No separate material per bay.
export function plane(x:number,y:number,z:number,t:number) {
  const s=Math.sin(t),c=Math.cos(t);
  return (u:number,h:number,d:number):V3=>[x+u*c+d*s,y+h,z-u*s+d*c];
}
type Plane=ReturnType<typeof plane>;
function panel(a:GeoAcc,p:Plane,x:number,low:number,high:number,d:number,w:number,col:number) {
  quad(a,p(x-w/2,low,d),p(x+w/2,low,d),p(x+w/2,high,d),p(x-w/2,high,d),col);
}

/** An arched light. Splayed sides and a raised stone rim hold their shape
 * in a shadowless render. The upper pane sits in the shade of the reveal. */
export function lancet(a:GeoAcc,p:Plane,r:number,h:number,lit:boolean) {
  const edge=(j:number,out:number,d:number):V3=>{
    const t=(j-2)*pi/4;
    return p((r+out)*Math.sin(t),h+(r+out)*Math.cos(t),d);
  };
  const trim=r*.23;
  panel(a,p,0,0,h,.02,r*2,deep);
  panel(a,p,0,.13,h-.17,.055,r*1.63,lit?0xffb451:0x34706e);
  for(const k of sides) {
    const x=k*r;
    const near=k>0?.38:.03,far=k>0?.03:.38;
    quad(a,p(x,0,near),p(x,h,near),p(x,h,far),p(x,0,far),k===1?relief:umber);
    panel(a,p,k*(r+trim*.5),0,h,.38,trim,ivory);
  }
  for(let j=0;j<4;j++){
    const at=(k:number)=>edge(k,0,.38);
    quad(a,at(j),at(j+1),edge(j+1,trim,.38),edge(j,trim,.38),ivory);
    quad(a,at(j),edge(j,0,.03),edge(j+1,0,.03),at(j+1),umber);
    tri(a,p(0,h,.02),edge(j+1,0,.02),edge(j,0,.02),lit?0xb96e28:deep);
  }
  panel(a,p,0,0,h+r*.9,.09,r*.112,brass);
  panel(a,p,0,h*.46,h*.46+.123,.089,r*2,deep);
}

// Join the courses directly. Shared vertices on the ribs avoid coplanar
// trim and keep gold lines legible when distant fittings are culled.
export function emeraldDome(a:GeoAcc,x:number,y:number,z:number,r:number,grand=false) {
  const n=grand?32:16, steps=grand?8:5;
  const at=(k:number,j:number,b=0):V3=>{
    const t=k*2*pi/n, pitch=j*1.41/steps;
    const R=(1+b)*r*Math.cos(pitch);
    return [x+R*Math.sin(t),y+(1+b)*r*1.033*Math.sin(pitch),z+R*Math.cos(t)];
  };
  const tiles=[0x056c61,0x08786b,0x0e7967,0x067167];
  for(let i=0;i<n;i++) {
    for(let j=0;j<steps;j++){
      quad(a,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),j?tiles[i%4]:emerald);
      if(i%2)continue;
      const u=grand?.082:.091, d=grand?.021:.042;
      quad(a,at(i-u,j,d),at(i+u,j,d),at(i+u,j+1,d),at(i-u,j+1,d),gold);
      if(grand)for(const k of sides) {
        const a0=k>0?0:d, a1=k>0?d:0;
        quad(a,at(i+k*u,j,a0),at(i+k*u,j+1,a0),at(i+k*u,j+1,a1),at(i+k*u,j,a1),brass);
      }
    }
  }
  const drum=(v:number,w:number,h:number,c:number|Color)=>
    a.prim(UNIT.cyl16,x,y+r*v,z,r*w,r*h,r*w,c);
  drum(-.024,2.185,.104,gold);
  drum(1.025,.394,.097,gold);
  if(grand){
    drum(1.16,.27,.235,amber);
    for(let i=0;i<8;i++)a.box(x+Math.sin(i*pi/4)*r*.139,y+r*1.16,z+Math.cos(i*pi/4)*r*.139,.55,r*.24,.55,ivory);
    drum(1.285,.36,.051,gold);
    a.prim(UNIT.dome,x,y+1.302*r,z,r*.316,r*.361,r*.316,emerald);
    a.prim(UNIT.ico,x,y+r*1.496,z,1.67,2.63,1.67,gold);
    a.prim(UNIT.cone,x,y+r*1.62,z,.781,4.98,.781,gold);
  }else a.prim(UNIT.ico,x,y+r*1.175,z,1.48,2.91,1.48,gold);
}

// The main drum bears on the assembly's existing colonnade and two
// rear buttresses. The open ground floor under the rear terrace remains
// a through passage running east to west.
function rotunda(w:DistrictSite,x:number,y:number,z:number) {
  const a=w.acc(x,z),r=15.61;
  for(const [v,H,width,d,col] of [
    [11.69,1.46,34.32,32.21,umber],[13.09,1.58,33.56,31.61,limestone],
    [14.21,.76,34.12,32,ivory],[14.83,.57,34.47,32.53,brass],
    [15.52,.93,34.91,32.91,ivory],[16.17,.43,34.12,32.22,deep],
  ])a.box(x,y+v,z,width,H,d,col);
  w.solid(x,y+10.96,z,34.32,5.42,32.21,0);
  for(const side of sides) {
    const u=x+side*12.5;
    a.box(u,y+4.85,z-11.77,7.68,13.42,7.41,limestone);
    a.box(u,y+.46,z-11.77,8.26,1.76,7.9,relief);
    w.solid(u,y-1.86,z-11.77,7.68,12.84,7.41,0);
    w.reserve(u,z-11.77,4.51,4.38,0);
    for(const s of sides)lancet(a,plane(u+s*1.82,y+3.11,z-15.51,pi),1.1,4.5,false);
  }
  const face=r*Math.cos(pi/16);
  for(let i=0;i<16;i++){
    const t=i*pi/8, s=Math.sin(t),c=Math.cos(t);
    const p=plane(x+s*face,y+17.11,z+c*face,t);
    panel(a,p,0,-1.23,8.89,0,6.18,limestone);
    lancet(a,p,1.538,4.18,i%3===0);
    const u=x+Math.sin(t+pi/16)*r, v=z+Math.cos(t+pi/16)*r;
    a.prim(UNIT.cyl6,u,y+20.49,v,1.27,8.54,1.27,ivory);
    a.box(u,y+24.16,v,1.71,.69,1.71,gold,0,t+pi/16);
  }
  a.prim(UNIT.cyl16,x,y+16.53,z,32.78,.69,32.78,gold,0,pi/16);
  a.prim(UNIT.cyl16,x,y+24.56,z,33.57,.6,33.57,relief,0,pi/16);
  a.prim(UNIT.cyl16,x,y+25.15,z,34.19,.74,34.19,ivory,0,pi/16);
  w.solid(x,y+16.02,z,29.95,11.03,29.95,0);
  for(const [v,h,d] of [[27,7,27],[34,5,20],[39,3,12],[42,5,4]])w.solid(x,y+v,z,d,h,d,0);
  emeraldDome(a,x,y+26.21,z,15.76,true);
}

/** The small domes flank the upper loggia. Their bases stand on the
 * former watchtower lots, offset from the cross routes behind the square. */
function court(w:DistrictSite,x:number,y:number,z:number,side:number) {
  const u=x+side*24.8, a=w.acc(u,z);
  const width=9.42;
  a.box(u,y+9.45,z,width,22.52,width,limestone);
  w.solid(u,y-1.81,z,width,22.52,width,0);
  w.reserve(u,z,5.56,5.56,0);
  for(const [v,h,size,col] of [
    [.24,2.31,10.16,relief],[1.56,.42,10.49,ivory],[10.74,.99,10.23,ivory],
    [11.46,.48,10.46,gold],[20.28,1.37,10.77,ivory],
  ])a.box(u,y+v,z,size,h,size,col);
  for(const s of sides)for(const k of sides)a.box(u+s*4.42,y+10.63,z+k*4.42,1,18.55,1,ivory);
  for(let i=0;i<4;i++){
    const t=i*pi*.5, at=plane(u,y,z,t);
    for(const k of sides)lancet(a,plane(...at(k*1.79,12.33,width*.5),t),1.16,4.78,k===side);
    if(i%2===0)gonfalon(a,at(0,10.23,4.89),t,4.35,7.65,emerald,'sprig');
  }
  emeraldDome(a,u,y+21.22,z,5.47);
  w.solid(u,y+20.71,z,width,4.16,width,0);
  const link=x+18.41*side;
  a.box(link,y+10.39,z,5.4,7.66,9.05,limestone);
  a.box(link,y+14.29,z,5.49,.84,9.77,ivory);
  a.box(link,y+14.86,z,5.65,.45,9.87,gold);
  w.solid(link,y+6.56,z,5.4,8.52,9.05,0);
  // Arcade lit by the sky from behind. The curve and its intrados are
  // independent of the planted square and use only three pier footprints.
  const start=29.51, pitch=4.4, D=2.38;
  for(let i=0;i<3;i++){
    const cx=x+side*(start+(i+.5)*pitch);
    const p=plane(cx,y,z,0);
    const edge=(j:number,d:number,b=0):V3=>{
      const t=(j-3)*pi/6;
      const r=pitch/2-.55+b;
      return p(r*Math.sin(t),6.81+r*Math.cos(t),d);
    };
    for(let j=0;j<6;j++){
      quad(a,edge(j,D),edge(j,-D),edge(j+1,-D),edge(j+1,D),umber);
      for(const k of sides){
        const b=j+(k<0?1:0), d=k*D, h=(n:number):V3=>[edge(n,d)[0],y+10.21,z+d];
        quad(a,edge(b,d),edge(b+k,d),h(b+k),h(b),limestone);
        quad(a,edge(b,d+k*.06),edge(b+k,d+k*.06),edge(b+k,d+k*.06,.365),edge(b,d+k*.06,.365),ivory);
      }
    }
    const X=cx+side*pitch*.5;
    a.box(X,y+4.46,z,1.18,11.5,D*2,ivory);
    for(const H of [.31,6.81])a.box(X,y+H,z,1.62,1.11,D*2+.5,limestone);
    w.solid(X,y-1.29,z,1.18,11.5,D*2,0);
    w.solid(cx,y+8.49,z,pitch,3.4,2*D,0);
    w.reserve(X,z,.91,2.82,0);
  }
  const center=x+(start+pitch*1.5)*side;
  a.box(center,y+10.48,z,pitch*3+1.86,.89,6.54,ivory);
  a.box(center,y+11.13,z,pitch*3+1.77,.58,6.07,gold);
  a.prim(UNIT.prism,center,y+12.33,z,6.23,2.21,pitch*3+1.8,emerald,0,pi/2);
  beacon(w,center,y,z-16.5);
}

/** Raise lanterns behind the open galleries. The gallery passes over
 * the service lane to connect the two levels of the outer court. */
function beacon(w:DistrictSite,x:number,y:number,z:number) {
  const a=w.acc(x,z);
  for(const [v,h,width,col] of [
    [12.09,26.44,6.36,limestone],[.54,2.1,6.89,relief],[1.76,.41,7.02,ivory],
    [11.37,1.12,7.49,ivory],[12.34,.85,7.11,emerald],[12.91,.33,7.22,gold],
    [24.16,.59,7.03,brass],[24.94,1.03,7.78,ivory],[25.62,.37,7.91,gold],
    [30.73,.76,6.36,ivory],[31.27,.43,6.71,gold],
  ])a.box(x,y+v,z,width,h,width,col);
  for(let i=0;i<4;i++) {
    const t=i*pi/2,p=plane(x,y,z,t);
    a.box(...p(3,12.77,3),.77,22.48,.77,ivory);
    a.box(...p(2.35,28.14,2.35),.88,4.94,.88,ivory);
    lancet(a,plane(...p(0,15.18,3.19),t),1.37,5.56,i%2===1);
    if(i!==0)lancet(a,plane(...p(0,3.27,3.19),t),1.26,4.32,false);
  }
  a.prim(UNIT.cyl,x,y+28.14,z,3.18,5.12,3.18,amber);
  a.prim(UNIT.cone4,x,y+34.1,z,9.36,5.35,9.36,emerald,0,pi/4);
  a.prim(UNIT.ico,x,y+36.66,z,1.41,1.85,1.41,gold);
  a.prim(UNIT.cone,x,y+37.67,z,.62,3.04,.62,gold);
  a.box(x,y+10.92,z+8.59,4.58,3.45,11.18,limestone);
  a.box(x,y+12.49,z+8.59,5.17,.62,11.18,ivory);
  a.prim(UNIT.prism,x,y+13.47,z+8.59,5.08,1.5,11.18,emerald);
  w.reserve(x,z,3.7,3.7,0);
  w.solid(x,y-1.13,z,6.36,26.92,6.36,0);
  w.solid(x,y+25.79,z,4.96,7.74,4.96,0);
  w.solid(x,y+9.2,z+8.59,4.58,3.6,11.18,0);
}

/** Keep the existing hall traversable and put a warm focal point
 * directly on the axis visible from the stair and open doorway. */
function assembly(w:DistrictSite,x:number,y:number,z:number) {
  const a=w.acc(x,z);
  for(let i=-3;i<=3;i++){
    const X=x+i*4.54;
    lancet(a,plane(X,y+1.17,z-8.61,0),i===0?1.76:1.31,5.64,i%2===0);
    a.box(X,y+.94,z-8.43,3.93,.47,.47,ivory);
    a.box(X,y+10.24,z,1.1,.94,17.6,relief);
  }
  for(const k of sides){
    for(const d of [-5,0,5]){
      lancet(a,plane(x+k*16.62,y+1.52,z+d,-k*pi/2),1.44,5.16,d===0);
      // Waiting benches face the aisle along the glazed outer walls.
      const X=x+k*15.69;
      a.box(X,y+.53,z+d,1.03,.18,4.13,umber);
      a.box(X,y+.68,z+d,.88,.16,3.91,emerald);
      a.box(X+k*.43,y+1.13,z+d,.15,1.12,4.11,umber);
      a.box(X+k*.43,y+1.68,z+d,.17,.12,4.15,gold);
      for(const side of sides)a.box(X,y+.28,z+d+side*1.72,.91,.41,.32,umber);
      w.solid(X,y+.06,z+d,1.04,.7,4.1,0);
      w.solid(X+k*.43,y+.76,z+d,.17,.97,4.1,0);
    }
    for(const u of [4.54,9.08]){
      const X=x+k*u;
      for(const d of [-4.34,3.42]){
        const H=(u>5?6.17:7.11)+(d>0?.83:0);
        a.box(X,y+(10+H)*.5,z+d,.093,10-H,.093,brass);
        a.prim(UNIT.cyl6,X,y+H,z+d,.92,1.22,.92,amber);
        for(const j of sides)a.box(X,y+H+j*.61,z+d,1.06,.14,1.05,gold);
        a.prim(UNIT.cone4,X,y+H+.95,z+d,1.6,.72,1.6,emerald,0,pi/4);
      }
    }
    for(let j=0;j<3;j++){
      const X=x+k*(2.27+4.54*j);
      a.box(X,y+5.11,z-8.26,.41,10.14,.53,limestone);
      for(const h of [1.12,9.22])a.box(X,y+h,z-8.26,.73,.32,.84,gold);
    }
    gonfalon(a,[x+k*11.35,y+8.91,z-7.82],0,1.98,5.01,emerald,'sprig');
    a.box(x+k*16.29,y+9.42,z,.78,.71,17.6,ivory);
    a.box(x+k*2.73,y+.082,z+.26,.14,.03,17.44,gold);
    a.box(x+k*3.21,y+.081,z+.26,.73,.03,17.44,emerald);
  }
  a.box(x,y+9.62,z-8.16,33.32,.46,1.11,emerald);
  a.box(x,y+9.36,z-8.16,33.35,.13,1.16,gold);
  a.box(x,y+.08,z+.26,5.42,.03,17.44,emerald);
  a.prim(UNIT.cyl16,x,y+.113,z,4.71,.031,4.71,gold);
  a.prim(UNIT.cyl16,x,y+.139,z,4.27,.031,4.27,deep);
  for(let i=0;i<12;i++) {
    const p=(k:number,r:number):V3=>[x+Math.sin(k*pi/6)*r,y+.165,z+Math.cos(k*pi/6)*r];
    quad(a,p(i,.22),p(i-.34,.83),p(i,1.99),p(i+.34,.83),gold);
  }
}

function portico(w:DistrictSite,x:number,y:number,z:number) {
  const a=w.acc(x,z);
  // The existing ten columns continue to bear the pediment. Wrap each
  // square pier in stone returns and shaded ribs, preserving the gaps.
  for(const k of sides) {
    for(let i=1;i<=5;i++){
      const X=x+i*3*k;
      a.box(X,y+5.6,z+.565,.85,7.58,.132,ivory);
      for(const s of sides)a.box(X+s*.27,y+5.6,z+.647,.093,7.45,.072,relief);
      a.box(X,y+9.06,z,1.52,.38,1.53,gold);
      if(i===4)gonfalon(a,[X,y+10.82,z+1.43],0,3.26,7.24,emerald,'sprig');
    }
    a.box(x+k*3,y+4.74,z+1.05,1.38,9.71,1.49,ivory);
    a.box(x+k*3,y+4.26,z+1.87,.74,7.73,.17,emerald);
    for(const v of [1.56,7.45])a.box(x+k*3,y+v,z+1.21,1.75,.62,1.73,gold);
    w.solid(x+k*3,y,z+1.05,1.38,9.71,1.49,0);
  }
  const front=plane(x,y,z,0);
  panel(a,front,0,10.16,11.18,1.343,34.11,emerald);
  for(const h of [10.02,11.27])a.box(x,y+h,z+1.43,34.56,.26,.48,gold);
  const q=(i:number,b:number,d:number):V3=>{
    const theta=(i-8)*pi/16;
    return front((2.34+b)*Math.sin(theta),7.55+(2.34+b)*Math.cos(theta),d);
  };
  for(let i=0;i<16;i++){
    for(const [b,r,d,c] of [[0,.4,2.29,gold],[.4,1.12,2.12,i%2?limestone:ivory],[1.12,1.37,2.17,brass]]) {
      quad(a,q(i,b,d),q(i+1,b,d),q(i+1,r,d),q(i,r,d),c);
      quad(a,q(i,b,d),q(i,b,1),q(i+1,b,1),q(i+1,b,d),umber);
      quad(a,q(i,r,d),q(i+1,r,d),q(i+1,r,1),q(i,r,1),ivory);
    }
    tri(a,front(0,7.55,-1.37),q(i+1,0,-1.37),q(i,0,-1.37),i%2?0xffc85d:0xffab37);
    if(i%2===1)tri(a,front(0,7.55,-1.32),q(i+.16,0,-1.32),q(i-.16,0,-1.32),deep);
  }
  // Transom above the open door. The colored glass stops at the
  // structural lintel and a gold reveal frames the flight from below.
  panel(a,front,0,5,7.55,-1.39,5.14,deep);
  for(let i=-2;i<=2;i++)panel(a,front,i*.86,5.26,7.36,-1.31,.69,i%2?0xfdb65c:0xffd468);
  for(const k of sides){
    a.box(x+k*2.36,y+3.76,z-1.62,.7,7.51,.51,deep);
    a.box(x+k*2.14,y+3.75,z-1.34,.15,7.48,.15,gold);
  }
  // Sun disc set into the pediment, with a fan of gold petals.
  a.prim(UNIT.cyl16,x,y+12.94,z+1.48,3.45,.51,3.45,emerald,pi/2);
  for(let i=0;i<12;i++){
    const p=(t:number,r:number)=>front(Math.sin(t*pi/6)*r,12.94+Math.cos(t*pi/6)*r,1.81);
    quad(a,p(i,.19),p(i+.34,.73),p(i,1.46),p(i-.34,.73),gold);
  }
  // Low, broad stair and a gently lowered last landing to the actual
  // historic floor. Every tread has matching physical support.
  const treads=[.245,.46,.675,.89,1.105,1.32,1.535,1.46,1.12,.763];
  for(let i=0;i<treads.length;i++){
    const Z=z+9.38-i*.871, W=17.48-i*.229;
    const h=treads[i];
    a.box(x,y+h*.5-.23,Z,W,h+.46,.871,relief);
    a.box(x,y+h-.05,Z+.015,W+.04,.1,.891,ivory);
    const runner=plane(x,y+h,Z,0);
    for(const [u,width,c] of [[0,3.53,emerald],[-1.84,.15,gold],[1.84,.15,gold]]){
      const l=u-width*.5,r=u+width*.5;
      quad(a,runner(l,.021,-.44),runner(l,.021,.47),runner(r,.021,.47),runner(r,.021,-.44),c);
      if(i<7)panel(a,runner,u,-.22,.021,.47,width,c);
    }
    w.paving?.(x,y+h,Z,W,.871,0);
  }
  for(const s of sides) {
    const u=x+s*8.83;
    for(const i of [0,1,2]){
      const H=1.18+i*.496, Z=z+8.32-i*2.85;
      a.box(u,y+H*.5-.2,Z,1.63,H+.4,2.87,limestone);
      a.box(u,y+H,Z,1.91,.255,2.87,ivory);
      w.solid(u,y-.4,Z,1.63,H+.4,2.87,0);
    }
    for(const d of [1.44,9.08]){
      const Y=y+(d>2?1.29:1.99);
      a.box(u,Y+.36,z+d,1.54,1.22,1.54,ivory);
      a.box(u,Y+1.04,z+d,1.72,.26,1.72,gold);
      a.prim(UNIT.cyl6,u,Y+1.88,z+d,1.08,1.49,1.08,amber);
      a.prim(UNIT.cone4,u,Y+2.81,z+d,1.98,.89,1.98,emerald,0,pi/4);
    }
  }
  w.reserve(x,z+5,10,5,0);
}

export function palace(w:DistrictSite) {
  const x=90,y=w.h(x,-90);
  rotunda(w,x,y,-94);
  assembly(w,x,y,-90);
  for(const s of sides)court(w,x,y,-89,s);
  portico(w,x,y,-79);
}
