import { Color, LatheGeometry, TorusGeometry, Vector2 } from 'three/webgpu';
import { smoothstep } from '../../core/math';
import { encodeSculpt, SCULPT_N } from '../Layout';
import { MAT_WOOD } from '../Colliders';
import type { MapDef } from '../MapDef';
import type { buildSunspire } from '../Sunspire';
import { UNIT, type GeoAcc } from '../Geo';

const timber=0x874426, plank=0xaf7041, dark=0x472638, cloth=0x882744, brass=0xe9ac48;
const light=new Color(2,.94,.28),sides=[-1,1],pi=Math.PI;

/** The Shattered Isles share the same high-sided cargo sloops and survey craft. */
const envelope=new LatheGeometry(Array.from({length:31},(_,i)=>{
  const u=i/15-1;
  return new Vector2(.5*Math.sqrt(1-u*u),u*.5);
}),24).toNonIndexed();
const hoop=new TorusGeometry(.5,.012,6,32).toNonIndexed();
export function skySloop(a:GeoAcc,x:number,y:number,z:number,k:number,c:number){
  a.prim(envelope,x,y,z,6.8*k,15*k,6.8*k,c,0,0,pi/2);
  for(let j=0;j<8;j++){
    const t=j*pi/4;
    a.prim(hoop,x,y,z,15.08*k,6.86*k,3*k,0x754531,t);
  }
  for(const t of sides){
    a.prim(UNIT.cone,x+t*7.68*k,y,z,1.98*k,1.97*k,1.98*k,brass,0,0,-t*pi/2);
    a.prim(hoop,x,y,z+3.44*t*k,2.65*k,2.65*k,3*k,brass);
  }
  for(const s of sides){
    for(const i of [1,2,3]){
      const d=6.94*k*Math.sqrt(1-(i*.26)**2);
      a.prim(UNIT.cyl16,x+s*i*1.95*k,y,z,d,.26*k,d,i===2?0xffe9ba:brass,0,0,pi/2);
    }
    for(const t of sides){
      a.box(x+4*s*k,y-3.9*k,z+2*t*k,.12*k,4.9*k,.12*k,timber,t*.38);
      a.box(x+3*s*k,y-5.55*k,z+t*k,.19*k,1.2*k,.19*k,brass);
    }
    a.box(x,y-5.8*k,z+1.29*s*k,7*k,.42*k,.22*k,brass);
    a.box(x+4.1*s*k,y-6.4*k,z,1.7*k,.94*k,2.45*k,timber,0,0,s*.48);
  }
  for(const t of sides){
    for(let j=-4;j<=4;j++){
      const u=x+j*k*.79;
      a.box(u,y-6.4*k,z+t*1.28*k,.18*k,1.47*k,.12*k,dark);
      if(j%2===0)a.prim(UNIT.cyl6,u,y-6.45*k,z+t*1.43*k,.37*k,.14*k,.37*k,brass,pi/2);
      if(Math.abs(j)<3)a.box(x+j*.56*k,y-5.4*k,z+t*.91*k,.1*k,1.17*k,.11*k,timber);
    }
    for(const v of sides){
      a.box(x+1.3*v*k,y-5.41*k,z+t*.91*k,.15*k,1.83*k,.19*k,brass);
      a.box(x+2.63*v*k,y-3.72*k,z+t*2.06*k,.12*k,5.3*k,.12*k,timber,t*.37,0,-v*.47);
      a.box(x+.46*v*k,y,z+t*3.42*k,.13*k,3.41*k,.16*k,brass,0,0,v*.7);
    }
    a.box(x,y,z+3.42*t*k,3.3*k,.15*k,.12*k,brass);
    a.box(x,y,z+3.42*t*k,.14*k,4.26*k,.12*k,brass);
  }
  a.box(x,y-6.6*k,z,7*k,1.27*k,2.55*k,timber);
  a.box(x,y-7.28*k,z,5.7*k,.45*k,1.84*k,dark);
  a.box(x,y-5.49*k,z,2.52*k,1.14*k,1.73*k,light);
  a.prim(UNIT.prism,x,y-4.63*k,z,3.33*k,.8*k,2.33*k,dark);
}

