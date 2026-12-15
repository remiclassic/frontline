import { mulberry32 } from '../core/math';
import { bluff, channel, keepers, lens, locks } from '../sim/BankRun';
import { GeoAcc, UNIT } from '../world/Geo';
import { pennant } from './QuayWorldArt';

const ink=0x172e42, blue=0x244459,red=0xad4131,brass=0xd09339,rope=0xedc684;
const oak=0x673d31,teak=0xad6f48,cream=0xf4dfb2,gold=0xffbc56,white=0xffedb1;
const side=[-1,1];
const half=Math.PI/2;
type P=[number,number,number];
function rod(g:GeoAcc,from:P,to:P,r:number,c:number){
  const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z;
  g.prim(UNIT.cyl6,x+dx*.5,y+dy*.5,z+dz*.5,r,Math.hypot(dx,dy,dz),r,c,
    Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(dx,dz));
}
function pine(g:GeoAcc,x:number,y:number,z:number,h:number){
  g.prim(UNIT.cyl6,x,y+h*.26,z,h*.055,h*.6,h*.055,oak);
  for(let i=0;i<3;i++){
    const w=h*(.46-.074*i);
    g.prim(UNIT.cone,x,y+(.35+.22*i)*h,z,w,h*.5,w,[0x0c3844,0x155465,0x267166][i],0,x*.78+i*.36);
  }
}
function lantern(g:GeoAcc,l:GeoAcc,x:number,y:number,z:number,big=false){
  const s=big?.83:.4;
  g.prim(UNIT.cyl,x,y+s*.2,z,s*1.45,s*.4,s*1.45,blue);
  g.prim(UNIT.cyl,x,y+s*1.79,z,s*1.31,s*.24,s*1.31,brass);
  g.prim(UNIT.cone,x,y+s*2.24,z,s*1.88,s*.66,s*1.88,ink);
  g.prim(UNIT.ico1,x,y+s*2.62,z,s*.41,s*.45,s*.41,brass);
  for(const d of side)g.prim(UNIT.cyl6,x+s*.54*d,y+s,z,.078*s,1.36*s,.078*s,ink);
  l.prim(UNIT.cyl,x,y+s,z,s,1.44*s,s,white);
}

/** Vertical timber leaves, each supported by a pair of crossed trusses.
 * Model them from the hinge so the moving parts stay inside the stone piers. */
export function lockDoor(g:GeoAcc,l:GeoAcc,side:number){
  const d=-side;
  for(let i=0;i<12;i++){
    const x=d*(i+.5)*.59;
    g.box(x,1.16,0,.572,2.76,.39,i%2?teak:oak);
    for(const y of [.35,2.06])g.prim(UNIT.ico1,x,y,.305,.095,.095,.07,brass);
  }
  for(const y of [.37,2.05])g.box(d*3.55,y,0,7.1,.22,.56,ink);
  g.box(d*3.55,2.56,0,7.1,.12,.55,brass);
  for(const s of [-1,1])g.box(d*3.55,1.25,.33,7.16,.14,.099,blue,0,0,s*.239);
  g.box(d*6.77,1.18,0,.46,2.85,.75,red);
  for(let i=0;i<3;i++)l.box(d*6.77,.41+.76*i,.39,.46,.192,.056,white);
  for(let i=1;i<=4;i++)l.box(d*1.44*i,2.63,.003,.625,.065,.46,gold);
}

function lockHouse(g:GeoAcc,l:GeoAcc,x:number,z:number){
  for(const s of side){
    const a=x+8.4*s;
    const slate=0x5c6576;
    g.box(a,3.44,z,2.35,7.62,3.68,slate);
    for(const [h,r,w,c] of [[.55,1.42,2.9,ink],[1.37,.27,2.84,cream],[3.8,.27,2.6,blue],[4.11,.17,2.53,brass],[7.2,.49,2.99,ink],[7.51,.13,2.85,brass]]){
      g.box(a,h,z,w,r,w*1.43,c);
    }
    for(let i=0;i<4;i++)for(const d of side){
      const b=a+d*.89;
      g.box(b,2.22+i*1.29,z+1.85,.37,.43,.14,cream);
      g.box(b,2.74+i*1.29,z+1.85,.37,.43,.14,red);
    }
    g.box(a,5.55,z+1.88,.87,1.57,.24,oak);
    l.box(a,5.55,z+2.04,.72,1.36,.095,white);
    g.box(a,5.55,z+2.12,.088,1.43,.036,blue);
    lantern(g,l,a,7.57,z,true);
    g.prim(UNIT.cyl6,a+s*1.14,9.08,z,.13,4.75,.13,brass);
    pennant(g,a+s*1.14,10.7,z,2.83*s,1.37,red);
    rod(g,[x+s*7.52,4.59,z],[x+s*4.27,7.29,z],.41,brass);
    for(let i=1;i<=6;i++){
      const b=x+i*1.09*s;
      g.prim(UNIT.cyl6,b,8.15,z,.099,1.56,.099,brass);
      l.prim(UNIT.ico1,b,6.87,z+.44,.25,.246,.25,gold);
    }
  }
  g.box(x,7.5,z,15.1,.7,1.91,ink);g.box(x,7.96,z,15.1,.27,2.04,red);
  g.box(x,8.83,z,15.1,.125,.22,brass);
  for(const s of side){
    g.prim(UNIT.cyl16,x,8.9,z+s*.6,2.69,.29,2.69,brass,half);
    g.prim(UNIT.cyl16,x,8.9,z+s*.78,2.36,.14,2.36,ink,half);
  }
}

