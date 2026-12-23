import { hash2, mulberry32, TAU, vnoise } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { polar } from './Botany';
import { GeoAcc } from './Geo';
import { roadDist } from './Layout';

/** Two close-range plants using the same streaming and wind response as
 * meadow grass. Roots are dark, tips catch the sun. */
export function vergePlant(type:string,thin:boolean) {
  const g=new GeoAcc();
  function blade(base:V3,side:V3,tip:V3,c:number,tone:number) {
    const k=g.col.length;
    tri(g,base,side,tip,c,tone);
    tri(g,side,base,tip,c,tone*.91);
    for(let i=k;i<g.col.length;i++)g.col[i]*=(i-k)%9<6?.53:1.92;
  }
  if(type==='sedge'){
    for(let i=0;i<(thin?6:15);i++){
      const a=i*2.4, h=.18+hash2(i,90)*.31, w=thin?.045:.022;
      const [x,,z]=polar(a,hash2(i,67)*.32,0);
      const tip=polar(a+.6,.08+.21*hash2(i,21),h,x+.073,z);
      const c=[0x909b34,0x6f8b30,0xb6a247,0x96ad44,0x7e8f32][i%5];
      blade(polar(a+1.17,w,-.054,x,z),polar(a+1.17,-w,-.054,x,z),tip,c,1);
    }
  }else{
    // Long arching fern fronds with alternating, tapered leaflets.
    for(let j=0;j<(thin?5:7);j++){
      const a=j*2.4, len=.52+hash2(j,82)*.51, reach=.42+.37*hash2(j,42);
      const spine=(t:number)=>polar(a+t*.23,len*t,reach*(t*3.1-t*t*2.47)-.042);
      const steps=thin?2:7;
      for(let i=0;i<steps;i++){
        const t=i/steps, root=spine(t), next=spine(t+1/steps);
        for(const s of [-1,1]){
          const mid=spine(t+.22/steps), span=(.124+.116*Math.sin(2.4*t+.55))*(1-t*.83);
          const tip=polar(a+.25+s*.98,span,mid[1]+len*(.113-t*.15),mid[0],mid[2]);
          const side=thin?next:spine(t+.84/steps);
          const c=j%3===1?0x89a134:0x659039;
          blade(root,side,tip,c,.86+t*.53);
        }
        if(!thin) {
          const stalk=polar(a+1.57,.018,root[1],root[0],root[2]);
          tri(g,root,next,stalk,0xadc44f);
          tri(g,root,stalk,next,0x87a236);
        }
      }
    }
  }
  return g.build();
}

type Plant=(type:string,x:number,y:number,z:number,s:number,sy:number,yaw:number,r:number,g:number,b:number)=>void;

export function pilgrimVerge(height:(x:number,z:number)=>number,plant:Plant) {
  const rnd=mulberry32(27034);
  // Uneven drifts, with a narrow low lip where the verge meets the road.
  // Avoid paving on both forks. Vary the clump as a whole before seeding it.
  for(const sign of [-1,1]) for(let i=0;i<223;i++) {
    const x=-241+60*rnd(), z=36+sign*(3.27+Math.pow(rnd(),1.47)*11);
    const pasture=vnoise(x*.37,z*.53,472);
    if(pasture<.28 || roadDist(x,z)<3.03)continue;
    const gold=vnoise(x*.29,z*.21,771);
    for(let j=0;j<2+pasture*5;j++) {
      const u=x+(rnd()-.5)*2.86, v=z+(rnd()-.5)*1.45;
      const d=roadDist(u,v);
      if(d<2.97 || Math.abs(height(u,v+.25)-height(u,v-.25))>.32)continue;
      const s=(.52+rnd()*.81)*Math.min(1,.32+.56*(d-3));
      const bright=.72+rnd()*.43;
      plant('sedge',u,height(u,v)-.007,v,s,.79+rnd()*.46,TAU*rnd(),
        (.54+.61*gold)*bright,bright,.51+gold*.25);
    }
    if(i%4===0 && pasture>.48) {
      for(let j=0;j<4;j++) {
        const u=x+rnd(),v=z+rnd()*.66*sign;
        plant('flower',u,height(u,v),v,.39+.39*rnd(),1.46,TAU*rnd(),1.05,1.11,1.18);
      }
    }
  }
  // Shelter at the foot of the masonry and along the exposed tree roots.
  for(const [x,z,r] of [
    [-235,42,.85],[-233,43,1.18],[-231,42.1,.72],[-228,42.6,1.23],[-227,43.6,1.11],
    [-225,42.3,.86],[-223,43.1,1.15],[-218,44,.81],[-217,43,1.2],[-213,45,1.18],
    [-234,30.2,.92],[-232,28.7,1.27],[-229,30.6,1],[-226,30,.92],[-223,28,1.13],
    [-219,30,.69],[-215,29.1,.95],[-198,43.7,1],[-192,28.6,1.2],[-187,43,1.04],
  ]){
    for(let j=0;j<3;j++){
      const u=x+rnd()*1.1, v=z+rnd()-.5;
      plant('hartfern',u,height(u,v),v,r*(j===0?1:.45+.43*rnd()),1,TAU*rnd(),1,1,.83);
    }
  }
}
