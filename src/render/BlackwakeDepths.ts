import * as T from 'three/webgpu';
import { mulberry32, TAU } from '../core/math';
import type { BlackwakeRun } from '../sim/Blackwake';
import { GeoAcc, UNIT } from '../world/Geo';
import { beam, chain, needle, standard } from './BlackwakeStone';

type P=[number,number,number];
const sides=[-1,1],pi=Math.PI;
const coal=0x151626,iron=0x394353,stone=0x5d6d76,oak=0x683f36;
const brass=0xc68a48,leaf=0xf0cc87,fire=0xff913f,mint=0x70fce5;

/** Integer grid creases coincide with the simulation's ramp breakpoints.
 * Rotate the plane before warping so its UVs stay in map coordinates. */
export function terrain(r:BlackwakeRun){
  const geo=new T.PlaneGeometry(r.width,r.depth,r.width,r.depth).rotateX(-pi/2);
  const p=geo.getAttribute('position');
  for(let i=0;i<p.count;i++)p.setY(i,r.floorAt(p.getX(i),p.getZ(i)));
  geo.computeVertexNormals();
  return geo;
}

export function ring(g:GeoAcc,x:number,y:number,z:number,r:number,w:number,c:number,n=24){
  for(let j=0;j<n;j++){
    const a=j*TAU/n;
    g.box(x+r*Math.sin(a),y+r*Math.cos(a),z,(TAU*(r+w*.43))/n,w,w,c,0,0,-a);
  }
}

function arch(g:GeoAcc,x:number,y:number,z:number,r:number,c:number,d:number){
  for(let j=0;j<18;j++){
    const a=(j-8.5)*pi/18;
    g.box(x+Math.sin(a)*r,y+Math.cos(a)*r,z,(r+.24)*pi/18,.53,d,j%2?c:iron,0,0,-a);
  }
}

export function bell(g:GeoAcc,l:GeoAcc,x:number,y:number,z:number,s:number,c:number){
  g.prim(UNIT.dome,x,y+s*.56,z,s*.84,s*.84,s*.84,brass);
  for(const [h,width,d,col] of [[.4,.87,.4,brass],[.18,1.02,.12,leaf],[.072,1.21,.13,brass],[-.023,1.24,.06,coal]]){
    g.prim(UNIT.cyl16,x,y+s*h,z,s*width,s*d,s*width,col);
  }
  g.prim(UNIT.cyl,x,y-.09*s,z,.08*s,.21*s,.08*s,brass);
  l.prim(UNIT.ico1,x,y-.19*s,z,s*.27,s*.27,s*.27,c);
  l.prim(UNIT.cyl16,x,y+.291*s,z,s*.886,.04*s,.886*s,c);
}

function organ(g:GeoAcc,l:GeoAcc,x:number,z:number,width:number,c:number){
  for(let j=-6;j<=6;j++){
    const h=3.51+.49*Math.abs(j);
    const a=x+j*width/15;
    g.prim(UNIT.cyl,a,5+h*.5,z,.43,h,.43,j%2?brass:0x976556);
    for(const y of [5.31,4.85+h])g.prim(UNIT.cyl,a,y,z,.48,.141,.48,leaf);
    l.box(a,4.35+h,z+.226,.18,.47,.039,c);
  }
}

function lantern(g:GeoAcc,l:GeoAcc,x:number,y:number,z:number,c:number){
  g.prim(UNIT.cone,x,y+.48,z,.96,.43,.96,iron);
  l.prim(UNIT.cyl6,x,y,z,.53,.81,.53,c);
  for(const i of sides){
    g.prim(UNIT.cyl6,x,y+.41*i,z,.76,.13,.76,brass);
    g.prim(UNIT.cyl6,x+.26*i,y,z,.07,.83,.07,iron);
  }
}

