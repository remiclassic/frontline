import {mulberry32} from '../core/math';
import type {V3} from '../render/creatures/Sculpt';
import {frostBuildings,frostHollowMetro,frostMetro} from './Frostfall';
import {Art,type StreetBatch,type StreetSheet} from './FrostSceneArt';
import type {FrostWorks} from './FrostfallWorks';

const sides=[-1,1];

/** Shattered masonry has a broken edge, a dark salt-stained foot and
 * real side faces. Don't give rubble in a through route a blocking hull. */
function rubble(f:StreetBatch,x:number,y:number,z:number,w:number,h:number,d:number,t:number,id:Art){
  const c=Math.cos(t),s=Math.sin(t);
  function p(u:number,a:number,v:number):V3{return [x+u*c*w+v*s*d,y+a*h,z+v*c*d-u*s*w];}
  const floor=[p(-.53,-.13,.52),p(.51,-.13,.49),p(.48,-.13,-.49),p(-.38,-.13,-.55)];
  const top=[p(-.48,.74,.31),p(.36,1,.42),p(.5,.67,-.45),p(-.39,.95,-.39)];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    f.quad(id,top[i],top[j],floor[j],floor[i],2,.78);
  }
  f.quad(id===Art.Stone?Art.Snow:id,top[3],top[2],top[1],top[0],2,1.17);
}

function litter(f:StreetBatch,x:number,y:number,z:number,t:number,pages:boolean){
  const c=Math.cos(t),s=Math.sin(t),w=pages?.4:.68,d=pages?.55:.126;
  function p(u:number,v:number,h:number):V3{return [x+u*c*w+v*s*d,y+h,z+v*c*d-u*s*w];}
  const a=p(-.5,-.5,.074),b=p(-.5,.5,.029),c0=p(.08,-.5,.042),c1=p(.08,.5,.078);
  const id=pages?Art.Paper:Art.Shutter;
  f.quad(id,a,c0,c1,b,2,.9,0,0,.58,1);
  f.quad(id,c0,p(.5,-.5,.108),p(.5,.5,.055),c1,2,1.19,.58,0,1,1);
}

/** Old tram retaining walls, between railings and the sunk track. Follow
 * the slope of each cut, including the two entrances under North Gate. */
function rampWalls(sheet:StreetSheet){
  const rnd=mulberry32(1913);
  for(const ramp of [...frostMetro,...frostHollowMetro]){
    const sign=ramp.z===85||ramp.z===-105?-1:1;
    const f=sheet.at(0,ramp.z,true);
    for(const s of sides)for(let i=0;i<10;i++){
      const z=ramp.z+sign*2.5*i,v=z+2.5*sign;
      const u=4.474*s,outer=5.125*s;
      for(let j=0;j<Math.ceil((i+1)/4);j++){
        const y=8.062-j*2;
        f.quad(j===0&&i%4===3?Art.Shutter:Art.Brick,[u,y,z],[u,y,v],[u,y-2,v],[u,y-2,z],1,.87);
      }
      const id=i%3===0?Art.Hazard:Art.Stone;
      for(const x of [u,outer]){
        f.quad(id,[x,9,z],[x,9,v],[x,8.045,v],[x,8.045,z],1,1.1);
        if(rnd()<.76){
          const q=x+(x===u?-.055:.055)*s,h=.26+rnd()*.67;
          f.quad(Art.Ice,[q,9.084,z],[q,9.084,v],[q,9.084-h,v],[q,9.084-h,z],2,1.45);
        }
      }
      const dz=sign*(.4+rnd()*1.62);
      rubble(f,s*(3.44+rnd()*.39),8-(i*2.5+Math.abs(dz))*.2,z+dz,.32+rnd()*.48,
        .14+rnd()*.21,.34+rnd()*.39,.11+rnd()*3,Art.Stone);
    }
  }
}

/** A broken return wall at selected corners. Limit brickwork to solid
 * piers; the front bays, vaultable panes and door leaves stay clear. */
