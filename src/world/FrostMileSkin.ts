import { Finish as T, FrostFinishes } from './FrostFinishes';
import type { V3 } from '../render/creatures/Sculpt';
import type { FrostWorks } from './FrostfallWorks';

const signs=[-1,1];

/** Worn concrete, road grit and chipped retaining walls. All underground
 * surfaces share the garage's visibility group and a single indexed draw. */
export function garageSkin(f:FrostFinishes){
  for(let j=0;j<6;j++){
    const x=-277.5+5*j;
    f.face(j===1?T.Gantry:j===4?T.Grille:T.Brick,x,5.24,10.022,5,4.48,1,.58,1.36);
    for(let i=0;i<11;i++){
      const z=12.5+i*5;
      f.ground(T.Asphalt,x,3.038,z,5,5,j===2||j===3?1.2:.65);
      f.quad(T.Vault,[x,7.46,z],[5,0,0],[0,0,5],.71);
    }
  }
  for(const s of signs){
    for(let i=0;i<11;i++){
      const u=-265+14.96*s,z=12.5+i*5;
      f.side(i%4===2?T.Gantry:i%4===3?T.Grille:T.Brick,u,5.24,z,5,4.48,-s,.5,1.22);
    }
    for(let j=0;j<2;j++)f.face(j?T.Brick:T.Gantry,-265+s*(7.52+5*j),5.24,64.12,5,4.48,-1,.65,1.32);
    for(let i=0;i<5;i++){
      const x=-265+s*9.77,z=15+i*10.91;
      for(const t of signs)f.face(T.Parking,x,4.71,z+t*.52,.94,3.31,t,.85,1.91);
      f.side(T.Parking,x-s*.495,4.71,z,1.01,3.31,-s,.85,1.91);
      f.side(T.Iron,x+s*.495,4.71,z,1.01,3.31,s);
    }
    f.face(T.Iron,-259+s*.62,4.64,17.027,1.18,2.86,1,.8,1.35);
  }
  for(let i=0;i<5;i++)for(const s of signs)
    f.side(T.Gantry,-265+s*4.472,5.56,67.5+i*5,5,5.06,-s,.56,1.34);
}

/** Follow the rake of the original pressed-steel cab, preserving the
 * instanced vehicle silhouette and keeping the paint under roof snow. */
export function taxiGlass(f:FrostFinishes,x:number,y:number,z:number,yaw:number){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const v=(u:number,h:number,w:number):V3=>[c*u+s*w,h,c*w-s*u];
  const p=(u:number,h:number,w:number):V3=>[x+c*u+s*w,y+h,z+c*w-s*u];
  for(const t of signs){
    f.quad(T.Window,p(0,1.185,.44+t*1.718),v(1.38*t,0,0),v(0,.44,-.42*t),.81,1.56);
    for(let j=-1;j<=1;j++)
      f.quad(T.Window,p(.9*t,1.185,.44+j*.969),v(0,0,-.91*t),v(-.098*t,.44,0),.63,1.28);
    f.quad(T.Grille,p(0,.84,t*2.451),v(.72*t,0,0),v(0,.15,0));
  }
}

export function mileSkin(city:FrostWorks,f:FrostFinishes){
  for(const s of signs){
    for(let i=0;i<20;i++){
      const x=-235+(i-9.5)*4.955;
      f.face(i%5===4?T.Grille:T.Brick,x,11.73,s*108.11,4.955,7.45,-s,.66,1.3);
    }
    if(s===1)for(let i=0;i<40;i++){
      const z=(i-19.5)*5;
      f.side(i%4===1?T.Iron:T.Brick,-283.97,11.73,z,5,7.45,1,.58,1.2);
    }
    for(const z of [-75,-25,25,75])for(let i=-3;i<=3;i++){
      const d=34/7;
      f.side(i===0?T.Iron:i%3===0?T.Grille:T.Brick,-184+s*2.034,11,z+i*d,d,6,s,.51,1.46);
    }
  }
  const mesh=f.mesh('Frozen Mile · covered walk');
  if(mesh)city.world.scenery.add(mesh);
}