function lighthouse(r:BlackwakeRun,g:GeoAcc,l:GeoAcc,lamps:P[]){
  const w=r.width/2,d=r.depth/2;
  const rand=mulberry32(673);
  const top=r.floorAt(0,-d);
  const z=-d-9;
  needle(g,l,0,z,top+11,12);
  // At the open tower, identical brass badges show where the old shift
  // kept count of every ascent. Two glazed lookouts flank the hoist.
  for(const s of sides){
    const t=s*11;
    g.box(t,(top-8)*.5,-d-6,5.12,top+14,6.41,iron);
    for(let j=0;j<4;j++){
      g.box(t,top+3.64+j*2,-d-6,5.32,1.84,6.77,iron);
      for(let a=-1;a<=1;a++){
        l.box(t+1.44*a,top+3.6+j*2,-d-2.57,.83,1.08,.121,0xffc379);
        g.box(t+1.44*a,top+3.6+j*2,-d-2.49,.11,1.14,.12,coal);
      }
    }
    g.prim(UNIT.cone4,t,top+13.53,-d-6,9.88,6.31,9.81,coal,0,pi/4);
    beam(g,[t,top+7.4,-d-1.89],[0,top+6,-d-.94],.44,brass);
    for(let j=0;j<5;j++){
      const a=t-s*(1.4+1.7*j);
      const length=top+6.73-.21*j;
      g.prim(UNIT.cyl6,a,length-.71,-d-1,.068,1.73,.068,iron);
      bell(g,l,a,length-2.22,-d-1,.61,leaf);
    }
  }
  for(const s of sides){
    const x=s*(w+.27);
    for(let i=-d;i<=d;i+=3){
      const y=r.floorAt(x,i);
      g.prim(UNIT.cyl,x,y-2,i,.85,6.8,.85,stone);
      g.prim(UNIT.cyl,x,y+1.31,i,1,.24,1,brass);
      if(i+3<=d)beam(g,[x,y+.91,i],[x,r.floorAt(x,i+3)+.91,i+3],.16,iron);
      if((i+d)%12===0){
        lantern(g,l,x,y+1.94,i,fire);lamps.push([x,y+1.94,i]);
        g.box(x,y+3,i+.52,.089,6,.089,brass);
        standard(g,x+1.01*s,y+3.95,i+.52,0x8d2335);
      }
    }
    for(const j of sides){
      const a=s*w*.82,b=j*(d+1.1);
      needle(g,l,a,b,r.floorAt(a,b)+6,3.2);
    }
    // Shattered pinnacles interleaved with distant intact lower platforms.
    for(let j=0;j<8;j++){
      const a=x+s*(8+rand()*12),b=(rand()-.5)*d*3;
      const h=-3+rand()*7;
      g.prim(UNIT.ico1,a,-15,b,10+rand()*4,31+h,14,iron,0,a*.41);
      if(j%2)needle(g,l,a,b,h+2,3.4);
    }
    chain(g,[s*4,top+8,z+4],[x,top+5,-d+2],28,3.1);
    g.box(0,r.floorAt(0,d*s)-1,d*s,2*w,2,.7,iron);
  }
  g.box(0,-9.76,0,w*2,18.81,d*2,coal);
  // A sloping iron trestle with a real silhouette below the edge.
  for(let i=-d;i<d;i+=1){
    const y=r.floorAt(0,i+.5);
    g.box(0,y-1.33,i+.5,2*w,2.12,1.01,iron);
  }
}

function aqueduct(r:BlackwakeRun,g:GeoAcc,l:GeoAcc,lamps:P[]){
  const d=r.depth/2,w=r.width/2;
  // Nine winter surges on the eastern tide wall. The upper scars sit
  // well above the old ledge where civilians sheltered.
  for(let j=0;j<9;j++){
    const z=-29+j*1.27,level=2.51+[.09,.57,.34,.29,.98,1.21,1.07,1.66,2.47][j];
    g.box(w-.027,level,z,.16,.091,1.19,leaf);
    for(let i=0;i<1+(j%5);i++)g.box(w-.09,level-.31,z-.31+i*.157,.12,.31,.043,brass);
  }
  // Hooks and cork floats slung from the loading rails.
  for(const s of sides)for(let j=0;j<3;j++){
    const a=s*(w-.22),b=16-j*14;
    g.box(a,4,b,.34,.12,7.61,brass);
    for(let i=-2;i<=2;i++){
      const level=3.07+.16*Math.sin(i*38);
      beam(g,[a,4,b+i],[a,level,b+i],.067,oak);
      g.prim(UNIT.ico1,a,level,b+i,.39,.61,.45,i%2?leaf:0xbd4033);
      g.prim(UNIT.cyl6,a,level,b+i,.41,.13,.47,iron);
    }
  }
  for(let z=-d+3;z<d;z+=12){
    arch(g,0,4.3,z,8.4,stone,1.75);
    g.box(0,13.52,z,2*w,1.37,1.59,iron);
    for(const s of sides){
      // Supports are suspended from the upper galleries, outside navigation.
      const x=8.52*s;
      beam(g,[x,4.3,z],[s*w,9.5,z],1.32,stone);
      g.box(x,8.6,z,1.41,8.31,1.78,iron);
      g.box(x,4.31,z,2,.31,1.87,brass);
      g.prim(UNIT.cyl6,x,3.81,z,.19,.81,.19,brass);
      lantern(g,l,x,3.35,z,mint);lamps.push([x,3.35,z]);
      chain(g,[x,10.92,z+.84],[s*1.31,10.27,z+.84],25,1.61);
      const outer=s*(w-2);
      for(let k=0;k<4;k++)g.prim(UNIT.cyl,outer-s*1.1*k,9.79+1.14*k,z,1.04,12.2,1.04,k%2?oak:iron,pi/2);
    }
    bell(g,l,0,9.2,z,1.14,mint);
  }
  for(const s of sides){
    const z=s*(d+.1);
    arch(g,0,3,z,6,iron,1.52);
    g.box(0,4.5,z,11.63,9,.24,coal);
    for(let i=-5;i<=5;i++){
      g.prim(UNIT.cyl,i,3.86,z-s*.27,.2,8.41,.2,iron);
      l.box(i,1.31,z-s*.4,.11,2,.059,mint);
    }
  }
}

