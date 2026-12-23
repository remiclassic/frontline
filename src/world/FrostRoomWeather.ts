import {Color} from 'three/webgpu';
import type {V3} from '../render/creatures/Sculpt';
import type {FrostLot} from './FrostfallAddresses';
import {snowBank} from './FrostfallStreetArt';
import {Print,RoomPaper} from './FrostRoomPrint';
import {UNIT,type GeoAcc} from './Geo';

const ice=0xc3d6de,wood=0x704d39,lead=0x3a393d,iron=0x242e3b,brass=0xa87842,chalk=0xcab89c;
const alarm=new Color(3.1,.153,.058),warm=new Color(2.7,1.26,.46);
const sides=[-1,1];

export interface Inside {
  a:GeoAcc;f:RoomPaper;b:FrostLot;floor:number;W:number;D:number;
  rnd:()=>number;variant:number;fine:boolean;
}

/** A power lead can curve across a wall or down from a beam. Its radius
 * stays constant along a run, including tilted and near-vertical segments. */
export function cord(a:GeoAcc,p:V3,q:V3,sag:number,col:number,r=.029){
  let [x,y,z]=p;
  for(let i=1;i<=7;i++){
    const s=i/7,u=p[0]+(q[0]-p[0])*s,v=p[1]+(q[1]-p[1])*s-4*sag*s*(1-s),w=p[2]+(q[2]-p[2])*s;
    const d=Math.hypot(u-x,w-z);
    a.box((x+u)/2,(y+v)/2,(z+w)/2,r,r,Math.hypot(d,v-y)+.022,col,-Math.atan2(v-y,d),Math.atan2(u-x,w-z));
    x=u;y=v;z=w;
  }
}

/** Torn curtains pinned along the lintel. A breeze catches the lower
 * half. The centre of the casement remains available for vaulting. */
function blackout({a,f,D,rnd}:Inside,s:number,t:number){
  const x=5*t,z=s*(D-.55);
  a.box(x,3.067,z,4.84,.063,.064,brass);
  for(let i=0;i<4;i++)a.prim(UNIT.cyl6,x+t*(1.04+i*.36),3.041,z,.107,.111,.107,iron);
  const p=(i:number,j:number):V3=>{
    const u=i/7,v=j/4;
    const dx=1.13+1.28*u+.21*Math.sin(v*4);
    const fold=Math.cos(i*2.71+.33*j)*.116;
    return [x+t*dx,3.01-v*(2.48-.47*u)+.064*v*Math.sin(i*1.9),z-s*(fold+.39*v*v+.093*v)];
  };
  for(let i=0;i<7;i++)for(let j=0;j<4;j++)
    f.quad(Print.Curtain,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),i%2?.94:1.51,
      i/7,j/4,(i+1)/7,(j+1)/4);
  const u=x+.34*t;
  for(let i=0;i<2;i++){
    const y=2.73-i*.49,turn=i===0?.07:-.32;
    const x0=u+t*1.69,x1=u-t*.25;
    const p=(x:number,h:number):V3=>[x,y+(x-u)*turn*t+h,z-s*.075];
    f.quad(Print.Planks,p(x0,.106),p(x1,.106),p(x1,-.106),p(x0,-.106),1.12);
  }
  for(let i=0;i<5;i++){
    const h=.21+rnd()*.57;
    a.prim(UNIT.cone4,x+t*.35+i*.16*t,2.98-h*.5,z,.106,h,.134,ice,Math.PI);
  }
}

/** Fallen coffer panel, hanging cable tray and working emergency light.
 * Keep debris off the staircase and above the head of a standing player. */
