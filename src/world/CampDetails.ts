import type { GeoAcc } from './Geo';
import { shade, tri, type V3 } from '../render/creatures/Sculpt';

interface TentFrame {
  y0: number;
  w(x:number,z:number): [number,number];
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,collide:false):void;
  beam(x:number,y:number,u:number,v:number,z:number,width:number,color:number):void;
}

/** Dress a staffed tent's service window. Everything bakes into existing world chunks. */
export function campDetails(f:TentFrame, geo:GeoAcc, side:number, role:'command'|'medic', canvas:number, banner:number) {
  const medic=role==='medic', binding=medic?0x39614d:banner;
  const oak=0x67432f, brass=0xf2b953;
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>f.box(x,y,z*side,w,h,d,c,false);
  const world=([x,y,z]:V3):V3=>{
    const [u,v]=f.w(x,z*side);
    return [u,f.y0+y,v];
  };
  // Keep the front of each fold outwards at either end of the tent.
  function face(a:V3,b:V3,c:V3,color:number,flip=false) {
    const reverse=(side<0)!==flip;
    tri(geo,world(a),world(reverse?c:b),world(reverse?b:c),color);
  }
  for (const sign of [-1,1]) {
    const fold=(i:number,row:number):V3=>{
      const u=i/6;
      const x=row===0?0.41+0.93*u:row===1?0.79+0.32*u:0.76+0.62*u;
      const y=row===0?1.56:row===1?0.87:0.09+0.06*Math.sin(i*1.6);
      return [sign*x,y,3.755+(i%2?0.065:0)-(row===1?0.05:0)];
    };
    for(let j=0;j<2;j++) for(let i=0;i<6;i++) {
      const a=fold(i,j),b=fold(i+1,j),c=fold(i+1,j+1),d=fold(i,j+1);
      const tone=shade(canvas,i%2?1.04:0.82);
      face(a,d,c,tone,sign<0); face(a,c,b,tone,sign<0);
    }
    box(sign*0.95,0.82,3.74,0.37,0.095,0.12,binding);
    box(sign*0.95,0.835,3.81,0.068,0.063,0.025,brass);
    f.beam(sign*0.96,0.84,sign*1.07,0.61,side*3.85,0.037,oak);
  }

  // Bound and scalloped valance cuts a softer silhouette into the dark service window.
  const span=medic?2.4:2.92;
  for(let i=0;i<12;i++){
    const x=span*(i/6-1), w=span/6;
    const y=i>3&&i<8?1.62:1.57;
    const a:V3=[x,y,3.79], b:V3=[x+w,y,3.79], c:V3=[x+w/2,y-0.148,3.815];
    face(a,c,b,binding);
    face([x+w*0.25,y-0.015,3.805],[x+w/2,y-0.092,3.832],[x+w*0.75,y-0.015,3.805],medic?canvas:brass);
  }
  box(0,1.586,3.76,span*2,0.05,0.08,oak);
  // A rolled canvas edge held by leather straps, modelled as a half-cylinder.
  const roll=(x:number,y:number,z:number,w:number,r:number,c:number)=>{
    const p=(s:number,i:number):V3=>[x+s*w/2,y-r*Math.cos(i*Math.PI/4),z+r*Math.sin(i*Math.PI/4)];
    for(let i=0;i<4;i++){
      const tone=shade(c,0.78+i*0.095);
      face(p(-1,i),p(1,i),p(1,i+1),tone);
      face(p(-1,i),p(1,i+1),p(-1,i+1),tone);
      for(const s of [-1,1]) face([x+s*w/2,y,z],p(s,i),p(s,i+1),c,s>0);
    }
  };
  roll(0,1.495,3.843,1.46,0.088,canvas);
  for(const s of [-1,1]) {
    box(s*0.48,1.394,3.854,0.071,0.214,0.165,oak);
    box(s*0.48,1.437,3.943,0.048,0.048,0.019,brass);
    // Lantern cage, brass cap and curled hanger.
    box(1.32+s*0.119,1.15,3.823,0.025,0.343,0.026,oak);
    f.beam(1.32+s*0.14,1.52,1.32,1.61,3.746*side,0.041,brass);
    f.beam(1.32+s*0.11,1.16,1.32-s*0.11,1.5,3.832*side,0.015,0xba7d36);
  }
  box(1.32,1.065,3.71,0.15,0.048,0.155,brass);
  // Raised timber facing with a centre batten and an ochre lip.
  for(let i=0;i<6;i++){
    const x=-0.66+0.265*i;
    box(x,0.014,3.514,0.255,0.69,0.084,i%2?0x965631:0x854826);
    face([x-0.077,0.52,3.559],[x-0.091,0.18,3.559],[x-0.059,0.25,3.559],oak);
    face([x+0.048,0.12,3.559],[x+0.081,0.54,3.559],[x+0.044,0.41,3.559],0xb9773f);
  }
  box(0,0.597,3.563,1.72,0.098,0.051,oak);
  box(0,0.762,3.643,1.86,0.042,0.043,0xe1a557);
  for(const x of [-0.68,0,0.68]) box(x,0.628,3.596,0.038,0.038,0.023,brass);
  // Countersunk pegs and splits follow the top faces of the existing low steps.
  for(let i=0;i<4;i++) for(const s of [-1,1]){
    const z=3.7+0.31*i,y=0.114-i*0.02,x=s*0.934;
    face([x-0.028,y,z-0.035],[x,y,z+0.029],[x+0.028,y,z-0.035],0x3f2f20);
    const u=s*(0.37+0.14*Math.cos(i+s));
    face([u-0.296,y,z+0.025],[u+0.165,y,z+0.048],[u+0.205,y,z+0.019],i%2?oak:0x905936);
  }
  if(medic){
    // Folded linen and stoppered medicine bottles on the aid counter.
    roll(0.37,0.958,3.43,0.322,0.065,0xfff1ce);
    roll(0.37,1.079,3.4,0.254,0.06,0xdac9ab);
    for(const [x,h] of [[-0.16,0.217],[0.007,0.162]]){
      box(x,0.811,3.421,0.117,h,0.112,0x366051);
      box(x,0.812+h,3.421,0.062,0.067,0.062,0xa56836);
      box(x,0.86,3.483,0.102,0.073,0.008,0xffedcb);
    }
    box(-0.52,0.81,3.26,0.09,0.304,0.48,0x455f48);
  }else{
    // Travel journals, brass corners and tied field charts.
    box(0.34,0.889,3.344,0.389,0.066,0.295,banner);
    box(0.34,0.902,3.495,0.348,0.032,0.012,0xf6e1b1);
    roll(0.27,1.004,3.433,0.45,0.051,0xf6d796);
    box(0.265,0.956,3.427,0.047,0.11,0.122,oak);
    box(-0.167,0.816,3.481,0.147,0.118,0.126,0x313639);
    f.beam(-0.17,0.918,-0.063,1.188,side*3.48,0.026,0xffe4a5);
    // Pins and parchment curls on the briefing board.
    for(const x of [-2.49,-1.34]){
      box(x,1.504,3.939,0.073,0.072,0.028,brass);
      box(x,0.573,3.939,0.073,0.072,0.028,brass);
    }
    roll(-1.91,0.53,3.944,1.405,0.056,0xce9e5d);
    // Parchment contours, tree symbols and a dotted overland route around the river.
    for(const [x,y] of [[-2.47,1.286],[-2.355,1.314],[-2.186,0.674],[-2.072,0.651],[-1.39,1.034]]){
      face([x-0.064,y,3.925],[x+0.064,y,3.925],[x,y+0.143,3.925],0x778156);
      face([x,y+0.03,3.928],[x+0.064,y,3.928],[x,y+0.143,3.928],0x364e35);
    }
    for(let i=0;i<8;i++){
      const x=-2.31+i*0.091,y=1.18+Math.sin(i*0.54)*0.138;
      face([x,y,3.93],[x+0.058,y+0.01,3.93],[x,y+0.039,3.93],0x995835);
    }
    for (const x of [-1.709,-1.595,-1.481]) {
      face([x-0.106,1.347,3.924],[x+0.103,1.347,3.924],[x,1.495,3.924],0x87623a);
      face([x,1.347,3.925],[x+0.103,1.347,3.925],[x,1.495,3.925],0xbd9159);
    }
    f.beam(-2.319,0.637,-2.255,0.777,side*3.937,0.038,oak);
    f.beam(-2.251,0.773,-2.199,0.71,side*3.937,0.024,oak);
    f.beam(-2.251,0.773,-2.338,0.763,side*3.937,0.024,oak);
  }
}