function press(r:BlackwakeRun,g:GeoAcc,l:GeoAcc,lamps:P[]){
  const w=r.width*.5,d=r.depth*.5;
  for(const s of sides){
    for(let z=-d+4;z<=d;z+=10){
      const x=(w-.28)*s;
      for(let i=-2;i<=2;i++){
        g.prim(UNIT.cyl,x,6.6,z+i,1.15,17,1.15,i%2?iron:oak);
        for(const y of [5,10.8])g.prim(UNIT.cyl6,x,y,z+i,1.18,.51,1.18,brass);
        l.prim(UNIT.cyl6,x,5.49,z+i,1.16,.17,1.16,fire);
      }
      const x1=(w-1)*s;
      beam(g,[x1,10.1,z],[0,14,z],.57,brass);
      g.box(0,11.82,z,w*2,.46,1.15,iron);
      lamps.push([x1,5.49,z]);
    }
    const z=-d+.1,x=s*w*.61;
    for(let i=-3;i<=3;i++){
      g.prim(UNIT.cyl,x+i*.81,7.62,z,.79,15.3,.79,iron);
      l.box(x+i*.81,8.66,z+.39,.33,4.66,.096,0xfb6f31);
    }
    for(let i=0;i<4;i++)g.prim(UNIT.cyl,x,11.62-i*1.18,0,1.12,d*2,1.12,oak,pi/2);
    for(const y of [7.11,11.2])chain(g,[x,y,z+.32],[x*.4,y+.46,z+.32],28,2.49);
    // Half-open cooling vents stay hot in the banked furnaces.
    for(let j=-2;j<=2;j++){
      const b=j*10;
      for(let i=0;i<11;i++){
        g.box(s*(w-.82),4.6,b+(i-5)*.26,.11,4,.16,iron);
        l.box(s*(w-.77),4.6,b+(i-5)*.26,.13,3.56,.27,i%2?0xff712e:0xe34019);
      }
      for(const y of [2.7,6.57])g.box(s*(w-.78),y,b,.27,.19,3.33,brass);
    }
  }
}

function cathedral(r:BlackwakeRun,g:GeoAcc,l:GeoAcc,lamps:P[]){
  const w=r.width*.5,d=r.depth*.5;
  for(let i=-d+3;i<d;i+=8){
    for(const s of sides){
      beam(g,[w*s,7,i],[w*.54*s,14,i],.92,stone);
      beam(g,[w*.54*s,14,i],[0,16,i],.93,stone);
      chain(g,[s*w*.66,13.47,i],[s*w*.23,13.7,i],26,3.27);
      const x=w*.41*s;
      bell(g,l,x,9.2,i,1.31,s<0?0x9deaff:0xfcaf73);
      lamps.push([x,8.82,i]);
    }
  }
  // The two halves of the rose window never share a colour.
  const z=-d+.66;
  for(const s of sides){
    const c=s<0?0x5bdbe9:0xff935f;
    organ(g,l,w*s*.67,z,6.3,c);
    for(let j=0;j<9;j++){
      const a=s*(j+.5)*pi/9;
      const point=(rad:number):P=>[rad*Math.sin(a),10+rad*Math.cos(a),z+.13];
      beam(l,point(1.46),point(4.72),.69,c);
      g.prim(UNIT.ico1,...point(3.18),.36,.44,.53,brass);
    }
  }
  for(const a of [1.5,4.91])ring(g,0,10,z+.22,a,.28,brass,30);
  bell(g,l,0,9.44,z+.22,1.21,fire);
}

