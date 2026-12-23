import { beginWood, endWood } from './WoodlandBark';
import { Vector3 } from 'three/webgpu';
import { clamp, hash2, lerp, TAU } from '../core/math';
import { mix, tri, type V3 } from '../render/creatures/Sculpt';
import { polar, woodTri } from './Botany';
import type { GeoAcc } from './Geo';

type Knot = [x:number,y:number,z:number,radius:number];
const bark = [0x926958,0x745851,0xaa7352,0x926455,0xb7855d,0x805956];
const leaves = [0x788e40,0x859e42,0x96b14a,0xacc451,0xd6df6f];

/** Round the oldest elbows without sanding away the little broken twigs. */
function soften(path:Knot[]) {
  const out=[path[0]];
  for(let k=1;k<path.length-1;k++) {
    const b=path[k];
    for(const q of [path[k-1],path[k+1]]) {
      out.push([lerp(b[0],q[0],.23),lerp(b[1],q[1],.23),lerp(b[2],q[2],.23),lerp(b[3],q[3],.23)]);
    }
  }
  out.push(path[path.length-1]);
  return out;
}

/** One continuous, fluted surface per bough. Carry its cross section through
 * the bends so the ridges of the bark follow the grain all the way to the fork. */
function bough(g:GeoAcc, path:Knot[], sides:number, seed:number) {
  const rounded=path.length>=4 && sides>=8;
  if(rounded)path=soften(path);
  const axis = new Vector3(), u = new Vector3(1,0,0), v = new Vector3();
  let previous:V3[] = [];
  for (let k=0;k<path.length;k++) {
    const p=path[k-1]??path[k], q=path[k+1]??path[k];
    const [x,y,z,r]=path[k];
    axis.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
    if (Math.abs(axis.dot(u))>.98) u.set(0,1,0);
    v.crossVectors(axis,u).normalize();
    u.crossVectors(v,axis);
    const rim:V3[]=[];
    for (let i=0;i<sides;i++) {
      const turn=rounded?k*.55:k;
      const a=TAU*i/sides+.21*turn+.2*Math.sin(turn+seed);
      const radius=r*(.91+.17*hash2(i,seed)+.105*hash2(i,k,seed)+(i%2?.06:-.104));
      const h=Math.cos(a)*radius, d=Math.sin(a)*radius;
      rim.push([x+h*u.x+d*v.x,y+h*u.y+d*v.y,z+h*u.z+d*v.z]);
    }
    if(k) for (let i=0;i<sides;i++) {
      const j=(i+1)%sides,a=previous[i],b=previous[j],c=rim[j],d=rim[i];
      const colour=bark[Math.floor(hash2(seed,i,13)*bark.length)];
      const tint=(.73+hash2(i,k,seed)*.38)*(y<.2?.71:1);
      const uphill=.25*(a[1]+b[1]+c[1]+d[1])-(y+p[1])*.5;
      const moss=y<4.8 && uphill>r*(.41+.24*hash2(i,seed,67));
      (moss?tri:woodTri)(g,a,b,d,moss?0x697634:colour,tint);
      (moss?tri:woodTri)(g,b,c,d,moss?0x8b973f:colour,tint*.82);
      if(moss && hash2(k,i,seed)<.21) {
        for(let l=0;l<5;l++){
          const length=.23+.24*hash2(k,l,seed);
          leaf(g,a,l*2.4+i,length,.12+.12*hash2(k,l),length*.24,leaves[1+l%4]);
        }
      }
      // Fluted bark. The central crease follows complete growth rings and the
      // raised lip catches light in short broken dashes along the outer curve.
      if(r>.34 && i%2) {
        const fold=(l:V3,h:V3,o:Knot,w:number):V3=>{
          const p:V3=[0,0,0];
          for(let t=0;t<3;t++)p[t]=o[t]+(lerp(l[t],h[t],w)-o[t])*1.077;
          return p;
        };
        const s=.15+.07*hash2(i,seed);
        const lo=fold(a,b,p,s), hi=fold(d,c,path[k],s);
        const foot=fold(a,b,p,s+.105),top=fold(d,c,path[k],s+.105);
        woodTri(g,a,lo,d,0x402d35,tint);
        woodTri(g,d,lo,hi,0x533936,tint);
        tri(g,lo,foot,hi,moss?0xc0ca52:0xf2ac60,tint);
        tri(g,foot,top,hi,moss?0x94a74e:colour,tint*1.16);
        woodTri(g,foot,b,top,colour,tint);
        woodTri(g,b,c,top,colour,tint*.73);
      }
      if (r<.28 || hash2(i,seed,k)<.37) continue;
      // Lift narrow splinters along alternating strips of the trunk.
      const cut:V3=[.65*a[0]+.35*d[0],.65*a[1]+.35*d[1],.65*a[2]+.35*d[2]];
      const ridge:V3=[0,0,0];
      for(let t=0;t<3;t++) ridge[t]=cut[t]*1.056-.056*(.65*p[t]+.35*path[k][t]);
      const shoulder:V3=[.78*a[0]+.22*b[0],.78*a[1]+.22*b[1],.78*a[2]+.22*b[2]];
      woodTri(g,a,shoulder,ridge,colour,tint*1.5);
      woodTri(g,ridge,shoulder,d,colour,tint*.58);
      woodTri(g,a,ridge,d,colour,tint*.6);
    }
    previous=rim;
  }
}

