import { hash2 } from '../core/math';
import { quad, type V3 } from '../render/creatures/Sculpt';
import { UNIT } from './Geo';
import { roadDist, trenchDist } from './Layout';
import type { NavGrid } from './NavGrid';
import type { WonderSite } from './Wonders';

const paving=[0x918377,0x84766c,0x9a8c7b,0x7b706c,0x988879];
const granite=[0x756d6d,0x827875,0x635e61,0x716669];

/** Fragments of the processional way. Keep the paving off steep surfaces,
 * gate mechanisms and trench crossings. All stonework shares the local
 * scenery batches, including on devices with grass turned off. */
export function reachRoad(w:Omit<WonderSite,'vista'>,nav:NavGrid) {
  const {h,acc}=w;
  for(const [lo,hi] of [[-628,-538],[-265,-234],[-176,-125],[157,198],[219,260],[337,371],[386,426],[529,591],[629,648]]){
    const sanctuary=lo>500;
    for(let x=lo;x<hi;x+=1.6)for(const side of [-1,1]){
      const k=Math.round(x*10), a=hash2(k,side,711);
      if(a<(sanctuary?.09:.33))continue;
      const z=side*(3.48+.28*hash2(k,side,712)), y=h(x,z);
      if(nav.isBlocked(x,z)||trenchDist(x,z)<4||Math.abs(y-h(x+1,z))>.07||Math.abs(y-h(x-1,z))>.07)continue;
      const geo=acc(x,z), width=.29+.19*hash2(k,side,713);
      const corner=(dx:number,dz:number):V3=>[x+dx,h(x+dx,z+dz)+.045,z+dz];
      const c=(sanctuary?granite:paving);
      const color=c[Math.floor(hash2(k,side,714)*c.length)];
      quad(geo,corner(-.72,-width),corner(-.68,width),corner(.66,width-.04),corner(.74,-width+.04),color);
      if(sanctuary || a>.85){
        const trim=side*(width+.11);
        quad(geo,corner(-.62,trim-.05),corner(-.62,trim+.05),corner(.62,trim+.05),corner(.62,trim-.05),0xd4a366);
      }
    }
  }
  // Group loose schist, meadow blades and alpine flowers in drifts. Keep
  // them low and off the centre line so the next crossing stays readable.
  for(const route of w.map.roads.slice(0,3))for(let i=1;i<route.length;i++){
    const [x0,z0]=route[i-1], [x1,z1]=route[i];
    const dx=x1-x0,dz=z1-z0,span=Math.hypot(dx,dz);
    for(let j=2;j<span;j+=4)for(const side of [-1,1]){
      const seed=x0+j, rand=(n:number)=>hash2(seed,side,n+810);
      if(rand(0)<.3)continue;
      const x=x0+dx*j/span, z=z0+dz*j/span+side*(5.2+rand(1)*6);
      if(nav.isBlocked(x,z)||trenchDist(x,z)<5||roadDist(x,z)<4||
         Math.abs(x-380)<9||Math.abs(x-610)<20||Math.abs(x+205)<30)continue;
      const y=h(x,z);
      if(y<1||Math.abs(h(x-1,z)-h(x+1,z))>.3||Math.abs(h(x,z-1)-h(x,z+1))>.3)continue;
      const geo=acc(x,z);
      for(let n=0;n<3;n++){
        const px=x+rand(2+n)*2-1,pz=z+rand(5+n)*1.6-.8,py=h(px,pz),size=.23+.56*rand(8+n);
        geo.prim(UNIT.ico,px,py-.025,pz,size,size*.46,size*.8,granite[n],0,n+rand(12));
        for(let b=0;b<3;b++){
          const f=(b-1)*.13, v=pz+side*.25;
          geo.prim(UNIT.cone4,px+f,py+.09,v,.13,.32+rand(13+b)*.36,.16,
            [0x9c9846,0x6a8239,0x85914c][b],.25*side,n,-f*3.1);
        }
        if(rand(17)>.6)geo.prim(UNIT.ico,px,py+.23+rand(14)*.18,pz+side*.25,
          .14,.15,.13,n===0?0xe89638:0xf1d899);
      }
    }
  }
}
