import { Mesh,Color,type Group, LatheGeometry, TorusGeometry, Vector2, Vector3, CatmullRomCurve3, TubeGeometry } from 'three/webgpu';
import type { Match } from '../../sim/Match';
import type { MapDef } from '../MapDef';
import type { buildSunspire } from '../Sunspire';
import { MAT_METAL } from '../Colliders';
import { worldMat } from '../../render/Look';
import { GeoAcc, UNIT } from '../Geo';
import { encodeSculpt, SCULPT_N } from '../Layout';
import { smoothstep } from '../../core/math';

export function longnight(base:MapDef):MapDef {
  const ridges=new Float32Array(SCULPT_N**2);
  for(let j=0;j<SCULPT_N;j++)for(let i=0;i<SCULPT_N;i++){
    const x=350*(i/(SCULPT_N-1)-.5),z=350*(j/(SCULPT_N-1)-.5);
    const d=Math.abs(z)-11*Math.sin(.106*x);
    ridges[j*SCULPT_N+i]=smoothstep(68,116,d)*smoothstep(169,123,d)*
      (32+12*Math.sin(x*.21)+9*Math.sin(x*.087+z*.18)+6*Math.cos(z*.31));
  }
  return {...base,id:'longnight',name:'Long Night Station',size:350,season:'Winter',
    description:'Bring fuel from either wing to the central furnace. If the power fails, find the wood stove in the red carriage on the south track.',
    modes:['survival','tdm','sandbox'],vehicles:[],
    hq:[{x:-135,z:0},{x:135,z:0}],
    terrain:{seed:9931,base:6,amp:0,detail:0,freq:.01,border:130,siteMin:6,siteMax:6,sculpt:encodeSculpt(ridges)},
    weather:{allowed:['clear','fog','rain','overcast'],default:'rain',time:'night',precip:'snow'},
    lighting:{sun:0xd8edff,sky:0xb2dafc,exposure:1.16,fog:.83,snow:.92},
    objectives:[{id:'A',name:'Residential Wing',x:-38,z:0,site:'blocks',r:12},
      {id:'B',name:'Central Heating',x:0,z:0,site:'plant',r:13},
      {id:'C',name:'Research Labs',x:38,z:0,site:'blocks',r:12}],koth:1,
    roads:[[[-135,0],[-38,0],[0,0],[38,0],[135,0]],[[-110,0],[-80,21],[80,21],[110,0]],
      [[-110,0],[-80,-22],[80,-22],[110,0]],...[-38,0,38].map(x=>[[x,-22],[x,33]])],
    trenches:[],fields:[],groves:[{x:0,z:0,r:107,clear:true}],
    props:[{k:'crates',x:-60,z:-12,s:4},{k:'crates',x:54,z:14,s:5},
      {k:'aidpost',x:-37,z:-33},{k:'depotcrate',x:33,z:16}],
    vegetation:{...base.vegetation,forest:.72,lone:.002,bushes:0,rocks:0}};
}

