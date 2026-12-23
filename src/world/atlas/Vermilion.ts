import { Color } from 'three/webgpu';
import { quad, type V3 } from '../../render/creatures/Sculpt';
import { limb } from '../Botany';
import { MAT_WOOD, type ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import { UNIT, type GeoAcc } from '../Geo';
import { encodeSculpt, SCULPT_N } from '../Layout';
import { hash2, smoothstep } from '../../core/math';
import type { MapDef, Prop } from '../MapDef';
import { curtain } from '../maps/curtain';
import type { NavGrid } from '../NavGrid';
import { blossomTree, cascade } from '../Orchard';
import type { WonderSite } from '../Wonders';

const jade=0x14736a, red=0xc33620, timber=0x632f28, gold=0xffbf48, plaster=0xffefd0;
const light=new Color(2.45,1.18,.28), sides=[-1,1];

export function vermilion(base:MapDef):MapDef {
  const objectives:MapDef['objectives']=[
    {id:'A',name:'Jade Harbour',x:-185,z:85,r:18,site:'harbour'},
    {id:'B',name:'Bamboo Gardens',x:-92,z:22,r:18,site:'lodge',raise:2},
    {id:'C',name:'Temple Market',x:0,z:-12,r:18,site:'court',raise:10},
    {id:'D',name:'Vermilion Staircase',x:88,z:12,r:18,site:'radio',raise:21},
    {id:'E',name:"Navigator's Shrine",x:183,z:12,r:18,site:'compound',raise:46},
  ];
  const props:Prop[]=[], main=[[-280,85],[-185,85]], roads=[main];
  for(let i=1;i<objectives.length;i++){
    const {x,z}=objectives[i], prev=objectives[i-1], side=i%2?-1:1;
    const weak=curtain(props,x-24,z,side,325,2);
    main.push([x-42,z],[x,z]);
    roads.push([[prev.x,prev.z],[prev.x+28,weak],[x-12,weak],[x,z+9*side]]);
    props.push({k:'aidpost',x:x+7,z:i===3?z+19:z-9},{k:'depotcrate',x:x-6,z:z+9});
  }
  main.push([193,32],[223,32],[281,12]);
  props.push({k:'boat',x:-175,z:141,yaw:1},{k:'boat',x:-203,z:145,yaw:-.8});
  // Lift the approach continuously from the harbour. Keep the four gate
  // aprons flat enough for the bridges and alternate banner approaches.
  const heights=new Float32Array(SCULPT_N**2);
  for(let j=0;j<SCULPT_N;j++)for(let i=0;i<SCULPT_N;i++){
    const x=650*(i/(SCULPT_N-1)-.5),z=650*(j/(SCULPT_N-1)-.5);
    const rise=2*smoothstep(-174,-131,x)+8*smoothstep(-82,-40,x)+11*smoothstep(12,49,x)
      +25*Math.min(1,Math.max(0,(x-98)/47));
    const hill=rise*(1-smoothstep(210,290,x))*(1-smoothstep(50,116,Math.abs(z-3)));
    const bend=3.6*Math.sin(z*.12);
    const valley=smoothstep(80,97,x+bend)*smoothstep(138,122,x+bend)
      *smoothstep(-9,-26,z)*smoothstep(-92,-60,z);
    heights[j*SCULPT_N+i]=hill-(hill+5)*valley;
  }
  roads.push([[92,16],[111,29],[140,41],[172,40],[186,24]]);
  return {...base,id:'vermilion',name:'Vermilion Steps',size:650,biome:'Jadewind Isles',
    description:'Climb from Jade Harbour through four mountain gates. Follow the gold compass to the shrine above the mist.',
    terrain:{seed:19371,base:2.8,amp:.4,freq:.009,detail:.08,siteMin:3,siteMax:3,border:80,
      sculpt:encodeSculpt(heights),ponds:[{x:109,z:-42,r:19,depth:4},{x:105,z:-60,r:12,depth:3}],
      coast:{z0:95,z1:114},hills:[{x:85,z:-145,h:104,r:46},{x:-124,z:-134,h:76,r:51}]},
    water:{color:0x19b9bb,opacity:.83},palette:{...base.palette,grassA:0x8fb857,grassB:0x78ac53,rock:0x778894,village:0xd7c9af},
    buildings:{walls:[plaster,0xf4cb98,0xf0d6aa],roofs:[jade,0x25635c,0x276879]},
    vegetation:{...base.vegetation,treeA:'broad',treeB:'pine',forest:.39},
    weather:{time:'afternoon',default:'clear',allowed:['clear','rain','fog','overcast'],precip:'rain'},
    hq:[{x:-280,z:85},{x:281,z:12}],objectives,props,roads,koth:2,
    groves:[...objectives.map(o=>({x:o.x,z:o.z,r:46,clear:true})),{x:130,z:12,r:70,clear:true},{x:87,z:-49,r:21,clear:true}],
    modes:['siege','conquest','koth','tdm','sandbox']};
}

// Four swept faces. The last tile rows turn upwards at the corners.
function roof(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,rise:number) {
  for(let face=0;face<4;face++){
    const angle=face*Math.PI/2, s=Math.sin(angle), c=Math.cos(angle);
    const point=(u:number,t:number):V3=>{
      const span=1-.79*t, side=u*span, edge=span;
      return [x+(side*c+edge*s)*w,y+rise*(t*t+.3*u**6*(1-t)**2),z+(edge*c-side*s)*d];
    };
    for(let i=-4;i<4;i++){
      const u=i/4,v=u+.25;
      for(let j=0;j<3;j++){
        const t=j/3,b=t+1/3;
        quad(a,point(u,t),point(v,t),point(v,b),point(u,b),i%2?jade:0x176059);
        if(i===-4)limb(a,point(u,t),point(u,b),.14,.13,gold);
      }
      const p=point(u,0),q=point(v,0);
      limb(a,p,q,.16,.16,gold);
      quad(a,q,p,[p[0],y-.16,p[2]],[q[0],y-.16,q[2]],timber);
    }
  }
  a.box(x,y-.14,z,w*2,.23,d*2,timber).box(x,y+rise,z,w*.45,.28,d*.45,gold);
}

function lantern(a:GeoAcc,x:number,y:number,z:number){
  a.prim(UNIT.cyl,x,y,z,.48,.68,.48,light)
    .prim(UNIT.cyl,x,y+.34,z,.51,.09,.51,timber)
    .prim(UNIT.cyl,x,y-.34,z,.51,.09,.51,timber)
    .box(x,y-.54,z,.06,.4,.06,red);
}

function crest(a:GeoAcc,x:number,y:number,z:number,s:number){
  for(let i=-1;i<=1;i++){
    a.box(x,y+.18*s,z+i*.21*s,.07,.24*s,.24*s,gold,Math.PI/4);
  }
  a.box(x,y-.11*s,z,.07,.17*s,.17*s,gold,Math.PI/4);
  for(const side of sides)limb(a,[x,y-.21*s,z+side*.48*s],[x,y-.11*s,z],.053*s,.04*s,gold);
}

export function buildVermilion({h,acc}:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,_dyn?:DynamicWorld){
  function block(x:number,z:number,w:number,d:number,y:number,top:number){
    col.addBox(x,z,w/2,d/2,0,y,top,MAT_WOOD);
    nav.blockRect(x,z,w/2,d/2,0);
  }
  function pavilion(x:number,z:number,w:number,levels:number,y=h(x,z)){
    const a=acc(x,z),storey=w>12?7:3.8;
    const bottom=Math.min(y-1.6,h(x-w*.5,z)-1.2,h(x+w*.5,z)-1.2);
    a.box(x,(bottom+y)/2,z,w+.7,y-bottom+.48,w+.7,0xafa99b);
    col.addBox(x,z,w/2+.35,w/2+.35,0,bottom,y+.24);
    for(let i=0;i<levels;i++){
      const r=w*.5*(1-.16*i),floor=y+storey*i;
      a.box(x,floor+storey/2,z,r*2,storey,r*2,plaster);
      col.addBox(x,z,r,r,0,floor-1,floor+storey);
      if(!i)nav.blockRect(x,z,r,r,0);
      for(const side of sides){
        for(let j=-2;j<=2;j++){
          const t=r*j/2;
          a.box(x+side*r,floor+storey/2,z+t,.36,storey,.35,red)
            .box(x+t,floor+storey/2,z+side*r,.35,storey,.36,red);
          if(j<2) {
            const v=t+r/4;
            a.box(x+side*r,floor+storey*.53,z+v,.12,storey*.46,r*.38,timber)
              .box(x+v,floor+storey*.53,z+side*r,r*.38,storey*.46,.12,timber);
            for(let k=-1;k<=1;k++){
              const paper=i===0&&j===0?0x4f3734:0xffcf86;
              a.box(x+side*r,floor+storey*.53,z+v+k*r*.11,.15,storey*.39,r*.085,paper)
                .box(x+v+k*r*.11,floor+storey*.53,z+side*r,r*.085,storey*.39,.15,paper);
            }
          }
        }
        lantern(a,x-r-.62,floor+storey-.5,z+side*r);
        const u=x+side*(r+.52),v=z+side*(r+.52);
        a.box(u,floor+.12,z,1.05,.25,2*r+2,timber)
          .box(x,floor+.12,v,2*r,.25,1.05,timber);
        if(i>0){
          for(let k=-4;k<=4;k++){
            a.box(u+.43*side,floor+.59,z+k*r*.25,.12,.93,.12,red)
              .box(x+k*r*.25,floor+.59,v+.43*side,.12,.93,.12,red);
          }
          for(const level of [.48,1.08]){
            a.box(u+.43*side,floor+level,z,.12,.1,2*r+1.99,gold)
             .box(x,floor+level,v+.43*side,2*r,.1,.12,gold);
          }
        }else{
          a.box(u-side*.29,floor+1.32,z,.15,2.65,r*.46,timber);
          for(const t of sides)a.box(u-side*.18,floor+1.24,z+t*r*.105,.1,2.41,r*.194,red)
            .prim(UNIT.ico,u,floor+1.18,z+t*.16,.17,.17,.17,gold);
        }
        for(let k=-2;k<=2;k++){
          a.box(u,floor+storey-.2,z+k*r/2,1.49,.32,.45,timber)
            .box(u+.71*side,floor+storey-.2,z+k*r/2,.13,.33,.48,gold);
        }
      }
      roof(a,x,floor+storey,z,r+1.65,r+1.65,storey*.63);
    }
    a.prim(UNIT.cone,x,y+storey*(levels+.7),z,.9,storey*.47,.9,gold);
  }
  // Pilings extend through the seabed. Leave the centre of each pier
  // clear for crews carrying the catch back to the market.
  for(const x of [-191,-181]){
    const a=acc(x,117);
    const side=x===-191?-1:1,u=x+side*1.49,v=x===-191?118:124;
    a.box(u,6,v,.56,6.45,.56,timber);
    block(u,v,.56,.56,3,9.22);
    limb(a,[u,7.7,v],[u+6*side,10,v],.29,.22,0x90503a);
    limb(a,[u,5.56,v],[u+3.5*side,9,v],.16,.16,timber);
    for(let i=0;i<6;i++)a.prim(UNIT.cyl,u,6.65+.12*i,v,.87,.09,.87,0xd7ad68);
    const q=u+5.75*side;
    a.prim(UNIT.cyl,q,9.69,v,.92,.4,.92,gold,1.57);
    limb(a,[q,9.7,v],[q,5.96,v],.063,.063,timber);
    for(const s of sides)limb(a,[q,5.96,v],[q+.74*s,4.97,v],.05,.05,timber);
    a.box(q,4.41,v,1.6,1.26,1.6,0xc1844b);
    for(const s of sides)a.box(q,4.41+s*.43,v,1.67,.13,1.67,timber);
    for(let i=0;i<72;i++)a.box(x,2.92,98+i*.6,3.7,.22,.59,i%3?0xa65f40:0xbd7b52);
    col.addBox(x,119.3,1.85,21.6,0,2.8,3.03,MAT_WOOD);
    for(let i=0;i<8;i++){
      const z=99+5.8*i;
      for(const side of sides){
        const u=x+side*1.72;
        a.prim(UNIT.cyl,u,-.55,z,.42,9.5,.42,timber)
          .prim(UNIT.cyl,u,3.86,z,.5,.18,.5,0xd7ad68);
        col.addBox(u,z,.21,.21,0,-5,4.2,MAT_WOOD);
        if(i%3===0)lantern(a,u,4.57,z);
      }
    }
  }
  pavilion(206,12,27,4);
  const pinnacle=h(206,12);
  for(const s of sides){
    pavilion(209,12+21*s,14,3);
    pavilion(211,12+36*s,9,4);
    pavilion(182,12+35*s,9,3);
    for(let i=0;i<4;i++){
      const q=12+s*(17+i*5),a=acc(198,q);
      a.box(198,pinnacle+5,q,.79,10,1.3,red)
       .box(198,pinnacle+9.9,q,4.8,.98,5.17,jade)
       .box(195.65,pinnacle+9.8,q,.25,.37,5.2,gold);
      lantern(a,196.5,pinnacle+9,q);
    }
  }
  // The compass is inset into the sea-facing elevation, aligned with the stair.
  const shrine=acc(206,12),cy=pinnacle+13;
  shrine.box(191,cy,12,3.2,22,16,0x164952)
    .prim(UNIT.cyl16,189.13,cy,12,14,.7,14,0x223b3b,0,0,Math.PI/2);
  block(191,12,3.2,16,pinnacle,cy+11);
  const bearing=(i:number,r:number):V3=>[188.67,cy+r*Math.cos(i*Math.PI/12),12+r*Math.sin(i*Math.PI/12)];
  for(let i=0;i<24;i++){
    limb(shrine,bearing(i,6.75),bearing(i+1,6.75),.21,.21,gold);
    limb(shrine,bearing(i,3.3),bearing(i+1,3.3),.12,.12,gold);
    limb(shrine,bearing(i,i%6?6.75:8),bearing(i,i%6?5.85:0),.21,.15,gold);
  }
  roof(shrine,191,cy+10.8,12,5.7,12,5);
  roof(shrine,192,cy+14,12,4,8.5,5.5);
  shrine.box(185.64,cy+11.4,12,.32,4.46,4.46,gold,Math.PI/4)
    .box(185.4,cy+11.4,12,.17,4,4,red,Math.PI/4);
  crest(shrine,185.25,cy+11.4,12,3.45);
  for(let j=-2;j<=2;j++){
    const v=12+j*3;
    shrine.box(189,pinnacle+1,v,.58,2.5,2.6,0x897763).box(188.68,pinnacle+2.27,v,.96,.29,3.02,gold);
    lantern(shrine,188.64,pinnacle+3,v);
  }
  for(const s of sides)shrine.box(188.4,pinnacle+12,12+s*8.2,1.27,24,1.34,red)
    .box(188.4,pinnacle+2,12+s*8.2,1.71,4,1.79,gold);
  for(const side of sides){
    pavilion(188,12+side*24,8,3);
    pavilion(-185+side*15,75,7,side===1?2:1);
    for(const u of [-10,3,16]){
      const z=-12+side*16;
      pavilion(u,z,8,u===3?2:1);
      const a=acc(u,z),y=h(u,z);
      cascade(a,u,y+3.44,z-side*4.5,6,side===1?Math.PI:0,.8,'lilac');
      a.box(u,y+.56,z-side*5.4,5,1.1,1.2,timber);
      block(u,z-side*5.4,5,1.2,y,y+1.1);
      for(let j=-2;j<=2;j++)a.prim(UNIT.ico,u+j,y+1.26,z-side*5.4,.92,.48,.77,j%2?gold:red);
    }
  }

  // Harbor houses back onto the same two quays. A sheltered fish market
  // runs beside them and the main banner road remains open to the east.
  for(const side of sides){
    for(let i=0;i<4;i++){
      const x=-185+side*(26+i*10),z=96-(i%2)*3;
      pavilion(x,z,7.4,i===1?3:i%2+1);
      const a=acc(x,z);
      a.box(x,6.2,z+5,8,.26,3.3,side>0?0xf3d396:0xa43c32,.12);
      for(const s of sides){
        a.box(x+s*3.4,4.56,z+6,.18,3.5,.18,timber);
        lantern(a,x+s*2.92,5.53,z+6.3);
      }
      a.box(x,3.42,z+5.25,5,.9,1.3,timber);
      block(x,z+5.25,5,1.3,2.8,3.91);
      for(let j=-2;j<=2;j++)a.prim(UNIT.ico,x+j,4,z+5.25,.85,.49,.72,j%2?0xb48f54:0xe4674a);
    }
    for(const dx of [9,23,37])pavilion(-185+side*dx,61,9,dx===23?3:2);
  }
  // The cascade descends in two sheets, each fed by a spillway on the
  // garden terrace. Individual ribs give the water a faceted profile.
  function falls(x:number,z:number,y:number,base:number,width:number){
    const a=acc(x,z);
    for(let j=0;j<14;j++){
      const q=z+(j-6.5)*width/14,dx=hash2(j,x)*.82,drop=y-base;
      const b=x-1.5-dx;
      a.box(b,(y+base)/2,q,1.46,drop+.26,width/13,j%4?0x50c1d6:0xb1ecf4,0,0,-.045)
        .prim(UNIT.ico,b,base+.5,q,4.3,1+2*hash2(j,z),2.66,0xccf4ee);
      if(j%2===0)a.box(b-.81,y-drop*.37,q,.14,drop*.57,.14,0xedffff,0,0,-.045);
      for(let i=0;i<3;i++){
        const v=hash2(i,j,19)*drop;
        a.prim(UNIT.ico,b-1.1,base+v,q,.21,1.4+hash2(j,i)*4,.15,0xb9f6ff);
      }
      // A rolled crest, a second veil of spray and concentric eddies.
      const lip=b+drop*.022;
      a.prim(UNIT.ico,lip,y,q,2.92,.57,width/9,j%3?0x78dfdf:0xb7f7f7)
        .prim(UNIT.ico,b-1.51,base+.72,q,3.5,1.44+hash2(j,x)*2.77,2.01,0xe3ffff);
      for(let k=0;k<5;k++){
        const spray=hash2(k,j,x),u=b-1.61-4.12*spray;
        a.prim(UNIT.ico,u,base+.14,q+.33*k,1.63,.22,.89,k%2?0xafeced:0x8fedef)
          .prim(UNIT.ico,u,base+1.2+hash2(j,k)*2.64,q,.23,.49,.21,0xe9fcff);
      }
    }
  }
  function terrace(x:number,z:number,y:number,w:number,d:number){
    const a=acc(x,z);
    a.box(x,y-1,z,w,2,d,0xaca598).box(x,y-.13,z,w+.48,.31,d+.5,plaster);
    block(x,z,w,d,-3,y);
    for(let j=0;j<11;j++){
      const v=z+(j/10-.5)*d,top=y-1-hash2(j,x)*2;
      a.prim(UNIT.cyl6,x-w*.5+3,top*.5-3,v,10,top+6,8,j%2?0x7d7a77:0x656568,0,j*.31)
        .prim(UNIT.ico,x-w*.5+2,top,v,10,3,7,j%2?0x6b922f:0x5b872e);
      if(Math.abs(v+35)>5)for(let t=0;t<4;t++){
        const p=x-w*.5-2.4-3*hash2(t,j,3),u=y-4-t*8-3*hash2(j,t,1);
        a.prim(UNIT.ico,p,u,v,7,13+hash2(j,t)*8,7,t%2?0x675f61:0x7c7872,.09,j*.38)
          .prim(UNIT.ico,p-1.6,u+5,v,6,2.1,5,t%2?0x7f9d3b:0x587632);
      }
      if(j%2===0){
        a.box(x-w*.5+.5,y+1.24,v,.86,2.5,.83,plaster)
          .box(x-w*.5+.5,y+2.55,v,1.04,.25,1.05,gold);
      }
    }
    a.box(x-w*.5+.5,y+1.37,z,.37,.26,d,plaster);
  }
  terrace(137,-32,47,15,35);
  pavilion(139,-28,8,2,47);
  pavilion(139,-40,7,1,47);
  falls(126,-35,45,0,8);
  falls(120,-21,36,0,4);
  for(let j=0;j<13;j++){
    const x=111+j*.5,y=37-Math.sin(j)*.6,z=-22+j*1.2,a=acc(x,z);
    a.prim(UNIT.ico,x+7,y-10,z,11,26,8,j%2?0x635f62:0x786e6a,.05,j)
      .prim(UNIT.ico,x+7,y,z,10,3,8,j%2?0x587c36:0x81a842);
    if(j<4)continue;
    const u=x+1.74;
    for(let k=0;k<4;k++){
      const v=z+hash2(k,j),drop=1.4+4*hash2(j,k);
      limb(a,[u+.68,y,v],[u-.46,y-drop,v],.15,.04,k%2?0x597624:0x708f2c);
      a.prim(UNIT.ico,u-.62,y-drop,v,.81,1.7,.87,0x658927);
    }
    if(j%3===1){
      const r=y-4-hash2(j,2)*4;
      a.prim(UNIT.ico,u,r,z,5,2.74,5.1,0x655d61)
       .prim(UNIT.ico,u-.53,r+1,z,4.85,1.1,4.3,0x738c32);
      cascade(a,u-2.51,r+1.16,z,3.71,-Math.PI/2,1.57,'lilac');
    }
  }
  const tower=acc(120,-14);
  tower.box(120,38,-14,10,1.18,12,0xb2a290);
  block(120,-14,10,12,-2,38.6);
  pavilion(120,-14,6,1,38.6);
  terrace(178,-46,52,19,30);
  falls(165,-45,50,29,9);
  pavilion(180,-47,8,3,52);
  // The pilgrims' viaduct runs across the cascade. It remains on the near
  // side of the last siege wall and cannot skip the shrine gate.
  const crossing=41.6;
  for(const z of [-49,-36,-23,-10]){
    const a=acc(105,z);
    a.box(105,18,z,5.47,45,2.21,0x807875)
      .box(105,39.93,z,6.21,1.75,2.81,plaster);
    block(105,z,5.48,2.21,-4,40.6);
    for(let k=0;k<5;k++)a.box(105,k*1.82,z,9.7-k,1.87,6.5-k,k%2?0x807875:0x96918c);
    a.box(102.13,24,z,.29,3.17,3.17,gold,.785)
     .box(101.95,24,z,.21,2.69,2.69,jade,.785);
    crest(a,101.74,24,z,1.78);
    for(const s of sides){
      const u=102.23,v=z+s*.89;
      a.box(u,30.22,v,.28,11.1,.24,0xd9cbb0)
        .box(u,19.87,v,.29,4.79,.22,0xd9cbb0);
      limb(a,[u,29.26,v],[u,32.63,z+s*2.29],.19,.25,0xe5d2b1);
      a.box(u,33.59,z+s*1.48,.29,1.07,1.08,gold,.785)
        .box(u-.14,33.59,z+s*1.48,.21,.74,.74,jade,.785);
    }
    // Copper weather screens and trailing creepers at the two abutments.
    if(z===-49||z===-10){
      const sign=z===-49?1:-1;
      for(let j=0;j<4;j++){
        const u=83.7+j*5.52,v=z+sign*2.36,y=h(77,z)+(crossing-h(77,z))*(u-77)/25.8;
        a.box(u,y-3.42,v,2.05,4.48,.13,red)
          .box(u,y-1.25,v,2.68,.26,.32,gold)
          .box(u,y-3.14,v,1.28,1.28,.2,gold,0,0,.785)
          .box(u,y-3.14,v,.83,.83,.25,red,0,0,.785);
        for(const t of sides)a.box(u+t*.98,y-3.52,v,.087,4.33,.18,gold);
        for(let k=0;k<8;k++){
          const p=u+1.29+k*.37,d=hash2(k,j,z)*2.91;
          a.prim(UNIT.ico,p,y-1.26,v,.94,1.5,1.17,0x659939)
            .prim(UNIT.ico,p,y-1.63-d*.46,v,.51,d+1,.74,k%2?0x759a35:0x4f7432);
        }
      }
    }
    for(let i=0;i<8;i++)a.box(105,38-i*2.41,z,5.62,.43,2.36,0xaea091);
    if(z===-10)continue;
    a.box(105,crossing-.54,z+6.5,5.77,1.08,13,0xaaa49a);
    col.addBox(105,z+6.5,2.89,6.5,0,crossing-1.08,crossing);
    for(let j=0;j<17;j++){
      const t=(j+.5)*Math.PI/17;
      a.box(105,34.49+5.91*Math.sin(t),z+6.5+5.91*Math.cos(t),5.47,j===8?2.08:1.32,1.09,j%2?0xaca394:0xc0b9aa,-t);
    }
    for(const side of sides){
      const x=105+side*2.68;
      a.box(x,42.47,z+6.5,.26,.31,13,plaster);
      for(let i=0;i<4;i++){
        const q=z+i*3.25;
        a.box(x,42.21,q,.5,1.43,.51,plaster).box(x,42.99,q,.62,.22,.61,gold);
        if(i===0)lantern(a,x,43.5,q);
      }
      col.addBox(x,z+6.5,.13,6.5,0,41.6,42.64,MAT_WOOD);
    }
    cascade(a,102.01,41.16,z+6.5,9,-Math.PI/2,1.41,'cherry');
  }
  for(const z of [-10,-49]){
    const start=h(77,z);
    for(let i=0;i<56;i++){
      const x=77+i*.46,y=start+(i+1)*(crossing-start)/56,a=acc(x,z);
      a.box(x,y-.33,z,.46,.66,4.31,i%2?0xaaa396:0xb3a99b);
      col.addBox(x,z,.23,2.15,0,y-.66,y,MAT_WOOD);
      if(i%12===6){
        const foot=h(x,z);
        if(y>foot+1){
          a.box(x,(y+foot)*.5-.4,z,1.34,y-foot+1,4.33,0x8f8a84)
            .box(x,y-1.68,z,1.83,.46,4.61,plaster);
          block(x,z,1.34,4.31,foot-1,y-.72);
        }
      }
      for(const s of sides){
        a.box(x,y-.66,z+2.13*s,.48,2,.48,plaster);
        if(i%7===0){
          a.box(x,y+.62,z+2.13*s,.44,1.21,.44,plaster);
          lantern(a,x,y+1.72,z+2.13*s);
        }
      }
    }
    acc(105,z).box(105,crossing-.54,z,5.77,1.08,4.32,0xaaa49a);
    col.addBox(105,z,2.89,2.16,0,crossing-1.08,crossing);
    // A light-canopied rest stop marks the turn from each flight to the bridge.
    const canopy=acc(105,z);
    roof(canopy,105,46.55,z,4.19,4.15,3.01);
    for(const s of sides)for(const t of sides){
      const x=105+2.47*s,v=z+2.43*t;
      canopy.box(x,44.09,v,.42,5.09,.42,red)
        .box(x,42.1,v,.68,1.03,.68,plaster)
        .box(x,45.96,v,.71,.37,.71,gold);
      col.addBox(x,v,.34,.34,0,41.6,46.57,MAT_WOOD);
      limb(canopy,[x,45.15,v],[x-1.27*s,46.46,v],.13,.15,timber);
      lantern(canopy,x+.67*s,45.79,v+.67*t);
    }
    col.addBox(105,z,4,4,0,46.32,47.06,MAT_WOOD);
  }
  // Fractured, wooded spur where the high saddle meets the north stairs.
  for(let i=0;i<9;i++){
    const x=79+i*4.6,z=-57-2.39*Math.cos(i*2),a=acc(x,z),y=h(x,z)+5+hash2(i,73)*9;
    a.prim(UNIT.ico,x,y*.5,z,12,y+4,11,i%2?0x746f70:0x68737a,.21,i)
      .prim(UNIT.ico,x,y-.27,z,11.42,2.79,9.31,i%2?0x65913f:0x748c39);
    if(i%2===1)blossomTree(a,x,y,z,1.04,i,'cherry');
    if(y>h(x,z))block(x,z,6,6,h(x,z)-1,y);
  }
  // Mineral shelves and water-polished boulders line the pool under the bridge.
  for(let i=0;i<24;i++){
    const z=-22-i*2.13,x=94+3*Math.sin(i*.83),a=acc(x,z);
    const y=h(x,z);
    a.prim(UNIT.ico,x,y-6,z,7.8,14,7.6,i%2?0x66717a:0x75818a,.14,i*.73)
      .prim(UNIT.ico,x,y+.68,z,7.5,1.91,6.1,i%2?0x689b41:0x739639);
    if(i%5===0)blossomTree(a,x,y+1,z,.68,i,'cherry');
    for(let k=0;k<3;k++){
      const u=115+6*Math.sin(i+k),q=z+hash2(i,k)*3;
      if(h(u,q)>.5)continue;
      a.prim(UNIT.ico,u,-.16,q,2.52,2.21,2.7,0x4d6667,.07,k)
        .prim(UNIT.ico,u,.064,q,3.78,.17,3.67,0xaddce1);
    }
  }
  for(let j=0;j<9;j++){
    const z=-77-j*16,x=136+21*Math.sin(j*2),a=acc(x,z),y=h(x,z),height=56+hash2(j,45)*57;
    a.prim(UNIT.ico,x,y+height*.29,z,32,height*1.47,39,0x686d75)
      .prim(UNIT.ico,x,y+height*.89,z,14,9,16,0x659340);
    for(const s of sides)a.prim(UNIT.ico,x+s*8,y+height*.13,z+s*8,20,height,20,0x838384);
    block(x,z,18,18,y-3,y+height*.9);
  }

  // Side gardens step down from the market wall. Keep the southern
  // switchback outside the garden beds for a second ascent to the shrine.
  for(const side of sides){
    for(let i=0;i<3;i++){
      const x=111+i*15,z=12+side*16,y=h(x+5,z)+.65,a=acc(x,z);
      a.box(x,y-5,z,13,9.9,8,0x91877d).box(x,y-.23,z,13.5,.53,8.45,plaster);
      block(x,z,13,8,y-10,y);
      for(let j=0;j<9;j++){
        const d=z+(j-4)*.89,b=x-6.56,v=y-j*.085;
        a.box(b,v-4,d,.26,7,.82,j%2?0xa89f92:0xb5ae9d)
          .box(b-.1,v-2.37,d,.34,.28,.94,plaster)
          .box(b-.1,v-5.36,d,.34,.28,.94,plaster);
        a.prim(UNIT.ico,b-1,v-6,d,3.4,4.88,3.3,0x736c68,.15,j)
          .prim(UNIT.ico,b-1.3,v-4.5,d,3,1.14,2,j%2?0x67903f:0x7d982c);
      }
      a.box(x-6.96,y-2.8,z,.17,1.59,1.59,gold,Math.PI/4)
        .box(x-7.1,y-2.8,z,.18,1.25,1.25,red,Math.PI/4);
      crest(a,x-7.22,y-2.8,z,1.08);
      cascade(a,x-6.75,y-.34,z,7.54,-Math.PI/2,1.53,'lilac');
      for(const t of sides){
        for(let j=-1;j<=1;j++){
          const u=x+j*5;
          a.box(u,y+.65,z+3.78*t,.54,1.69,.52,plaster).box(u,y+1.56,z+3.78*t,.64,.22,.65,gold);
        }
        a.box(x,y+.82,z+3.78*t,12.5,.3,.33,plaster);
        cascade(a,x,y-.41,z+t*4.19,11,t===1?0:Math.PI,1.7,i%2?'lilac':'cherry');
      }
      if((side===1&&i===2)||(side===-1&&i===1)){
        pavilion(x,z,6,1,y);
      }else{
        blossomTree(a,x,y,z,.86,x,'cherry');
      }
      const q=12+side*5.41;
      for(let j=0;j<8;j++){
        const u=x-6+j*1.7,v=h(u,q);
        a.box(u,v+.07,q,1.71,1.04,.75,0x8a7975).box(u,v+.63,q,1.8,.22,.94,plaster);
        if(j%2===0){
          a.box(u,v+1.2,q,.5,1.31,.5,plaster).box(u,v+1.91,q,.64,.15,.64,gold);
        }
        if(j%2) cascade(a,u,v+.88,q+side*1.12,2.47,side<0?0:Math.PI,.65,j%3===0?'cherry':'lilac');
      }
      block(x,q,13.6,.78,h(x-6,q)-1,h(x-6,q)+1.13);
    }
    for(let i=0;i<12;i++){
      const u=93+i*1.53,v=12+side*(9+Math.sin(i*.62)),a=acc(u,v),y=h(u,v),top=y+5+hash2(i,side)*4;
      if(side>0){
        limb(a,[u,y-.4,v],[u,top,v],.14,.072,0x7a962e);
        for(let j=0;j<6;j++){
          const t=top-j*.48;
          a.prim(UNIT.ico,u+.64*Math.sin(j),t,v+.63*Math.cos(j),2.69,.45,.68,j%2?0x658926:0xabd046,0,j,.39);
        }
      }else if(i%3===0){
        a.prim(UNIT.ico,u,y,v,3.2,1.54,3.8,0x797466);
        cascade(a,u,y+1.25,v,2.7,0,.65,i%2?'cherry':'lilac');
      }
    }
  }

  for(const x of [-92,84,116,140,176]){
    const z=x<0?22:12,a=acc(x,z),y=h(x,z);
    for(const side of sides){
      const p=z+side*4.8;
      a.box(x,y+2.6,p,.78,8,.78,red).box(x,y+.33,p,1.04,1.7,1.04,0xbfb7a6)
        .box(x,y+1.2,p,1.09,.16,1.09,gold).box(x,y+5.7,p,1.05,.25,1.05,gold)
        .box(x,y+3.9,z+side*6.1,.12,3,1.45,red)
        .box(x,y+5.44,z+side*6.1,.27,.15,1.85,gold)
        .box(x-.06,y+2.45,z+side*6.1,.08,.07,1.5,gold);
      crest(a,x-.13,y+3.95,z+side*6.1,1.23);
      for(const t of sides){
        a.box(x-.07,y+3.92,z+side*6.1+t*.71,.06,3,.044,gold);
        limb(a,[x,y+4.21,p],[x,y+5.56,p+1.47*t],.17,.21,timber);
      }
      block(x,p,1,1,y-1,y+6.5);
      lantern(a,x,y+4.9,z+side*3.4);
    }
    a.box(x,y+5.53,z,.55,.34,13.9,red).box(x,y+6.48,z,.92,.62,14.6,red);
    roof(a,x,y+6.9,z,1.64,7.7,2);
    col.addBox(x,z,1.5,7,0,y+5.35,y+7.5);
    a.box(x-.6,y+6.38,z,.25,2.2,2.2,gold,Math.PI/4)
      .box(x-.76,y+6.38,z,.13,1.87,1.87,red,Math.PI/4);
    crest(a,x-.9,y+6.38,z,1.6);
    for(const s of sides){
      limb(a,[x-1.3,y+8.52,z],[x-1.3,y+6.78,z+s*3.52],.2,.21,red);
      limb(a,[x-1.31,y+8.76,z],[x-1.31,y+7,z+s*3.52],.08,.08,gold);
    }
  }
  // The walkable grade stays continuous. Divide the stairs into small stones
  // so the edges track the terrain even on a bend in the hillside.
  for(let x=89;x<183;x+=.48){
    const a=acc(x,12);
    for(let j=-2;j<=2;j++){
      const z=12+j*1.5;
      a.box(x,h(x,z)-.21,z,.476,.67,1.48,hash2(Math.floor(10*x),j)>.7?0xaca798:j%2?0xb6afa0:0xc5bca9);
      if(Math.abs(j)===2){
        const q=z+Math.sign(j)*.64;
        a.box(x,h(x,z)+.135,q,.45,.022,.11,0x886947);
      }
    }
  }
  for(const side of sides){
    // Stair-edge votive niches mark the transition onto the upper court.
    for(let i=0;i<9;i++){
      const x=149+i*2.83,z=12+side*5.44,y=h(x,z),a=acc(x,z);
      a.box(x,y-.68,z,2.85,2.22,.94,0x928475)
        .box(x,y+.49,z,2.85,.21,1.03,plaster);
      const height=i%3===0?2.28:1.1;
      a.box(x,y+height*.5,z,.73,height,.71,plaster)
        .box(x,y+height,z,.84,.18,.9,gold);
      if(i%3===0)lantern(a,x,y+height+.58,z);
      else cascade(a,x,y+.65,z-side*.5,2.36,side===1?Math.PI:0,.51,i%2?'cherry':'lilac');
      block(x,z,2.84,.96,y-1.5,y+height);
    }
    for(const x of [98,116,128,144,174,193]){
      const z=12+side*8,a=acc(x,z),y=h(x,z);
      a.box(x,y+.65,z,1,2.28,1,0xaca89c).box(x,y+1.86,z,1.26,.18,1.26,plaster)
        .box(x,y+2.3,z,.76,.8,.76,light).prim(UNIT.cone4,x,y+3,z,1.88,.79,1.88,jade,0,Math.PI/4);
      block(x,z,1,1,y-.5,y+2.9);
      if(x>=174||x===98&&side===-1){
        const p=x+3,q=z+side*(6+x%7);
        blossomTree(acc(p,q),p,h(p,q),q,1.28,x,'cherry');
        block(p,q,.58,.58,h(p,q),h(p,q)+3);
      }
    }
    for(let i=0;i<11;i++){
      const x=-103+i*3,z=22+side*(12+4*Math.sin(i)),a=acc(x,z),y=h(x,z);
      for(let j=0;j<4;j++){
        const u=x+Math.sin(j),v=z+Math.cos(j),top=y+6+Math.cos(i+j)*2;
        limb(a,[u,y-.7,v],[u,top,v],.12,.065,0x74992e);
        for(let k=0;k<5;k++)a.prim(UNIT.ico,u+.6*Math.sin(k),top-.56*k,v+.6*Math.cos(k),2,.42,.65,k%2?0x94bc34:0x4c8527,0,k,.38);
      }
      block(x,z,1,1,y,y+5);
    }
  }
}
