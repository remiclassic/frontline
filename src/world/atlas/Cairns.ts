import { scenicTrees } from '../ScenicTrees';
import { Color, InstancedMesh, Object3D, type Group } from 'three/webgpu';
import type { MapDef } from '../MapDef';
import type { Match } from '../../sim/Match';
import type { ModeRules } from '../../sim/Modes';
import type { WonderSite } from '../Wonders';
import type { ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import type { NavGrid } from '../NavGrid';
import { worldMat } from '../../render/Look';
import { loft, ring, type V3 } from '../../render/creatures/Sculpt';
import { limb } from '../Botany';
import { GeoAcc, UNIT } from '../Geo';
import { HQ } from '../Layout';

const points:[string,number,number][]=[
  ['West Cairn',-206,78],['Split Tracks',0,35],['Lost Calf',20,-88],
  ['Migration Crossing',0,-25],['East Cairn',206,78],
];
const sides=[-1,1],pi=Math.PI;
export function cairns(base:MapDef):MapDef {
  return {...base,id:'cairns',name:'Antler Cairns',size:2000,season:'Winter',biome:'Great Tundra',
    modes:['survival','sandbox'],vehicles:[],
    description:'Crouch to read the tracks faster, approach the lost calf slowly and guide it back to the passing herd.',
    weather:{allowed:['clear','overcast','fog','rain'],default:'clear',time:'morning',precip:'snow'},
    hq:[{x:-310,z:100},{x:310,z:100}],
    terrain:{seed:6052,base:10,amp:7,detail:.33,freq:.002,siteMin:11,siteMax:11,border:210,
      hills:Array.from({length:24},(_,i)=>({x:610*Math.cos(i*pi/12),z:540*Math.sin(i*pi/12)-90,h:31+28*Math.sin(i*2),r:96})),
      ponds:[{x:152,z:-97,r:58,depth:2},{x:-180,z:-108,r:60,depth:3}]},
    lighting:{sun:0xffe2bf,sky:0xd4eaff,snow:.72,exposure:1,fog:1.08},
    objectives:points.map(([name,x,z],i)=>({id:'ABCDE'[i],name,x,z,site:'court',r:12})),koth:1,
    roads:[[[-310,100],[-206,78],[-99,50],[0,35],[99,50],[206,78],[310,100]],[[0,35],[0,-25],[20,-88]]],
    vegetation:{...base.vegetation,forest:.64,lone:.001,bushes:35,grass:70,rocks:0},
    groves:[-230,0,230].map(x=>({x,z:-105,r:204,clear:true})),
    props:[],fields:[],trenches:[],
  };
}

interface Rescue { leg:number; hold:number; x:number; z:number; yaw:number; start:number; moving:boolean; }
const rescues=new WeakMap<Match,Rescue>();
export function rescue(m:Match){
  let r=rescues.get(m);
  if(!r){
    r={leg:0,hold:0,x:20,z:-88,yaw:pi/2,start:HQ[m.player.team].x<0?0:4,moving:false};
    rescues.set(m,r);
  }
  return r;
}
const goal=(r:Rescue)=>r.leg||r.start;
export const cairnRules:ModeRules={
  objectives:()=>points.map((_,defIdx)=>({defIdx,owner:-1})),
  canCapture:()=>false,spawnCost:()=>0,
  focus(m){return m.objectives[goal(rescue(m))]?.def??null;},
  tick(m,dt){
    const r=rescue(m),p=m.player;
    if(p.state!=='alive'||r.leg>=4)return;
    const squall=m.time%140>106;
    if(squall!==(m.battle.weather==='rain')){
      m.battle.weather=squall?'rain':'clear';
      m.ev.emit('weatherChange',m.battle.weather);
    }
    const idx=goal(r),[,x,z]=points[idx];
    if(r.leg===3){
      // A frightened calf waits when the guide gets too far ahead.
      const dx=p.pos.x-r.x,dz=p.pos.z-r.z,d=Math.hypot(dx,dz);
      const called=d>=21&&d<32&&!p.sprinting&&p.crouch;
      r.moving=d>2&&(d<21||!!called);
      if(r.moving){
        r.yaw=Math.atan2(-dz,dx);
        const step=Math.min(d-2,dt*(squall?3.7:4.7));
        const next={x:r.x+dx/d*step,z:r.z+dz/d*step};
        m.col.resolveCircle(next,.28,m.terrain.heightAt(next.x,next.z),1.3);
        r.x=next.x;r.z=next.z;
      }
      if(Math.hypot(r.x-x,r.z-z)>10)return;
    }
    const near=Math.hypot(p.pos.x-x,p.pos.z-z)<10;
    if(r.leg===2&&near&&p.sprinting){
      if(r.hold>=0)m.notice('Slow down. Give the calf time to approach.');
      r.hold=-.4;
      return;
    }
    r.hold=near?Math.max(0,r.hold)+dt*(r.leg<2&&p.crouch?1.8:1):0;
    if(r.hold>=2.5){
      m.objectives[idx].owner=p.team;
      m.notice(['Small hoofprints lead to the split tracks.','One set turns north. Look for the calf.','Walk to the migration crossing. Stay within 20 m of the calf.','The calf has found its herd.'][r.leg],true);
      r.hold=0;r.leg++;
      if(r.leg===4)r.moving=false;
    }
  },
  verdict(m){
    if(rescue(m).leg===4)return {winner:m.opts.playerTeam,reason:'Calf returned to the migration crossing'};
    return m.time>=m.duration?{winner:1-m.opts.playerTeam,reason:'The migration moved on'}:null;
  },
  status(m){
    const r=rescue(m);
    if(r.leg===4)return 'Calf safe';
    const idx=goal(r),[name,x,z]=points[idx],p=m.player.pos;
    const calf=Math.hypot(p.x-r.x,p.z-r.z);
    if(r.leg===3&&calf>=21)return (calf>=32?'Move closer':r.moving?'Calf returning':'Crouch to coax calf')+' · '+Math.ceil(calf)+' m · '+m.gridRef(r.x,r.z);
    return 'ABCDE'[idx]+' '+name+' · '+(r.hold?'Inspecting…':Math.round(Math.hypot(x-p.x,z-p.z))+' m')+(r.leg===3?' · calf '+Math.ceil(calf)+' m':'');
  },
  summary(m){return rescue(m).leg===4?'One calf reunited':'Rescue incomplete';},
};

const ivory=0xffedce,cream=0xe2d7c6,slate=0x635d60,coal=0x332d36,ochre=0xba8a55,red=0x902f3a;
function antlers(a:GeoAcc,x:number,y:number,z:number,size:number){
  for(const s of sides){
    const p=(u:number,v:number,w:number):V3=>[x+size*u,y+size*v,z+s*size*w];
    const main=[p(0,0,.28),p(-.22,.37,.83),p(-.26,.53,1.55),p(-.13,.92,1.98),p(.19,1.38,2.04)];
    for(let j=0;j<4;j++){
      limb(a,main[j],main[j+1],size*(.16-j*.03),size*(j===3?.004:.13-j*.03),ochre,6,ivory);
      const end=main[j+1];
      if(j<3)limb(a,end,[end[0]+size*.26,end[1]+size*(.65-.1*j),end[2]-s*size*.18],size*.083,.003,ivory);
    }
  }
}
function animal(king:boolean){
  const a=new GeoAcc(),fur=king?ivory:0xb58a6a;
  loft(a,[[-1.48,1.51,.22,.38],[-1,1.56,.54,.65],[0,1.57,.62,.7],[.84,1.76,.73,.93],[1.24,1.93,.41,.64]]
    .map(([x,y,r,h])=>ring('x',[x,y,0],r,h,8)),(_,n)=>n.y<-.3?king?cream:0x806555:fur,{capEnd:true,capStart:true});
  limb(a,[.81,1.71,0],[1.42,2.48,0],.64,.38,fur,8);
  a.prim(UNIT.ico1,1.6,2.52,0,1.03,.87,.83,fur)
    .prim(UNIT.ico,2,2.36,0,.66,.42,.51,king?cream:slate,0,0,-.22)
    .prim(UNIT.ico,2.28,2.29,0,.19,.23,.38,coal);
  limb(a,[-1.2,1.76,0],[-1.77,.71,0],.23,.05,fur);
  for(const s of sides){
    a.prim(UNIT.ico,1.8,2.6,s*.29,.12,.108,.09,coal)
      .prim(UNIT.ico,1.34,2.73,s*.39,.27,.22,.63,fur,-s*.46);
    if(king){
      a.prim(UNIT.ico1,1.83,2.59,s*.345,.142,.109,.121,coal)
        .prim(UNIT.ico1,1.86,2.62,s*.395,.046,.044,.046,ivory)
        .prim(UNIT.ico,1.31,2.74,s*.51,.28,.17,.59,0xad8161,-s*.46);
      for(let n=0;n<8;n++){
        const X=1.64+n*.039,Y=2.41-.021*n;
        limb(a,[X,Y,s*.21],[X-.21,Y-.33-.074*Math.sin(n*2),s*.23],.13,.016,ivory);
      }
      for(let n=0;n<14;n++){
        const x=1.14-n*.17,base=2.24-.035*n;
        a.prim(UNIT.ico,x,base,s*.52,.58,.29,.41,n%2?0x847361:0xa09478,0,n,.28)
          .prim(UNIT.ico,x,base+.074,s*.52,.49,.23,.38,0xcdbd99,0,n,.28);
      }
      // Thick guard hairs around rump and jaw, with a shorter coat
      // along the abdomen. The tips overlap the layer underneath.
      for(let j=0;j<16;j++){
        const x=1.22-j*.154,shoulder=Math.abs(x-.71)<.47;
        const base=1.41+.18*Math.sin(j*2.8)+.2*Math.cos(j/3);
        const length=shoulder?.29:.19+.09*Math.cos(j*.41);
        const side=(.61+.09*Math.cos(j*.2))*s;
        a.prim(UNIT.ico,x-.04,base+.13,side*.77,.67,.98,.62,j%3?ivory:cream,.1,j*.41,.16);
        limb(a,[x,base+.32,side*.92],[x-.37,base-length,side*.92],.23,.024,j%3?ivory:cream,6);
        if(j%2===0&&j<13)a.prim(UNIT.ico1,x-.1,2.21-.032*j,side*.52,.86,.41,.72,j%3?0x635d60:0x8c8373,0,.14,.47);
      }
      for(let k=0;k<7;k++){
        const x=1.6-.11*k,H=2.34-.13*k;
        limb(a,[x,H,s*.24],[x-.21,H-.64-.13*Math.cos(k),s*.42],.24,.025,cream,6);
      }
    }
  }
  antlers(a,1.55,2.78,0,king?1.22:.59);
  return a;
}
export function buildCairns(site:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn:DynamicWorld,group:Group){
  const {acc,h}=site;
  function cairn(x:number,z:number,k:number){
    const a=acc(x,z),y=h(x,z);
    a.prim(UNIT.cyl6,x,y+2*k,z,6*k,7*k,6*k,slate)
      .box(x-2.63*k,y+3*k,z,.24*k,5*k,2*k,red)
      .box(x-2.8*k,y+3*k,z,.27*k,1.2*k,1.2*k,ochre,pi/4);
    for(let j=0;j<6;j++){
      const w=(7-j*.89)*k;
      a.prim(UNIT.ico,x,y+(5.5+j*.7)*k,z,w,1.7*k,w,j%2?0x89838a:slate,0,j*.7)
        .prim(UNIT.ico,x,y+(5.89+j*.7)*k,z,w*.94,1.22*k,w*.94,0xf6faff,0,j*.7);
    }
    for(let j=0;j<6;j++){
      const t=j*pi/3;
      a.prim(UNIT.ico,x+2.81*k*Math.cos(t),y+.7*k,z+2.81*k*Math.sin(t),3*k,3.4*k,2.54*k,slate,0,t)
       .prim(UNIT.ico,x+2.81*k*Math.cos(t),y+1.87*k,z+2.81*k*Math.sin(t),2.18*k,1.64*k,2.48*k,0xf1f6ff,0,t);
    }
    for(const s of sides){
      a.box(x,y+3.57*k,z+s*2.71*k,2.3*k,3.73*k,.16*k,red);
      for(let n=0;n<3;n++)a.box(x,y+(3+n*.79)*k,z+s*2.82*k,.58*k,.58*k,.19*k,ivory,0,0,pi/4);
    }
    for(let n=0;n<6;n++){
      const t=pi*(n+.5)/3,X=x+k*2.61*Math.sin(t),Z=z+k*2.61*Math.cos(t);
      for(let j=0;j<4;j++)a.box(X,y+(2.4+j*.84)*k,Z,2.85*k,.08*k,.24*k,coal,0,t);
      a.box(X,y+5.51*k,Z,3*k,.44*k,.59*k,cream,0,t);
    }
    antlers(a,x,y+9.5*k,z,2.3*k);
    col.addCyl(x,z,3*k,y-4*k,y+9*k,0);
    nav.blockRect(x,z,3*k,3*k,0);
  }
  for(const sign of sides){
    cairn(sign*220,77,2.4);
    cairn(sign*148,126,4);
    for(const x of [80,170,242]){
      const px=x*sign,z=-110+110*Math.sqrt(1-(px/350)**2),a=acc(px,z),y=h(px,z)+20;
      for(const s of sides){
        const u=z+23*s;
        a.box(px,y-16,u,8,32,7,slate)
          .box(px,y-.2,u,9,.86,9,cream)
          .box(px-4.15*sign,y-7,u,.36,15,4,red)
          .box(px-4.32*sign,y-7,u,.41,2,2,ochre,pi/4);
        col.addBox(px,u,4,3.5,0,y-32,y);
        nav.blockRect(px,u,4,3.5,0);
      }
      for(let j=0;j<21;j++){
        const t=(j+.5)*pi/21;
        a.box(px,y+23*Math.sin(t),z+23*Math.cos(t),6,3.62,5,j%2?slate:0x85808a,-t)
          .box(px,y+25.5*Math.sin(t),z+25.5*Math.cos(t),6.45,3.91,.59,0xe4edf9,-t);
      }
      antlers(a,px,y+25,z,3.2);
    }
  }
  // The old herd trails remain clear through the groves. Snow loads
  // collect on the outer tiers and leave the understory in shade.
  const fir=scenicTrees('snowpine');
  function pine(x:number,z:number,H:number){
    const a=acc(x,z),y=h(x,z);
    fir(a,x,y,z,H*1.06,x,Math.abs(x)<120?1:2);
    col.addCyl(x,z,H*.036,y-.5,y+H*.67,1);
    nav.blockRect(x,z,.36,.36,0);
  }
  for(let j=0;j<117;j++){
    const x=-224+4*j,z=-101+18*Math.sin(j*7.33);
    if((Math.abs(x)>77&&Math.abs(x)<246)||Math.abs(x-20)<22)continue;
    pine(x,z,8+6*Math.sin(j*.96));
  }
  for(let i=0;i<36;i++){
    const x=i*9-164,z=58+12*Math.sin(i);
    pine(x,z,7+4*Math.cos(i*5));
    pine(x+5,z+4,10+5*Math.cos(i*9));
  }
  for(const [x,z,H] of [[-53,17,13],[-50,19,10],[-43,18,7],[-30,27,4],[36,22,7],[99,17,13],[101,23,10],[120,-60,7]])pine(x,z,H);
  cairn(28,-64,2.7);cairn(-52,-60,1.9);
  for(let j=0;j<90;j++){
    const x=-63+j*1.42,z=-47+8*Math.cos(j*4.22),y=h(x,z),a=acc(x,z);
    if(x>-8&&x<26)continue;
    const width=6+2*Math.sin(j*4.5),height=3+2*Math.cos(j*.8);
    a.prim(UNIT.ico,x,y,z,width,height*1.8,6,slate,0,j)
      .prim(UNIT.ico,x,y+height*.62,z,width*.93,height*.76,5.8,0xf7faff,0,j);
    col.addCyl(x,z,2.1,y-1,y+height,0);
    nav.blockRect(x,z,2,2,0);
  }

  // A wind-polished ice shelf behind the migration. Follow the
  // existing depression so the calf escort can walk the edge.
  for(let i=-20;i<=20;i++)for(let j=-6;j<=6;j++){
    if(i*i/390+j*j/33>1)continue;
    const x=i*4-43,z=j*3-24;
    if((x> -10&&x<29)||h(x,z)>10.94)continue;
    const a=acc(x,z),Y=h(x,z);
    const tiltZ=Math.atan((h(x+2,z)-h(x-2,z))/4);
    const tiltX=Math.atan((h(x,z-1.5)-h(x,z+1.5))/3);
    a.box(x,Y+.06,z,4.11,.11,3.08,Math.abs(j)>4?0x9bcadd:0x5b96bb,tiltX,0,tiltZ);
    if((i+j)%3===0)a.box(x,Y+.136,z,3.12,.022,.093,0xc4f4ff,tiltX,.2*Math.sin(i),tiltZ);
    if(Math.abs(j)>=4)for(let k=0;k<3;k++){
      a.prim(UNIT.ico,x+k,Y+.13,z+Math.sin(i+k),2.7,.54,1.42,k===1?0xa0cadf:0xe3f1fb,.06,k,.06);
    }
  }

  // Snow and stone ledges step down from the upper herd cairns.
  for(let n=0;n<68;n++){
    const x=-170+n*5,z=-85+14*Math.sin(n*.36),a=acc(x,z),Y=h(x,z);
    if(Math.abs(x-20)<28)continue;
    const H=5+3*Math.cos(n*3.71);
    a.prim(UNIT.ico,x,Y-.81,z,14,H+7,13,n%3?0x5c5e6a:0x65534c,.25,n,.19)
      .prim(UNIT.ico,x,Y+H*.61,z,12.7,H*.77,12.1,0xebf4ff,.26,n,.19);
    col.addCyl(x,z,4.1,Y-4,Y+H,0);
    nav.blockRect(x,z,4.1,4.1,0);
    if(n%2)pine(x,z+3,H+6);
  }
  // Scout hut with open east face.
  const hut=acc(-44,31),ground=h(-44,31);
  hut.prim(UNIT.prism,-44,ground+5,31,10,4,12,red,0,pi/2)
    .box(-49,ground+1.3,31,.4,4,8,0x79523e);
  col.addBox(-49,31,.2,4,0,ground-1,ground+3.3);
  nav.blockRect(-49,31,.2,4,0);
  col.addBox(-44,31,6,5,0,ground+3,ground+5);
  for(const s of sides){
    hut.box(-44,ground+1.3,31+s*4,10,4,.4,0x79523e);
    col.addBox(-44,31+s*4,5,.2,0,ground-1,ground+3.3);
    nav.blockRect(-44,31+s*4,5,.2,0);
  }
  // Carved ridge beams, pelt drying racks and a low provision bench.
  for(const side of sides){
    const z=31+side*3.7;
    hut.box(-37.91,ground+4.91,31+side*2.57,.32,.57,6.92,0x542e27,.68*side)
      .box(-37.73,ground+4.94,31+side*2.57,.11,.12,6.92,ochre,.68*side);
    for(let i=0;i<8;i++){
      hut.prim(UNIT.cyl6,-38.77,ground+.24+i*.36,z,.41,.41,.41,ochre,0,0,pi/2)
        .prim(UNIT.cyl6,-38.53,ground+.24+i*.36,z,.31,.05,.31,0x6a4032,0,0,pi/2);
      hut.box(-48.84+i*1.38,ground+4.32,31+side*3.63,.41,.28,2.49,0x65402b,side*.68);
    }
    for(let i=0;i<6;i++){
      const x=-47.5+i,Z=31+side*2.67;
      hut.prim(UNIT.cyl6,x,ground+1.76,Z,.56,.12,.56,coal)
        .prim(UNIT.cyl6,x,ground+1.88,Z,.34,.18,.34,ochre);
    }
    for(let i=0;i<7;i++){
      const z=31+side*(.53+i*.58),y=ground+6.59-i*.46;
      hut.box(-37.61,y,z,.16,.29,.29,i%2?cream:ochre,pi/4);
    }
  }
  for(let i=0;i<6;i++){
    const z=28.5+i;
    hut.prim(UNIT.cyl6,-48.63,ground+1.43,z,.31,2.77,.31,0x583b27)
      .box(-48.49,ground+1.62,z,.15,1.74,.82,i%2?red:slate)
      .box(-48.35,ground+1.65,z,.15,.41,.41,ivory,pi/4);
  }
  antlers(hut,-37.65,ground+4.8,31,1.5);
  // Berries survive in the lee of each outcrop. Keep the tracks open.
  for(let j=0;j<136;j++){
    const x=-71+j*1.1,z=20+5*Math.sin(j*3.8),Y=h(x,z),a=acc(x,z);
    if(Math.abs(x-3)<5||j%5===0||Math.abs(x+44)<8)continue;
    const size=.41+.18*Math.sin(2*j);
    a.prim(UNIT.ico,x,Y+.11,z,1.34,size,1.08,j%4?0x7b5531:slate)
      .prim(UNIT.ico,x,Y+.27,z+.14,.71,.27,.68,0xfff3df);
    for(let k=0;k<6;k++)a.prim(UNIT.ico,x+.67*Math.sin(k),Y+.35+.22*Math.cos(k),z+.61*Math.cos(k),.26,.44,.19,j%4?0xb33b2f:ochre);
  }
  const light=new Color(3.1,1.2,.3),yh=ground;
  for(let j=0;j<12;j++)hut.box(-44,yh+.095,27.35+j*.66,10,.16,.62,j%3?0x986243:0x78412a);
  for(const s of sides){
    const z=31+s*3.7;
    for(let j=0;j<11;j++){
      hut.prim(UNIT.cyl6,-44,yh+.23+j*.29,z,.32,10.5,.32,j%2?0x6b3e2b:0x573423,0,0,pi/2);
    }
    hut.box(-39,yh+2,z,.5,4,.51,0x422e25)
      .box(-39,yh+3,z,.85,.21,.87,ochre)
      .box(-39,yh+4,z,.54,.19,.57,ochre)
      .box(-38.9,yh+4.2,z,2,.22,.23,0x663829)
      .box(-38.11,yh+3.69,z,.1,.91,.1,coal)
      .prim(UNIT.cyl6,-38.11,yh+3.01,z,.51,.65,.51,light);
    for(let i=0;i<3;i++)hut.box(-44,yh+3.49+i*.68,31+s*(4.63-1.58*i),12,.19,.78,0xe7ecf4,s*.39);
    hut.box(-45,yh+.7,31+s*2.67,5.9,1.2,1.09,0x714333);
    for(let i=0;i<6;i++)hut.prim(UNIT.cyl6,-47.5+i,yh+1.52,31+s*2.67,.52,.55,.52,i%2?red:ochre);
    col.addBox(-45,31+s*2.67,2.95,.55,0,yh,yh+1.3);
  }
  for(let i=0;i<12;i++){
    const x=-36+i*2.43,z=27+1.76*Math.cos(i*.42),a=acc(x,z),Y=h(x,z);
    a.box(x,Y+.74,z,.27,1.66,.25,0x704330)
      .box(x,Y+1.38,z,.35,.13,.35,ochre);
    const end=27+1.76*Math.cos((i+1)*.42);
    for(let j=0;j<4;j++){
      const t=(j+.5)/4;
      a.box(x+t*2.43,Y+1.26-1.42*t*(1-t),z+(end-z)*t,.69,.092,.092,0x5c382e,0,Math.atan2(z-end,2.43),1.42*(t-.5));
    }
    if(i%3===0)a.box(x,Y+1,z,.6,.82,.29,red).box(x,Y+1,z+.17,.36,.36,.05,ivory,0,0,.78);
  }

  for(let j=0;j<16;j++){
    const x=40*Math.cos(j*.391),z=-65+8*Math.cos(j*4.65);
    if(Math.abs(x-20)>11)pine(x,z,6+Math.cos(j*3)*3);
  }
  for(let i=0;i<68;i++){
    const x=20*i/68+.42*(i%2?-1:1),z=35-123*i/68;
    for(const s of sides)acc(x,z).prim(UNIT.ico,x+s*.085,h(x+s*.085,z),z,.14,.054,.34,0x74839a,0,s*.23);
  }

  // Wind scours the south-facing banks, exposing pale grasses. The
  // escort lane follows a break in the tussocks and stays walkable.
  for(let i=0;i<408;i++){
    const x=87*Math.sin(21*i+.73),z=30+13*Math.cos(i*2.6)+5*Math.sin(3.72*i);
    if(Math.abs(x)<3||Math.abs(x+44)<7||Math.abs(x-21)<2&&z>34)continue;
    const a=acc(x,z),y=h(x,z),R=1.31+1.13*Math.cos(i*.27);
    a.prim(UNIT.ico,x,y+.02,z,R*2,.17,R*1.43,0xb39066,.03,i);
    for(let k=0;k<17;k++){
      const X=x+R*.95*Math.sin(k*13),Z=z+R*.57*Math.cos(k*2.67),H=.63+.27*Math.sin(13*i+k);
      a.prim(UNIT.cone4,X,h(X,Z)+H*.46,Z,.13,H,.11,k%3?0xe5b758:0x856039,.16*i%1,k,-.34);
    }
    if(i%4===0){
      a.prim(UNIT.ico,x,y+.14,z,2.7,1.6,2,slate,.18,i,.31)
        .prim(UNIT.ico,x,y+.72,z,2.69,.74,1.85,0xecf4ff,.18,i,.31);
      col.addCyl(x,z,.73,y,y+.98,0);nav.blockRect(x,z,.73,.73,0);
    }
  }
  for(let i=0;i<49;i++){
    const x=i*6-144,z=-125+21*Math.sin(i*7.56),a=acc(x,z),y=h(x,z);
    const H=14+12*Math.cos(i*.47),W=23+8*Math.sin(1.6*i);
    a.prim(UNIT.ico,x,y-2,z,W,H*1.96,W,0x57667c,0,i,.18)
      .prim(UNIT.ico,x,y+H*.62-2,z,W*.78,H*.91,W*.85,0xecf4ff,0,i,.18);
    col.addCyl(x,z,W*.38,y-4,y+H,0);nav.blockRect(x,z,W*.38,W*.38,0);
    if(i%3===0)pine(x+3,z+14,13+8*Math.sin(i));
  }
  // Raised carvings and keystones read on both faces of the passage.
  for(const side of sides)for(const distance of [80,170,242]){
    const x=side*distance,z=-110+110*Math.sqrt(1-(x/350)**2),a=acc(x,z),y=h(x,z)+20;
    for(const s of sides)for(const k of sides){
      const Z=z+s*23;
      for(const dy of [1,4,17])a.box(x,y-dy,Z,8.56,1,8.1,0x998b85);
      a.box(x+k*4.08,y-7,Z,.32,13.7,4.44,red);
      for(let n=0;n<3;n++)a.box(x+k*4.31,y-5-n*1.8,Z,.24,1.2,1.2,ivory,pi/4);
    }
    for(let j=0;j<21;j++){
      const t=(j+.5)*pi/21;
      a.box(x,y+23*Math.sin(t),z+23*Math.cos(t),6.9,3.27,4.41,j%3?0x91898a:0x716574,-t);
      if(!(j%3))a.box(x,y+23*Math.sin(t),z+23*Math.cos(t),7.13,1.3,1.3,ochre,pi/4-t);
    }
  }
  const count=64,pose=new Object3D();
  function batch(a:GeoAcc,n:number){
    const mesh=new InstancedMesh(a.build(),worldMat,n);
    mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  // Stockier grazers travel at the edge of the migration. Instances
  // share the same leg cycle but carry a humped mantle and swept horns.
  const grazer=new GeoAcc();
  grazer.prim(UNIT.ico1,-.49,1.62,0,2.27,1.53,1.26,0x73503e)
    .prim(UNIT.ico1,.71,1.95,0,2.24,2.07,1.87,0x62453c)
    .prim(UNIT.ico1,1.52,1.59,0,1.44,1.37,1.33,0x402c2d)
    .prim(UNIT.ico,2.03,1.33,0,.67,.54,.81,0x261d25);
  for(const sign of sides){
    limb(grazer,[1.58,1.94,sign*.43],[1.48,1.91,sign*.88],.162,.116,ochre);
    limb(grazer,[1.48,1.91,sign*.88],[1.65,2.27,sign*1.02],.116,.01,ivory);
    grazer.prim(UNIT.ico,1.9,1.76,sign*.49,.17,.12,.09,coal);
    for(let i=0;i<9;i++){
      const u=i*.13;
      limb(grazer,[1.35-u,1.78,.71*sign],[1.13-u,.94-.23*Math.sin(i),.67*sign],.24,.014,i%2?0x5e3d2f:0x4a3534);
    }
  }
  const king=batch(animal(true),1),herd=batch(animal(false),count-15),bison=batch(grazer,15);
  const leg=new GeoAcc();
  leg.prim(UNIT.ico,0,-.32,0,.67,1.38,.62,0x958878);
  limb(leg,[0,0,0],[.08,-.72,0],.27,.17,slate,6);
  limb(leg,[.08,-.72,0],[0,-1.35,0],.13,.096,cream,6);
  leg.prim(UNIT.ico,.04,-1.39,0,.36,.28,.25,coal);
  const legs=batch(leg,4*(count+1));
  function update(seconds:number,m?:Match|null){
    const r=m?rescue(m):null;
    let deer=0,bulls=0;
    for(let i=0;i<=count;i++){
      const calf=i===count,nearby=i>=48&&i<64;
      const phase=seconds*.008+(nearby?(i-56)*.015:i*.131);
      const x=calf?r?.x??20:350*Math.sin(phase);
      const z=calf?r?.z??-88:-110+110*Math.cos(phase)+(nearby?(i%2?10+3*Math.sin(i):-11+3*Math.cos(i)):7*Math.sin(i*7));
      const yaw=calf?r?.yaw??0:Math.atan2(110*Math.sin(phase),350*Math.cos(phase));
      const size=calf?.51:!i?4.06:1.12+.29*Math.cos(2.42*i);
      const y=h(x,z),angle=seconds*(i?6.1:2.8)+i;
      const stride=calf?!r?.moving?0:.38:i?.32:.19;
      pose.scale.setScalar(size);
      pose.position.set(x,y+Math.sin(angle*2)*.05*stride*size,z);
      pose.rotation.set(0,yaw,0,'YXZ');
      pose.updateMatrix();
      if(!i)king.setMatrixAt(0,pose.matrix);
      else if(!calf&&i%4===0)bison.setMatrixAt(bulls++,pose.matrix);
      else herd.setMatrixAt(deer++,pose.matrix);
      for(let k=0;k<4;k++){
        const u=(k<2?.86:-.94)*size,v=(k%2?.36:-.36)*size;
        pose.position.set(x+u*Math.cos(yaw)+v*Math.sin(yaw),h(x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw))+1.43*size,z-u*Math.sin(yaw)+v*Math.cos(yaw));
        pose.rotation.z=Math.sin(angle+k*pi/2)*stride;
        pose.updateMatrix();
        legs.setMatrixAt(i*4+k,pose.matrix);
      }
    }
    bison.instanceMatrix.needsUpdate=king.instanceMatrix.needsUpdate=herd.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return update;
}