export function loft(base:MapDef):MapDef {
  const g=new Float32Array(SCULPT_N**2);
  for(let j=0;j<SCULPT_N;j++)for(let i=0;i<SCULPT_N;i++){
    const x=220*(i/(SCULPT_N-1)-.5),z=220*(j/(SCULPT_N-1)-.5);
    const edge=Math.max(Math.abs(x)-93,z-13,-z-37);
    g[j*SCULPT_N+i]=-36*smoothstep(-1,13,edge);
  }
  return {...base,id:'loft',name:"Smugglers' Loft",biome:'Shattered Isles',size:220,
    description:'Trace the contraband trail from the dock to the hidden tavern. The hanging market has two stairways to the rooftop passage.',
    terrain:{seed:782,base:34,amp:0,freq:.01,detail:0,border:0,siteMin:34,siteMax:34,sculpt:encodeSculpt(g)},
    palette:{grassA:0x70545a,grassB:0x845957,rock:0x513a50,dirt:0x87563a,village:0x95563a},
    water:{color:0xe89bc1,opacity:.92},lighting:{sun:0xffc087,sky:0xe4bceb,fog:.82,exposure:1.03},
    weather:{allowed:['clear','overcast'],default:'clear',time:'sunset',precip:'rain'},
    hq:[{x:-76,z:0},{x:76,z:0}],modes:['tdm','sandbox'],vehicles:[],
    objectives:[{id:'A',name:'Suspended Market',x:0,z:-8,site:'radio',r:11}],koth:0,
    vegetation:{...base.vegetation,lone:0,forest:1.2,bushes:0,rocks:0,grass:0,hay:false},
    roads:[[[-76,0],[0,0],[76,0]],[[-58,0],[-39,-28],[39,-28],[58,0]]],
    fields:[],trenches:[],props:[{k:'crates',x:36,z:6,s:5},{k:'barrels',x:-36,z:5,s:4},
      {k:'crates',x:11,z:-25,s:5},{k:'barrels',x:-11,z:-26,s:3}]};
}

