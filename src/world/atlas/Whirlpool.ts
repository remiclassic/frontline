import { Color, Mesh, MeshBasicNodeMaterial, type Group } from 'three/webgpu';
import type { MapDef } from '../MapDef';
import type { Match } from '../../sim/Match';
import type { ModeRules } from '../../sim/Modes';
import type { WonderSite } from '../Wonders';
import type { ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import type { NavGrid } from '../NavGrid';
import { GeoAcc, UNIT } from '../Geo';
import { quad, type V3 } from '../../render/creatures/Sculpt';
import { HQ } from '../Layout';

const towers:[string,number,number][]=[
  ['Outer Storm Belt',-214,188],['Wreckage Field',213,203],
  ['Observation Tower',133,-182],['Sunken Entrance',-79,-82],
];
const pi=Math.PI,sides=[-1,1];
export function whirlpoolHeight(x:number,z:number){
  if(Math.abs(Math.abs(x)-370)<=24&&Math.abs(z)<=19)return Math.min(2.6,.23*(19+z));
  // A drowned caldera beneath the funnel. Grade the seabed up to
  // the outer shelf before the marker line rather than a vertical step.
  const r2=x*x+z*z;
  if(r2<110*110){
    const r=Math.sqrt(r2),u=Math.min(1,r/110);
    return -8-(1-u)*(107+4*Math.sin(.19*r)+3*Math.sin(x*.31+z*.12));
  }
  for(let j=0;j<3;j++){
    const [,u,v]=towers[j];
    if((x-u)**2+(z-v)**2<100)return 2;
  }
  return -8;
}
export function whirlpool(base:MapDef):MapDef{
  return {...base,id:'whirlpool',name:'Great Whirlpool',size:3000,biome:'Abyssal Sea',
    description:'Take the launch down the north slipway. Read each tower from the water, survey the sunken arch and bring the readings back to either slipway.',
    terrain:{seed:3377,base:-8,amp:0,freq:.001,detail:0,border:0,siteMin:0,siteMax:3},
    water:{color:0x08283d,opacity:.95},modes:['survival'],vehicles:[],
    spawns:[0,1].map(team=>({team,type:'boat',x:team?370:-370,z:-22.5,yaw:0})),
    weather:{allowed:['rain','overcast','fog','clear'],default:'rain',time:'afternoon',precip:'rain'},
    lighting:{sun:0xffd398,sky:0x53709e,fog:.82,exposure:.84},
    hq:[{x:-370,z:4},{x:370,z:4}],objectives:towers.map(([name,x,z],i)=>({id:'ABCD'[i],name,x,z,r:32,site:'outpost'})),
    koth:0,roads:[],trenches:[],props:[],fields:[],
    vegetation:{...base.vegetation,forest:1.2,lone:0,bushes:0,grass:0,rocks:0},
  };
}

interface Voyage { leg:number; dwell:number; home:boolean }
const voyages=new WeakMap<Match,Voyage>();
export function voyage(m:Match){
  let v=voyages.get(m);
  if(!v){v={leg:0,dwell:0,home:false};voyages.set(m,v);}
  return v;
}

// Interpolate the angular speed used by the concentric bands of foam.
// Even at the inner lip there is enough propulsion to make the return trip.
export function whirlpoolCurrent(x:number,z:number,t:number){
  const r=Math.max(.01,Math.hypot(x,z)),strength=Math.max(0,Math.min(1,(330-r)/235));
  // The twin marker rows bracket a break in the stream. Take a
  // sounding there or follow the slower water back out after the dive.
  const shelter=Math.max(0,1-Math.abs(x-z-3)/24)*Math.max(0,1-Math.abs(x+z+192)/80);
  const twist=strength*7.5*(1-.84*shelter);
  // Squall gusts also tug drifting craft. Calm intervals leave a
  // practical opportunity to cross before the next burst of rain.
  const squall=t%128<83?1.15:.72;
  const pull=strength*(2.6+.9*Math.sin(t*.34+r*.03))*(1-.93*shelter)*squall;
  return {dx:(z*twist-x*pull)/r,dz:(-x*twist-z*pull)/r};
}
export const whirlpoolRules:ModeRules={
  objectives:()=>towers.map((_,defIdx)=>({defIdx,owner:-1})),
  canCapture:()=>false,spawnCost:()=>0,
  focus:m=>HQ[m.opts.playerTeam],
  setup(m){for(const v of m.vehicles)if(v.type==='boat')v.reserved=true;},
  tick(m,dt){
    const p=m.player,v=p.vehicle,b=voyage(m);
    if(p.state!=='alive')return;
    const weather=m.time%128<83?'rain':'overcast';
    if(m.battle.weather!==weather){m.battle.weather=weather;m.ev.emit('weatherChange',weather);}
    const pos=v?.pos??p.pos;
    const {x,z}=pos;
    const {dx,dz}=whirlpoolCurrent(x,z,m.time);
    const u=x+dx*dt,w=z+dz*dt;
    const r=Math.hypot(u,w);
    if(r<99){
      // A breaking wave returns lost swimmers and off-course boats to
      // the approach, away from the vertical drop into the central eye.
      pos.x=r?u/r*121:121;pos.z=r?w/r*121:0;
      if(v){v.speed=0;v.yaw=Math.atan2(-pos.x,-pos.z);}
      b.dwell=0;
      m.notice('Driven out by a wave. Approach along the gold markers.');
      return;
    }
    if(!v||v.type!=='boat')return;
    if(!m.col.resolveCircle({x:u,z:w},v.spec.hz,0,v.spec.height)){
      pos.x=u;pos.z=w;
    }
    if(b.leg===4){
      if(Math.abs(Math.abs(x)-370)<30&&z<0&&z>-47)b.home=true;
      return;
    }
    const [,X,Z]=towers[b.leg];
    const range=Math.hypot(X-x,Z-z);
    b.dwell=range<32?b.dwell+dt:range<39?Math.max(0,b.dwell-dt*.5):0;
    if(b.dwell>=1.5){
      m.objectives[b.leg].owner=p.team;
      m.notice(['Outer tide measured. Follow the wreckage east.','Second reading secured. Head north.','Approach between the gold markers for a gentler current.','A shadow crossed the sounding line. Return to either launch.'][b.leg],true);
      b.leg++;b.dwell=0;
    }
  },
  status(m){
    const b=voyage(m),p=m.player,point=p.vehicle?.pos??p.pos;
    if(!p.vehicle)return 'Board a launch · north slipway';
    const [name,x,z]=towers[b.leg]??['Return to slipway',point.x<0?-370:370,-23];
    const bearing=(Math.round(Math.atan2(x-point.x,point.z-z)*180/pi)+360)%360;
    const hint=b.dwell?' \u00b7 Surveying '+Math.floor(b.dwell*100/1.5)+'%':' \u00b7 '+bearing+'\u00b0';
    return (b.leg<4?'ABCD'[b.leg]+' ':'')+name+' · '+Math.round(Math.hypot(point.x-x,point.z-z))+' m · '+b.leg+'/4'+hint;
  },
  verdict(m){
    if(voyage(m).home)return {winner:m.opts.playerTeam,reason:'Returned with the submerged entrance bearings'};
    return m.time>=m.duration?{winner:1-m.opts.playerTeam,reason:'Weather closed the approach'}:null;
  },
  summary:m=>voyage(m).leg+' of 4 observations logged',
};
const bronze=0xa56036,gold=0xf8c85c,cream=0xd7c3a2,stone=0x6b7788,navy=0x1f3959,timber=0x76483a;
const glow=new Color(3,1.24,.36);
export function buildWhirlpool({acc}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn:DynamicWorld,group:Group){
  for(const s of sides){
    const x=s*370,a=acc(x,0);
    a.box(x,.3,5,49,4.6,28,navy).box(x,2.65,5,49,.11,28,timber);
    for(let j=-4;j<=4;j++){
      const X=x+j*5;
      a.box(X,3.8,17,.37,2.5,.37,bronze)
        .prim(UNIT.cyl,X,5.3,17,.64,1,.64,glow)
        .box(X,4,17,5,.2,.16,gold);
    }
    // The chart table and supply racks frame an unobstructed center lane.
    for(let j=-13;j<=13;j++)a.box(x,2.7,5+j,49,.08,.96,j%3?timber:0x865443);
    a.box(x,2.75,6,11,.06,18,navy);
    for(const t of sides){
      const X=x+t*21;
      a.box(x+t*5.3,2.8,6,.11,.05,18,gold)
        .box(X,3.54,2,4.77,1.65,3.45,timber)
        .box(X,4.42,2,5,.17,3.68,bronze)
        .box(X,4.54,2,3.33,.1,2.68,cream)
        .prim(UNIT.cyl,X,4.63,2,1.48,.09,1.48,navy)
        .box(X,4.7,2,.18,.08,1.87,gold,0,.64);
      col.addBox(X,2,2.5,1.84,0,2.65,4.56);
      nav.blockRect(X,2,2.5,1.84,0);
      for(let k=0;k<4;k++){
        const Z=6+2.42*k;
        a.prim(UNIT.cyl,X,3.83,Z,2.07,2.23,2.07,timber);
        for(const y of [3,3.7,4.69])a.prim(UNIT.cyl,X,y,Z,2.17,.18,2.17,bronze);
      }
      col.addBox(X,9.6,1.1,4.79,0,2.65,4.91);
      nav.blockRect(X,9.6,1.1,4.79,0);
      for(let k=0;k<9;k++){
        const Z=-8+k*3;
        a.box(x+t*24,3.49,Z,.4,1.71,.4,timber)
          .box(x+t*24,4.41,Z,.52,.23,.53,gold)
          .box(x+t*24,4.12,Z+.99,.21,.2,3.17,bronze);
        if(k%2===0)a.prim(UNIT.ico1,x+t*24,4.94,Z,.8,1,.8,glow)
          .prim(UNIT.cone4,x+t*24,5.51,Z,1.29,.49,1.29,bronze);
      }
      col.addBox(x+t*24,5,.3,13,0,2.6,4.21);
      nav.blockRect(x+t*24,5,.3,13,0);
    }
    a.box(x,1.39,-13.4,48,.19,11,timber,-.226);
    col.addBox(x,17,23,.3,0,2.5,4.3);
    nav.blockRect(x,17,23,.3,0);
    for(const k of sides){
      const X=x+k*15;
      a.box(X,8,8,2,12,2,bronze).box(X,11,8,8,.31,.24,gold)
        .box(X,8,8,7.7,6,.14,navy).box(X,8,8,2,2,.31,gold,0,0,pi/4);
      col.addBox(X,8,1,1,0,2,14);
      nav.blockRect(X,8,1,1,0);
    }
  }
  for(let i=0;i<5;i++){
    const x=i===3?-88:i===4?127:towers[i][1],z=i===3?-164:i===4?71:towers[i][2];
    const a=acc(x,z),H=35+(i%4)*7;
    // Fractured basalt footings beneath the arcade. Several of the
    // observation beacons have gone dark, but their masonry remains.
    a.prim(UNIT.cyl16,x,H*.39,z,14,H*.8,14,stone);
    for(let n=0;n<12;n++){
      const t=n*pi/6;
      const u=x+13*Math.sin(t),w=z+13*Math.cos(t);
      a.prim(UNIT.ico,u,1,w,12,15+9*Math.sin(4*t),11,0x384559,0,t,.23)
        .prim(UNIT.ico,u,2,w,9,12,9,0x556b72,0,t,.18);
    }
    for(let n=0;n<5;n++){
      const X=x+(n+1)*23;
      const H0=19-n*2;
      a.prim(UNIT.ico,X,1,z,19,14,18,0x3c5160)
        .box(X,H0/2,z,5,H0,6,stone)
        .box(X,H0,z,6.7,1.1,7,cream);
      col.addBox(X,z,7,7,0,-3,H0+1);
      for(let j=0;j<9;j++){
        const t=(j+.5)*pi/9;
        a.box(X-11.5+10.3*Math.cos(t),H0-9+10.3*Math.sin(t),z,3.5,4.1,4.5,cream,0,0,t);
      }
    }
    a.prim(UNIT.cyl16,x,0,z,24,5,24,stone);
    col.addCyl(x,z,17,-5,H,0);
    nav.blockRect(x,z,11,11,0);
    for(let j=0;j<12;j++){
      const t=j*pi/6,u=x+8*Math.sin(t),w=z+8*Math.cos(t);
      a.prim(UNIT.cyl,u,H/2,w,2.4,H,2.4,cream)
        .prim(UNIT.cyl,u,H+4,w,1.3,9,1.3,stone)
        .box(u,H-1,w,3,1,3,bronze,0,t);
      if(j%3===0){
        a.box(u,H*.62,w,4,H*.61,.18,navy,0,t)
          .box(u,H*.65,w,2,2,.28,gold,0,t,pi/4);
      }
    }
    for(const y of [4,H,H+9]){
      a.prim(UNIT.cyl16,x,y,z,23,2,23,cream)
        .prim(UNIT.cyl16,x,y+1,z,24,.37,24,gold);
    }
    a.prim(UNIT.cyl,x,H+4,z,5,8,5,glow);
    // The tower crowns have a compass rose and signal lanterns along the balustrade.
    a.prim(UNIT.cyl16,x,H+10.21,z,21,.22,21,timber);
    for(let k=0;k<24;k++){
      const t=k*pi/12;
      a.box(x+7*Math.sin(t),H+10.35,z+7*Math.cos(t),.24,.06,k%3?1.5:4,cream,0,t);
      if(k%3===0)a.box(x+3.5*Math.sin(t),H+10.39,z+3.5*Math.cos(t),.41,.11,6,bronze,0,t);
      if(k%6===0){
        const X=x+10.8*Math.sin(t),Z=z+10.8*Math.cos(t);
        a.box(X,H+11.4,Z,1.3,2.5,1.3,stone,0,t)
          .box(X,H+12.73,Z,1.56,.34,1.56,gold,0,t)
          .prim(UNIT.cyl,X,H+13.52,Z,.89,1.29,.89,glow)
          .prim(UNIT.cone,X,H+14.5,Z,1.62,.93,1.62,bronze);
      }
    }
    for(let n=0;n<24;n++){
      const t=n*pi/12,dx=Math.sin(t),dz=Math.cos(t);
      const X=x+dx*13.4,Z=z+dz*13.4;
      const M=4.3+2.6*Math.cos(n*8.67);
      a.prim(UNIT.cyl6,X,M*.38,Z,6.74,M*1.34,5.91,n%2?0x27364b:0x394957,.16,t,.36)
        .prim(UNIT.ico,X,M*.86,Z,6.4,2.9,5.6,n%2?0x506255:0x62675c,.19,t,.11);
      for(let j=0;j<4;j++){
        const Y=8+j*(H-11)/4;
        a.box(x+dx*7.14,Y,z+dz*7.14,1.93,.31,.68,0x415269,0,t);
      }
      if(n%2===0){
        a.prim(UNIT.cyl6,x+dx*8,H-4,z+dz*8,3.26,1.58,3.26,cream)
          .prim(UNIT.cyl6,x+dx*8,H-4.97,z+dz*8,2.96,.47,2.96,bronze);
      }
    }
    if(i===4){
      // The high watch keeps its sighting table above the spray.
      const X=x-7,Z=z+4,Y=H+10.3;
      a.box(X,Y+.57,Z,2.76,1.16,1.46,timber)
        .box(X,Y+1.22,Z,3.18,.16,1.71,bronze)
        .box(X,Y+1.34,Z,2.33,.084,1.37,cream)
        .prim(UNIT.cyl16,X,Y+1.41,Z,.97,.09,.97,navy);
      for(let n=0;n<8;n++)a.box(X,Y+1.48,Z,.06,.09,.88,gold,0,n*pi/8);
      for(const k of sides){
        a.box(X+k*1.19,Y+.58,Z,.11,1.17,1.55,gold)
          .prim(UNIT.cyl6,X+k*1.24,Y+1.73,Z,.28,.62,.28,glow);
      }
      const L=x-5,P=z+7;
      for(let n=0;n<3;n++){
        const t=n*pi*2/3;
        a.box(L+.34*Math.sin(t),Y+.96,P+.34*Math.cos(t),.15,2.17,.16,timber,-.36,t);
      }
      a.prim(UNIT.cyl,L,Y+2,P,.36,2.2,.36,bronze,0,0,1.37)
        .prim(UNIT.cyl,L-1,Y+2.21,P,.46,.32,.46,gold,0,0,1.37);
    }
    for(let j=0;j<16;j++){
      const t=j*pi/8,u=x+10.8*Math.sin(t),w=z+10.8*Math.cos(t);
      a.box(u,H+10.5,w,.47,2.7,.48,bronze,0,t)
        .box(u,H+11.77,w,4.34,.27,.31,gold,0,t)
        .box(u,H-2.51,w,1.74,4.5,1.7,stone,.37,t);
      if(j%4===0) {
        const X=x+11*Math.sin(t),Z=z+11*Math.cos(t);
        a.box(X,H*.64,Z,6.34,H*.5,.37,navy,0,t)
          .box(X,H*.64,Z,.28,H*.45,.48,gold,0,t)
          .box(X,H*.64,Z,3.48,3.48,.58,gold,0,t,pi/4);
      }
    }
    for(let n=0;n<5;n++){
      const X=x+(n+1)*23,Y=19-n*2;
      a.box(X-11,Y+3,z,24,.89,6.17,stone)
        .box(X-11,Y+3.61,z,24,.31,6.24,cream);
      for(const side of sides){
        for(let j=0;j<9;j++){
          const U=X-j*2.55,Z=z+side*2.81;
          a.box(U,Y+4.5,Z,.23,1.71,.28,stone)
            .box(U-1.24,Y+5.31,Z,2.61,.27,.28,bronze);
          const t=(j+.5)*pi/9;
          a.box(X-11.5+10.3*Math.cos(t),Y-9+10.3*Math.sin(t),z+side*2.3,2.6,3.39,.61,stone,0,0,t);
        }
        for(const h of [2,6,10])a.box(X,h,z+side*3.11,3.64,.43,1.41,stone);
        a.box(X,Y/2,z+side*3.1,2.61,Y+6,1.01,cream)
          .box(X,Y+4,z+side*3.1,2.71,1.64,1.72,bronze)
          .prim(UNIT.ico,X,Y+5,z+side*3.1,1.38,1.85,1.39,glow);
      }
    }
  }
  const gate=acc(-79,-82);
  // Two concentric sun dials backed by broken piers. Keep the outer
  // edges inside the uncrossable eye so the approach remains clear.
  for(let j=0;j<32;j++){
    const t=(j+.5)*pi/16;
    const block=(r:number,y:number,w:number,d:number,color:number|Color)=>
      gate.box(-46+r*Math.cos(t),y+r*Math.sin(t),-42,w,r*.2,d,color,0,0,t);
    block(9,1,1,3,glow);block(17,1,1.45,3,gold);
    if(j%2===0)block(13,1,7,.91,gold);
    if(j<16){
      block(13,1,.57,.67,glow);
      block(23,-2,3.55,5.21,j%2?0x83633e:0x8a624b);
      block(23,-2,1.13,5.36,gold);
      block(24,-2,.37,5.56,glow);
      block(23,-2,4,4.81,bronze);block(21,-2,1,5,glow);
      if(j%3===0)block(26,-2,4,4,cream);
    }
  }
  for(const k of sides){
    const x=-46+k*23;
    gate.box(x,-2,-42,6,27,7,stone).box(x,11,-42,7,2,8,cream)
      .box(x,12,-42,7.2,.45,8.24,gold)
      .box(x,-3,-42,1.29,26,7.81,glow);
    for(let j=0;j<4;j++){
      const X=-79+k*19-j*14,Z=-82-j*14;
      gate.prim(UNIT.cyl16,X,.28,Z,3.4,1.62,3.4,navy)
        .prim(UNIT.cyl,X,1.13,Z,3.47,.34,3.47,gold)
        .prim(UNIT.cyl,X,1.86,Z,1.88,1.35,1.88,bronze)
        .prim(UNIT.cyl,X,2.72,Z,2.28,.46,2.28,gold)
        .prim(UNIT.cyl,X,5.88,Z,1.98,.28,1.98,bronze)
        .prim(UNIT.cone,X,6.46,Z,2.86,1.27,2.86,navy)
        .prim(UNIT.ico,X,4,Z,2.13,3.44,2.13,glow);
    }
  }
  // Basalt stacks split the skyline beyond the wreck field. Leave the
  // line between the sunken arch and the western slipway clear.
  for(let i=0;i<24;i++){
    const t=2.99+.093*i,r=238+26*Math.sin(i*2.8);
    const x=r*Math.cos(t),z=r*Math.sin(t),a=acc(x,z);
    if(z>-90||Math.abs(x+210)<22)continue;
    const H=32+Math.cos(3*i)*23+17*Math.sin(.56*i)**2;
    for(let k=-2;k<=2;k++){
      const v=x+6*k,b=H*(1-.31*Math.abs(k));
      a.prim(UNIT.ico1,v,b*.19,z+2*k,16,b*1.6,18,k%2?0x263047:0x384351,.18,i,.14);
      a.prim(UNIT.ico,v,1,z+2*k,24,3,26,0x87b6be);
      col.addCyl(v,z+2*k,7,-6,b,0);
    }
  }
  // Fragments of the lower quay climb out of the collapse around
  // the timing ring. These remain inside the navigational boundary.
  for(let i=0;i<11;i++){
    const t=pi*(1.04+i*.043),r=72+6*Math.cos(i*9.12);
    const X=r*Math.cos(t),Z=r*Math.sin(t),H=8+6*Math.sin(i*4.13);
    if(Math.abs(X+46)<26&&Math.abs(Z+42)<9)continue;
    gate.prim(UNIT.cyl6,X,H*.24-3,Z,4.9,H+9,4.9,stone,.13,-t,.21);
    for(let k=0;k<3;k++){
      gate.prim(UNIT.cyl6,X-.24*k,H*.24-2+k*1.8,Z+.24*k,5.09,.39,5.09,k===2?gold:navy,.13,-t,.21);
    }
    gate.prim(UNIT.ico,X,H*.72,Z,4.6,5.8,4.3,cream,.13,-t,.21);
  }
  // The ocean mesh stops at radius 92. The energy in the spiral comes
  // from an asymmetric wave profile, ridged on its leading edge.
  const basin=new GeoAcc();
  const profile=(r:number)=>r>=92?0:-58*(1-(r/92)**.34);
  const vertex=(r:number,t:number,dy=0):V3=>[r*Math.cos(t),profile(r)+dy,r*Math.sin(t)];
  const colors=[0x0ec3ca,0x02789a,0x045674,0x084262,0x073555,0x082841,0x092743,0x0d3554];
  for(let j=0;j<32;j++){
    const r=93*j/32,R=93*(j+1)/32;
    for(let k=0;k<96;k++){
      const u=k*pi/48,v=(k+1)*pi/48;
      const tint=colors[Math.floor(j/4)];
      quad(basin,vertex(r,u),vertex(r,v),vertex(R,v),vertex(R,u),tint);
    }
  }
  const mat=new MeshBasicNodeMaterial({vertexColors:true});
  const eye=new MeshBasicNodeMaterial({vertexColors:true,fog:false});
  // Sample a winding, continuous streak field at the surface vertices.
  // Using the same radial phase at a shared vertex keeps sector seams closed.
  function streaks(geometry:ReturnType<GeoAcc['build']>){
    const pos=geometry.getAttribute('position'),rgb=geometry.getAttribute('color');
    const tint=new Color(),crest=new Color(0x7beafa);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z);
      const t=Math.atan2(z,x),phase=t*5+r*.31+Math.sin(t*7+r*.19)*.69;
      const ripple=Math.cos(phase*3.0+Math.sin(t*11));
      tint.fromBufferAttribute(rgb,i);
      if(tint.r>.16)continue;
      tint.multiplyScalar(.71+.23*Math.sin(phase)+.14*ripple);
      tint.lerp(crest,.19*Math.pow(.5+.5*Math.cos(phase),5)*(.69+.3*ripple));
      rgb.setXYZ(i,tint.r,tint.g,tint.b);
    }
    return geometry;
  }
  group.add(new Mesh(streaks(basin.build()),eye));
  const bands=[12,23,37,51,66,82,102,127,155,187,223,266].map((r,index)=>{
    const a=new GeoAcc();
    const span=4+r*.033;
    const count=168+index*9;
    const swell=(t:number)=>{
      const phase=3*t+index*.85;
      const R=r+span*(.75*Math.sin(phase)+.18*Math.sin(phase*3)+.05*Math.cos(t*39));
      const H=(r>92?1.41:2.3)+.7*Math.sin(phase+1)+.6*Math.cos(t*19);
      const point=(offset:number,dy:number)=>vertex(R+span*offset,t,dy*H);
      return [point(-1.2,-.7),point(-.64,.43),point(-.11,1.22),point(-.02,1.26),point(.9,.25),point(1.6,-.63)];
    };
    let before=swell(0);
    for(let k=1;k<=count;k++){
      const t=k*2*pi/count,next=swell(t);
      const highlight=Math.sin(t*3+index*.85)+.55*Math.cos(t*33)>.15;
      const inner=colors[Math.min(7,Math.floor(r/13))];
      const paint=[inner,index<4?0x119f9e:index<6?0x117e99:0x124964,highlight?0xd9fbff:0x3197a4,highlight?0x218799:0x0b4b66,inner];
      for(let i=0;i<5;i++)quad(a,before[i],next[i],next[i+1],before[i+1],paint[i]);
      if(!highlight&&index<6&&k%3===1){
        const [X,Y,Z]=next[3];
        for(let n=0;n<3;n++){
          a.prim(UNIT.ico,X+n*.81*Math.sin(t),Y+.17,Z-n*.81*Math.cos(t),.89,.21,.42,0x8abfce,0,-t+pi/2);
        }
      }
      if(highlight&&k%2===0){
        const [x,y,z]=next[2];
        a.prim(UNIT.ico,x,y+.21,z,r*.063,.56+.45*Math.sin(k*7),1.49,0xc6edf2,0,-t+pi/2);
        for(let n=0;n<4;n++){
          const d=2*Math.sin(k*23+n);
          a.prim(UNIT.ico,x+Math.sin(k+n)*2.4,y+.4+n*.24,z+d,.47,.75,.62,0xc7faff);
          if(n<2)a.prim(UNIT.ico,x+Math.sin(k+n)*1.77,y+.05,z+d,1.82,.37,1.75,0x89d8e6);
        }
      }
      // Short torn foam crests, offset into the lee of each wave.
      if(index<8&&k%3===0){
        const [X,Y,Z]=next[1];
        for(let j=0;j<4;j++){
          const along=j*1.14,cross=.91*Math.sin(k+j);
          const x=X-along*Math.sin(t)+cross*Math.cos(t),z=Z+along*Math.cos(t)+cross*Math.sin(t);
          a.prim(UNIT.ico,x,Y+.24+.17*Math.sin(k+j),z,j===0?1.5:.61,.16,.33,j%2?0x79c3c7:0xb4e6e8,0,-t+pi/2);
        }
      }
      if(index>3&&k%33===index){
        const [X,Y,Z]=next[3];
        for(let j=0;j<4;j++){
          a.box(X+Math.sin(k+j*6)*3,Y+.16,Z+j*.69,2.76,.32,.45,j%2?timber:bronze,.13,-t+pi/2+.22*Math.sin(j),.11);
        }
        a.prim(UNIT.cyl,X,Y+.27,Z,1.18,1.55,1.18,timber,.71,t,.18)
          .prim(UNIT.cyl,X,Y+.57,Z,1.23,.21,1.23,navy,.71,t,.18);
      }
      before=next;
      if(index>=4&&(k+index*19)%61===7){
        const x=r*Math.cos(t),z=r*Math.sin(t),yaw=-t+pi/2,y=profile(r)+.58;
        a.box(x,y,z,12,2.6,4,timber,.21,yaw,.3)
          .box(x,y+.76,z,12,.35,4.25,gold,.21,yaw,.3)
          .box(x,y+3,z,.38,10,.38,bronze,.39,yaw,.3)
          .box(x,y+5,z,6,.27,.34,stone,.39,yaw,.3)
          .box(x,y+3.13,z,5.1,3.66,.22,index%2?navy:cream,.39,yaw,.3)
          .box(x,y+6.35,z,2.44,1,.22,0xb04938,.39,yaw,.3);
        for(const s of sides){
          a.box(x+s*1.92*Math.sin(yaw),y+.54,z+s*1.92*Math.cos(yaw),11.56,.38,.26,bronze,.21,yaw,.3);
          for(let j=-3;j<=3;j++){
            const u=j*1.31,v=s*1.98,dx=u*Math.cos(yaw)+v*Math.sin(yaw),dz=-u*Math.sin(yaw)+v*Math.cos(yaw);
            a.box(x+dx,y+.31*u,z+dz,.94,.64,.22,0x3e2d2f,.21,yaw,.3)
              .box(x+dx,y+.31*u+.96,z+dz,.12,.94,.18,gold,.21,yaw,.3);
          }
        }
        for(let n=0;n<4;n++){
          const dx=1.92-n*1.28;
          a.box(x+dx*Math.cos(yaw),y+3.31,z-dx*Math.sin(yaw),.08,3.78,.39,gold,.39,yaw,.3);
        }
      }
    }
    // Scatter more light through the outer spray to meet the foggy sea.
    const geometry=streaks(a.build());
    if(index>=4&&index<=7){
      const colors=geometry.getAttribute('color');
      const seaMist=new Color(0x498ba4),tint=new Color();
      for(let i=0;i<colors.count;i++){
        tint.fromBufferAttribute(colors,i).lerp(seaMist,.024*(index-3)**2);
        colors.setXYZ(i,tint.r,tint.g,tint.b);
      }
    }
    const mesh=new Mesh(geometry,index<8?eye:mat);
    group.add(mesh);
    return {mesh,speed:whirlpoolCurrent(r,0,0).dz/-r};
  });
  // Short rooster tails of spray at the bend of each breaking wave.
  const mist=new GeoAcc();
  for(let n=0;n<88;n++){
    const t=n*2.399,r=19+65*(.5+.5*Math.sin(n*17.34));
    for(let j=0;j<5;j++){
      const u=t+j*.009,d=r-j*.18,H=profile(r)+.96+j*.58+.82*Math.sin(t);
      mist.prim(UNIT.ico,d*Math.cos(u),H,d*Math.sin(u),1.31-.16*j,.86-.12*j,.87-.12*j,j%2?0x93dbe0:0xd9f7fa,.12,-u+pi/2,.41);
    }
  }
  const spindrift=new Mesh(mist.build(),new MeshBasicNodeMaterial({vertexColors:true,fog:false,transparent:true,opacity:.65,depthWrite:false}));
  group.add(spindrift);
  const shadow=new GeoAcc().prim(UNIT.ico,0,-3,125,49,2.3,12,0x10233a)
    .prim(UNIT.ico,-24,-3,125,9,2,21,0x10233a);
  for(const side of sides){
    for(let i=0;i<12;i++){
      const X=13-i*2.1,R=1.38+.81*Math.cos(i*.45);
      shadow.prim(UNIT.ico,X,-2.83,125+side*(4.4-.11*i),3.21,R*1.26,R,0x172c3b,0,i,.13);
      if(i<6)shadow.prim(UNIT.cone,X,-1.88,125+side*1.13,R,2.72-.14*i,1.31,0x123044,.11,0,.53);
    }
    shadow.prim(UNIT.ico,15,-1.81,125+side*3.14,1.91,.39,.88,0x39a8a9,.11,-side*.31);
  }
  const silhouette=new Mesh(shadow.build(),mat);
  group.add(silhouette);
  return (seconds:number)=>{
    for(const {mesh,speed} of bands)mesh.rotation.y=seconds*speed;
    spindrift.rotation.y=seconds*.081;
    spindrift.position.y=.73*Math.sin(seconds*1.61);
    silhouette.rotation.y=seconds*.043;
    silhouette.position.y=3.08*Math.max(0,Math.cos(seconds*.21));
  };
}

