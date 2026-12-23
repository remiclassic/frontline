import { Color, Mesh, type Group } from 'three/webgpu';
import { worldMat } from '../../render/Look';
import type { MapDef } from '../MapDef';
import { MAT_METAL, type ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import type { NavGrid } from '../NavGrid';
import type { WonderSite } from '../Wonders';
import type { ArenaPiece } from '../maps/mechArenas';
import { buildArena } from '../MechWorks';
import { GeoAcc, UNIT } from '../Geo';

const east:ArenaPiece[]=[
  [286,0,14,66,13,'bay'],[240,48,42,12,9,'wall'],[240,-48,42,12,9,'wall'],
  [193,0,18,36,12,'tower'],[163,77,34,15,8,'wall'],[165,-88,21,21,18,'tower'],
  [118,40,16,25,8,'wall'],[120,-42,23,14,14,'tower'],
  [81,-15,22,19,17,'wall'],[88,96,17,30,9,'wall'],
  [38,-27,14,14,18,'pier'],[38,27,14,14,18,'pier'],
  [49,-95,18,24,14,'tower'],[50,95,16,22,8,'wall'],
  [0,153,31,15,16,'tower'],[99,168,18,17,15,'tower'],
  [191,148,32,14,9,'wall'],[210,-136,14,19,11,'tower'],
  [145,-189,14,44,14,'wall'],[125,-189,14,44,14,'wall'],
];
export const amberPieces:ArenaPiece[]=east.flatMap(([x,z,w,d,h,k])=>
  [[x,z,w,d,h,k],[-x,-z,w,d,h,k]] as ArenaPiece[]);

export function amber(base:MapDef):MapDef{
  return {...base,id:'amber',name:'Amber Crucible',biome:'Ashkin caldera',size:900,
    description:'Capture the relays under the suspended Titan. Gold vents warn of a heat surge. Follow the cyan strips across live grates to avoid slowing down.',
    hq:[{x:-248,z:0},{x:248,z:0}],
    objectives:[
      {id:'A',name:'Fire Amber Refinery',x:0,z:-109,r:26,site:'court'},
      {id:'B',name:'Titan Assembly Cradle',x:0,z:0,r:24,site:'court'},
      {id:'C',name:'Cooling Reservoirs',x:0,z:109,r:26,site:'court'},
    ],
    roads:[
      [[-248,0],[-222,0],[-201,-35],[-147,-19],[-62,0],[62,0],[147,19],[201,35],[222,0],[248,0]],
      [[-222,0],[-186,-58],[-119,-61],[-60,-60],[0,-109],[33,-67],[78,-64],[147,-55],[217,-24],[248,0]],
      [[222,0],[186,58],[119,61],[60,60],[0,109],[-33,67],[-78,64],[-147,55],[-217,24],[-248,0]],
      [[0,-109],[0,0],[0,109]],
      [[-186,-58],[-142,-34],[-142,34],[-186,58]],[[186,-58],[142,-34],[142,34],[186,58]],
    ],
    terrain:{seed:6152,base:8,amp:1.5,detail:.18,freq:.005,siteMin:8,siteMax:8,border:146,
      hills:Array.from({length:30},(_,i)=>{
        const t=i*Math.PI/15,r=330+48*Math.cos(7*t);
        return {x:r*Math.sin(t),z:r*Math.cos(t),h:35+16*Math.cos(t*11),r:48};
      })},
    palette:{grassA:0x524348,grassB:0x514344,dry:0x744137,dirt:0x71514a,dirtDark:0x402e34,
      forest:0x433538,rock:0x372e39,rockHi:0x6e5150,hq:0x574448,peak:0x4f3338,sand:0x713428},
    vegetation:{...base.vegetation,forest:1.2,lone:0,grass:0,bushes:0,rocks:0},
    groves:[],lighting:{sun:0xffc18e,sky:0xe4c6de,fog:1.26,exposure:1},
  };
}

// The heating grates leave the two diagonal service lanes clear throughout.
const coolCrossing=(x:number)=>Math.abs(Math.abs(x)-10.5)<=2.75;
export function amberStride(seconds:number,x:number,z:number){
  return seconds%32>=24 && Math.abs(x)<=18 && !coolCrossing(x) && Math.abs(Math.abs(z)-29)<=7 ? .62 : 1;
}

const iron=0x423941, soot=0x241d28, brass=0xf4ae4b, copper=0xaf5d35, steel=0x827071;
const core=new Color(4.6,1.65,.22), lava=new Color(3.3,.36,.04);
const sides=[-1,1], pi=Math.PI;
export function buildAmber(site:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn:DynamicWorld,group:Group){
  buildArena(site,col,nav);
  const y=site.h(0,0),a=site.acc(0,0);
  function moving(g:GeoAcc){
    const obj=new Mesh(g.build(),worldMat);
    group.add(obj);
    return obj;
  }
  // An annular track with four kneeling supports. Keep a mech-height
  // clearance beneath the unfinished chest and its exposed cooling ribs.
  for(let j=0;j<48;j++){
    const t=j*pi/24,x=42*Math.sin(t),z=42*Math.cos(t);
    a.box(x,y+62,z,5.58,5,4.8,j%4?iron:copper,0,t);
    for(const k of sides)a.box(x,y+62+2.47*k,z,5.7,.47,5.2,brass,0,t);
    a.box(x,y+62,z,1.3,1.3,5.17,j%6?steel:core,0,t,pi/4);
  }
  for(const s of sides){
    for(const k of sides){
      const x=38*s,z=27*k,h=site.h(x,z)+18;
      const b=site.acc(x,z);
      for(let i=0;i<7;i++){
        const u=i/6,v=Math.sin(u*pi)*4;
        const px=x+s*(v-4*u),pz=z-k*u*2;
        b.box(px,h+(y+60-h)*u,pz,6.3,7.6,6,iron,0,0,s*(.11-.31*Math.cos(pi*u)))
          .box(px,h+(y+60-h)*u,pz,6.74,1.17,6.77,copper)
          .box(px,h+(y+60-h)*u+.6,pz,6.86,.24,6.88,brass);
      }
      b.prim(UNIT.cyl16,x,h+5,z,9,8,9,soot,pi/2)
        .prim(UNIT.cyl16,x,h+5,z,6,8.5,6,copper,pi/2)
        .prim(UNIT.cyl,x,h+5,z,3,9,3,brass,pi/2);
      col.addBox(x,z,3.6,3.5,0,h,y+62,MAT_METAL);
      // The chains hang from two rails across the circular track.
      for(let i=0;i<16;i++)a.box(s*12,y+58-i*1.12,k*5,1.05,1.61,.56,i%3?iron:copper,0,i%2*pi/2);
    }
    a.box(s*12,y+61,0,3,3,81,iron)
      .box(s*12,y+59.4,0,3.3,.31,81,brass)
      .prim(UNIT.cyl16,13*s,y+37,0,13,7,13,soot,0,0,pi/2)
      .prim(UNIT.cyl16,16*s,y+37,0,11,2,11,copper,0,0,pi/2)
      .prim(UNIT.cyl,17*s,y+37,0,8,1.2,8,steel,0,0,pi/2)
      .box(s*10,y+41,0,11,3,15,steel,0,0,-s*.26)
      .box(s*10,y+42.45,0,11,.3,15.3,brass,0,0,-s*.26);
    for(let j=0;j<5;j++){
      a.box(s*(6-j*.48),y+29-j*1.85,0,2.36,1.28,9-j*.7,copper)
        .box(s*3.9,y+29-j*1.85,0,5,.62,7,iron);
    }
  }
  a.prim(UNIT.ico,0,y+36,0,33,22,20,iron)
    .box(0,y+36,0,10,10,14,copper,0,0,pi/4)
    .box(0,y+36,0,8,8,15,brass,0,0,pi/4)
    .box(0,y+36,0,6,6,16,core,0,0,pi/4)
    .prim(UNIT.cyl,0,y+25,0,5,12,5,soot);
  col.addBox(0,0,16,7,0,y+29,y+44,MAT_METAL);
  col.addBox(0,0,5,3,0,y+19,y+29,MAT_METAL);
  // Assemble the rim from fractured radial shelves. The hot seam down
  // each slope is visible from the centre when the plume clears.
  const vx=290,vz=-566,volcano=site.acc(vx,vz);
  volcano.prim(UNIT.cone,vx,30,vz,307,332,316,soot);
  for(let i=0;i<24;i++){
    const t=i*pi/12,c=Math.cos(t),s=Math.sin(t);
    const high=145+14*Math.sin(5*t);
    volcano.prim(UNIT.ico,vx+43*c,62,vz+43*s,74,high*1.48,66,i%2?0x45343c:0x322d35,.16,t,.41);
    for(let j=0;j<10;j++){
      const r=20+j*12+Math.sin(4*t+j)*3;
      volcano.prim(UNIT.ico,vx+c*r,high-j*12,vz+s*r,7,21,7,i%4?0xb53d21:lava,-s*.71,0,c*.71);
    }
  }
  volcano.prim(UNIT.cyl16,vx,160,vz,48,14,48,lava);
  for(let i=0;i<13;i++){
    const col=0x382f39+(i%3)*0x120b07;
    volcano.prim(UNIT.ico,vx+12*Math.sin(i)+i*3,169+7*i,vz,35+i*4,38+i,37+i*4,col,0,i);
  }
  for(let j=0;j<36;j++){
    const t=j*pi/18,r=310+41*Math.sin(7*t);
    const x=Math.sin(t)*r,z=Math.cos(t)*r,H=33+13*Math.cos(j*4.3),b=site.acc(x,z);
    if(Math.abs(z)<67)continue;
    b.prim(UNIT.ico,x,20,z,63,70,61,soot,0,t)
      .prim(UNIT.cyl6,x,31,z,33,H+41,34,iron,0,t,.17)
      .prim(UNIT.cyl6,x,52+H*.5,z,35,2,36,steel,0,t);
    col.addCyl(x,z,24,-12,52+H*.5,0);
    nav.blockRect(x,z,22,22,0);
  }
  // Cooling plant and the girders of the maintenance catwalks.
  for(const side of sides){
    for(const k of sides){
      const x=38*side,z=27*k,b=site.acc(x,z),H=site.h(x,z)+18;
      for(const e of sides){
        for(const f of sides){
          b.box(x+e*5.1,H+9,z+f*4.7,.56,18,.56,iron)
            .box(x+e*5.1,H+18,z+f*4.7,.97,.69,.97,core);
        }
        for(let i=0;i<3;i++){
          b.box(x,H+3+i*6,z+e*4.67,.36,11.6,.47,steel,0,0,(i%2?1:-1)*1.04)
            .box(x+e*5.11,H+3+i*6,z,.36,11.3,.47,steel,(i%2?1:-1)*1.04);
        }
      }
      for(let i=0;i<4;i++){
        const Y=H+i*6;
        b.box(x,Y,z,12,.35,11,iron)
          .box(x,Y+.24,z,12.2,.19,11.25,brass);
        for(const sign of sides){
          for(let j=0;j<=6;j++)b.box(x-5.4+j*1.8,Y+1,z+sign*5.34,.1,1.91,.1,steel);
          b.box(x,Y+1.91,z+sign*5.34,11,.1,.1,brass);
        }
      }
      for(let j=0;j<8;j++){
        const t=j*pi/4;
        b.prim(UNIT.cyl,x+2.23*Math.sin(t),H+5+2.23*Math.cos(t),z+k*4.4,.43,.62,.43,brass,pi/2);
      }
    }
    // Banks of cast-steel ribs fasten the shoulder housings. The amber
    // cell sits proud of the breastplate, legible from either spawn.
    for(const k of sides){
      a.box(8*k,y+37,side*7.28,10.5,4,1.83,steel,0,-k*side*.22,k*.4)
        .box(8*k,y+36,side*8.28,9.5,.35,.44,copper,0,-k*side*.22,k*.4);
      for(let i=0;i<6;i++){
        a.prim(UNIT.cyl,k*(5+i*1.29),y+37+i*.51,side*(9-.18*i),.4,.5,.4,brass,pi/2);
      }
    }
    for(let j=0;j<8;j++){
      const t=j*pi/4;
      a.box(4.5*Math.sin(t),y+36+4.5*Math.cos(t),side*9.91,3.9,.69,.93,brass,0,0,-t);
    }
    a.prim(UNIT.ico,0,y+36,side*9.66,8.3,8.3,3.74,core);
  }
  // Flywheels, stiffeners and sheave rails distribute the cradle load.
  for(let j=0;j<12;j++){
    const t=j*pi/6,X=42*Math.sin(t),Z=42*Math.cos(t);
    a.box(X,y+62,Z,4.61,6.9,5.63,soot,0,t)
      .box(X,y+62,Z,3.85,6.61,6.07,steel,0,t)
      .box(X,y+62,Z,3.12,2.87,6.18,brass,0,t,pi/4)
      .box(X,y+62,Z,2.37,2.23,6.4,copper,0,t,pi/4)
      .box(X,y+62,Z,1.41,1.41,6.51,core,0,t,pi/4);
    for(const k of sides)for(let n=0;n<5;n++){
      const u=t+(n+.49)*pi/30;
      a.box(44.49*Math.sin(u),y+62+1.82*k,44.49*Math.cos(u),3.98,.29,.39,steel,0,u);
    }
  }
  for(const s of sides){
    for(let j=0;j<16;j++){
      const t=pi*j/8,X=17.63*s,Y=y+37+4.34*Math.sin(t),Z=4.34*Math.cos(t);
      a.box(X,Y,Z,1.24,1.34,1.43,j%4?iron:brass,-t)
        .prim(UNIT.cyl6,X,Y,Z,.72,1.42,.72,j%4?steel:core,0,0,pi/2);
    }
    a.prim(UNIT.cyl16,s*17.97,y+37,0,6.62,1.59,6.62,soot,0,0,pi/2)
      .prim(UNIT.cyl,s*18.67,y+37,0,4.84,.52,4.84,brass,0,0,pi/2)
      .prim(UNIT.cyl,s*18.98,y+37,0,3.44,.71,3.44,iron,0,0,pi/2);
    for(let j=0;j<7;j++){
      const X=s*(6.4+j*1.21);
      a.box(X,y+40.43-j*.31,0,.72,5.74,12.8,j%3?iron:copper,0,0,-s*.27)
        .box(X,y+43.24-j*.31,0,.78,.44,13.16,steel,0,0,-s*.27);
    }
    for(const k of sides){
      for(let j=0;j<7;j++){
        const X=5.36+j*.73,Y=y+33.32+j*.21,Z=k*(7.67-j*.25);
        a.box(X*s,Y,Z,.57,2.41,.41,soot,0,0,s*.36)
          .box(X*s,Y,Z+k*.18,.19,1.72,.22,lava,0,0,s*.36);
      }
      for(let j=0;j<5;j++){
        const X=(6.2-j*.49)*s,Y=y+29-j*1.85,Z=k*(4.61-j*.35);
        a.box(X,Y,Z,2.38,1.11,.64,steel).box(X,Y,Z+k*.36,1.31,.31,.22,core);
      }
    }
  }
  // Forge lanes are tiled individually to follow the grade. Drain slots
  // remain flush with the ground, including the two approach crossings.
  for(let i=-14;i<=14;i++){
    for(let j=-14;j<=14;j++){
      if((Math.abs(i)>2&&Math.abs(j)>2)||Math.max(Math.abs(i),Math.abs(j))<4)continue;
      const x=i*5,z=j*5;
      if(Math.abs(x)<20&&Math.abs(z)<38)continue;
      const Y=site.h(x,z);
      a.box(x,Y-.11,z,4.92,.32,4.92,(i+j)%2?iron:0x51454a);
      if(Math.abs(i)===2||Math.abs(j)===2)a.box(x,Y+.081,z,Math.abs(i)===2?.52:4.93,.06,Math.abs(j)===2?.52:4.93,brass);
    }
  }

  // Suspended amber cargo circles independently of the assembly rails.
  const crane=new GeoAcc();
  for(const s of sides){
    crane.box(42*s,-4,0,6,3,6,copper)
      .box(42*s,-13,0,.42,18,.42,soot)
      .prim(UNIT.cyl,42*s,-23,0,6,1,6,iron)
      .prim(UNIT.cyl,42*s,-22.4,0,5.8,.3,5.8,brass)
      .prim(UNIT.ico,42*s,-19,0,4,8,4,core);
  }
  const hoist=moving(crane);
  hoist.name='Skyline · '+site.map.name;
  hoist.position.y=y+62;
  // Each half of the caldera has a furnace bank, a sheltered maintenance
  // conduit, a crystal feeder and a cooling pond.
  for(const s of sides){
    const x=81*s,z=-15*s,b=site.acc(x,z),h=site.h(x,z)+17;
    for(let j=-2;j<=2;j++){
      const u=x+j*3,H=23-6*Math.abs(j);
      b.prim(UNIT.ico,u,h+H/2,z,6.2,H+4,6.7,j%2?lava:core,0,0,-j*.19)
        .prim(UNIT.cyl,u,h+.3,z,6,1,6,j%2?brass:copper);
    }
    col.addBox(x,z,8,3,0,h,h+21,MAT_METAL);
    const mx=135*s,mz=-189*s,c=site.acc(mx,mz);
    const top=Math.min(site.h(125*s,mz),site.h(145*s,mz))+13;
    c.box(mx,top,mz,13,1,44,iron);
    col.addBox(mx,mz,6.5,22,0,top-.5,top+.5,MAT_METAL);
    for(let i=-3;i<=3;i++)c.box(mx,top-.6,mz+i*6,6,.3,1,i?brass:core);
    const rx=s*34,rz=s*129,base=site.h(rx,rz),r=site.acc(rx,rz);
    r.prim(UNIT.cyl16,rx,base,rz,17,6,17,iron)
      .prim(UNIT.cyl16,rx,base+3,rz,17.5,.42,17.5,copper)
      .prim(UNIT.cyl16,rx,base+3.24,rz,15.7,.12,15.7,0x45cee9);
    col.addCyl(rx,rz,8.5,base-3,base+3.2,MAT_METAL);
    nav.blockRect(rx,rz,8.5,8.5,0);
    site.smoke(rx,base+3.4,rz,'steam');
    for(let j=-1;j<=1;j++){
      const fx=s*80,fz=s*(207+j*21),f=site.acc(fx,fz),floor=site.h(fx,fz),H=34-j*8;
      f.prim(UNIT.cyl16,fx,floor+H/2-4,fz,17,H+8,17,soot);
      for(let k=0;k<10;k++){
        const t=k*pi/5;
        f.box(fx+8.4*Math.sin(t),floor+H*.53,fz+8.4*Math.cos(t),2.2,H*.66,.64,lava,0,t);
      }
      for(const t of [.1,.4,.9,1])f.prim(UNIT.cyl16,fx,floor+H*t,fz,18.6,1.45,18.6,copper);
      f.prim(UNIT.cyl16,fx,floor+H+.71,fz,16,.3,16,core);
      site.smoke(fx,floor+H+1,fz,'stack');
      col.addCyl(fx,fz,8.6,floor-8,floor+H,MAT_METAL);
      nav.blockRect(fx,fz,8.6,8.6,0);
    }
  }
  // Two rows of high pressure copper mains run out of the furnace
  // district. Stanchions sit on the existing footprint, overhangs
  // start above the tallest frame and do not narrow the relay routes.
  for(const [px,pz,w,d,H,kind] of amberPieces){
    if(kind==='wall'||kind==='pier')continue;
    const b=site.acc(px,pz),floor=site.h(px,pz),top=floor+H;
    for(const sign of sides){
      const x=px+sign*(w/2-2);
      b.prim(UNIT.cyl,x,top+3,pz,1.8,6,1.8,copper)
        .prim(UNIT.cyl,x,top+6,pz+d*.16,1.8,d*.34,1.8,copper,pi/2)
        .prim(UNIT.ico,x,top+6,pz,2.46,2.46,2.46,brass);
      for(let j=0;j<3;j++){
        b.prim(UNIT.cyl,x,top+1+j*2,pz,2.16,.38,2.16,iron)
          .prim(UNIT.cyl,x,top+6,pz+d*(.08+.12*j),2.09,.36,2.09,brass,pi/2);
      }
      const edge=px+sign*(w*.5-.38);
      for(const t of sides) b.prim(UNIT.cyl,edge,top+1.24,pz+t*(d*.5-.5),.45,2.72,.45,soot)
        .prim(UNIT.cyl,edge,top+2.84,pz+t*(d*.5-.5),.9,1.12,.9,core)
        .prim(UNIT.cone,edge,top+3.68,pz+t*(d*.5-.5),1.32,.7,1.32,brass);
    }
  }
  // Refractory channels below the open grid decks. Steel cross-bars
  // support vehicles at the same elevation as the adjacent roadway.
  for(const s of sides){
    for(let j=-16;j<=16;j++){
      const z=j*5;
      if(Math.abs(z)<11)continue;
      const x=21.5*s,Y=site.h(x,z),b=site.acc(x,z);
      b.box(x,Y-.02,z,4.32,.22,5.15,lava);
      for(let k=0;k<6;k++){
        b.box(x,Y+.14,z-2.1+k*.82,4.35,.11,.32,iron)
          .box(x+Math.sin(j+k),Y+.099,z-1.75+k*.82,1.61,.05,.32,core);
      }
      for(const t of sides)b.box(x+t*2.16,Y+.12,z,.38,.32,5.17,copper);
    }
    // A line of amber crystals over each foundry entrance.
    const x=50*s,z=95*s,b=site.acc(x,z),Y=site.h(x,z)+8;
    b.prim(UNIT.cyl16,x,Y+1,z,15,2,15,iron)
      .prim(UNIT.cyl16,x,Y+2,z,15.4,.73,15.4,brass);
    for(let j=0;j<8;j++){
      const t=j*pi/4;
      b.prim(UNIT.ico,x+4*Math.cos(t),Y+6,z+4*Math.sin(t),4,15+7*Math.sin(j*1.77),4,j%3?lava:core,.23,t,.22);
    }
    b.prim(UNIT.ico,x,Y+12,z,7,24,7,core,0,0,-.23);
    col.addCyl(x,z,7,Y,Y+20,MAT_METAL);
  }
  // Expansion collars and refractories around the four main furnaces.
  for(const [x,z,w,d,H] of amberPieces){
    if(Math.abs(x)>120||Math.abs(z)>155||Math.abs(x)===38)continue;
    const b=site.acc(x,z),base=site.h(x,z),Y=base+H;
    for(const k of sides){
      for(let i=-2;i<=2;i++){
        const X=x+i*w*.181,Z=z+k*d*.5;
        b.box(X,base+H*.46,Z,w*.16,H*.72,.74,iron)
          .box(X,base+H*.48,Z+k*.32,w*.11,H*.61,.58,soot)
          .box(X,base+H*.48,Z+k*.56,w*.072,H*.49,.28,lava);
        for(const s of sides)b.box(X+s*w*.065,base+H*.49,Z+k*.62,.19,H*.71,.23,copper);
        b.box(X,Y-.29,Z,w*.18,.53,1.81,brass).box(X,Y+.2,Z,w*.17,.32,1.77,steel);
      }
      const X=x+k*w*.48;
      for(let n=0;n<8;n++){
        const Z=z+d*(n-3.5)/8;
        b.box(X,Y+.91,Z,.13,1.88,.14,steel)
          .box(X,Y+1.78,Z,.25,.26,d*.13,brass);
      }
    }
  }
  // A split conduit traces the newly uplifted lava cliffs. Align each
  // cap to the terrain so no triangular seam crosses the relay roads.
  for(const sign of sides)for(let i=-25;i<=25;i++){
    const X=i*7,Z=sign*(243-42*(X/180)**2+6*Math.sin(i*.92)),Y=site.h(X,Z),a=site.acc(X,Z);
    const H=15+8*Math.cos(i*.72)+4*Math.sin(i*3.14);
    a.prim(UNIT.cyl6,X,Y+H*.36,Z,12,H+11,14,i%2?0x4c373a:0x3e333e,.18,i,.23)
      .prim(UNIT.ico,X,Y+H*.71,Z,15,8,17,0x673e38,.16,i,.21)
      .prim(UNIT.cyl6,X,Y+H*.33,Z-sign*6,1.87,H*.88,1.81,i%3?0x984638:lava,.18,i,.22);
    col.addCyl(X,Z,5.74,Y-5,Y+H,MAT_METAL);
    nav.blockRect(X,Z,5.74,5.74,0);
  }
  // Debris and clinker line the foot of the caldera.
  for(let i=0;i<82;i++){
    const t=i*pi/41,r=315+Math.sin(i*5.33)*12;
    const x=r*Math.cos(t),z=r*Math.sin(t);
    if(Math.abs(z)<70)continue;
    const b=site.acc(x,z),Y=site.h(x,z);
    b.prim(UNIT.ico,x,Y+9,z,31,43,25,0x382830,0,t,.43)
      .prim(UNIT.ico,x,Y+6,z,22,46,19,0x693738,.14,t,.34);
    col.addCyl(x,z,12,Y-10,Y+23,0);
    nav.blockRect(x,z,12,12,0);
  }

  // Engraved impact apron and repair plates under the suspended frame.
  for(let i=-3;i<=3;i++)for(let j=-5;j<=5;j++){
    const X=i*3.51,Z=j*3.51;
    a.box(X,y+.046,Z,3.47,.14,3.47,(i+j)%2?iron:0x51454b);
    for(const s of sides)for(const k of sides)a.prim(UNIT.cyl6,X+s*1.49,y+.13,Z+k*1.49,.18,.11,.18,steel);
  }
  for(let j=0;j<40;j++){
    const t=j*pi/20;
    a.box(9.49*Math.sin(t),y+.17,9.49*Math.cos(t),1.41,.09,.39,brass,0,t)
      .box(7.29*Math.sin(t),y+.17,7.29*Math.cos(t),.17,.08,j%5?1.04:2.37,j%5?steel:core,0,t);
  }
  for(const s of sides)for(const k of sides){
    const X=s*38,Z=k*27,Y=site.h(X,Z)+18,b=site.acc(X,Z);
    for(let n=0;n<8;n++){
      const H=Y+19+n*2.86;
      b.prim(UNIT.cyl6,X+.91*s,H,Z+k*3.25,1.31,3.04,1.31,steel)
        .prim(UNIT.cyl6,X+.91*s,H+.84,Z+k*3.25,1.64,.42,1.64,brass)
        .box(X-.9*s,H,Z+k*3.31,1.61,2.6,.43,soot)
        .box(X-.9*s,H,Z+k*3.59,.51,1.61,.19,n%3?copper:core);
    }
    for(let n=0;n<4;n++){
      const G=Y+6*n;
      for(const e of sides){
        b.box(X+e*5.42,G+1.81,Z,.15,.19,10.8,brass);
        for(let i=-2;i<=2;i++)b.box(X+e*5.42,G+.91,Z+i*2,.14,1.89,.15,steel);
      }
    }
  }
  // Counterweights and exposed piston trunks, braced against the
  // upper arc of each cradle. The undersides clear all relay traffic.
  for(const side of sides)for(const k of sides){
    const X=38*side,Z=27*k,b=site.acc(X,Z);
    for(let n=0;n<9;n++){
      const t=(n+.5)*pi/9;
      b.box(X+4.3*Math.cos(t),y+56+4.3*Math.sin(t),Z,1.6,1.43,8.75,n%2?steel:iron,0,0,t)
        .prim(UNIT.cyl6,X+4.29*Math.cos(t),y+56+4.29*Math.sin(t),Z+4.45*k,.58,.41,.58,brass,pi/2);
    }
    b.prim(UNIT.cyl16,X,y+56,Z,6.96,9.13,6.96,soot,pi/2)
      .prim(UNIT.cyl16,X,y+56,Z,4.51,9.41,4.51,copper,pi/2)
      .prim(UNIT.cyl6,X,y+56,Z,2.56,9.91,2.56,iron,pi/2)
      .prim(UNIT.cyl6,X,y+56,Z,1.31,10.11,1.31,core,pi/2);
    for(const sign of sides){
      const U=X+2.41*sign;
      b.prim(UNIT.cyl6,U,y+45,Z+3.73*k,.63,14.53,.63,steel)
        .prim(UNIT.cyl,U,y+42,Z+3.73*k,1.07,7.33,1.07,copper);
      for(let j=0;j<4;j++)b.prim(UNIT.cyl6,U,y+39+j*2,Z+3.73*k,1.32,.51,1.32,brass);
    }
  }
  // Hanging castings cooling beside the central amber cell.
  for(const side of sides){
    for(let j=0;j<12;j++){
      const t=j*pi/6,X=Math.sin(t),Y=Math.cos(t);
      a.prim(UNIT.cyl6,X*5.03,y+36+Y*5.03,10.27*side,.49,.63,.49,iron,pi/2)
        .prim(UNIT.cyl6,X*5.03,y+36+Y*5.03,10.61*side,.22,.21,.22,brass,pi/2)
        .box(X*3.98,y+36+Y*3.98,10.66*side,1.64,.27,.34,steel,0,0,-t);
    }
    for(let i=0;i<5;i++){
      const Z=side*(8.73-i*.45);
      a.box(0,y+30.11-i*1.73,Z,5.16-i*.37,.87,.92,soot)
        .box(0,y+30.11-i*1.73,Z+side*.52,4.35-i*.39,.29,.23,lava);
    }
  }
  // Use one match clock for the telegraph, exposed vents and movement.
  const warn=new GeoAcc(),heat=new GeoAcc();
  for(const s of sides){
    const z=29*s;
    a.box(0,y+.012,z,36,.06,14,soot);
    for(let j=-11;j<=11;j++){
      const x=j*1.5;
      a.box(x,y+.071,z,.69,.08,14,steel);
      if(coolCrossing(x))continue;
      warn.box(x,y+.13,z,.75,.05,14,brass);
      heat.box(x+.75,y+.09,z,.79,.1,14,lava)
        .box(x+.75,y+.16,z,.25,.06,14,core);
    }
    for(const k of sides){
      const X=k*10.5,cool=new Color(.19,1.84,1.97);
      a.box(X,y+.17,z,5.51,.13,15.1,iron);
      for(const e of sides)a.box(X+e*2.61,y+.27,z,.23,.13,15.1,cool);
      for(let n=0;n<5;n++){
        for(const e of sides){
          a.box(X+e*.8,y+.24,z+s*(n*3-6),1.91,.07,.27,cool,0,s*e*.48);
          a.box(X+e*2.26,y+.26,z+n*3-6,.34,.08,2.23,steel);
        }
      }
    }
    // Cool service crossing spanning two open smelting troughs.
    for(const k of sides){
      const x=k*15;
      a.box(x,y+.04,s*13,5,.1,18,lava);
      for(let j=0;j<8;j++)a.box(x+k*Math.sin(j),y+.106,s*(6+j*2),1.1,.04,1.74,core);
      for(const edge of sides)a.box(x+edge*2.6,y+.13,s*13,.38,.26,18,iron);
      a.box(x,y+.19,s*12,6.7,.12,6,steel);
      for(const e of sides)a.box(x,y+.27,s*12+e*2.64,6.7,.06,.38,brass);
    }
  }
  const warning=moving(warn),hot=moving(heat);
  // Five illuminated chevrons count down the warning at both grates.
  const clock=new GeoAcc();
  for(let n=0;n<5;n++)for(const s of sides)for(const k of sides){
    clock.box(k*(1.44+n*1.75),y+.27,s*21.19,1.34,.15,.88,core)
      .box(k*(1.44+n*1.75),y+.27,s*36.81,1.34,.15,.88,core);
  }
  const timer=moving(clock);
  timer.name='Furnace countdown';
  timer.visible=warning.visible=hot.visible=false;
  return (seconds:number)=>{
    const phase=seconds%32;
    warning.visible=phase>=19&&phase<24;
    hot.visible=phase>=24;
    timer.visible=warning.visible;
    if(timer.visible)timer.geometry.setDrawRange(0,Math.ceil(24-phase)*timer.geometry.getAttribute('position').count/5);
    hoist.rotation.y=seconds*.052;
    hoist.position.y=y+62-1.77*(.5+.5*Math.sin(seconds*.38));
  };
}

