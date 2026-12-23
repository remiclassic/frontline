import { mulberry32, TAU } from '../core/math';
import { evergreen } from './Conifer';
import { type GeoAcc, UNIT } from './Geo';
import { roadDist } from './Layout';

/** Broken basalt shelves behind the High Chapel. Only grow out of the
 * steep cirque itself, leaving the level court and pass entrances open.
 * These pines cling to the rock, so they can share the same static batch. */
export function chapelCrags(height:(x:number,z:number)=>number, batch:(x:number,z:number)=>GeoAcc) {
  const random=mulberry32(5307);
  const stone=[0x4b5268,0x6a6c7c,0x565d75,0x777c92];
  // Leave the whole southern approach to the chapel open to the sky.
  for(let i=22;i<44;i++){
    const a=TAU*i/44, dx=Math.cos(a), dz=Math.sin(a);
    const radius=31+random()*6, x=23+dx*radius, z=-103+dz*radius, y=height(x,z);
    if(roadDist(x,z)<6 || y<27 || y-height(x-dx*3,z-dz*3)<3.8)continue;
    const g=batch(x,z), top=y+2+random()*6, width=4+random()*3;
    const base=height(x-dx*4,z-dz*4)-2;
    const stoneTop=top-.46;
    g.prim(UNIT.cyl6,x,(stoneTop+base)*.5,z,width,stoneTop-base,width,stone[i%4],0,a);
    g.prim(UNIT.cyl6,x,top-.32,z,width*1.04,.64,width*1.04,0xd4edfa,0,a);
    // Short, shaded icicles hanging from the windward lip of the shelf.
    for(let j=0;j<8;j++){
      const theta=a+(random()-.5)*1.4, drop=.66+2.9*random()**2;
      const r=width*.444;
      g.prim(UNIT.cone4,x-r*Math.cos(theta),top-.31-drop*.5,z-r*Math.sin(theta),
        .41,drop,.41,j%2?0x95c8e0:0xccefff,Math.PI,a);
    }
    if(i%5===0){
      for(let j=-1;j<=1;j++){
        const h=j?3.3+2*random():7.5;
        g.prim(UNIT.ico,x+j*dz,top+h*.31,z-j*dx,1.76,h,1.68,
          j===0?0x58c0df:0x87def1,.16*j,0,.24*j);
      }
    }else if(i%3!==1){
      const start=g.pos.length, s=.48+random()*.56;
      evergreen(g,'snowpine',2,i+18);
      for(let j=start;j<g.pos.length;j+=3){
        g.pos[j]=x-dx+g.pos[j]*s;
        g.pos[j+1]=top+g.pos[j+1]*s;
        g.pos[j+2]=z-dz+g.pos[j+2]*s;
      }
    }
  }
}
