import { TAU, hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import type { GeoAcc } from './Geo';
import { bole, leafLight, limb, polar, roots } from './Botany';
import { FINISH } from './Finishes';

export type Evergreen = 'pine'|'fir'|'snowpine'|'cedar'|'larch';
type Profile = { height:number; radius:number; start:number; drop:number; lean:number; needles:number[] };
const species: Record<Evergreen,Profile> = {
  pine:     { height:10.4,radius:2.34, start:0.31, drop:0.12, lean:0.38, needles:[0x203f38,0x346046,0x4f8348,0x95af55] },
  fir:      { height:11.2,radius:2.21, start:0.23, drop:0.43, lean:0.19, needles:[0x193d3b,0x26584b,0x407a52,0x89a251] },
  snowpine: { height:9.4, radius:2.03, start:0.23, drop:0.61, lean:0.23, needles:[0x284858,0x355f65,0x568888,0x74a391] },
  cedar:    { height:8.3, radius:2.6,  start:0.32, drop:0.18, lean:0.5,  needles:[0x28443f,0x39604a,0x54865c,0x8ca85f] },
  larch:    { height:10.1,radius:2.16, start:0.29, drop:0.29, lean:0.27, needles:[0x435438,0x587837,0x839a3d,0xaac755] },
};
const gold=[0x93321b,0xb35419,0xe5912f,0xf2ca55];

export function fieldNeedles(type:Evergreen,autumn:boolean){
  const [a,b,c,d]=type==='larch'&&autumn?gold:species[type].needles;
  return [a,b,b,c,c,d] as const;
}

/** Every detail level shares the crook of the trunk and the wind direction.
 * Only the upper tree bends, leaving roots centred on the planted position. */
function conifer(g:GeoAcc, name:Evergreen, lod:number, seed:number, h:number, rad:number, origin:number, start:number, trunk:boolean, autumn=false, hero=false) {
  const {needles,drop,lean}=species[name];
  const c=name==='larch' && autumn ? gold : needles;
  const pine=name==='pine', cedar=name==='cedar', snow=name==='snowpine';
  const wood=cedar?0x664539:0x764c37;
  const dir=hash2(37,seed)*TAU, bow=rad*lean*(0.76+hash2(7,seed)*0.46);
  const base=origin+h*start, span=h*(1-start);
  const axis=(t:number)=>polar(dir,bow*(t*0.69-0.25+1.27*Math.max(0,t-0.56)),base+span*t);
  const leader=axis(1);
  const spread=(t:number)=>rad*(pine?0.93+0.17*Math.sin(t*5.5)-t*0.48:1.05-t*(cedar?0.63:0.8));

  if (trunk) {
    const foot:V3=[0,-0.26,0];
    if (!lod) {
      roots(g,wood,0.24,seed,1,snow?0xb7cdda:cedar?0x607034:0);
      bole(g,foot,axis(.02),.243,.157,wood,seed);
    } else limb(g,foot,axis(lod===2?0.27:0.02),0.261,0.152,wood,lod===2?3:4);
  }
  if (lod===2) {
    // Keep the uppermost tier slender. On the lower tiers, three long
    // asymmetric boughs alternate with raised notches between sprays.
    const first=g.nor.length;
    for(let j=0;j<3;j++) {
      const t=j*.313, root=axis(t), tip=j===2?leader:axis(t+.51), keel=axis(t-.07);
      const r=spread(t), a=dir+j*2.4+hash2(j,seed,17)*.49;
      const n=j===2?4:6;
      const rim=(i:number)=>{
        i%=n;
        const len=r*((i%2?.78:1.21)+.17*hash2(i,seed,j));
        const notch=i%2?.24:0;
        return polar(a+TAU*i/n+.15*Math.sin(seed+i),len,
          root[1]+r*(.28*hash2(j,seed,i)-drop+notch*(1+drop)-.14),root[0],root[2]);
      };
      for(let k=0;k<n;k++){
        const p=rim(k),q=rim(k+1);
        tri(g,tip,q,p,snow?FINISH.snow[1]:c[2],.64+.11*j+.24*hash2(k,j,seed));
        tri(g,keel,p,q,c[1],.81);
      }
    }
    leafLight(g,first);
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

  // Overlapping whorls of older needles fill out the crown behind the
  // fresh sprays. Share these 24 faces between the two close levels.
  const centreStart=g.nor.length;
  for(let i=0;i<3;i++){
    const t=.08+i*.25, centre=axis(t);
    const high=axis(t+.31), low=axis(t-.087);
    const ring=(j:number)=>{
      j%=4;
      const reach=spread(t)*(.63+.19*hash2(j,seed,i));
      const y=centre[1]+reach*(.18*hash2(i,j,seed)-.38*drop-.05);
      return polar(dir+i*2.4+j*TAU/4,reach,y,centre[0],centre[2]);
    };
    for(let j=0;j<4;j++){
      const a=ring(j), b=ring(j+1);
      tri(g,high,b,a,snow?0xd7e3ec:c[1+j%2],.85+i*.054);
      tri(g,low,a,b,snow?c[2]:c[1]);
    }
  }
  leafLight(g,centreStart);

  // A spray has an arched spine and a shaded underside. LOD1 retains
  // the same main points and drops the cuts between the needle clusters.
  const count=cedar?14:pine?16:17;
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
    const offset=pine&&!lod?(.12+.21*hash2(i,seed,29))*(1-u):0;
    const bend=(hash2(i,seed,52)-0.5)*0.72*width;
    const tilt=(hash2(i,seed,61)-0.5)*0.34;
    // Each bough is a row of paired sprays. Snow weighs the shoulder
    // down, pine needles curl up. Keep the same arch at both levels.
    const arch=span*(pine?.076:cedar?.061:snow?.107:.086)*(1-u*.3);
    const sweep=(t:number,w=0,dip=0)=>point(
      offset+(1.13-offset)*t,bend*t+w,
      arch*Math.sin(Math.PI*t)+r*(lift*t+tilt*w+dip-offset*.23*(1-t)));
    if(offset>0) limb(g,root,sweep(0),h*(.009-u*.005),0,wood,3);
    const first=g.nor.length;
    const blade=(p:V3,q:V3,s:V3,upper:number,lower:number,strength:number)=>{
      // Shade the buried end separately from the soft green terminal buds.
      const start=g.col.length;
      tri(g,p,q,s,upper,tint*strength);
      tri(g,q,p,s,lower,tint*(snow?.97:1.1));
      for(let j=start;j<g.col.length;j++)g.col[j]*=(j-start)%9<6?.82:1.26;
    };
    const n=lod?2:3;
    for(const side of [-1,1]){
      const sag=(pine?.083:cedar?-.08:name==='larch'?-.105:snow?-.28:-.185)*(.59+hash2(i,seed,24+side));
      for(let j=0;j<n;j++){
        const t=j/n, next=(j+1)/n;
        const strength=.91+.22*hash2(i,j,seed+side);
        const w=width*side*(1-.59*t)*(.83+.34*hash2(seed,i*5+j,side));
        const p=sweep(t), q=sweep(next);
        // Broken snow line exposes the low tips, with heavier coverage near the leader.
        const exposed=snow && j>0 && hash2(seed+i,side,j)>.48+.36*u;
        const top=snow&&!exposed?(j===0?0xe3eff9:FINISH.snow[1]):c[2];
        if(lod) {
          // Form a single broad folded bough using the same four
          // triangles as the two disconnected blades at this level.
          const edge=sweep(.61,width*side*(1.08+.2*hash2(i,seed,51+side)),sag-.12);
          if(side>0)blade(q,p,edge,top,c[1],strength);
          else blade(p,q,edge,top,c[1],strength);
          continue;
        }
        const outer=sweep(next+.09,w,sag-.08*t);
        const shoulder=sweep(t+.073,w*.63,sag*.62-.108);
        const light=snow&&!exposed?0xeaf4fb:c[j===2&&i%2?3:2];
        if(side>0){
          blade(q,p,shoulder,top,c[0],strength);
          blade(q,shoulder,outer,light,c[1],strength);
        } else {
          blade(p,q,shoulder,top,c[0],strength);
          blade(shoulder,q,outer,light,c[1],strength);
        }
        // Uneven terminal sprays fold around a central rib, curling under
        // the weight of snow. Keep their bases welded to the outer edge.
        if(hero && j>0) {
          const spread=.13+.18*hash2(i+side,seed,j);
          const toe=sweep(next+.16,w*(1+spread),sag-(snow?.29:.12));
          const ridge=sweep(next+.21,w*.84,sag+(snow?-.04:.07));
          const end=sweep(next+.31,w*.99,sag-(snow?.26:.06));
          const base=side>0?outer:q, far=side>0?q:outer;
          blade(base,far,ridge,light,c[1],1);
          blade(base,ridge,end,exposed?c[2]:light,c[1],1.08);
          if(side>0) blade(base,end,toe,c[2],c[0],1.03);
          else blade(end,far,toe,c[2],c[0],1.03);
        }
        // Individual leaf fans attach to the outer fold. Their overlapping
        // scallops carry fresh tips or a stepped mantle of snow.
        if(j<2) {
          const fringe=sweep(next-.11,w*1.25,sag-.19);
          const end=sweep(next+.09,w*1.34,sag-(snow?.28:.16));
          const bud=sweep(next+.19,w*.94,sag+(snow?-.17:.03));
          const paint=snow&&!exposed?FINISH.snow[1]:c[(i+j)%3?2:3];
          if(side>0) {
            blade(shoulder,fringe,outer,light,c[1],1.03);
            blade(fringe,end,outer,paint,c[1],1.11);
            blade(outer,end,bud,light,c[0],1.13);
          } else {
            blade(fringe,shoulder,outer,light,c[1],1.03);
            blade(end,fringe,outer,paint,c[1],1.11);
            blade(end,outer,bud,light,c[0],1.13);
          }
        }
      }
    }
    leafLight(g,first);
  }
}

export function evergreen(g:GeoAcc, name:Evergreen, lod:number, seed=0, autumn=false, detail:"hero"|"close"="close") {
  const {height,radius,start}=species[name];
  const tall=seed%2!==0;
  const h=height*(tall?1.09:0.96), r=radius*(tall?0.91:1.05);
  conifer(g,name,lod,seed,h,r,0,start+(tall?(name==='pine'?0.11:0.05):0),true,autumn,detail==="hero");
}

/** The destructible trees use a unit crown pivoted about the section origin. */
export function crown(g:GeoAcc, snowy:boolean, lod=0, height=1, radius=0.5, origin=0) {
  conifer(g,snowy?'snowpine':'pine',lod,7,height,radius,origin-height*0.5,0.22,false);
}