function trail(g:GeoAcc,l:GeoAcc){
  // Curved plankway over a spine of basalt. Every step is also a
  // simulation point on the crew's climb to the lamp.
  for(let i=-12;i<109;i++){
    const d=i*.5,p=bluff(d);
    g.box(p.x,p.y-.153,p.z,6.66,.31,.495,i%2?teak:0xa56646);
    g.box(p.x,p.y-.02,p.z+.224,6.63,.047,.049,rope);
    if(i%4===0&&i<104){
      const b=bluff(d+2);
      for(const s of side){
        const x=p.x+3.16*s;
        g.prim(UNIT.cyl6,x,p.y/2+.09,p.z,.28,p.y+1.95,.28,oak);
        g.prim(UNIT.cyl6,x,p.y+1.14,p.z,.34,.14,.34,brass);
        rod(g,[x,p.y+.94,p.z],[b.x+s*3.16,b.y+.94,b.z],.115,rope);
        rod(g,[x,p.y+.31,p.z],[b.x+s*3.16,b.y+.31,b.z],.124,oak);
        if(i%16===0)lantern(g,l,x,p.y+1.21,p.z);
      }
      g.prim(UNIT.ico1,p.x,p.y*.46-2.04,p.z,10.76,p.y*1.06+1.33,10.2,0x475262,0,d*.14);
    }
  }
  keepers.forEach(k=>{
    const p=bluff(k.walk,k.lane);
    g.prim(UNIT.cyl,p.x,p.y+.68,p.z,.49,1.45,.49,blue);
    g.prim(UNIT.cyl,p.x,p.y+.11,p.z,1.19,.27,1.19,ink);
    g.prim(UNIT.cyl,p.x,p.y+1.26,p.z,1.14,.16,1.14,brass);
    g.prim(UNIT.cone,p.x,p.y+2.36,p.z,1.39,.51,1.39,red);
    for(const s of side)g.prim(UNIT.cyl6,p.x+s*.51,p.y+1.78,p.z,.071,1.1,.071,ink);
  });
  const {x,z}=lens;
  g.prim(UNIT.ico1,x+1,6,z,16,19.7,16,0x465365);
  g.prim(UNIT.cyl16,x,15.01,z,9.6,2.13,9.6,red);
  g.prim(UNIT.cyl16,x,16.03,z,10.53,.52,10.53,blue);
  g.prim(UNIT.cyl16,x,16.42,z,10.16,.34,10.16,teak);
  for(const [h,w,r,c] of [[16.7,2.32,.2,ink],[17.28,.95,.99,red],[17.82,1.95,.21,brass],[19.49,1.72,.154,brass]]){
    g.prim(UNIT.cyl16,x,h,z,w,r,w,c);
  }
  for(const d of side)g.prim(UNIT.cyl6,x,18.65,z+d*.89,.14,1.64,.14,ink);
  g.prim(UNIT.cone,x,19.95,z,2.54,.87,2.54,red);
  g.prim(UNIT.ico1,x,20.53,z,.38,.46,.38,gold);
}

function quay(g:GeoAcc,l:GeoAcc){
  // Two warmly lit work stations flank the pier. A fresh loaf and the
  // porter's linen bundles are visible over their shoulders during talks.
  for(const s of side){
    const z=-56+2.04*s,c=s<0?red:0x247378;
    g.box(40.06,1.55,z,.83,1.14,1.82,oak);
    g.box(40.06,2.12,z,.91,.12,1.92,teak);
    for(const d of side){
      g.prim(UNIT.cyl6,40.12,2.59,z+d*.94,.14,3.53,.14,oak);
      rod(g,[40.12,3.22,z+d*.94],[38.55,4.14,z+d*.94],.086,brass);
    }
    for(let i=0;i<8;i++){
      const a=z+i*.264-.924;
      g.box(39.36,4.25,a,2.47,.15,.265,i%2?cream:c,0,0,.163);
      g.box(38.2,3.94,a,.073,.33,.258,i%2?cream:c);
    }
    lantern(g,l,39.7,2.19,z+.72*s);
    for(let i=0;i<3;i++){
      if(s<0){
        l.prim(UNIT.ico1,39.91,2.27,z+.33*(i-1),.51,.2,.25,0xd49247);
        g.prim(UNIT.ico1,39.91,2.31,z+.33*(i-1),.53,.23,.29,0xc37736);
      }else{
        g.box(40,2.29+.195*i,z-.21,.57,.194,.76,cream,0,.11*i);
        g.box(39.68,2.29+.195*i,z-.21,.076,.19,.129,red);
      }
    }
  }
}

export function bankScenery(g:GeoAcc,l:GeoAcc){
  const rng=mulberry32(842);
  for(let i=0;i<35;i++){
    const z=85-i*3.93;
    for(const s of side){
      if(z< -34&&s===1)continue; // The east turn opens into Gull Quay.
      const cx=channel(z);
      const h=rng()*6+1.86;
      const x=cx+s*(13.7+rng()*1.12);
      g.prim(UNIT.ico1,x,-.35,z,10.56,h*1.46,11.7,0x4f5266,.09,z*.61);
      g.prim(UNIT.ico1,x,-.62,z,11.44,h*.82,12.66,0x263d53,.09,z*.61);
      if(i%5===2)pine(g,x,h*.44,z,4.22+rng()*6.13);
      if(locks.some(k=>Math.abs(k.z-z)<5.5))continue;
      if(i%3===0){
        const a=cx+s*7.6;
        g.prim(UNIT.cyl6,a,.47,z,.37,2.15,.37,oak);
        g.prim(UNIT.cyl6,a,1.23,z,.43,.29,.43,rope);
        lantern(g,l,a,1.51,z);
      }
    }
  }
  locks.forEach(p=>lockHouse(g,l,p.x,p.z));
  trail(g,l);quay(g,l);
}