/** Two-tone leaflets, visible from above and below. */
function leaf(g:GeoAcc, from:V3, angle:number, length:number, rise:number, width:number, colour:number) {
  const [x,y,z]=from;
  const tip=polar(angle,length,y+rise,x,z);
  const rib=polar(angle,.51*length,y+.46*rise+.48*width,x,z);
  for (const s of [-1,1]) {
    const edge=polar(angle+s*Math.PI/2,width,rib[1]-.86*width,rib[0],rib[2]);
    tri(g,from,edge,tip,colour,s<0?1:.8);
    tri(g,tip,edge,from,colour,s<0?.66:.76);
  }
}

/** A tapering violet raceme. The petals wrap around the spine in a spiral.
 * Longer flowers have extra whorls rather than stretched individual petals. */
function flowers(g:GeoAcc, at:V3, length:number, seed:number) {
  const [x,y,z]=at;
  const bend=TAU*hash2(seed,32), width=.107+.082*hash2(seed,18);
  const lightness=Math.sqrt(hash2(seed,459));
  // A minority of sprays fade into rose, with pale tips.
  // Keep the deep violet base where each cluster meets the foliage.
  const rose=lightness>.83;
  const colour=mix(0xa539de,rose?0xf566c0:0xf091ff,hash2(seed,5));
  const spine=(t:number)=>polar(bend,.075*length*Math.sin(2.64*t),y-length*t,x,z);
  const ring=(t:number,r:number,i:number)=>{
    const p=spine(t);
    return polar(bend+TAU*i/3,r,p[1],p[0],p[2]);
  };
  const end=spine(1);
  for(let i=0;i<3;i++) {
    const a=ring(.29,width,i),b=ring(.29,width,i+1);
    const c=ring(.73,.38*width,i+1),d=ring(.73,.38*width,i);
    tri(g,at,b,a,0x9c5dc9);
    tri(g,a,b,c,colour);
    tri(g,a,c,d,colour);
    tri(g,end,d,c,colour);
  }
  const n=6+Math.floor(length*5.3);
  const fullness=.49+.37*hash2(seed,17);
  for(let i=0;i<n;i++) {
    const t=i/n, p=spine(t);
    const s=(1-fullness*t)*width, a=bend+i*2.4;
    const r=s*(1.38+.44*hash2(seed,i));
    const tip=polar(a,r*.81,p[1]-(2.29-.23*t)*length/n,p[0],p[2]);
    const l=polar(a-.66,r,p[1]-1.04*length/n,p[0],p[2]);
    const h=polar(a+.66,r,p[1]-1.28*length/n,p[0],p[2]);
    const pink=mix(colour,rose?0xffccdb:0xffcaf2,.05+.47*t+.46*lightness);
    const petal=mix(colour,rose?0xff8bb2:0xff9fef,rose ? .12+.86*t : .49*t*lightness);
    const tint=rose?1.48:1.13+.38*hash2(i,seed,11);
    tri(g,p,l,h,petal,tint);
    tri(g,p,h,l,petal,tint*.98);
    tri(g,l,tip,h,pink,tint);
    tri(g,l,h,tip,pink,tint);
    // Backlit petals show through the lower whorls. A pale edge catches
    // the morning sky even when the main stem is in deep shadow.
    if(hash2(seed,i,99)<.31) {
      const crown=polar(a+.13,1.12*r,l[1]+.18*s,p[0],p[2]);
      const lip=polar(a-.19,1.18*r,l[1]-.68*s,p[0],p[2]);
      const edge=mix(rose?0xff9db9:0xff8adc,0xffddff,hash2(seed,i,16));
      tri(g,l,h,crown,pink,1.33);
      tri(g,l,crown,h,pink,1.39);
      tri(g,l,lip,h,edge,1.49);
      tri(g,l,h,lip,edge,1.43);
    }
  }
}