export const buildLoft:typeof buildSunspire=({acc},col,nav)=>{
  const a=acc(0,0),y=34;
  function block(x:number,z:number,w:number,d:number,v:number,c:number,bottom=-.31){
    acc(x,z).box(x,y+(v+bottom)/2,z,w,v-bottom,d,c);
    col.addBox(x,z,w/2,d/2,0,y+bottom,y+v,MAT_WOOD);
    if(bottom<=0&&v>.41)nav.blockRect(x,z,w/2,d/2,0);
  }
  function lamp(x:number,v:number,z:number){
    const p=acc(x,z);
    p.prim(UNIT.cyl6,x,v,z,.49,.81,.49,light);
    p.prim(UNIT.cone4,x,v+.56,z,.92,.39,.92,dark,0,pi/4);
    p.box(x,v-.46,z,.59,.16,.59,brass);
    for(const t of sides)for(const r of sides)p.box(x+t*.2,v,z+r*.2,.067,.87,.067,dark);
  }
  function gable(x:number,v:number,z:number,w:number,d:number){
    const p=acc(x,z),rise=w*.34;
    p.prim(UNIT.prism,x,v+rise/2,z,w,rise,d,dark);
    p.box(x,v+rise,z,.31,.31,d+.6,brass);
    for(const t of sides){
      p.box(x+w*.25*t,v+rise*.5+.11,z,w*.64,.23,d+.3,0x37334f,0,0,-t*.6);
      p.box(x+w*.25*t,v+rise*.5,z+d*.5+.19,w*.67,.34,.31,plank,0,0,-t*.6);
      p.box(x+w*.16*t,v+.69,z+d*.5+.08,w*.27,.94,.26,timber,0,0,t*.62);
      p.box(x+w*.49*t,v,z,.41,.46,d+.61,timber);
    }
    p.box(x,v+.84,z+d*.5+.27,1.22,1.46,.19,light);
    p.box(x,v+.84,z+d*.5+.39,.16,1.49,.15,dark);
    p.box(x,v+.84,z+d*.5+.39,1.41,.14,.15,dark);
  }
  // The stone roof, chains and spars hold an open tier above the quay.
  for(let i=-5;i<=5;i++)for(let j=-2;j<=1;j++){
    const x=i*17,z=j*17-9,p=acc(x,z);
    p.prim(UNIT.ico1,x,67,z,34,24+8*Math.sin(i+j),37,i%2?0x493549:0x574152);
    for(let l=0;l<7;l++){
      const u=x+7*Math.cos(l+i),w=z+6*Math.sin(3*j+l),k=1.35+.54*Math.cos(l*i+4*j);
      p.prim(UNIT.ico1,u,58,w,9*k,7*k,7*k,l%2?0x815567:0x614358,.24,i+l);
      p.prim(UNIT.cone,u,55,w,5*k,6*k,4*k,0x594456,pi,i*.56);
      if(j===1&&l===2){
        p.prim(UNIT.cyl,u,54,w,.14,12,.14,brass);
        lamp(u,48,w);
      }
    }
    if(j===1)for(let l=-3;l<=3;l++){
      const u=x+l*2.49,k=4+Math.sin(i+l);
      p.prim(UNIT.ico1,u,24,17,2*k,16,2*k,i%2?0x43334e:0x5d4362);
      p.prim(UNIT.cone,u,15,18,1.83*k,12+5*Math.cos(i+l),2*k,0x664257,pi,l);
    }
  }
  for(let i=-5;i<=5;i++)for(let j=-2;j<=2;j++){
    const x=i*10,z=j*10-12;
    for(let k=0;k<10;k++)a.box(x+k-4.5,y+.012,z,.981,.053,9.96,[timber,0x95532e,plank][k%3]);
  }
  for(const s of sides){
    const x=s*25,p=acc(x,-13);
    // Open tavern and warehouse with a public upper route above the counters.
    for(const t of sides){
      for(const k of sides){
        block(x+7*t,-13+k*4,.62,4,5,timber);
        block(x+5*t,-13+6*k,4,.66,5,timber);
        p.box(x+5*t,y+2.9,-13+6*k,2.6,1.6,.77,light);
        p.box(x+5*t,y+2.9,-13+6*k,.16,1.7,.85,dark);
      }
      block(x,-13+6*t,6,.66,5,dark,3.2);
      block(x+t*7,-13,.62,4,5,dark,3.2);
      block(x+t*4,-16,4,1.1,1.2,timber);
      for(let i=0;i<6;i++){
        p.prim(UNIT.cyl6,x+t*4+i*.48-1,y+1.46,-16,.37,.51,.37,i%2?brass:cloth);
      }
      for(let j=0;j<13;j++){
        const v=x+t*7;
        p.prim(UNIT.cyl6,v,y+5.5+j*1.47,-13,.29,1.78,.32,brass,0,0,j%2?.28:-.28);
      }
      p.box(x+t*3,y+2.75,-6.25,.52,.89,.52,light);
    }
    block(x,-13,16,14,5.3,plank,4.88);
    block(x,-17,10,5,10,timber,5.3);
    gable(x,y+10,-17,12,7);
    for(const t of sides){
      for(const v of [3.97,5.3,6,9.7])p.box(x+t*(v<6?3.6:2.6),y+v,v<6?-6.64:-14.36,v<6?7.2:5.2,.22,.32,dark);
      p.box(x+t*4.78,y+7.7,-14.36,.44,4.87,.5,plank);
      p.box(x+t*6.94,y+2.5,-6.71,.5,5,.64,plank);
      lamp(x+t*4.22,y+7.4,-13.74);
      p.box(x+t*4.27,y+7.65,-11,.41,5,.41,timber);
      p.box(x+t*4.27,y+6.15,-11,.56,.2,.56,brass);
      p.box(x+t*3.41,y+8.72,-11,2.51,.27,.27,plank,0,0,-t*.69);
      p.box(x+t*5.4,y+6.31,-6.35,4.5,.21,.26,timber);
      for(let j=0;j<7;j++)p.box(x+t*(3.34+j*.65),y+5.84,-6.35,.14,.99,.14,plank);
      for(let j=0;j<5;j++){
        const u=x+t*(3+j*.78);
        p.prim(UNIT.ico,u,y+6.65,-6.14,1.01,.94,.79,j%2?0x416b33:0x86ae43);
      }
    }
    gable(x,y+9.52,-11.64,10,5.9);
    p.box(x,y+9.17,-8.45,4.4,1.71,.31,plank);
    p.box(x,y+9.17,-8.22,4.04,1.43,.24,dark);
    p.prim(UNIT.cyl6,x,y+9.18,-8.06,.84,1.04,.84,brass,0,0,s*.32);
    for(const t of sides)p.box(x+t*1.52,y+9.17,-8,.41,.41,.18,brass,0,0,.785);
    for(const t of sides){
      const u=x+t*4;
      p.box(u,y+6.26,-6.08,2.44,.74,.68,plank);
      for(const v of [.12,.61])p.box(u,y+5.85+v,-5.7,2.61,.12,.17,dark);
      for(let j=0;j<12;j++){
        const k=u+Math.sin(j*12.1)*1.14;
        p.prim(UNIT.ico1,k,y+6.62-j*.057,-5.68,.57,.73,.66,j%3?0x5e8933:0x9ac44a);
        p.prim(UNIT.ico,k,y+6.84-j*.056,-5.47,.31,.32,.31,j%2?cloth:brass);
      }
      for(let j=0;j<9;j++){
        const v=1-j*.115;
        p.box(x+t*2.5*(1+v),y+9.72+1.7*(1-v),-11.64,.78,.16,6.14,j%2?0x564358:0x493855,0,0,-t*.6);
      }
      p.box(x+t*3.11,y+9.16,-8.75,.2,.83,.2,brass);
      lamp(x+t*3.11,y+8.34,-8.75);
      for(let j=0;j<7;j++)p.box(x+t*(2.3+j*.7),y+3.75,-6.63,.18,1.94,.27,dark);
    }
    for(let j=-6;j<=6;j++){
      const u=x+j*.83;
      if(Math.abs(j)<2)continue;
      p.prim(UNIT.cone4,u,y+8.45+.062*j*j,-8.6,1,.97,.2,j%2?cloth:brass,pi);
    }
    // Navigator's desk and the sea chart inside the upper landing.
    block(x,-13,3,1.12,6.32,timber,5.3);
    p.box(x,y+6.37,-13,2.31,.07,1,0xf5d3a7);
    for(let i=-2;i<=2;i++)p.prim(UNIT.cyl6,x+i*.42,y+6.419,-13+.23*Math.sin(i),.26,.028,.26,0x237975);
    for(let j=-2;j<=2;j++){
      p.box(x+j*1.76,y+8.04,-14.4,1.22,2.13,.27,light);
      p.box(x+j*1.76,y+8.04,-14.23,.13,2.17,.12,timber);
    }
    for(let j=0;j<20;j++){
      block(x,3.75-j*.5,3.4,.5,(j+1)*.265,plank,0);
      for(const t of sides){
        p.box(x+1.77*t,y+(j+1)*.265+.94,3.75-j*.5,.16,.14,.65,brass,.49);
        if(j%4===0)p.box(x+1.77*t,y+(j+1)*.265+.35,3.75-j*.5,.23,1.3,.24,timber);
      }
    }
    // The quay projects past the edge of the level deck. Bridge its gap
    // before the terrain drops, leaving a six metre entry for both teams.
    block(s*29,14.5,7,7,.08,timber,-.44);
    for(let j=0;j<13;j++)p.box(s*29,y+.12,11.5+j*.47,6.98,.13,.46,j%3?plank:timber);
    for(const t of sides){
      for(let j=0;j<4;j++)p.box(s*29+t*3.4,y+.64,11.5+j*2,.24,1.33,.27,dark);
      p.box(s*29+t*3.4,y+1.18,14.5,.17,.16,6.83,brass);
      lamp(s*29+t*3.4,y+1.83,11.5);
    }
    block(s*34,28,23,22,.02,timber,-1.4);
    for(let j=0;j<22;j++)p.box(s*34,y+.04,17.5+j,23,.08,.97,j%2?plank:timber);
    for(let j=0;j<6;j++){
      const u=s*(23.2+j*4.31);
      p.box(u,y+1,38.5,.52,2.3,.52,dark);
      for(const v of [.8,1.35])p.box(u,y+v,38.5,.61,.18,.61,brass);
      if(j<5&&j!==1&&j!==3)for(const v of [.86,1.52])p.box(u+s*2.15,y+v,38.5,4.33,.11,.11,plank);
      if(j%2===0)p.box(u,y+2.34,38.5,.46,.66,.46,light);
    }
    for(const u of [25.35,33.98,42.59])col.addBox(s*u,38.5,2.22,.22,0,y,y+1.5,MAT_WOOD);
    for(let j=0;j<4;j++){
      const u=s*(31+j*2.2),z=26+2*(j%2),v=y+1.8*(1+j%2);
      block(u,z,2,2,v-y,plank);
      for(const t of sides){
        p.box(u+t*.82,(v+y)/2,z,.24,v-y,2.1,dark);
        p.box(u,(v+y)/2,z+t*.82,2.1,v-y,.24,dark);
      }
      p.box(u,v,z,2.1,.17,2.14,timber);
    }
    for(let j=-1;j<=1;j++){
      const u=s*11,z=j*8-9;
      block(u,z,3,5,1.2,timber);
      for(const t of sides)p.box(u,y+2,z+2*t,.28,4,.28,dark);
      for(let k=-3;k<=3;k++){
        p.box(u,y+3.9,z+k*.8,4,.22,.81,k%2?cloth:brass,0,0,s*.18);
        for(let m=-1;m<=1;m++)p.prim(UNIT.ico,u+.77*m,y+1.4,z+k*.67,.8,.66,.62,k%2?0xaf4727:0x779a26);
      }
    }
    for(const t of sides){
      block(s*34+t*9,36,1,1,20,dark);
      p.box(s*34+t*9,y+19,25,1.2,1.2,24,timber);
      p.box(s*34+t*9,y+14,31,.67,14,.67,brass,-.785);
      p.box(s*34+t*9,y+13,18,.17,12,.17,dark);
      p.box(s*34+t*9,y+6.25,18,2.4,2,2.4,plank);
      for(const r of sides){
        const u=s*34+t*9;
        p.box(u+r*.85,y+6.25,18,.17,2.16,2.5,dark);
        p.box(u,y+6.25,18+r*.85,2.5,2.16,.17,dark);
        p.box(u,y+6.25+r*.72,18,2.49,.16,2.49,brass);
        p.box(u+r*.46,y+8.31,18,.13,2.48,.13,brass,0,0,r*.44);
        p.prim(UNIT.cyl16,u+r*.67,y+15,36,3,.33,3,dark,0,0,pi/2);
        for(let k=0;k<8;k++){
          const theta=pi*k/4;
          p.box(u+r*.87,y+15+.8*Math.sin(theta),36+.8*Math.cos(theta),.21,.24,1.45,brass,-theta);
        }
      }
    }
    // A suspended chart room above the eastern and western moorings.
    const u=s*44;
    block(u,18,9.5,11,10,timber,9.29);
    block(u,18,7.8,8,14.1,dark,10);
    gable(u,y+14.1,18,10.4,10.2);
    for(const t of sides){
      p.box(u+t*4,y+17.4,18,.32,16,.32,brass);
      for(let k=-2;k<=2;k++){
        p.box(u+t*3.91,y+12.2,18+k*1.39,.21,2.7,1.11,light);
        p.box(u+k*1.39,y+12.2,18+t*4.06,1.1,2.7,.22,light);
      }
      p.box(u+t*4,y+12.2,18,.29,.24,8.3,timber);
      p.box(u,y+12.2,18+t*4.18,8,.24,.31,timber);
      lamp(u+t*4,y+9.14,23.32);
    }
    for(let j=0;j<5;j++){
      const v=s*(24+j*4.8);
      p.box(v,y-3,38,.61,7,.63,timber);
      p.box(v,y-3.3,34.9,.42,.42,8.7,timber,.79);
      p.box(v,y-3,38.35,2.52,4.4,.19,j%2?cloth:0x32446e);
      for(const t of sides)p.box(v,y-3,38.53,.21,2.3,.13,brass,0,0,t*.72);
    }
    // Both ends of the berthed sloop are accessible. The open passage
    // between its lit cabin and rail carries a player across the stern.
    const hull=s*34,k=1.75;
    skySloop(p,hull,y+5.965*k,54,k,s===1?cloth:0x565589);
    block(hull,54,12.25,5.4,0,plank,-.27);
    col.addBox(hull,54,2.2,1.52,0,y,y+2.8,MAT_WOOD);
    for(const t of sides){
      const u=s*(34+t*4.31);
      block(u,45.1,3.75,13.6,.06,timber,-.35);
      for(let j=0;j<24;j++){
        const z=38.74+j*.54;
        p.box(u,y+.088,z,3.79,.098,.51,j%3?plank:timber);
        for(const r of sides){
          if(j%4===0)p.box(u+r*1.84,y+.64,z,.19,1.37,.21,dark);
          p.box(u+r*1.84,y+1.14+.09*Math.cos(j*pi/2),z,.14,.15,.59,brass,.19*Math.sin(j*pi/2));
        }
      }
      for(const r of sides)col.addBox(u+r*1.84,45,.1,6.4,0,y,y+1.19,MAT_WOOD);
      lamp(u,y+1.21,56.42);
    }
    p.box(hull,y+.38,56.9,12.4,1.18,.24,dark);
    col.addBox(hull,56.9,6.2,.12,0,y,y+1,MAT_WOOD);
    // Hammocks of lamps mark the front of the market, visible from both stairs.
    for(let j=0;j<14;j++){
      const u=s*(j+.5)*1.8, h=42+u*u*.007;
      p.box(u,h,4,1.88,.09,.09,plank,0,0,Math.atan(u*.014));
      if(j%4===2)lamp(u,h-.69,4);
      else p.prim(UNIT.cone4,u,h-.78,4,1.83,1.72,.19,j%3?cloth:brass,pi);
    }
    p.box(x,53,4,.27,13.6,.27,timber);
    for(const k of [-1,1]){
      // Knees supporting the outer bridge and chest-high gold markings.
      p.box(s*20,30,31+k*1.64,10.4,.52,.44,timber,0,0,-s*.81);
      p.box(s*23.5,30,31+k*1.64,.61,8.3,.56,timber);
      p.box(s*16.6,49,-10+k*1.9,.21,19,.21,brass);
      lamp(s*16.6,41.5,-10+k*1.9);
    }
    for(let i=0;i<5;i++){
      const u=s*(65+24*i),v=22+12*Math.cos(i*5);
      acc(u,95).prim(UNIT.cone4,u,v,95,25,26,28,0x655065,pi,i)
        .prim(UNIT.cyl6,u,v+13,95,20,2,20,0x777442);
    }
  }
  // A lit arcade behind the taverns offers a third crossing. The ledge is
  // reached from the back alleys, leaving the front bridge fully exposed.
  const stone=0x726378,ash=0x928495;
  block(0,-29,51,6,8.1,stone,7.35);
  for(let j=-3;j<=3;j++){
    const x=j*8;
    block(x,-29,1.28,5.8,7.46,stone);
    for(const t of sides){
      for(let k=0;k<10;k++)a.box(x,y+.37+k*.73,-29+t*2.92,1.52,.66,.31,k%2?ash:stone);
      a.box(x,y+6.95,-29+t*2.9,2.18,.54,.74,ash);
      lamp(x,y+3.35,-29+t*3.48);
    }
    if(j===3)continue;
    for(let k=0;k<16;k++){
      const angle=pi*(k+.5)/16;
      a.box(x+4+3.66*Math.cos(angle),y+3.99+3.66*Math.sin(angle),-29,1,.74,5.8,k%2?ash:stone,0,0,angle);
    }
    for(let k=0;k<12;k++){
      const u=x+.33+k*.667;
      a.box(u,y+8.11,-29,.642,.08,6,timber);
      for(const t of sides){
        a.box(u,y+9.27,-29+t*2.83,.68,.17,.21,plank);
        if(k%3===0)a.box(u,y+8.73,-29+t*2.83,.22,1.38,.22,timber);
      }
    }
    a.box(x+4,y+6.71,-29,.07,1.63,.07,brass);
    lamp(x+4,y+5.64,-29);
  }
  for(const side of sides){
    for(let j=0;j<30;j++){
      const x=side*(40.25-.5*j),v=(j+1)*.27;
      block(x,-29,.5,4,v,j%3?timber:plank);
      for(const t of sides){
        a.box(x,y+v+1,-29+1.95*t,.63,.14,.17,brass,0,0,-side*.496);
        if(j%4===0)a.box(x,y+v+.36,-29+1.95*t,.15,1.3,.19,timber);
      }
    }
    const u=side*16;
    block(u,-34,10,5,8,timber);
    block(u,-35,9,6,12.6,timber,8);
    gable(u,y+12.6,-35,10,7.3);
    for(let k=-2;k<=2;k++){
      a.box(u+k*1.56,y+10.66,-31.85,1.23,2.28,.24,light);
      a.box(u+k*1.56,y+10.66,-31.66,.12,2.34,.14,dark);
    }
    for(const t of sides)lamp(u+t*4.43,y+10.32,-31.59);
  }
  // Continuous hanging decks carry two complete loops back to the alley.
  for(const [z,len,v] of [[-10,34,5.3],[31,45,.01]]){
    block(0,z,len,4,v,timber,v-.39);
    for(const side of sides){
      for(let j=0;j<len;j++){
        const x=j-len/2+.5,h=y+v+1.58+6*(2*x/len)**2;
        const edge=z+1.9*side;
        a.box(x,h,edge,1.29,.13,.13,timber,0,0,Math.atan(48*x/(len*len)));
        if(j%4===0){
          a.box(x,(h+y+v)/2,edge,.1,h-y-v,.1,dark);
          if(j%8===0)lamp(x,y+v-.95,edge);
        }
      }
      for(const end of sides)a.box(end*len/2,y+v+3.91,z+1.9*side,.4,8,.44,dark);
    }
    for(let j=0;j<len;j++){
      const x=j-len/2+.5;
      a.box(x,y+v+.04,z,.96,.08,4.12,j%2?timber:plank);
      for(const s of sides){
        if(j%4===0)a.box(x,y+v+.66,z+1.9*s,.24,1.52,.25,timber);
        a.box(x,y+v+1.24,z+1.9*s,1.06,.12,.12,brass);
      }
    }
    for(const s of sides)col.addBox(0,z+s*1.9,len/2,.1,0,y+v,y+v+1.31,MAT_WOOD);
  }
};