function treasury(r:BlackwakeRun,g:GeoAcc,l:GeoAcc,lamps:P[]){
  const w=r.width*.5,d=r.depth*.5,rand=mulberry32(8329);
  for(const s of sides){
    for(let i=-d+2;i<d;i+=4){
      const x=s*(w+.19),z=i;
      for(let j=0;j<7;j++){
        const y=j*1.14+1.4;
      // A grid of copper boxes, one tag left out on each drawer.
        g.box(x,y,z,.89,.15,3.71,oak);
        for(let a=-1;a<=1;a++){
          g.box(x,y+.54,z+a*1.01,.68,.83,.97,rand()>.5?0x734532:0x50352f);
          g.box(x-.37*s,y+.5,z+a*1.01,.05,.16,.38,brass);
        }
      }
      if((z+d)%8===2){lantern(g,l,x-.64*s,4.05,z,fire);lamps.push([x,4.05,z])}
    }
    chain(g,[w*.86*s,10,0],[0,9.8,0],34,2.6);
    chain(g,[w*.86*s,10,-d+1],[0,9.8,-d+1],34,2.6);
  }
  bell(g,l,0,7.71,-d+1.92,3.36,0xfccd68);
  for(const s of sides){
    for(let i=0;i<5;i++){
      const x=s*(5.54+i*2.25);
      const z=-d+.56;
      g.box(x,3.72,z,1.61,5.96,.66,coal);
      g.box(x,3.88,z+.34,1.26,5.49,.14,oak);
      for(let j=0;j<4;j++)g.box(x,2.34+j*.61,z+.44,.82,.071,.12,brass);
      g.prim(UNIT.ico1,x,5.53,z+.47,.89,.94,.62,brass);
      l.box(x,5.53,z+.79,.46,.074,.071,leaf);
    }
    // Open drawers and the pages spilled beneath them.
    for(let j=0;j<12;j++){
      const x=s*(w-.84),z=rand()*(d*2-3)-d+1.42;
      g.box(x,1.57,z,.96,.21,.81,oak);
      g.box(x,1.69,z,.81,.04,.69,leaf);
      for(let i=0;i<6;i++)g.box(x-s*rand()*3,.023+rand()*.036,z+rand(),.31,.011,.44,i%3?0xb99165:leaf,0,rand()*pi);
    }
  }
}

/** The five interiors each have their own silhouette and lighting scheme.
 * Large geometry is static and submitted in two batches, lit and unlit. */
export function interior(r:BlackwakeRun,g:GeoAcc,l:GeoAcc,lamps:P[]){
  if(r.zone==='spire'){lighthouse(r,g,l,lamps);return}
  const w=r.width/2,d=r.depth/2,chapel=r.zone==='sanctum';
  const h=chapel?17.5:r.zone==='vault'?11:14.8;
  g.box(0,h,0,2*w+.51,.62,2*d+.51,coal);
  for(const s of sides){
    g.box(0,h*.46,s*(d+.61),2*w+3,h*1.22,1.21,iron);
    g.box(s*(w+.82),h*.46,0,1.66,h*1.22,2*d,coal);
    for(let i=-d;i<=d;i+=4){
      const x=s*w;
      g.box(x,h*.5,i,.49,h+.31,.64,stone);
      for(const y of [3.62,9.23])g.box(x,y,i,.71,.24,1.01,brass);
      if(i+4>d||r.zone==='vault'||r.zone==='works')continue;
      const c=r.zone==='canal'?0x66b5b1:s<0?0x439ac9:0xe28267;
      l.box(x-s*.094,7.57,i+2,.12,5.82,2.81,c);
      for(let j=-1;j<=1;j++)g.box(x-s*.23,7.57,i+2+j*.75,.17,6.1,.11,iron);
      for(const y of [5.02,7.34,9.64])g.box(x-s*.23,y,i+2,.24,.13,2.91,iron);
    }
    for(let i=-w+1;i<=w;i+=4){
      const z=s*d;
      g.box(i,h/2,z,.82,h+.22,.49,coal);
      g.box(i,4,z,.95,.3,.75,stone);
    }
  }
  if(r.zone==='canal')aqueduct(r,g,l,lamps);
  if(r.zone==='works')press(r,g,l,lamps);
  if(r.zone==='vault')treasury(r,g,l,lamps);
  if(r.zone==='sanctum')cathedral(r,g,l,lamps);
}

