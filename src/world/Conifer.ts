import { GeoAcc, UNIT } from './Geo';
import { hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';

/** Alternating drooping branch tips and exposed notches. The same silhouette
 * can be batched as a whole fir or pivot with a destructible trunk. */
export function crown(a: GeoAcc, snowy: boolean, lod = 0, height = 1, radius = 0.5, origin = 0) {
  const tiers = [5,4,3][lod], n = [16,10,8][lod];
  for (let layer=0; layer<tiers; layer++) {
    const t=layer/(tiers-1), r=radius*(1-0.56*t);
    const y=origin+height*(0.55*t-0.36), tip:V3=[0, y+height*(0.37-0.06*t), 0];
    const point = (i:number, snow:boolean):V3 => {
      i%=n;
      const angle = i*Math.PI*2/n + 1.48*layer;
      const k = hash2(i,layer,32);
      const l = r * ((i%2 ? 0.59 : 0.82)+0.32*k)*(snow?0.91:1);
      const drift = Math.sin(angle+layer*1.68)*0.043;
      return [l*Math.cos(angle), y+height*((i%2?0.047:-0.01)-0.065*k+drift+(snow?0.033+0.019*k:0)), l*Math.sin(angle)];
    };
    for (let i=0; i<n; i++) {
      const tint = 0.8+0.26*t+0.15*hash2(i,layer,19);
      const p=point(i,false),q=point(i+1,false);
      if (snowy && lod<2) {
        const u=point(i,true),v=point(i+1,true);
        tri(a,tip,v,u,i%2?0xf7f4ef:0xbfd2e0,tint);
        tri(a,u,v,q,0x46706e,tint);
        tri(a,u,q,p,0x27474b,tint);
      } else tri(a,tip,q,p,snowy ? (i%2 ? 0xfbf4ed : 0xa8c2d0) : (i%2 ? 0x86983b : 0x58713e),tint);
      if (!lod || layer===0) tri(a,[0,y+0.036*height,0],p,q,snowy?0x234048:0x314734);
    }
  }
}

/** Scots pine silhouette for Green Valley. A narrow central crown carries
 * overlapping boughs at uneven heights, with drooping, forked tips. */
export function valleyPine(a:GeoAcc,lod:0|1|2) {
  const h=6.8, n=[6,4,3][lod];
  const radial=(u:number,r:number,y:number):V3=>[r*Math.cos(u),y,r*Math.sin(u)];
  for (let i=0;i<n;i++) {
    const q=2*Math.PI/n;
    const p=radial(i*q,0.214,-0.18), v=radial((i+1)*q,0.214,-0.18);
    const r=radial(i*q,0.132,3.3), w=radial((i+1)*q,0.132,3.3);
    tri(a,p,r,w,0x754529);
    tri(a,p,w,v,0x593423);
  }
  // Angular spine visible between fronds. Shape it with a sloped, uneven
  // skirt and a slightly bent leader shared across all three ranges.
  const leader:V3=[0.12,h,-0.065], heel:V3=[0,0.98,0];
  const facets=lod===2?5:8;
  const core=(i:number)=>{
    i%=facets;
    const t=i*2*Math.PI/facets;
    const r=lod===2?1.34:0.97;
    return radial(t,r*(0.82+hash2(i,5,11)*0.35),1.37+0.92*hash2(i,1,31));
  };
  for (let i=0;i<facets;i++) {
    const p=core(i),q=core(i+1);
    tri(a,leader,q,p,i%2?0x526944:0x435e39);
    tri(a,heel,p,q,0x334530);
  }
  const count=[21,14,4][lod];
  for (let i=0;i<count;i++) {
    const t=i/(count-1);
    const ang=i*2.4+0.22*hash2(i,1,4);
    const radius=(1.98-1.25*t)*(0.89+hash2(i,2,8)*0.26);
    const y=h*(0.14+t*0.58+hash2(i,1,2)*0.02);
    const shoulder = Math.min(6.63,y+radius*0.66+1.18);
    const apex:V3=[0.12*t,shoulder,-0.065*t];
    const tip=radial(ang,radius,y);
    const wing=lod===0?0.82:0.97;
    const left=radial(ang-wing,radius*0.73,y+radius*0.35);
    const right=radial(ang+wing,radius*0.67,y+radius*0.37);
    const tint=0.78+0.28*hash2(i,3,9)+0.31*t;
    if (!lod) {
      const mid=radial(ang,radius*0.6,y+radius*0.64);
      tri(a,apex,right,mid,0x687f42,tint);
      tri(a,apex,mid,left,0x4e6b3b,tint);
      tri(a,mid,right,tip,0x85923c,tint);
      tri(a,mid,tip,left,0x5d7834,tint);
      tri(a,tip,right,left,0x33462e,tint);
      tri(a,radial(ang+0.6,radius*0.94,y+0.04),mid,right,0x73853b,tint);
    } else {
      tri(a,apex,right,tip,0x677c3e,tint);
      tri(a,apex,tip,left,0x48663b,tint);
      if (lod===1) tri(a,tip,right,left,0x364830,tint);
    }
  }
}

export function fir(a:GeoAcc, snowy:boolean, lod:number) {
  const h=snowy?6.95:9.5;
  a.prim(UNIT.cyl6,0,1,0,0.36,2.3,0.36,0x634535);
  crown(a,snowy,lod,h,snowy?1.65:1.38,h*0.5);
}
