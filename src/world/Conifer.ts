import { TAU, hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import type { GeoAcc } from './Geo';
import { limb, polar, roots } from './Botany';

export type Evergreen = 'pine'|'fir'|'snowpine'|'cedar';
type Profile = { height:number; radius:number; start:number; drop:number; lean:number; needles:number[] };
const species: Record<Evergreen,Profile> = {
  pine:     { height:9.8, radius:2.00, start:0.38, drop:0.065, lean:0.41, needles:[0x436949,0x558258,0x639450,0x98b45b] },
  fir:      { height:10.7,radius:1.95, start:0.21, drop:0.52, lean:0.19, needles:[0x203e3a,0x315e48,0x4d7a4a,0x89a251] },
  snowpine: { height:9.4, radius:2.03, start:0.23, drop:0.61, lean:0.23, needles:[0x284858,0x355f65,0x568888,0x74a391] },
  cedar:    { height:8.3, radius:2.6,  start:0.32, drop:0.18, lean:0.5,  needles:[0x28443f,0x39604a,0x54865c,0x8ca85f] },
};

/** Every detail level shares the crook of the trunk and the wind direction.
 * Only the upper tree bends, leaving roots centred on the planted position. */
function conifer(g:GeoAcc, name:Evergreen, lod:number, seed:number, h:number, rad:number, origin:number, start:number, trunk:boolean) {
  const {needles:c,drop,lean}=species[name];
  const pine=name==='pine', cedar=name==='cedar', snow=name==='snowpine';
  const wood=cedar?0x664539:0x764c37;
  const dir=hash2(37,seed)*TAU, bow=rad*lean*(0.76+hash2(7,seed)*0.46);
  const base=origin+h*start, span=h*(1-start);
  const axis=(t:number)=>polar(dir,bow*(t*0.69-0.25+1.27*Math.max(0,t-0.56)),base+span*t);
  const leader=axis(1);
  const spread=(t:number)=>rad*(pine?0.91+0.21*Math.sin(t*5.5)-t*0.35:1.05-t*(cedar?0.63:0.8));

  if (trunk) {
    const foot:V3=[0,-0.26,0];
    if (!lod) {
      roots(g,wood,0.24,seed);
      const bend:V3=[0,base*0.56,0];
      limb(g,foot,bend,0.264,0.189,wood,7);
      limb(g,bend,axis(0.02),0.219,0.15,wood,4);
    } else limb(g,foot,axis(lod===2?0.27:0.02),0.261,0.152,wood,lod===2?3:4);
  }
  if (lod===2) {
    // Seven interlocking wedges with independent sloping eaves.
    for(let j=0;j<7;j++) {
      const t=j*0.12, root=axis(t), tip=j===6?leader:axis(t+(pine?0.35:0.39));
      const r=spread(t)*(pine?1.14:1.07), a=dir+j*2.4+hash2(j,seed,17)*0.49;
      const fringe=polar(a,1.15*r,root[1]+r*((pine?0.24:-drop)+0.24*hash2(j,seed,45)),root[0],root[2]);
      const l=polar(a-1.92,r*0.84,root[1]+r*((pine?0.03:0.23)-0.5*drop),root[0],root[2]);
      const q=polar(a+1.82,r*0.73,root[1]-r*(0.16+0.43*drop),root[0],root[2]);
      tri(g,tip,fringe,l,snow?0xeaf1f7:c[2]);
      tri(g,tip,q,fringe,snow?0xc6d9ea:c[2],0.81);
      tri(g,tip,l,q,snow?0xb8cddd:c[1],1.19);
      tri(g,l,fringe,q,c[1]);
    }
    return;
  }

  // A thin bole is exposed between sprays, especially on old pines.
  limb(g,axis(0),axis(0.56),h*0.017,h*0.012,wood,lod?3:4);
  limb(g,axis(0.55),axis(0.95),h*0.012,0,wood,3);
  if (trunk) {
    for(let i=0;i<(lod?2:5);i++) {
      const a=dir+i*2.4, t=0.822-i*0.109+0.098*hash2(i,seed,11);
      const p=polar(dir,-bow*0.25*(lod?t:Math.max(0,(t-0.56)/0.44)),base*t);
      const r=rad*(0.23+hash2(i,seed,86)*0.27);
      const tip=polar(a,r,p[1]+(hash2(i,seed,38)-0.44)*0.55,p[0],p[2]);
      if(!lod && i===0) {
        limb(g,p,tip,0.096,0.048,wood,3);
        limb(g,tip,polar(a-0.23,r*1.58,tip[1]+0.34,p[0],p[2]),0.052,0,wood,3);
        limb(g,tip,polar(a+0.46,r*1.19,tip[1]+0.24,p[0],p[2]),0.048,0,wood,3);
      } else limb(g,p,tip,0.097,0,wood,3);
    }
  }

  const heart=axis(0.83), inner=axis(0.74), n=3;
  const tuft=(i:number)=>polar(dir+i*TAU/n,rad*(pine?0.23:0.19),heart[1]-span*(i%2)*0.05,heart[0],heart[2]);
  for(let i=0;i<n;i++) {
    const p=tuft(i), q=tuft((i+1)%n);
    tri(g,leader,q,p,snow?0xebf4fa:c[2],0.86+i*0.08);
    tri(g,inner,p,q,c[1]);
  }

  // A spray has an arched spine and a shaded underside. LOD1 retains
  // the same main points and drops the cuts between the needle clusters.
  const count=cedar?15:pine?17:18;
  for(let i=0;i<count;i++) {
    const u=i/(count-1), t=0.81*u+0.071*(hash2(i,seed,183)-0.39);
    const a=dir+i*2.4+hash2(i,seed,7)*0.48, wind=Math.cos(a-dir);
    const r=spread(t)*(0.79+0.37*hash2(i,seed,5)+wind*lean*0.43);
    const root=axis(t), dx=r*Math.cos(a), dz=r*Math.sin(a);
    const point=(d:number,w:number,y:number):V3=>[root[0]+d*dx-w*dz,root[1]+y,root[2]+d*dz+w*dx];
    const tint=0.79+0.23*hash2(i,seed,83)+u*0.17;
    const lift=(hash2(i,seed,39)-0.49)*0.48-drop+u*0.14;
    const width=(cedar?0.56:pine?0.42:0.54)+hash2(i,seed,42)*0.19;
    // The lower pine boughs sweep bare away from the trunk, rising into
    // a crest of needles. The snow on a fir drags the same arm downward.
    const offset=pine?(0.15+0.29*hash2(i,seed,29))*(1-u):0;
    const bend=(hash2(i,seed,52)-0.5)*0.72*width;
    const tilt=(hash2(i,seed,61)-0.5)*0.34;
    const top=point(pine?0.31+offset*0.42:0.32,bend*0.47,span*(pine?0.136:cedar?0.14:0.156)*(1-u*0.31));
    const belly=point(0.47+offset*0.47,0,-r*(0.156+drop*0.35));
    const right=point(0.51,width,r*(lift*0.52+tilt+0.056));
    const tip=point(1.08,bend,r*(lift+(pine?0.09:0)));
    const left=point(0.49,-width*0.94,r*(lift*0.7-tilt-0.074));
    const heel=point(offset,0,-offset*r*0.23);
    if(pine&&!lod) limb(g,root,belly,h*(0.009-u*0.005),0,wood,3);
    const rim=lod?[root,right,tip,left]:[
      heel, right, point(0.66,width*0.51,r*(lift*0.49+tilt+0.12)),
      point(0.93,width*0.74,r*(lift*0.87+tilt-0.081)), point(0.85,bend*0.68+0.082,r*(lift+0.034)),
      tip,point(0.66,-width*0.39,r*(lift*0.73-tilt+0.093)),point(0.83,-width*0.74,r*(lift-tilt-0.105)),left,
    ];
    for(let j=0;j<rim.length;j++) {
      const p=rim[j], q=rim[(j+1)%rim.length];
      tri(g,top,p,q,snow?(j%2?0xcee0ef:0xf3f7fa):c[2],tint*(j%2?0.77:1.1));
      tri(g,belly,q,p,c[j%2],tint);
    }
    if(lod) continue;
    // Longer outer shoots peek beyond the eaves, catching the light.
    const shoot=(p:V3,q:V3,s:V3,colour:number)=>{
      tri(g,p,q,s,colour,tint);
      tri(g,q,p,s,c[1],tint);
    };
    const spray=(pine?0.16:cedar?0.2:-0.27)*(0.57+hash2(i,seed,24)*0.81);
    shoot(right,rim[2],point(0.8,width*1.17,r*(lift*0.58+tilt+spray)),c[2]);
    shoot(tip,rim[4],point(1.12,bend+0.15,r*(lift+spray)),snow?c[1]:c[3]);
    shoot(rim[7],left,point(0.78,-width*1.21,r*(lift-tilt+spray)),c[2]);
    if(!pine||i%2) shoot(rim[6],tip,point(1.13,bend-0.18,r*(lift+spray*0.57)),snow?c[2]:c[3]);
    if(snow&&i<count-2) {
      shoot(belly,rim[3],point(1.01,0.41,r*(lift*0.83+spray*0.31-0.16)),c[1]);
      shoot(left,rim[6],point(0.63,-0.32,r*(lift-0.33)),c[2]);
    }
  }
}

export function evergreen(g:GeoAcc, name:Evergreen, lod:number, seed=0) {
  const {height,radius,start}=species[name];
  const tall=seed%2!==0;
  const h=height*(tall?1.09:0.96), r=radius*(tall?0.91:1.05);
  conifer(g,name,lod,seed,h,r,0,start+(tall?(name==='pine'?0.16:0.05):0),true);
}

/** The destructible trees use a unit crown pivoted about the section origin. */
export function crown(g:GeoAcc, snowy:boolean, lod=0, height=1, radius=0.5, origin=0) {
  conifer(g,snowy?'snowpine':'pine',lod,7,height,radius,origin-height*0.5,0.22,false);
}