// Keep fuel per match. A restart must not inherit the previous crew's outage.
interface Boiler { fuel:number; carrying:boolean; warmth:number; }
const boilers=new WeakMap<Match,Boiler>();
export function tickStation(m:Match,dt:number){
  let b=boilers.get(m);
  if(!b){ b={fuel:75,carrying:false,warmth:100}; boilers.set(m,b); }
  const call=(line:string)=>m.radio(m.opts.playerTeam,null,[line],{},true);
  const before=b.fuel;
  b.fuel=Math.max(0,b.fuel-dt*(1+.06*(m.survival?.wave??0)));
  if(before>0 && !b.fuel)call('Power down. Bring fuel from either wing. The red carriage on the south track has a stove.');
  const p=m.player;
  if(!p||p.state!=='alive')return;
  const {x,z}=p.pos;
  if(!b.carrying && p.pos.y<9 && Math.hypot(Math.abs(x)-38,z+5)<3.8){
    b.carrying=true;
    call('Fuel collected. Return to the striped boiler at the north wall of Central Heating.');
  }
  if(b.carrying && p.pos.y<9 && Math.hypot(x,z+6)<4 && b.fuel<60){
    b.carrying=false;
    b.fuel=100;
    call('Power restored. Heating is back online.');
  }
  const inside=(Math.abs(z)<10 && (Math.abs(x)<10 || Math.abs(Math.abs(x)-38)<10) && p.pos.y<14.9)||
    (Math.abs(z)<2&&Math.abs(x)<28&&p.pos.y>9&&p.pos.y<13.8);
  // The car's wood stove buys time during an outage. Only the furnace can
  // restore full warmth or restart the lights.
  const cabin=Math.abs(z-38)<1.76&&Math.abs(x-4)<5.98&&p.pos.y<9.75;
  const loss=1+Math.min(2,m.time/180);
  b.warmth=cabin ? Math.min(Math.max(b.warmth,55),b.warmth+dt*3)
    : Math.max(0,Math.min(100,b.warmth+dt*(inside?(b.fuel?7:-.3): -loss)));
  if(!b.warmth && p.hp>1)p.hp=Math.max(1,p.hp-dt*3);
}
export function stationStatus(m:Match){
  const b=boilers.get(m);
  if(!b)return '';
  const task=b.carrying?'Fuel loaded · north boiler':b.fuel<35?'Fuel · either wing, north wall':'';
  return `Warmth ${Math.ceil(b.warmth)}% · ${b.fuel?'Heat '+Math.ceil(b.fuel)+'%':'POWER OUT'} · ${task?task+' · ':''}`;
}

