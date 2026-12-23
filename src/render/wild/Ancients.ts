import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../../world/Geo';
import type { SculptBone } from '../BeastView';
import { fin, loft, ring, shade } from '../creatures/Sculpt';

const sides=[-1,1], night=0x1f254b, plum=0x584479, moon=0x9b74de;
const lava=0xff4e1f, obsidian=0x312337, ember=new T.Color(3,.36,.017);

/** Keep the mating surfaces of the existing articulated limbs. Repaint
 * warm seams independently so the obsidian retains narrow glowing faults. */
function remap(a:GeoAcc,hot:boolean){
  for(let i=0;i<a.col.length;i+=3){
    const r=a.col[i],g=a.col[i+1],b=a.col[i+2];
    const l=Math.max(.027,.31*r+.48*g+.21*b);
    const seam=hot&&r>2*g&&g>2*b;
    a.col[i]=seam?2.8:hot?.67*l:.089*l;
    a.col[i+1]=seam?.175:hot?.27*l:.101*l;
    a.col[i+2]=seam?.014:hot?.38*l:.254*l;
  }
}

/** Night Stalker is a lean, long-tailed cat with a crescent mask, a
 * whiskered ruff and paired violet stripes down the shoulders. */
export const nightStalker:SculptBone=(a,name,base)=>{
  if(name==='Torso'){
    loft(a,[[-2.46,.87,.954,.952],[-1.29,.378,1.49,1.48],[.46,.314,1.037,1.08],
      [1.979,.29,1.34,1.361],[3.19,.214,.541,.619]].map(([z,y,w,h])=>ring('z',[0,y,z],w,h,12)),
      (p,n)=>n.y<-.21?0x43375f:night,{capStart:true,capEnd:true});
    for(const s of sides)for(let i=0;i<5;i++){
      const z=-1.1+i*.806,w=i===0?1.389:i===4?1.32:1.133;
      fin(a,[s*.37,1.756,z],[s*.94,1.29,z+.57],[s*w,.29,z+.91],.27,i%2?plum:moon);
    }
    return;
  }
  if(name==='Tail'){
    loft(a,[[0,.31,.324],[1.67,.19,.264],[2.64,.851,.228],[3.27,1.859,.211],[3.51,2.32,.119]].map(
      ([z,y,w])=>ring('z',[0,y,z],w,w,8)),(p,n)=>p.y>1.81?moon:night,{capEnd:true});
    return;
  }
  if(name==='Crown'){
    for(const s of sides){
      fin(a,[0,.347,-1.47],[s*.41,.818,-1.325],[s*1.521,1.91,-.229],.422,moon);
      fin(a,[s*.26,.847,-1.392],[s*.568,1.173,-1.028],[s*.871,1.914,.49],.384,plum);
    }
    return;
  }
  if(name.endsWith('plate')){
    const s=name==='Left plate'?1:-1;
    for(let i=0;i<5;i++){
      const y=.911-i*.38;
      fin(a,[-s*.4,y,-.51],[s*.39,y+.14,-.23],[s*(.96-.13*i),y-.38,1.318],.761,i%2?plum:night);
      fin(a,[s*.14,y,-.626],[s*.38,y+.11,-.144],[s*.786,y+.107,.52],.189,moon);
    }
    return;
  }
  base();
  remap(a,false);
  if(name==='Eyes'){
    for(const s of sides)a.prim(UNIT.ico1,s*.773,.221,-1.423,.625,.188,.164,new T.Color(2.73,.36,4),0,-s*.43,s*.453);
  }
  if(name==='Head'){
    for(const s of sides){
      fin(a,[s*1.197,1.808,.187],[s*1.51,2.431,.453],[s*1.991,3.172,.948],.287,night);
      for(let i=0;i<3;i++)fin(a,[s*.65,.176-i*.174,-1.577],[s*.651,.103-i*.174,-1.536],
        [s*2.31,.04-i*.232,-1.358],.071,0xaf9ada);
    }
  }
};

// Volcanic vents flare out into broken basalt chimneys with a luminous rim.
function vent(a:GeoAcc,x:number,y:number,z:number,s:number,h:number,r:number){
  const layer=(u:number,w:number)=>ring('y',[x+s*u*h*.33,y+u*h,z+u*.21],w*r,w*r,7,
    {rot:x*.3,jitter:.084,lift:k=>u*.17*Math.cos(3*k)});
  loft(a,[layer(0,1.03),layer(.69,.81),layer(.94,.911),layer(1,.826),layer(.76,.477)],
    (p,n)=>p.y>y+.937*h?lava:n.y>.16?0x93514a:shade(obsidian,1+.08*n.x),{capStart:true,capEnd:true});
  a.prim(UNIT.ico,x+s*.27*h,y+.815*h,z+.159,.99*r,.24,.99*r,ember);
}

/** The final giant carries asymmetric volcanic stacks. Its mantle plates
 * can fall away and expose the heated seams on the underlying torso. */
export const worldbreaker:SculptBone=(a,name,base)=>{
  if(name==='Crown'){
    for(const s of sides){
      loft(a,[ring('y',[s*.65,.811,-.317],.727,.601,7),
        ring('y',[s*1.276,1.576,-.493],.587,.546,7),
        ring('y',[s*1.783,2.015,-.323],.374,.311,7)],
        (p,n)=>n.z<-.41?lava:obsidian,{capStart:true,capEnd:[s*1.646,3.438,-.186]});
    }
    return;
  }
  if(name.endsWith('plate')){
    const s=name==='Left plate'?1:-1;
    a.prim(UNIT.ico1,0,0,0,3.476,3.139,3.278,0x473349);
    vent(a,s*.35,.244,-.16,s,s>0?3.842:2.975,1.086);
    vent(a,s*1.27,.038,.749,s,2.191,.827);
    vent(a,-s*.559,.614,.988,s,2.583,.765);
    for(let i=0;i<3;i++)fin(a,[s*(.281+i*.18),.52-i*.451,-1.613],
      [s*(.671+i*.162),.153-i*.377,-1.514],[s*2.081,-.244-i*.331,-.07],.441,i%2?lava:0x702b38);
    return;
  }
  base();
  remap(a,true);
  if(name==='Eyes'){
    for(const s of sides)a.prim(UNIT.ico1,s*.79,.23,-1.412,.68,.24,.184,ember,0,-s*.431,s*.446);
  }
  if(name==='Torso'){
    vent(a,0,.94,1.041,.06,3.069,1.285);
    a.prim(UNIT.ico1,0,.064,-1.516,1.896,2.497,1.056,ember);
    for(const s of sides)for(let i=0;i<3;i++){
      const y=1.161-i*.763;
      fin(a,[s*2.007,y,-.894],[s*1.578,y+.332,-1.38],[s*.082,y-.689,-2.153],.414,0x4b3141);
    }
  }
};
