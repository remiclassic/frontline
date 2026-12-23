import { beginWood, endWood } from './WoodlandBark';
import {stamp} from './BotanicalStamps';
import { lobe } from './Forest';
import { hash2, TAU } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { limb } from './Botany';
import { UNIT, GeoAcc } from './Geo';

// Different species open in different colours. Keep the deepest shade under
// each spray and put the light petals on the upper, outer faces.
const bloom = {
  apple: [0xbb5a76,0xfc93a0,0xffc1b0,0xffdbc3,0xffefca],
  cherry: [0x983756,0xe46691,0xff9ab1,0xffbacd,0xffe8d9],
  lilac: [0x873f83,0xbf62ab,0xdf89cf,0xf9aedd,0xffdaec],
};

/** Espaliered fruit trees and flowering cherries. The main fork grows away
 * from a wall or rock bed in the direction of yaw. All branches share the
 * static batch of their garden, including the small drooping sprays. */
export function blossomTree(a:GeoAcc,x:number,y:number,z:number,s:number,yaw:number,kind:keyof typeof bloom) {
  if(!GeoAcc.geometryEnabled) return;
  if(stamp(a,kind,x,y,z,s,yaw))return;
  beginWood(a,kind,x+z,x,y,z,s);
  const palette=bloom[kind], bark=kind==='apple'?0x674031:0x482738;
  const c=Math.cos(yaw), t=Math.sin(yaw);
  const p=(u:number,h:number,v:number):V3=>[x+s*(u*c+v*t),y+h*s,z+s*(v*c-u*t)];
  const twig=(from:V3,to:V3,r:number,end:number,n=5)=>limb(a,from,to,s*r,s*end,bark,n);
  const bend=p(-.27,2.36,.14), crotch=p(.39,4.45,.51), head=p(-.53,6.32,.44);
  twig(p(0,-.38,0),bend,.49,.31,8);
  twig(bend,crotch,.34,.28,7);
  twig(crotch,head,.29,.16);
  for(let i=0;i<6;i++){
    const angle=i*TAU/6;
    twig(p(0,.76,0),p(Math.cos(angle)*1.12,-.1,Math.sin(angle)*1.12),.21,.046);
  }
  for(let i=0;i<10;i++) {
    const angle=i*2.4+x*.16, dx=Math.cos(angle), dz=Math.sin(angle);
    const spread=3.89-i*.33, h=5.49+i*.39, lean=kind==='lilac'?1.45:.72;
    const fork=p(dx*spread*.54,h-.94,lean*.67+dz*spread*.54);
    twig(i<2?bend:i<6?crotch:head,fork,.183,.114);
    for(const side of [-1,1]) {
      const u=dx*spread+dz*side*.82, v=lean+dz*spread-dx*side*.82;
      const tip=p(u,h+side*.31,v);
      twig(fork,tip,.116,.041,4);
      const r=s*(1.023-i*.036);
      lobe(a,tip,r*1.52,r*.79,palette,i+side*13+x,1,i>5?1.09:.94);
      for(let j=0;j<8;j++){
        const b=j*2.4+angle, k=hash2(i+side*47,j,x);
        const radius=r*(.61+.87*k), ox=Math.cos(b)*radius, oz=Math.sin(b)*radius;
        const top=r*(.35+.64*Math.sin(b*2)-.27*k);
        const px=tip[0]+ox, py=tip[1]+top, pz=tip[2]+oz;
        const colour=top<.12*r?palette[j%3?1:0]:palette[2+(j+i)%2];
        lobe(a,[px,py,pz],r*.74,r*(.44+.28*k),palette,i*17+j+x,2,top<0?.91:1.12);
        if(kind==='lilac' && j%2===0) {
          const drop=r*(1.23+k*1.78);
          a.prim(UNIT.cone,px,py-drop*.39,pz,.45*r,drop,.53*r,palette[2],Math.PI,b,.11);
        }
        // Small, folded sprays along the outer contour break the large facets.
        for(let m=0;m<4;m++){
          const q=b+1.55*m, l=Math.cos(q)*r, f=Math.sin(q)*r;
          const end:V3=[px+l*.97,py+r*(.39-k*.48),pz+f*.97];
          const base:V3=[px,py+r*.08,pz];
          const edge:V3=[px+.6*l-.24*f,py+r*.37,pz+.6*f+.24*l];
          tri(a,base,edge,end,palette[3+(m===0?1:0)]);
          tri(a,base,end,edge,colour);
        }
      }
    }
  }
  endWood(a);
}

/** Flowering vines drape over the top edge of a planter or balcony. */
export function cascade(a:GeoAcc,x:number,y:number,z:number,width:number,yaw:number,drop:number,kind:keyof typeof bloom) {
  const c=Math.cos(yaw), s=Math.sin(yaw), palette=bloom[kind];
  const n=Math.ceil(width*2.5);
  for(let i=0;i<n;i++) {
    const d=width*((i+.5)/n-.5), h=drop*(.18+.82*hash2(x+i,z,41));
    const u=x+c*d, v=z-s*d;
    a.prim(UNIT.ico,u,y,v,.96,.58,.85,i%2?0x32704a:0x6b963b,0,yaw);
    for(let j=0;j<3;j++) {
      const t=h*j*.37, k=(.76-.11*j);
      a.prim(UNIT.ico,u+s*.17,y-t,v+c*.17,k,k*1.14,k*.69,j===0?0x729636:0x335b3d,0,yaw)
        .prim(UNIT.ico,u+s*.39,y+.21-t,v+c*.39,k*.64,k*.56,k*.53,palette[1+(i+j)%3],.24,yaw+j);
    }
  }
}