function corners(city:FrostWorks,sheet:StreetSheet){
  const rnd=mulberry32(41851);
  for(const [i,b] of frostBuildings.entries()){
    const {x,z,w,d}=b;
    const f=sheet.at(x,z);
    if(w>21){
      const s=i%2?1:-1,t=i%3?-1:1;
      const u=x+t*(w/2-1.91),v=z+s*(d/2+.24);
      const width=Math.min(3.14,w/2-8.52);
      if(i%4===1){
        f.quad(Art.Shutter,[u-width/2,11.21,v],[u+width/2,11.21,v],[u+width/2,8.11,v],[u-width/2,8.11,v],1,1.31);
        const a=city.acc(u,v);
        for(const j of sides)a.box(u+j*width*.5,9.65,v,.1,3.19,.14,0x393a40);
        a.box(u,11.19,v,width+.16,.23,.31,0x473f3d);
        a.box(u,11.35,v,width+.21,.115,.32,0xd1dce5);
      }else{
        for(let k=0;k<4;k++){
          const start=k/4,finish=(k+1)/4;
          const left=u+width*(start-.5),right=left+width/4;
          const top=8.71+(.68+rnd()*1.81)*(k%2?1:.72);
          f.quad(Art.Brick,[left,top,v],[right,top,v],[right,8.09,v],[left,8.09,v],1,.98,
            start,1-(top-8.09)/3.25,finish,1);
          const depth=.39+rnd()*.263;
          rubble(f,left,8.052,v+s*depth,.71+rnd()*.31,.42+rnd()*.54,depth*1.33,rnd()*.5,Art.Brick);
        }
        for(let k=0;k<8;k++){
          const size=.28+rnd()*.31;
          rubble(f,u+(rnd()-.5)*4.23,8.054,v+s*(.53+rnd()*1.17),size,size*.46,size*.74,rnd()*4,k%3?Art.Stone:Art.Rust);
        }
      }
    }
    // Wind follows the kerb and catches papers and broken slates in its lee.
    const sx=i%2?1:-1;
    for(const sz of sides){
      const bx=x+sx*(12+rnd()*4.57),bz=z+sz*18.1;
      for(let k=0;k<5;k++){
        const u=bx+(rnd()-.5)*4.2,v=bz+sz*rnd()*1.57;
        rubble(f,u,8.023,v,.18+rnd()*.51,.11+rnd()*.17,.15+rnd()*.31,6*rnd(),k%4?Art.Stone:Art.Brick);
        if(k%2===0)litter(f,u+sx*.4,8.026,v+sz*rnd()*1.81,rnd()*2.8,k!==2);
      }
    }
  }
}

/** Distinct spill patterns on the major approaches. Low-profile
 * splinters, slates and crushed paper are safe to step over. */
function spill(sheet:StreetSheet){
  const rnd=mulberry32(92581);
  const areas=[
    [8,45,1],[29,54,1],[-12,54,1],[10,-93,1],[-6,-91,1],
    [-43,-141,0],[-55,-156,0],[46,-109,0],[54,-116,0],[96,-167,0],
    [-248,44,0],[-239,53,0],[-247,57,0],[-242,31,0],[-242,-21,0],
    [-2,111,0],[4,103,0],[-9,91,1],[102,-248,1],
  ];
  for(const [x,z,across] of areas){
    const f=sheet.at(x,z);
    for(let k=0;k<24;k++){
      const q=(rnd()-.5)*7.34,r=(rnd()-.5)*3.51;
      const u=x+(across?q:r),v=z+(across?r:q),t=6.28*rnd();
      if(k%3===0)litter(f,u,8.022,v,t,k%2===0);
      else{
        const size=.17+rnd()*.43;
        rubble(f,u,8.031,v,size,size*.39,size*.68,t,k%2?Art.Stone:Art.Brick);
      }
    }
  }
}

export function urbanDebris(city:FrostWorks,sheet:StreetSheet){
  rampWalls(sheet);
  corners(city,sheet);
  spill(sheet);
}