function breach(ctx:Inside){
  const {a,f,variant,fine,D,rnd}=ctx;
  const z=D-3.18,x=variant%2?.86:-1.18;
  const damaged=variant%3!==1;
  const lamp=damaged?alarm:warm;
  if(damaged){
    f.floor(Print.Cavity,x,3.674,z,2.32,2.47);
    for(const s of sides){
      a.box(x+s*1.13,3.651,z,.09,.163,2.62,lead);
      a.box(x,3.614,z+s*1.16,2.39,.126,.087,lead);
    }
    a.box(x-.57,3.36,z-.48,1.24,.078,1.49,0x655952,.39,.03,.087);
    f.quad(Print.Duct,[x-1.19,3.571,z-1.156],[x+.05,3.671,z-1.156],
      [x+.05,3.101,z+.208],[x-1.19,3.001,z+.208],.69);
    cord(a,[x-.94,3.59,z+.61],[x+.89,3.56,z-.84],.834,iron,.046);
    if(fine)cord(a,[x+.59,3.62,z+.73],[x+.92,3.59,z-.81],.999,0x763f2d);
    a.box(x+.51,3.325,z+.47,.052,.79,.058,iron);
    a.box(x+.46,3.042,z+.428,.421,.116,.38,lead,.11,0,.19);
    a.prim(UNIT.cyl6,x+.46,2.849,z+.428,.276,.317,.276,lamp);
    for(const h of [2.66,2.86])a.prim(UNIT.cyl6,x+.46,h,z+.428,.368,.059,.368,iron);
  }
  for(const s of sides){
    a.box(2.793,3.385,s*3.17,.067,.681,.133,iron);
    a.box(2.748,2.901,s*3.17,.143,.59,.648,lead);
    a.box(2.627,2.943,s*3.17,.147,.273,.491,lamp);
    for(let i=-1;i<=1;i++)a.box(2.544,2.947,s*3.17+i*.169,.035,.354,.038,iron);
    if(fine)cord(a,[2.67,3.431,s*4.73],[2.646,3.208,s*3.11],.33,wood);
  }
  // Water follows the joints towards the floor below the breach.
  f.floor(Print.Stain,x,.068,z,3.47,3.28,.14,.62);
  if(damaged)f.floor(Print.Rubble,x+.27,.073,z-.36,2.53,3.024,-.14,1.07);
  for(let i=0;i<(damaged?12:4);i++){
    const w=.19+rnd()*.41;
    a.prim(UNIT.ico,x+(rnd()-.5)*2.12,.066,z+rnd()*1.98-1.22,w,.062+rnd()*.088,w*.69,i%3?lead:chalk,0,rnd()*6);
  }
}

function ingress(ctx:Inside){
  const {a,f,D,fine,rnd,variant,b}=ctx;
  for(const s of sides){
    // The lift doors behind the north windows have to remain in reach.
    const t=s===-1?-1:variant%2?1:-1;
    const x=t*5.13,z=s*(D-.68);
    blackout(ctx,s,t);
    const h=.31+.22*rnd();
    snowBank(a,x,.061,z,4.47,1.39,h);
    snowBank(a,x+.59*t,.055,z-s*.52,3.2,1.47,.22);
    f.floor(Print.Rubble,x-.91*t,.078,z-s*.77,2.9,1.83,rnd());
    const v=s*(D-.414);
    // Inset the old evacuation sheets inside the solid returns, away
    // from the opening itself and the breakable window beside it.
    if(b.w>=20){
      const u=t*(b.w/2+7.45)/2,w=Math.min(1.69,b.w/2-7.78);
      const id=b.kind==='clinic'?Print.Hospital:variant%3===0?Print.Hold:s>0?Print.Missing:Print.Passage;
      a.box(u,1.88,v,w+.14,2.46,.059,lead);
      f.face(id,u,1.88,v-s*.052,w,2.32,-s,1.33);
    }
    if(!fine)continue;
    for(let i=0;i<13;i++){
      const u=x+(rnd()-.5)*4.68,v=z-s*rnd()*1.69;
      a.prim(UNIT.ico,u,.064,v,.13+rnd()*.25,.071,.097+rnd()*.24,i%2?ice:0xe6edf3,0,rnd()*6);
    }
  }
  const x=variant%2?-.41:.74;
  for(let i=0;i<3;i++)f.floor(Print.Steps,x+.26*i,.075,D-1.58-i*3.51,1.19,3.71,.014,1.24);
  f.floor(Print.Rubble,1.84,.076,3.14,2.51,4.44,.14);
  // A collapsed sign lies in the same direction as the scatter of forms.
  const angle=(rnd()-.5)*.81;
  a.box(1.92,.119,4.85,.17,.095,1.85,wood,0,angle);
  for(let i=0;i<(fine?21:9);i++){
    const u=(rnd()-.5)*4.84,v=2.19+rnd()*(D-3.1),q=rnd()*5.11;
    if(i%3===0)f.floor(Print.Ticket,u,.081+i*.0011,v,.42,.258,q,1.38);
    else a.box(u,.073+i*.001,v,.24+rnd()*.27,.014,.17+rnd()*.16,i%2?chalk:0xf1e0bc,0,q);
  }
}

export function roomWeather(ctx:Inside){
  breach(ctx);
  ingress(ctx);
}