/** Uneven banks of olive leaves with a dark underside and lighter fringes.
 * Each trailing spray starts on an actual vertex of the canopy. */
function canopy(g:GeoAcc, centre:V3, size:number, seed:number, drape:number) {
  const [x,y,z]=centre;
  const angle=hash2(seed,61)*TAU;
  const peak=polar(angle,.21*size,y+.49*size,x,z), keel:V3=[x,y-.28*size,z];
  const rim=(i:number)=>polar(angle+TAU*(i%9)/9,size*(.72+.32*hash2(i%9,seed)),y+size*(.33*hash2(seed,i%9)-.2),x,z);
  const ridge=(i:number)=>polar(angle+TAU*((i%9)-.21)/9,.58*size,y+size*(.22+.21*hash2(seed,i%9,2)),x,z);
  for(let i=0;i<9;i++) {
    const a=rim(i), b=rim(i+1);
    const top=ridge(i),next=ridge(i+1);
    const id=seed*9+i;
    const turn=angle+TAU*i/9;
    const t=.74+.44*hash2(id,2);
    tri(g,keel,a,b,leaves[0],t);
    tri(g,top,b,a,leaves[1],t);
    tri(g,top,next,b,leaves[i%2?1:2],t);
    tri(g,peak,next,top,leaves[2],t);
    // Smaller clumps break up the large planes of the crown.
    const tip=polar(turn,.33*size,a[1]-.11*size,a[0],a[2]);
    const raised=polar(turn,.06*size,a[1]+.28*size,a[0],a[2]);
    const close=polar(turn,.44*size,y+.15*size,x,z);
    for(const s of [-1,1]) {
      const edge=polar(turn+s*1.49,.34*size,a[1],a[0],a[2]);
      const p=s<0?tip:close, q=s<0?close:tip;
      tri(g,raised,p,edge,leaves[2],t);
      tri(g,raised,edge,q,leaves[3],t);
      tri(g,a,edge,p,leaves[0],t);
      tri(g,a,q,edge,leaves[1],t);
    }
    for(let j=0;j<12;j++) {
      const base=j<4?tip:j<8?raised:top;
      const direction=turn+(j%4-1.5)*.81+.34*(hash2(id,j,28)-.5);
      const len=(.15+hash2(j,id,17)*.23)*size;
      leaf(g,base,direction,len,(hash2(id,j,8)-(j<8?.71:.47))*len,.23*len,leaves[(j<4?1:2)+j%3]);
    }
    const drop=drape*(.36+.63*hash2(id,4));
    flowers(g,a,drop,id);
    if (hash2(id,3)>.52) flowers(g,tip,drop*(.51+.54*hash2(id,12)),id+368);
  }
}

/** The Pilgrim Market wisteria. The old lower bough reaches west and over
 * the verge, framing the road from HQ. Leave sky between it and the fork. */