const dark=0x23364c, blue=0x425875, rust=0x934034, ice=0xcddfed, rail=0x7186a0;
const warm=new Color(1.93,.97,.32), alarm=new Color(3,.08,.04), sides=[-1,1];
export function buildLongNight(...[{acc,h,smoke},col,nav,_dyn,group]:[...Parameters<typeof buildSunspire>,Group]){
  const hands:{mesh:Mesh;hour:boolean}[]=[];
  const windows=new GeoAcc();
  const needleShape=new GeoAcc();
  const indicators=new GeoAcc();
  const y=h(0,0);
  function solid(x:number,z:number,w:number,d:number,top:number,c:number,low=-.35){
    acc(x,z).box(x,y+(top+low)/2,z,w,top-low,d,c);
    col.addBox(x,z,w/2,d/2,0,y+low,y+top,MAT_METAL);
    if(low<=0)nav.blockRect(x,z,w/2,d/2,0);
  }
  function valve(a:GeoAcc,x:number,v:number,z:number,k:number){
    for(let i=0;i<12;i++){
      const t=Math.PI*i/6;
      a.box(x+k*Math.cos(t),v+k*Math.sin(t),z,k*.16,k*.58,.14,0xdaa040,0,0,t);
      if(i%3===0)a.box(x+k*.5*Math.cos(t),v+k*.5*Math.sin(t),z,k,.11,.13,rail,0,0,t);
    }
    a.prim(UNIT.cyl6,x,v,z,.39,.36,.39,dark,Math.PI*.5);
  }
  function parcel(x:number,z:number,size:number){
    const a=acc(x,z);
    solid(x,z,size,size,size,0x84583b);
    for(const t of sides){
      a.box(x+t*size*.36,y+.5*size,z,.15,size*1.03,size+.12,dark);
      a.box(x,y+size*.83,z+t*.51*size,size+.09,.13,.12,rail);
    }
    a.box(x,y+size,z,size+.13,.16,size+.16,ice);
  }
  for(const x of [-38,0,38]){
    const a=acc(x,0),high=x===0?12:9;
    // Four open ground entrances. Upper landing faces the inter-building span.
    for(const s of sides){
      for(const t of sides){
        solid(x+s*10,t*6.5,.56,7,high,blue);
        solid(x+s*6.5,t*10,7,.56,high,x?blue:rust);
        const px=x+s*10.48;
        a.prim(UNIT.cyl,px,y+high/2,t*4,.64,high,.64,rust);
        for(let j=0;j<5;j++)a.prim(UNIT.cyl,px,y+1+j*1.72,t*4,.84,.21,.84,rail);
        for(const v of [2,6.3]){
          windows.box(px-s*.17,y+v,t*7,.16,1.66,3.16,warm);
          a.box(px,y+v,t*7,.21,.14,3.38,dark);
          for(let k=-1;k<=1;k++)a.box(px,y+v,t*7+k,.21,1.79,.13,dark);
          a.box(px,y+v+.98,t*7,.81,.33,4.31,rail);
        }
        a.box(px,y+high-.45,t*6,.72,.46,8.6,dark);
      }
      solid(x,10*s,6,.56,high,rust,3.3);
      solid(x+s*10,0,.56,6,high,blue,x*s>0?3.3:7.8);
      for(let j=-2;j<=2;j++){
        const px=x+j*3.8;
        if(j===0)continue;
        a.box(px,y+high/2,s*10,.55,high,.92,dark);
        for(const level of [1.8,6.2]){
          const width=Math.abs(j)===1?1.2:2.74;
          windows.box(px,y+level,s*10,width,1.52,.64,warm);
          a.box(px,y+level,s*10,width,.14,.74,dark);
          for(let k=-1;k<=1;k++)a.box(px+k*width*.41,y+level,s*10,.12,1.61,.77,dark);
          for(const t of sides)a.box(px,y+level+t*.83,s*10,width+.27,.17,.91,rail);
        }
      }
      for(const j of [-1,1]){
        const u=x+j*9.72;
        a.box(u,y+high*.5,s*10,.82,high,1.18,dark);
        a.prim(UNIT.cyl,u,y+high*.5,s*10.64,.57,high,.57,rust);
        for(let k=1;k<high;k+=2)a.prim(UNIT.cyl,u,y+k,s*10.64,.75,.21,.75,rail);
      }
      for(let j=0;j<=16;j++){
        const u=x-10+j*1.25;
        a.box(u,y+high+.88,s*10,.08,1.57,.11,rail);
        a.prim(UNIT.cone,u,y+high-.46,s*10.61,.21,.61+Math.sin(u)*.52,.28,ice,Math.PI);
      }
      for(const t of [.9,1.64])a.box(x,y+high+t,s*10,20,.11,.12,rail);
      a.box(x,y+3.39,s*11.28,6.5,.4,2.71,dark);
      a.box(x,y+3.65,s*11.28,6.7,.15,2.85,ice);
      for(const t of sides)a.box(x+2.87*t,y+2.51,s*11,.27,2.48,.29,rail,.86*s);
      a.box(x,y+4,10*s,21,.45,1.7,dark);
      a.box(x,y+4.31,10*s,21,.19,1.71,ice);
      a.box(x,y+3.1,10*s,2,.24,1.05,warm);
      a.box(x+s*9.7,y+high+1,9.8,.18,2,.18,dark);
      indicators.box(x+s*9.7,y+high+2,9.8,.33,.41,.33,alarm);
      if(!x || x*s<0){
        const u=x+s*7;
        solid(u,0,6,4,4,dark,3.7);
        for(let j=0;j<16;j++){
          const z=9.75-j*.5,top=(j+1)*.25;
          solid(u,z,3.4,.5,top,rail,0);
          a.box(u,y+top,z+.19,3.4,.034,.1,0xffbe58);
        }
      }
    }
    solid(x,0,21,21,high+.28,dark,high-.21);
    a.box(x,y+high+.42,0,21.24,.25,21.24,ice);
    // Locker and central firebox are visible on the north wall from the doorway.
    const pz=x?-5:-6;
    solid(x,pz,x?3:5,1.6,2.6,rust);
    for(let j=-1;j<=1;j++){
      a.box(x+j,y+1.4,pz+.85,.78,1.96,.15,x?0xc64731:dark);
      for(let k=0;k<4;k++)a.box(x+j,y+1.15+k*.24,pz+.955,.62,.09,.08,x?ice:warm);
    }
    if(x){
      // Both shifts kept separate migration ledgers. A stopped train is still
      // on the platform beneath the station clocks.
      a.prim(UNIT.cyl16,x,y+6.55,10.5,3.3,.4,3.3,dark,Math.PI/2)
        .prim(UNIT.cyl16,x,y+6.55,10.73,2.97,.12,2.97,warm,Math.PI/2);
      for(let j=0;j<12;j++){
        const angle=Math.PI*j/6;
        a.box(x+Math.sin(angle)*1.27,y+6.55+Math.cos(angle)*1.27,10.81,.085,.26,.065,dark,0,0,-angle);
      }
      // Spring-driven station clocks keep time even with the grid down.
      for(const hour of [true,false]){
        const size=hour?.84:1.15;
        const hand=new GeoAcc().box(0,size/2,0,hour?.16:.1,size,.08,dark);
        hand.prim(UNIT.cyl,0,0,0,.25,.12,.25,rust,Math.PI/2);
        const mesh=new Mesh(hand.build(),worldMat);
        mesh.name=hour?'Station hour hand':'Station minute hand';
        mesh.position.set(x,y+6.55,hour?10.88:10.99);
        group.add(mesh);
        hands.push({mesh,hour});
      }
      for(const side of sides){
        const u=x+side*6;
        solid(u,-9,4,1,2.55,blue);
        for(let j=0;j<3;j++){
          a.box(u,y+.74+j*.73,-8.91,4,.12,1.2,rail);
          for(let i=-6;i<=6;i++)a.box(u+i*.26,y+.42+j*.73,-8.63,.225,.52,.63,
            [rust,ice,rail,dark][(i+j+6)%4]);
        }
      }
      for(let j=0;j<3;j++){
        const z=-6+j*6,u=x+Math.sign(x)*6;
        solid(u,z,3.7,1.6,1,dark);
        a.box(u,y+1.1,z,3.62,.21,1.5,ice);
        if(x<0)a.box(u+.8,y+1.27,z,1.8,.2,1.45,rust);
        else for(let k=0;k<5;k++)a.prim(UNIT.cyl6,u-1+k*.5,y+1.57,z,.36,.8,.36,k%2?rail:warm);
      }
    }else{
      for(const s of sides){
        a.box(0,y+8,s*10.67,4.23,7.84,.22,0x962338);
        for(let j=0;j<6;j++){
          const t=j*Math.PI/3;
          a.box(.89*Math.cos(t),y+8.14+.89*Math.sin(t),s*10.83,1.88,.17,.14,ice,0,0,t);
        }
        solid(s*4,-6,1.8,2,5.5,dark);
        a.prim(UNIT.cyl,s*4,y+5.47,-6,2.47,10.72,2.47,rail);
        for(let j=0;j<6;j++)a.prim(UNIT.cyl,s*4,y+1+j*1.74,-6,2.69,.32,2.69,dark);
        a.prim(UNIT.cyl,s*2,y+5,-6,1.32,4.3,1.32,rust,0,0,Math.PI/2);
        a.prim(UNIT.cyl,s*1.68,y+3.86,-6,.82,2.4,.82,rust);
        valve(a,s*4,y+1.84,-4.59,.83);
        for(let j=0;j<4;j++)a.box(s*(1.32+.33*j),y+2.37,-5.14,.12,.46,.17,ice,0,0,-.42);
        for(let j=0;j<8;j++)a.box(s*5.3,y+.67+j*.45,5.68,.13,.12,7.28,dark);
      }
      a.prim(UNIT.cyl,0,y+3.73,-6,.84,2.27,.84,rail);
      a.prim(UNIT.cyl,0,y+3.62,-5.39,1.42,.64,1.42,dark,Math.PI/2);
      a.prim(UNIT.cyl,0,y+3.62,-5.04,1.21,.14,1.21,ice,Math.PI/2);
      needleShape.box(0,.21,0,.073,.51,.13,0xcd2514);
      needleShape.prim(UNIT.cyl16,0,0,0,.17,.18,.17,dark,Math.PI/2);
      for(let j=-5;j<=5;j++){
        const t=j*.41888;
        a.box(.49*Math.sin(t),y+3.62+.49*Math.cos(t),-4.94,.046,.14,.08,j<-2?rust:dark,0,0,-t);
      }
      for(let i=0;i<14;i++){
        const t=i*Math.PI/7;
        a.box(Math.sin(t)*8,y+15,Math.cos(t)*8,3.48,6,.44,rust,0,t);
        windows.box(Math.sin(t)*8.25,y+16,Math.cos(t)*8.25,3.32,1.36,.23,warm,0,t);
        a.box(Math.sin(t)*8.44,y+16,Math.cos(t)*8.44,.19,1.72,.27,dark,0,t);
        a.box(Math.sin(t)*8.41,y+16,Math.cos(t)*8.41,3.63,.16,.26,dark,0,t);
        a.box(Math.sin(t)*8.49,y+14,Math.cos(t)*8.49,.18,3.94,.87,rail,0,t);
      }
      a.prim(UNIT.cyl16,0,y+18,0,18,.75,18,ice);
      for(const s of sides){
        a.prim(UNIT.cyl,s*4,y+23,-2,2,11,2,dark);
        for(let i=0;i<4;i++)a.prim(UNIT.cyl,s*4,y+20+i*2,-2,2.24,.68,2.24,rust);
        indicators.prim(UNIT.cyl,s*4,y+28.89,-2,.91,.54,.91,alarm);
        smoke(s*4,y+29,-2,'chimney');
      }
    }
  }
  for(const s of sides){
    const x=s*19,a=acc(x,0);
    for(const t of sides){
      const px=x+t*6.5;
      solid(px,1.78,.49,.49,3.74,rail);
      a.box(px,y+3.21,1.8,1.73,.31,.61,dark);
      a.prim(UNIT.cyl,px,y+5,2.29,.36,10,.36,rust);
      a.box(px,y+9.67,2.3,.56,.17,.56,rail);
      indicators.prim(UNIT.ico,px,y+10.04,2.3,.36,.46,.36,alarm);
    }
    a.prim(UNIT.cyl,x,y+8.59,1.74,.63,18,.63,rust,0,0,Math.PI/2);
    for(let j=-6;j<=6;j++)a.prim(UNIT.cyl,x+j*1.42,y+8.59,1.74,.76,.11,.76,rail,0,0,Math.PI/2);
    solid(x,0,18,4,4,dark,3.7);
    solid(x,0,18,4.6,8.14,ice,7.8);
    for(const t of sides){
      solid(x,t*2,18,.26,7.8,blue,4);
      for(let j=-2;j<=2;j++){
        const u=x+j*3.6;
        windows.box(u,y+6,t*2,3.22,1.52,.32,warm);
        a.box(u,y+6,t*2,3.38,.11,.4,dark);
        for(const r of sides)a.box(u,y+6,t*2,3.72,.17,.48,dark,0,0,r*.51);
      }
    }
  }
  const tower=acc(38,0);
  const needle=new Mesh(needleShape.build(),worldMat);
  needle.position.set(0,y+3.62,-4.86);
  needle.name='Station fuel dial';
  group.add(needle);
  // An insulated loop rises over each entrance. Curved joints connect
  // the supply line to the boiler ring above the passenger doors.
  for(const sign of sides){
    const path=new CatmullRomCurve3([[24,8.5,2],[22,8.5,2.2],[18,8.5,2.4],
      [16,8.5,4.6],[16,8.5,9],[15,8.5,11],[12,8.5,11.4],
      [9,8.5,11.4],[8,9.8,11.4],[8,12,11.3],[7,13.5,9],[5,13.5,6]]
      .map(([x,v,z])=>new Vector3(sign*x,v,z)));
    const tube=new TubeGeometry(path,72,.49,16,false).toNonIndexed();
    acc(0,0).prim(tube,0,y,0,1,1,1,0xa44431,0,0,0,0);
    for(const u of [10,13]){
      acc(0,0).prim(UNIT.cyl16,u*sign,y+8.5,11.4,1.29,.28,1.29,rail,0,0,Math.PI/2);
      for(let j=0;j<8;j++){
        const t=j*Math.PI/4;
        acc(0,0).prim(UNIT.cyl6,u*sign,y+8.5+.54*Math.cos(t),11.4+.54*Math.sin(t),.11,.41,.11,dark,0,0,Math.PI/2);
      }
    }
  }
  for(let j=0;j<18;j++){
    const x=-48+j*4.78,z=32+Math.sin(j*3.1);
    const p=acc(x,z);
    for(let k=0;k<6;k++){
      const u=x+2.2*Math.cos(j*4+k),w=z+.87*Math.sin(k*3+j);
      p.prim(UNIT.ico1,u,y-.14,w,2.85,1.21+.49*Math.sin(j+k),1.53,ice,.03,k*.24);
    }
  }
  for(const s of sides)for(const t of sides){
    tower.box(38+s*3,y+18,t*3,.53,18,.53,dark);
    for(let j=0;j<3;j++)tower.box(38,y+12+j*6,t*3,8.48,.31,.36,rail,0,0,s*.785);
  }
  for(const [v,w,c] of [[27,11,dark],[28,10,warm],[29,11,ice]] as const)
    tower.prim(UNIT.cyl,38,y+v,0,w,1,w,c);
  tower.prim(UNIT.ico1,38,y+32,0,6.7,6.7,6.7,ice);
  tower.box(41,y+33,2,.18,9,.18,rail).box(41,y+37.6,2,.44,.52,.44,alarm);

  // Parallel platform and narrow gauge railway. Keep the southern flank open.
  for(const s of sides)acc(0,38).box(0,y+.09,38+s,172,.2,.17,rail);
  for(let j=-85;j<=85;j++)acc(j,38).box(j,y+.03,38,.24,.12,3,dark);
  for(let j=0;j<4;j++){
    const x=j*13-9,a=acc(x,38);
    if(j===1){
      solid(x,38,12.4,3.7,.27,dark);
      solid(x,38,12.4,3.7,4,rust,3.71);
      for(const t of sides){
        solid(x+t*6.02,38,.31,3.68,3.8,rust);
        solid(x,38+t*1.75,12.4,.23,3.85,rust,2.65);
        for(const r of sides)solid(x+r*3.68,38+t*1.75,4.86,.24,3.79,rust);
        solid(x+3.55,38+t*1.28,3.57,.63,.81,0x80432c);
        a.box(x+3.55,y+1.18,38+t*1.53,3.57,.84,.17,0x80432c);
        a.box(x,y+2.39,38+t*1.88,2.71,.13,.47,warm);
        for(const r of sides)a.box(x+1.26*r,y+1.44,38+t*1.87,.12,2.5,.21,ice);
      }
      solid(x-4.32,38,1.35,1.24,1.77,dark);
      a.box(x-3.6,y+1.19,38,.16,.71,.81,warm);
      for(let i=-3;i<=3;i++){
        a.box(x-3.49,y+1.19,38+i*.13,.11,.79,.042,dark);
        a.box(x-4.29,y+1.88,38+i*.18,1.52,.21,.14,rail);
      }
      for(let k=0;k<24;k++)a.box(x-5.75+k*.5,y+.29,38,.485,.06,3.5,k%3?0x723929:0x815333);
      for(let i=0;i<6;i++){
        const u=x-5+i*2;
        a.box(u,y+3.57,38,.17,.29,3.48,dark);
        for(const t of sides){
          a.box(u,y+1.94,38+t*1.58,.18,3.25,.13,dark);
          if(Math.abs(u-x)>1){
            a.box(u,y+2.47,38+t*1.62,1.72,1.18,.09,blue);
            a.box(u,y+2.47,38+t*1.55,1.57,.11,.12,rail);
            a.box(u,y+2.47,38+t*1.55,.11,1.23,.12,rail);
          }
          a.box(x,y+3.36,38+t*1.37,11.9,.16,.16,rail);
        }
      }
      for(const t of sides){
        a.box(x-4.27,y+.55,38+1.17*t,2.27,.65,.67,0x834625);
        for(let i=0;i<4;i++)a.prim(UNIT.cyl6,x-4.26,y+.9+(i%2)*.21,38+t*(1.01+.13*i),.27,1.94,.27,0xc18b52,0,0,Math.PI/2);
        for(const v of [1.39,2.03,3.53])for(const r of sides)
          a.box(x+r*3.69,y+v,38+t*1.93,4.81,.12,.18,v===2.03?ice:dark);
      }
      for(const v of [2.1,3.21,4.59])a.prim(UNIT.cyl16,x-4.32,y+v,38,.56,.12,.56,rail);
      valve(a,x-4.31,y+1.16,38.68,.36);
      a.prim(UNIT.cyl,x-4.32,y+3.37,38,.42,3.61,.42,dark);
      smoke(x-4.32,y+5.2,38,'chimney');
    }else solid(x,38,12.4,3.7,4,j?blue:rust);
    a.box(x,y+4.1,38,12.6,.25,3.85,ice);
    for(const t of sides){
      for(let i=-2;i<=2;i++){
          if(j===1&&i===0)continue;
        a.box(x+i*2.2,y+2.85,38+t*1.86,1.75,1.18,.12,dark);
        a.box(x+i*2.2,y+2.85,38+t*1.94,1.42,.91,.13,j>1?0x244357:warm);
        a.box(x+i*2.2,y+2.85,38+t*2.02,.11,1,.13,rail);
      }
      if(j!==1)a.box(x,y+1.68,38+t*1.9,12.38,.17,.14,ice);
      for(const k of [-4.7,-3,3,4.7]){
        a.prim(UNIT.cyl,x+k,y+.62,38+t*1.94,1.36,.42,1.36,dark,Math.PI/2);
        a.prim(UNIT.cyl,x+k,y+.62,38+t*2.18,.74,.17,.74,rail,Math.PI/2);
        a.prim(UNIT.cyl16,x+k,y+.62,38+t*2.28,.32,.27,.32,dark,Math.PI/2);
        for(let i=0;i<8;i++){
          const q=Math.PI*i/4;
          a.box(x+k+.26*Math.cos(q),y+.62+.26*Math.sin(q),38+t*2.31,.46,.07,.09,rail,0,0,q);
        }
      }
      if(j===0){
        a.box(x-6.31,y+.32,38,.88,.43,4.03,dark);
        a.prim(UNIT.cyl16,x-6.52,y+.64,38+t*.54,.53,.57,.53,rail,0,0,Math.PI/2);
        for(let k=-2;k<=2;k++)a.box(x-6.29,y+1.22,38+t*(.47+k*.17),.15,.11,.08,dark);
        a.box(x-6.25,y+2.98,38+t*.82,.23,1.26,1.36,dark);
        a.box(x-6.41,y+2.98,38+t*.82,.12,.98,1.01,warm);
        a.box(x-6.47,y+1.65,38+t*.82,.21,.26,2.04,ice,t*.49);
        a.prim(UNIT.cyl,x-6.51,y+.84,38+t*1.19,.44,.54,.44,alarm,0,0,Math.PI/2);
      }
      if(j!==1)a.box(x,y+.59,38+t*1.86,12.45,1.18,.18,dark);
    }
  }
  solid(10,45,62,8,.26,rail);
  solid(10,45,65,10,6.1,ice,5.72);
  for(let j=-3;j<=3;j++){
    const x=10+j*10;
    const p=acc(x,46);
    for(const t of sides){
      p.box(x+t*1.59,y+4.69,46,4,.26,.39,rail,0,0,.55*t);
      p.box(x,y+5.51,45+4.87*t,10,.61,.27,rust);
      p.box(x,y+5.89,45+4.88*t,10,.19,.31,ice);
      for(let i=0;i<9;i++){
        const u=x-4.5+i*1.1;
        p.prim(UNIT.cone4,u,y+5.08,45+4.94*t,.21,.51+.38*Math.cos(i),.25,ice,Math.PI);
      }
    }
    solid(x,46,.53,.53,5.74,dark);
    acc(x,46).box(x,y+5.61,43,4,.22,.43,warm);
  }
  for(let j=-4;j<=4;j++){
    const x=j*9+2,a=acc(x,29);
    solid(x,29,.23,.23,2.25,dark);
    a.box(x,y+2.54,29,.41,.62,.41,warm).box(x,y+2.91,29,.58,.14,.58,rail);
    for(let k=0;k<6;k++)a.box(x+.75+k*1.5,y+1.1-.45*Math.sin((k+.5)*Math.PI/6),29,1.55,.08,.08,dark,0,0,-.16*Math.cos((k+.5)*Math.PI/6));
  }
  for(const [x,z,k] of [[-33,16,1.8],[-31,16,1.4],[-30,18,1.2],[-22,26,1.38],[-25,26,1.11],[-24,24,1.54],[36,31,1.68]])parcel(x,z,k);
  for(let j=-15;j<=15;j++){
    const x=j*4,z=25.4+Math.cos(j*3);
    acc(x,z).prim(UNIT.ico,x,y-.29,z,5.66,1.44+Math.sin(j*.7)*.57,2.8,ice);
  }
  // Overlapping drift crests and wheel ruts lead from the road to the
  // locomotive. Keep the entire crossing at the existing snow surface.
  for(let j=0;j<94;j++){
    const x=-68+j*.88,z=27+6*smoothstep(-55,-25,x),a=acc(x,z);
    for(const t of sides){
      const w=z+t*1.04;
      a.box(x,y+.036,w,.94,.028,.36,0x819ab9,0,-.16*Math.sin(Math.PI*smoothstep(-55,-25,x)));
      for(const r of sides)a.box(x,y+.081,w+.06*r,.19,.048,.29,0xa4b8ce,0,t*r*.63);
    }
    if(j%3===0)a.prim(UNIT.ico1,x,y-.34,z-2.86,4.7,1.16+.37*Math.cos(j),1.62,0xe8f1fa,.11,j*.08);
  }
  const lit=new Mesh(windows.build(),worldMat);
  const beacons=new Mesh(indicators.build(),worldMat);
  const radar=new GeoAcc();
  radar.prim(UNIT.cyl,0,2,0,.46,8,.46,dark);
  const contour=Array.from({length:17},(_,i)=>new Vector2(i*.31,(i*.31)**2*.094));
  const shell=new LatheGeometry([...contour.map(p=>new Vector2(p.x,p.y-.18)),...contour.reverse()],40).toNonIndexed();
  radar.prim(shell,0,6,0,1,1,1,ice,Math.PI/2);
  radar.prim(new TorusGeometry(4.96,.16,8,40).toNonIndexed(),0,6,2.24,1,1,1,rail);
  for(let j=0;j<4;j++){
    const angle=j*Math.PI/2;
    radar.box(Math.cos(angle)*2.45,6+Math.sin(angle)*2.45,2.78,5.12,.13,.14,dark,0,.19,angle);
  }
  radar.box(0,6,1.6,.24,.24,3.2,dark).prim(UNIT.ico,0,6,3.2,.62,.62,.62,alarm);
  const dish=new Mesh(radar.build(),worldMat);
  lit.name='Station mains';
  dish.name='Station antenna';
  dish.position.set(38,y+34,0);
  group.add(lit,dish,beacons);
  const drift=new GeoAcc();
  for(let j=-4;j<=4;j++){
    const h=2.6+Math.cos(j*1.41)*.42;
    drift.prim(UNIT.ico1,j*.7,h*.37,.33,2.23,h*1.36,3,ice,.03*j,.4*j);
    drift.prim(UNIT.ico1,j*.74,h*.78,.52,2.14,h*.66,2.38,0xf2f9ff,.12*j);
    drift.prim(UNIT.ico,j*.6,.31,1.81,2.3,1.66,1.72,ice);
  }
  const bank=new Mesh(drift.build(),worldMat);
  bank.name='South entrance snowdrift';
  bank.position.set(0,y,10);
  bank.visible=false;
  group.add(bank);
  let block:ReturnType<typeof col.addBox>|undefined;
  let cells:number[]=[];
  return (seconds:number,m?:Match|null)=>{
    needle.rotation.z=(.5-(m?boilers.get(m)?.fuel??75:75)*.01)*4.1888;
    for(const {mesh,hour} of hands){
      mesh.rotation.z=-(hour?Math.PI*1.77:Math.PI*.5)-seconds*2*Math.PI/(hour?43200:3600);
    }
    lit.visible=!m||(boilers.get(m)?.fuel??1)>0;
    beacons.visible=(seconds%(lit.visible?2:.75))<.46;
    if(lit.visible)dish.rotation.y=seconds*.29;
    if(!lit.visible&&!block&&m){
      if(m.soldiers.some(s=>s.state==='alive'&&s.pos.y<y+4&&Math.abs(s.pos.x)<4&&Math.abs(s.pos.z-10.5)<3))return;
      block=col.addBox(0,10.5,3,1.38,0,y-.3,y+3.3);
      cells=nav.addDynamic(0,10.5,3,1.38,0);
      m.notice('South door snowed in. Enter Central Heating from the sides.');
    }else if(lit.visible&&block){
      col.remove(block);
      nav.removeDynamic(cells);
      block=undefined;
    }else return;
    bank.visible=!!block;
    _dyn.navDirty=true;
  };
}
