import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { quad, tri, type V3 } from './creatures/Sculpt';

/** Lantern origin at the centre of the wick. The chain runs up to a fixed hook. */
export function pendant() {
  const a=new GeoAcc(), rim=0x4c2a1b, brass=0xe39a4a;
  a.box(0,0,0,.27,.36,.25,new THREE.Color(3.2,1.68,.47));
  for(const side of [-1,1]) {
    a.box(0,side*.19,0,.385,.073,.37,rim);
    for(const z of [-1,1]) {
      a.box(side*.149,0,z*.122,.032,.35,.036,0x703624);
      a.box(0,0,z*.134,.025,.45,.022,brass,0,0,side*.69);
    }
  }
  a.prim(UNIT.cone4,0,.265,0,.535,.14,.52,brass,0,Math.PI/4);
  a.prim(UNIT.ico,0,-.24,0,.091,.126,.091,brass);
  return a.build();
}

/** Deep water coastal traffic. Broad-beamed hull, reef bands, lateen foresail. */
export function coaster(){
  const a=new GeoAcc(), oak=0x553528;
  const sections=[[-7,.08,2.07],[-4,1.8,1.65],[-.5,2.12,1.38],[4.5,1.85,1.57],[7.85,.04,2.77]];
  for (const side of [-1,1]){
    const hull=(i:number,h:number):V3=>{
      const [x,b,y]=sections[i];
      return [x*(.8+.2*h),h*(y+.55)-.55,side*b*(.54+.46*h)];
    };
    for(let i=0;i<sections.length-1;i++){
      for(const [bottom,top,c] of [[0,.62,0x293239],[.62,.79,0xa74931],[.79,.94,oak],[.94,1,0xf7b05c]]) {
        const l=side===1?i:i+1,r=side===1?i+1:i;
        quad(a,hull(l,bottom),hull(r,bottom),hull(r,top),hull(l,top),c);
      }
    }
    const sail=(i:number,j:number):V3=>[.92-j*(6.9-.58*i),2.32+i*1.8+.11*j,Math.sin(j*Math.PI)*1.13+.1];
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const l=side>0?(j+1)/4:j/4,r=side>0?j/4:(j+1)/4;
      quad(a,sail(i,l),sail(i,r),sail(i+1,r),sail(i+1,l),i===1||i===5?0x9f4530:0xffe7b4);
    }
    tri(a,[1.5,2.65,0],side>0?[7.11,3.2,.15]:[1.5,11.74,0],side>0?[1.5,11.74,0]:[7.11,3.2,.15],0xf4dc9b);
    tri(a,[1,13.43,0],[1,14.68,0],[-2.27,14.08,.18*side],0x9f302a);
  }
  a.box(1,7.45,0,.25,14.48,.25,oak);
  a.box(-.57,13.09,0,3.96,.17,.17,oak);
  a.box(-3.5,1.52,0,3,1.09,2.45,0xa95935);
  a.box(-3.5,2.12,0,3.45,.19,2.8,oak);
  a.box(-.26,1,0,10.27,.78,3.28,oak);
  return a.build();
}