export function pilgrimTree(g:GeoAcc,x:number,y:number,z:number) {
  const start=g.pos.length;
  beginWood(g,'elderFig',67);
  bough(g,[
    [0,-1.45,0,1.94],[.12,.18,-.23,1.7],[.16,1.41,-.37,1.32],
    [.12,2.46,.12,1.12],[.15,3.77,1.12,1.04],[.36,4.92,1.18,1.1],
    [.53,5.88,.36,.89],[.57,7.26,-.34,.68],[.09,8.28,.27,.6],
    [-.76,9.07,.02,.44],[-1.51,10.25,-.86,.31],[-1.27,11.86,-.53,.14]
  ],18,67);
  // Buttresses spiral into the bank and divide as they meet the soil.
  for(let i=0;i<10;i++) {
    const a=TAU*i/10, reach=3.54+hash2(i,36)*1.51;
    const root=polar(a+.7,.82,1.79+hash2(i,2)*.46);
    const heel=polar(a+.3,1.58,.72+hash2(i,19)*.45);
    const elbow=polar(a,.57*reach,.22);
    const knee=polar(a-.14,.78*reach,-.01);
    const toe=polar(a+.08,reach,-.86);
    bough(g,[[...root,.57],[...heel,.6],[...elbow,.43],[...knee,.28],[...toe,.09]],8,21+i);
    bough(g,[[...elbow,.29],[...polar(a+.18,.78*reach,-.09),.23],[...polar(a+.33,reach,-.81),.05]],6,32+i);
    for(let j=0;j<9;j++) {
      leaf(g,[elbow[0],.48,elbow[2]],a+j*2.4,.31+hash2(i,j)*.43,.12+hash2(j,i)*.36,.092,leaves[1+j%4]);
    }
  }
  // Thick wisteria runners twined around the core.
  for(let i=0;i<4;i++) {
    const path:Knot[]=[];
    for(let j=0;j<12;j++) {
      const h=j*.51;
      const point=polar(i*Math.PI/2+h*.94,1.3-.082*h,h,.18,.37-.78*Math.cos(h*.76));
      path.push([...point,.42-.045*h]);
    }
    bough(g,path,7,91+i);
  }
  // Each branch ends inside a bank of leaves. Forks are placed by hand
  // to preserve the long, open arc above the approach to the market.
  const crown=(path:Knot[],size:number,drape:number,seed:number)=>{
    if(path.length>1)bough(g,path,path.length>4?10:7,seed);
    const [u,v,w]=path[path.length-1];
    const first=g.nor.length;
    canopy(g,[u,v,w],size,seed,drape);
    // Thin leaves and flower petals transmit skylight. Relax their normals
    // toward the sky so their back faces keep some colour under the eaves.
    for(let i=first;i<g.nor.length;i+=9) {
      const ny=g.nor[i+1];
      if(ny>.5) continue;
      const green=g.col[i+1]>g.col[i+2];
      const up=green ? .36+ny*.22 : .14+ny*.26;
      const scale=Math.sqrt((1-up*up)/Math.max(1e-10,1-ny*ny));
      if(ny<-.999999) continue;
      for(let j=i;j<i+9;j+=3) {
        g.nor[j]*=scale;
        g.nor[j+1]=up;
        g.nor[j+2]*=scale;
      }
    }
  };
  crown([[.26,4.69,1,.89],[-.36,5.38,-.36,.81],[-1,6.29,-2.12,.68],
    [-1.31,6.1,-3.72,.56],[-1.82,6.64,-4.58,.46],[-2.52,6.22,-5.35,.34],
    [-2.48,6.49,-6.12,.24],[-1.93,7.47,-6.88,.1]],1.99,2.28,1);
  crown([[-1.68,6.51,-5.05,.33],[-3.12,6.81,-4.96,.27],[-4.51,7.97,-5.4,.16],
    [-5.62,8.22,-5.84,.06]],2.21,2.96,2);
  crown([[-1.03,6.2,-2.17,.51],[-.64,7.18,-2.8,.37],[.59,7.45,-4.1,.25],
    [1.33,8.11,-5.44,.12]],2.53,3.08,3);
  crown([[-.36,4.03,.76,.67],[-1.86,4.78,2.2,.53],[-2.54,6.3,2.47,.39],
    [-3.61,7.41,2.02,.32],[-4.97,7.78,.68,.18],[-5.77,8.44,.14,.13]],2.61,3.32,4);
  crown([[-2.51,6.23,2.5,.33],[-3.37,6.62,4.57,.24],[-3.12,7.53,5.56,.13]],2.86,2.24,5);
  crown([[.38,4.89,1.19,.7],[.17,5.54,2.91,.48],[1.09,6.74,4.49,.4],
    [1.41,7.67,6.23,.29],[.89,8.78,7.34,.12]],3.1,3.47,6);
  crown([[.31,4.59,1,.64],[1.72,5.92,.76,.47],[2.96,6.21,1.07,.43],
    [3.67,7.83,.36,.3],[4.61,8.12,-.25,.19],[5.46,9.18,-.58,.1]],2.32,2.29,7);
  crown([[2.96,6.21,1.07,.25],[3.7,6.84,.06,.23],[3.15,7.37,-1.59,.14],
    [3.27,7.68,-2.35,.07]],1.65,2.41,8);
  crown([[.42,5.77,.58,.57],[2.17,6.83,1.98,.39],[3.35,8.61,2.27,.3],
    [4.74,8.71,3.28,.14],[5.88,9.66,2.79,.08]],3.24,3.09,9);
  crown([[.19,8.21,.16,.48],[1.35,9.19,-2.03,.37],[1.56,10.21,-3.91,.25],
    [2.43,11.24,-4.94,.08]],3.22,2.61,10);
  crown([[-.65,9,.05,.32],[-1.76,9.36,-2.08,.26],[-1.98,10.13,-4.13,.15],
    [-2.75,10.42,-5.23,.09]],2.93,2.64,11);
  crown([[-.76,9.07,.02,.38],[-2.13,9.34,.18,.34],[-3.33,10.28,-.62,.23],
    [-4.3,10.46,-2.13,.17]],2.7,2.93,12);
  crown([[.34,7.51,-.02,.5],[1,8.59,2.28,.43],[2.63,9.49,3.72,.24],
    [3.25,11.28,3.56,.15]],3.19,2.49,13);
  crown([[.28,8.26,.07,.44],[-.65,9.31,2.41,.32],[-1.84,10.87,3.49,.15]],3.37,2.6,14);
  crown([[.32,8.17,.15,.41],[1.89,9.24,.14,.29],[2.94,10.36,-1.33,.23],
    [4.33,11.21,-.75,.09]],3.18,2.71,15);
  crown([[-1.27,11.86,-.53,.14]],3.86,2.69,16);
  // New growth at the worn ends of two old limbs. These narrow forks
  // catch the light against the dark underside of the broad canopy.
  const twig=(path:Knot[],seed:number)=>{
    bough(g,path,5,seed);
    for(let k=2;k<path.length;k++) {
      const [x,y,z]=path[k];
      for(let i=0;i<6;i++) {
        const l=.25+.27*hash2(i,k,seed);
        leaf(g,[x,y,z],i*2.4+seed,l,.27*hash2(k,i,seed),l*.24,leaves[1+i%4]);
      }
      if(k%2===1) flowers(g,[x,y,z],1.15+.55*hash2(k,seed),seed+k);
    }
  };
  twig([[-1.1,6.34,-2.01,.24],[-1.41,5.93,-3.1,.19],[-1.87,5.85,-3.81,.13],
    [-2.5,6.28,-4.42,.095],[-2.93,6.26,-5.14,.072],[-3.57,6.64,-5.99,.03]],72);
  twig([[-1.88,4.89,2.19,.23],[-2.49,5.41,1.73,.16],[-3.28,5.45,1.33,.109],
    [-3.88,5.71,.69,.076],[-4.33,5.63,.19,.04]],101);
  // Lean the trunk toward the light while keeping the roots in their
  // surveyed footprint. Transform normals by the inverse transpose.
  endWood(g);
  for (let j=start;j<g.pos.length;j+=3) {
    const t=clamp((g.pos[j+1]-.8)/4.9,0,1);
    const lean=1.78*t*t*(3-2*t);
    g.pos[j]+=x-lean;g.pos[j+1]+=y;g.pos[j+2]+=z;
    // A few amber streaks across the exposed wood, alternating with cool
    // patches of shade in the hollows. Stay below the shared lamp mask.
    if (g.col[j]>g.col[j+2] && g.col[j]>g.col[j+1] && g.col[j]<.75) {
      const rim=clamp((.58*g.nor[j+1]-.68*g.nor[j+2]+.46*g.nor[j]),0,1);
      g.col[j]*=1+.71*rim;
      g.col[j+1]*=1+.49*rim;
    }
    if(t>0 && t<1) {
      g.nor[j+1]+=g.nor[j]*1.78*6*t*(1-t)/4.9;
      const length=Math.hypot(g.nor[j],g.nor[j+1],g.nor[j+2]);
      for(let i=0;i<3;i++)g.nor[j+i]/=length;
    }
  }
}
