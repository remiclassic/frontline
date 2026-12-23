import {scenicFir} from '../BotanicalStamps';
import { Mesh, Shape, ExtrudeGeometry, TorusGeometry, type Group } from 'three/webgpu';
import { smoothstep } from '../../core/math';
import { worldMat } from '../../render/Look';
import { encodeSculpt, SCULPT_N } from '../Layout';
import { GeoAcc, UNIT } from '../Geo';
import type { MapDef } from '../MapDef';
import type { buildSunspire } from '../Sunspire';
import { skySloop } from './Loft';

const districts:[string,number,number][]=[
  ['Arrival Harbour',-500,0],['Merchant Island',-270,0],['Grand Anchor',0,0],
  ['Windmill Terraces',270,0],['High Citadel',0,-310],['Skyship Yard',500,0],
];
const cream=0xffedca,white=0xfff8e6,clay=0xc94b2d,blue=0x155b77,brass=0xe7a344,slate=0x786f71;
const sides=[-1,1],pi=Math.PI;

export function chainhaven(base:MapDef):MapDef {
  // Keep a continuous, navigable crest down the centre of each causeway.
  // The citadel's approach gains 24 metres from the anchor plaza.
  const g=new Float32Array(SCULPT_N**2);
  for(let j=0;j<SCULPT_N;j++)for(let i=0;i<SCULPT_N;i++){
    const x=1500*(i/(SCULPT_N-1)-.5),z=1500*(j/(SCULPT_N-1)-.5);
    const road=Math.min(Math.hypot(z,Math.max(0,Math.abs(x)-670)),
      Math.hypot(x,Math.max(0,-310-z,z)));
    let d=road-15;
    for(const [,u,v] of districts)d=Math.min(d,Math.hypot(x-u,z-v)-79);
    for(const u of [-665,665])d=Math.min(d,Math.hypot(x-u,z)-60);
    const chasm=58*smoothstep(49,76,z)*(1-smoothstep(4,15.6+19*smoothstep(63,78,z),Math.abs(x)));
    const cliffs=1-smoothstep(1,24+8*Math.sin(.09*x+.13*z),d);
    g[j*SCULPT_N+i]=Math.max(-62,(62+24*smoothstep(90,220,-z))*cliffs-62-chasm);
  }
  return {...base,id:'chainhaven',name:'Chainhaven',biome:'Shattered Isles',size:1500,
    description:'Fly between harbour and shipyard, or cross the southern chain walks to flank the Grand Anchor. Climb the twin stairs at the High Citadel for a view over its gates.',
    hq:[{x:-665,z:0},{x:665,z:0}],modes:['conquest','sandbox'],vehicles:['rover','heli','truck','heli'],
    objectives:districts.map(([name,x,z],i)=>({id:'ABCDEF'[i],name,x,z,r:25,site:'court',raise:i===4?24:0})),koth:2,
    terrain:{seed:1077,base:60,amp:0,detail:0,freq:.001,border:0,siteMin:60,siteMax:60,
      sculpt:encodeSculpt(g),peakLine:145},water:{color:0xb3dbf5,opacity:.9},
    palette:{grassA:0x79b250,grassB:0x9fc75a,rock:0x707384,dirt:0xe8bf85,village:0xe9d9bb,peak:0x80be60},
    lighting:{sun:0xffeccc,sky:0xdef5ff,exposure:1,fog:1.12},weather:{allowed:['clear','overcast','fog'],default:'clear',time:'afternoon',precip:'rain'},
    vegetation:{...base.vegetation,lone:0,forest:1.2,grass:0,bushes:0,rocks:0,hay:false},
    roads:[[[-665,0],[-500,0],[-270,0],[0,0],[270,0],[500,0],[665,0]],[[0,0],[0,-310]]],
    props:districts.flatMap(([,x,z])=>[{k:'crates',x:x+8,z:z+12,s:3},{k:'barrels',x:x-14,z:z-7,s:4}]),
    fields:[],trenches:[]};
}

export function buildChainhaven(...[site,col,nav,_dyn,group]:[...Parameters<typeof buildSunspire>,Group]){
  const {acc,h}=site;
  const moving=(a:GeoAcc)=>{
    const mesh=new Mesh(a.build(),worldMat);
    group.add(mesh);
    return mesh;
  };
  function solid(x:number,z:number,w:number,d:number,top:number,c:number,bottom=h(x,z)-1){
    acc(x,z).box(x,(top+bottom)/2,z,w,top-bottom,d,c);
    col.addBox(x,z,w/2,d/2,0,bottom,top);
    if(bottom<=h(x,z)+.3)nav.blockRect(x,z,w/2,d/2,0);
  }
  const ink=0x343852, bronze=0x946032, leaf=0x367549, ochre=0xf29d3e;
  function banner(a:GeoAcc,x:number,y:number,z:number,k:number){
    a.box(x,y,z,2.2*k,4.2*k,.22*k,brass);
    a.box(x,y+.05*k,z,1.94*k,4.05*k,.25*k,blue);
    a.prim(UNIT.cone4,x,y-2.64*k,z,3.08*k,1.28*k,.33*k,blue,pi);
    a.box(x,y+.17*k,z+.19*k,.11*k,2.6*k,.1*k,brass);
    for(const s of sides){
      a.box(x+s*.38*k,y+.34*k,z+.19*k,.9*k,.21*k,.1*k,brass,0,0,s*.56);
      a.box(x+s*.31*k,y-.22*k,z+.19*k,.68*k,.13*k,.1*k,brass,0,0,s*.56);
    }
  }
  // A second, foot-only span on the heads of the southern chain links.
  // This route stays level as the chains dip into the cloud bank below.
  for(const s of sides){
    for(let i=0;i<32;i++){
      const x=s*(57.5+5*i), a=acc(x,31);
      solid(x,31,5,5,60.16,bronze,59.44);
      for(let j=-2;j<=2;j++)a.box(x+j,60.17,31,.974,.09,5,j%2?0xcd9964:0xae7647);
      for(const t of sides){
        const z=31+2.37*t;
        a.box(x,61.22,z,5,.23,.23,brass);
        a.box(x,60.51,z,5,.14,.13,bronze);
        a.box(x-2.5*s,60.84,z,.46,1.72,.44,ink);
        a.prim(UNIT.cone4,x-2.5*s,61.91,z,.94,.55,.94,brass,0,pi/4);
        col.addBox(x,z,2.5,.13,0,60.16,61.35);
      }
      if(i%4===2){
        banner(a,x,57.03,33.54,1.09);
        const d=13*Math.sin(pi*Math.max(0,Math.min(1,(Math.abs(x)-70)/129)));
        a.box(x,58.4-d/2,31,.71,d+3.3,.71,ink);
      }
      if(i%8===0){
        for(const t of sides){
          solid(x,31+1.73*t,2.35,1.17,61.41,cream,59.92);
          a.box(x,61.43,31+1.73*t,2.47,.17,1.3,brass);
        }
      }
    }
    for(let j=0;j<32;j++){
      const v=84+(j+1)*.25,z=-281.25-j*.5,a=acc(s*24,z);
      solid(s*24,z,5,.5,v,cream,83.6);
      for(const t of sides){
        const x=s*24+t*2.42;
        a.box(x,v+1.11,z,.22,.18,.6,brass,.464);
        if(j%4===0)a.box(x,v+.5,z,.28,1.3,.31,white);
      }
    }
  }
  solid(0,-300,53,6,92,white,91);
  const gallery=acc(0,-300);
  for(const c of [-13.5,0,13.5]){
    const r=c===0?7:4.5;
    for(let j=0;j<18;j++){
      const t=pi*(j+.5)/18;
      const u=c+r*Math.cos(t),v=86+5*Math.sin(t);
      gallery.box(u,v,-300,1.24,1.39,5.8,j%2?cream:white,0,0,t);
      gallery.box(u,v,-297.05,.14,1.41,.33,brass,0,0,t);
      gallery.box(u,(v+91)/2,-300,1.26,91-v+.15,5.1,cream);
    }
    gallery.box(c,91,-297.02,.97,.97,.36,brass,0,0,pi/4);
  }
  for(const s of sides){
    const a=acc(0,-300);
    for(const t of sides){
      const x=s*(t===1?19:8);
      solid(x,-300,2,5,91,cream,83.4);
      for(const v of [84.7,90.45])a.box(x,v,-300,2.7,.58,5.66,brass);
      banner(a,x,89.2,-297,1.32);
    }
    const w=s===1?42:53,z=-300+s*2.82;
    a.box(0,93.23,z,w,.25,.27,brass);
    col.addBox(0,z,w*.5,.13,0,92,93.31);
    for(let j=-10;j<=10;j++)a.box(j*w/21,92.65,z,.24,1.36,.24,white);
  }
  function wheel(a:GeoAcc,x:number,y:number,z:number,r:number){
    a.prim(UNIT.cyl16,x,y,z,r*2,.37,r*2,ink,pi/2);
    for(let j=0;j<16;j++){
      const t=j*pi/8,c=Math.cos(t),s=Math.sin(t);
      a.box(x+c*r,y+s*r,z+.26,r*.19,r*.42,.44,brass,0,0,t);
      a.box(x+c*r*1.14,y+s*r*1.14,z+.22,r*.25,r*.18,.38,bronze,0,0,t);
      if(j%2===0)a.box(x+c*r*.52,y+s*r*.52,z+.34,r,.13*r,.27,brass,0,0,t);
    }
    a.prim(UNIT.cyl,x,y,z+.51,r*.6,.48,r*.6,bronze,pi/2);
    a.prim(UNIT.cyl,x,y,z+.78,r*.32,.13,r*.32,brass,pi/2);
  }
  function arcade(x:number,z:number,y:number,r:number){
    const a=acc(x,z);
    for(const s of sides){
      const u=x+s*r;
      solid(u,z,1.8,2,y+6,cream,y-.44);
      for(const v of [.56,5.52,6])a.box(u,y+v,z,2.36,.46,2.34,v===5.52?brass:white);
    }
    for(let j=0;j<21;j++){
      const t=pi*(j+.5)/21;
      a.box(x+r*Math.cos(t),y+6+r*Math.sin(t),z,1.74,r*.16,2,j%2?0xe5cc99:cream,0,0,t);
      a.box(x+(r-.69)*Math.cos(t),y+6+(r-.69)*Math.sin(t),z+.95,.19,r*.157,.27,brass,0,0,t);
    }
    a.box(x,y+6+r,z+1,1.4,2.45,.88,white);
    a.box(x,y+6+r,z+1.46,.89,.89,.14,brass,0,0,.785);
  }
  function bazaar(x:number,z:number,c:number){
    const a=acc(x,z),y=h(x,z);
    solid(x,z,6.4,2,y+1.05,bronze);
    for(const s of sides){
      a.box(x+s*3,y+2,z,.24,4.5,.24,ink);
      a.prim(UNIT.ico,x+s*3,y+4.4,z,.45,.64,.45,brass);
      for(let j=-5;j<=5;j++){
        a.box(x+j*.64,y+3.72,z+1.07*s,.635,.17,2.32,j%2?c:white,s*.39);
        a.box(x+j*.64,y+3.14,z+2.1*s,.635,.39,.1,j%2?c:white);
        a.prim(UNIT.ico,x+j*.52,y+1.28,z+s*.35,.61,.58,.61,[clay,leaf,ochre][Math.abs(j)%3]);
      }
    }
  }
  // Model the curved edge of the actual opening, including its interior soffit.
  const hood=new Shape();
  hood.moveTo(-1.75,0);
  hood.absarc(0,0,1.75,pi,0,true);
  hood.lineTo(1.75,1.91);hood.lineTo(-1.75,1.91);hood.closePath();
  const archHead=new ExtrudeGeometry(hood,{depth:.75,bevelThickness:.07,bevelSize:.06,bevelSegments:2,curveSegments:10}).translate(0,0,-.375);
  const archivolt=new TorusGeometry(1.82,.105,6,24,pi).toNonIndexed();
  function villa(x:number,z:number,floors:number,cap:number){
    const a=acc(x,z),y=h(x,z),v=y+floors*4;
    const open=z>0&&z<=45&&Math.abs(x)<40;
    if(!open)solid(x,z,11,9,v,cream);
    else{
      solid(x,z,11,9,v,cream,y+4);
      a.box(x,y+.033,z,11,.06,9,0xe2d2aa);
      for(const sign of sides){
        solid(x+sign*5,z,1,8.8,y+4,cream);
        for(const t of sides){
          solid(x+t*3.21,z+sign*4.14,2.92,.78,y+4,cream);
          a.prim(UNIT.cyl16,x+2.04*t,y+1.14,z+sign*4.55,.54,2.28,.54,white);
          for(const v of [.19,2.14])a.prim(UNIT.cyl16,x+2.04*t,y+v,z+sign*4.55,.72,.22,.72,brass);
        }
        a.prim(archHead,x,y+2.19,z+sign*4.15,1,1,1,white,0,0,0,.05);
        a.prim(archivolt,x,y+2.19,z+sign*4.65,1,1,1,brass);
        col.addBox(x,z+sign*4.15,1.75,.44,0,y+3.44,y+4.1);
      }
    }
    a.prim(UNIT.prism,x,v+2.24,z,13.5,4.6,11,cap);
    a.box(x,v+4.59,z,.43,.38,11.8,brass);
    for(const s of sides){
      a.box(x+s*3.34,v+2.33,z,8.4,.32,11.6,cap,0,0,-s*.6);
      a.box(x+s*6.48,v,z,.57,.6,11.9,bronze);
      a.box(x+s*3.34,v+2.33,z+5.78,8.54,.39,.16,brass,0,0,-s*.6);
      a.box(x+s*5.2,(y+v)/2,z,.68,v-y,9.74,white);
      if(!open){
        a.box(x,y+1.78,z+s*4.89,2.4,3.54,.35,bronze);
        a.box(x,y+1.7,z+s*5.09,.13,3.41,.16,brass);
        a.box(x,y+3.71,z+s*5.4,3.56,.32,1.8,cap,s*.23);
      }else for(let i=-9;i<=9;i++)
        a.prim(UNIT.cyl6,x+s*3.32,v+2.44,z+i*.6,.24,8.31,.24,i%3?0xb54528:0xda633b,0,0,s*.969);
      a.box(x,v+1.5,z+s*5.58,1.62,2.05,.28,blue);
      a.box(x,v+1.5,z+s*5.76,.12,2.1,.13,brass);
      for(let j=0;j<floors;j++){
        const u=y+4*j;
        if(!open||j)a.box(x,u+.3,z,11.6,.66,9.5,white);
        for(let k=-1;k<=1;k++){
            if(open&&!k&&!j)continue;
            const p=x+3*k;
          a.box(p,u+2.1,z+s*4.5,1.73,2.52,.27,white);
          a.box(p,u+2.1,z+s*4.54,1.25,2.12,.33,blue);
          a.box(p,u+2.1,z+s*4.75,.13,2.12,.15,brass);
          a.box(p,u+1,z+s*4.79,2.01,.28,.55,cap);
        }
        a.box(x+5.51*s,u+2,z,.27,1.8,3.17,blue);
        a.box(x+5.74*s,u+2,z,.2,2.08,.15,brass);
        a.box(x+5.91*s,u+1,z,1,.26,4.4,bronze);
        a.box(x+5.88*s,u+3.28,z,1.2,.26,4.4,cap,0,0,-s*.26);
        for(const t of sides)a.box(x+5.8*s,u+2,z+t*1.87,.45,2,.49,white);
        if(open&&j===1)for(let k=-4;k<=4;k++){
          a.prim(UNIT.ico1,x+k*.92,u+.94,z+s*5.98,1.44,.91,.96,k%2?leaf:0x79a641);
          a.prim(UNIT.ico,x+k*.92,u+1.35,z+s*6.12,.58,.58,.54,k%3?0xdf7233:0xbd3666);
        }
        if(j===1){
          a.box(x,u+.43,z+s*5.4,9,.5,2,cream);
          a.box(x,u+1.54,z+s*6.2,9,.19,.23,bronze);
          for(let k=-6;k<=6;k++)a.box(x+k*.68,u+1,z+s*6.2,.13,1.13,.13,brass);
        }
      }
      a.box(x+4.5*s,v+.24,z+3,.8,4,.82,cream);
      a.box(x+4.5*s,v+2.2,z+3,1,.43,1,clay);
    }
  }
  function tower(x:number,z:number,high:number){
    const y=h(x,z),a=acc(x,z);
    solid(x,z,9,9,y+high,white);
    for(const v of [1,high-5,high])a.box(x,y+v,z,10.4,.84,10.4,brass);
    for(const s of sides){
      for(let j=0;j<3;j++){
        const v=y+4+j*6;
        if(v+3.2>y+high-5)continue;
        a.box(x,v,z+s*4.57,2.42,4.16,.5,blue);
        a.box(x,v,z+s*4.86,.22,4.16,.19,brass);
        a.box(x,v-2.14,z+s*4.7,3.4,.39,.83,brass);
        a.box(x+s*4.57,v,z,.5,4.16,2.42,blue);
      }
      a.box(x,y+high-2.5,z+s*4.58,4.6,3.9,.44,blue);
      a.box(x+s*4.58,y+high-2.5,z,.44,3.9,4.6,blue);
      a.box(x+s*3.7,y+high/2,z,.94,high,10.1,cream);
    }
    a.prim(UNIT.cone4,x,y+high+6,z,15.5,12,15.5,brass,0,pi/4);
    a.box(x,y+high+13,z,.33,4,.33,bronze);
    a.prim(UNIT.ico,x,y+high+15,z,1.28,1.81,1.28,brass);
    wheel(a,x,y+high-2.6,z+5,1.76);
  }
  // The cliff gardens run up from the chain anchorage in three planted tiers.
  for(const sign of sides){
    for(let i=0;i<19;i++){
      const t=.56+i*.125,x=sign*76*Math.sin(t),z=76*Math.cos(t);
      if(Math.abs(z)<17 || Math.abs(z-31)<7)continue;
      const g=acc(x,z);
      for(let k=0;k<3;k++){
        const u=x*(1+.073*k),w=z*(1+.073*k),top=59-k*6+Math.sin(i*6);
        g.prim(UNIT.ico1,u,top-14,w,17,30,19,i%2?slate:0x635962,.17,t);
        g.prim(UNIT.ico1,u,top,w,14,3,16,k%2?0x5a893a:0x75aa44);
        for(let j=-2;j<=2;j++){
          g.prim(UNIT.ico,u+2*j,top+1.5,w+Math.cos(j+i),4,3,3.5,j%2?leaf:0x5b9439);
          g.prim(UNIT.ico,u+2*j,top+2.6,w+Math.cos(j+i),2.9,1.5,2.5,j%3?0xdb5969:0xe4b441);
        }
      }
      if(i%3===0){
        solid(x,z,1.1,1.1,66,bronze);
        for(let j=0;j<4;j++)g.prim(UNIT.ico1,x+2*Math.cos(j*2),66+j,z+2*Math.sin(j*2),7,6,7,j%2?leaf:0x60993d);
      }
    }
    for(let i=0;i<4;i++){
      const u=sign*(59+i*17),z=-117-29*i,g=acc(u,z),y=72+13*i;
      g.prim(UNIT.cone,u,y-24,z,50,52,48,slate,pi);
      g.prim(UNIT.cyl16,u,y,z,48,4,48,0x80af43);
      col.addBox(u,z,16,16,0,y-2,y+2);
      for(let j=-1;j<=1;j++){
        const x=u+j*11,b=y+2,H=10+4*((j+i+3)%3);
        solid(x,z,9,11,b+H,cream,b);
        g.prim(UNIT.cone4,x,b+H+5,z,16,11,16,i%2?clay:brass,0,pi/4);
        for(let row=0;row<H-3;row+=4)for(const side of sides)
          g.box(x+side*2,b+row+2,z+5.6,1.7,2.5,.3,blue);
      }
      // Gilded belfries rise above the tiled canal district.
      for(const side of sides){
        const v=u+side*7,H=y+26+4*i+side*3;
        solid(v,z-11,7,7,H,white,y+1);
        for(let k=0;k<3;k++){
          g.box(v,H-k*6,z-11,7.9,.64,7.9,brass);
          for(const r of sides)g.box(v+r*1.4,H-3-k*6,z-7.4,1.45,4,.23,blue);
        }
        g.prim(UNIT.cone4,v,H+7,z-11,11.8,15,11.8,brass,0,pi/4);
        g.prim(UNIT.ico,v,H+15,z-11,1.6,2.6,1.6,ochre);
        for(let k=0;k<8;k++){
          const t=.26+k*.19,px=u+side*22*Math.sin(t),pz=z+22*Math.cos(t);
          g.prim(UNIT.ico1,px,y-7,pz,9,12+k%4*4,8,slate);
          g.prim(UNIT.ico,px,y+1,pz,9,5,7,k%2?leaf:0x81aa34);
          if(!scenicFir(g,px,y+5,pz,7+k%3*3))g.prim(UNIT.cone,px,y+5,pz,3,7+k%3*3,3,0x226846);
        }
      }
      for(let j=-3;j<=3;j++){
        const v=u+j*1.24,w=z+24+.54*Math.sin(j);
        g.box(v,y*.5,w,1.48,y+3,2,j%2?0x76c8e2:0xb2ebf6);
        g.prim(UNIT.ico,v,y+1,w,2.8,2,4,white);
        g.prim(UNIT.ico1,v,11+Math.sin(j)*6,w+1,12,19,12,0xd9f6ff);
      }
    }
    for(let i=0;i<3;i++){
      const x=sign*(43+i*12),z=sign*(13+i*2),b=h(x,z),g=acc(x,z);
      g.prim(UNIT.cyl,x,b+3,z,.52,6,.52,bronze);
      g.prim(UNIT.ico1,x,b+6,z,5.6,6.7,5.6,i%2?leaf:0x75a943);
      g.prim(UNIT.ico,x,b+8.4,z,4,4,4,0x65923d);
    }
  }
  for(const [name,x,z] of districts){
    const p=acc(x,z),y=h(x,z);
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      if(i*i+j*j>22)continue;
      p.box(x+i*3,y+.006,z+j*3,2.972,.028,2.972,(i+j)%2?0xe3d5c1:0xd6c9b7);
    }
    for(let j=0;j<32;j++){
      const t=j*pi/16,c=Math.cos(t),s=Math.sin(t);
      p.box(x+14*c,y+.028,z+14*s,3.8,.055,2.68,j%2?cream:0xe3cc9f,0,-t);
      p.box(x+11.95*c,y+.047,z+11.95*s,.21,.071,2.4,brass,0,-t);
      if(j%4===0)p.box(x+6.5*c,y+.043,z+6.5*s,8.4,.082,.47,brass,0,-t);
    }
    for(const s of sides){
      bazaar(x+s*21,z+17,s===1?clay:blue);
      if(name==='Merchant Island'){
        bazaar(x+s*19,z-19,s===1?blue:clay);
        arcade(x+s*23,z-29,y,7);
      }
      for(const t of sides)for(let j=0;j<3;j++){
        const u=x+s*(11+j*9),v=z+t*24;
        solid(u,v,3.3,3.3,y+.86,cream);
        p.box(u,y+.89,v,3.53,.27,3.53,white);
        p.prim(UNIT.ico,u,y+1.48,v,3.69,1.58,3.69,leaf);
        if(!scenicFir(p,u,y+4.21,v,7))p.prim(UNIT.cone,u,y+4.21,v,2.87,7,2.87,0x17694a);
        for(let k=0;k<6;k++)p.prim(UNIT.ico,u+1.36*Math.sin(k),y+1.72,v+1.36*Math.cos(k),.74,.61,.74,k%2?ochre:clay);
      }
      for(let j=-2;j<=2;j++){
        if(j!==0&&name!=='Windmill Terraces')
          villa(x+j*16,z+s*(35+Math.abs(j)*5),name==='Grand Anchor'&&s===1?(Math.abs(j)===1?1:2):2+Math.abs(j+s)%3,name==='High Citadel'?brass:clay);
        if(x===0&&j===0&&s>0)continue;
        const u=x+j*13,v=z+s*65,a=acc(u,v),y=h(u,v);
        if(x||z||s<0||Math.abs(j)>=2)if(!scenicFir(a,u,y+4,v,10))a.prim(UNIT.cone,u,y+4,v,4.4,10,4.4,0x217855);
      }
      // The cataracts break into mist beneath the cliff lip.
      const lip=x+s*37;
      p.prim(UNIT.cone,lip,y-26,z+s*75,39,51,40,0x696376,pi);
      p.prim(UNIT.cyl16,lip,y-3,z+s*75,41,4.6,36,0x7ca451);
      for(const t of sides){
        const u=lip+t*8;
        for(let j=0;j<5;j++){
          const v=z+s*(65+j*5);
          p.prim(UNIT.ico1,u,y-7,v,9,15,10,slate);
          p.prim(UNIT.ico1,u,y+.22,v,6,2.5,7,leaf);
        }
        if(!scenicFir(p,u,y+5,z+s*78,9))p.prim(UNIT.cone,u,y+5,z+s*78,3.3,9,3.3,0x236649);
      }
      for(let j=0;j<8;j++){
        const u=x+s*(32+j*1.5),v=z+s*91,a=acc(u,v);
        a.box(u,y/2,v,1.63,y,3,j%3?0x7cdbef:0xd7f7ff);
        a.box(u,y-.15,z+s*79,1.52,.56,25,j%3?0x7cdbef:0xd7f7ff);
        a.prim(UNIT.ico,u,y,v,3.3,1.3,3.5,0xeafaff);
        a.prim(UNIT.ico,u,5,v,13,7,15,0xeafaff);
        for(let k=0;k<3;k++)a.prim(UNIT.ico,u,15+10*k+4*Math.cos(j),v+2*s,4,5,4,0xcef9ff);
      }
      for(let j=-3;j<=3;j++){
        const u=x+j*25,v=z+s*123;
        acc(u,v).prim(UNIT.ico1,u,8+7*Math.cos(j),v,69,23,65,j%2?0xcce8ff:0xf3faff);
      }
    }
  }
  for(const s of sides){
    for(const t of sides){
      for(let j=0;j<24;j++){
        const u=s*(70+j*5.6),v=t*31,y=(t===1?57:60)-13*Math.sin(j*pi/23),a=acc(u,v);
        for(const r of sides){
          a.box(u,y+(j%2?r*1.7:0),v+(j%2?0:r*1.7),7.7,1.23,1.23,brass);
          a.box(u+3.4*r,y,v,.94,j%2?4:1.25,j%2?1.25:4,brass);
        }
      }
      for(let j=0;j<35;j++){
        const u=s*(85+j*15),v=t*11;
        if(districts.some(([,x])=>Math.abs(x-u)<75))continue;
        solid(u,v,15,1,61.2,cream,54);
        acc(u,v).box(u,61.27,v,15,.25,1.12,brass);
      }
    }
    tower(s*18,-320,35);
    tower(s*39,-339,24);
    solid(s*12,-14,7,10,83,cream);
    const a=acc(0,0);
    a.box(s*12,75,-8.96,5,12,.33,blue);
    for(const v of [60.6,61.6,69,80.5,82]){
      a.box(s*12,v,-14,8.1,.84,11,v===61.6||v===80.5?brass:white);
    }
    for(const t of sides){
      a.box(s*12+t*3,71,-8.8,.57,21,.71,white);
      a.box(s*12+t*2.22,75,-8.67,.19,10.36,.16,brass);
      a.box(s*12+t*.81,75,-8.49,.32,4.9,.34,brass,0,0,t*.34);
      a.box(s*12+t*.81,71.4,-8.49,.32,2.66,.34,brass,0,0,-t*.67);
    }
    wheel(a,s*12,65,-8.85,2.96);
    for(let j=0;j<6;j++){
      a.prim(UNIT.cyl16,s*(1.1+j*1.34),82,-14,6,.93,6,j%2?bronze:brass,0,0,pi/2);
      const u=s*(16+j*2.19),v=82-j*1.15;
      for(const t of sides){
        a.box(u,v+t*.85,-13,2.96,.46,.55,brass,0,0,-s*.48);
        a.box(u+t*1.16,v-t*.6,-13,.48,2.16,.55,brass,0,0,-s*.48);
      }
    }
    // Rusticated stone, brass bearing housings and iron bolts break the
    // silhouette of the winch when seen from either of the mill landings.
    wheel(a,s*12,83,-9.41,3.53);
    for(const side of sides){
      const u=s*12+side*3.53;
      for(let j=0;j<19;j++){
        for(const k of sides)a.box(u,61+j*1.09,-14+4.21*k,.47,.92,j%2?1.6:1.2,j%3?0xdfc896:white);
      }
      wheel(a,s*31+side*4.92,72.4,-8.84,.48);
    }
    for(let j=0;j<9;j++){
      const u=s*31,w=10.7-j*1.11;
      a.box(u,75.62+j*1.21,-13,w,.16,w,j%2?0xb66826:0xde8a25);
    }
    for(let j=0;j<12;j++){
      const t=pi*j/6;
      a.prim(UNIT.ico,s*12+2.64*Math.cos(t),65+2.64*Math.sin(t),-8.25,.48,.48,.55,ink);
    }
    for(let j=-2;j<=2;j++){
      const u=s*31+4.61*s;
      a.box(u,72.4,-13+j*.85,.34,4.1,.13,brass);
      a.box(u,64,-13+j*.55,.32,4.1,.12,bronze);
    }
    for(let j=0;j<14;j++){
      const u=s*(35+j*2.14),v=13.26;
      a.prim(UNIT.ico1,u,60.49,v,2.92,1.42,1.6,j%2?0x589237:leaf);
      for(let k=0;k<6;k++)a.prim(UNIT.ico,u-1+k*.41,61+.17*Math.sin(j*k),v+.32*Math.cos(k),.48,.53,.51,[0xf8bb31,0xa83637,0xf69f65][k%3]);
      if(j%4===0)banner(a,u,61.23,13.8,.48);
    }
    // Cut stone aprons connect the stairs to the tiled plaza.
    for(let j=0;j<26;j++)for(let k=0;k<5;k++){
      a.box(s*(14.8+2.03*j),60.018,-4.4+k*2.2,2,.038,2.17,[0xd6c9af,0xd8c8a7,0xe9d3ae,0xdec8ac][(j+k*3)%4]);
    }
    for(let j=0;j<10;j++){
      const u=s*54+(j%2?3:-3),z=-8-2.03*j;
      a.prim(UNIT.ico1,u,60.51,z,1.93,1.3,2.86,j%2?leaf:0x40793c);
      for(let k=0;k<4;k++)a.prim(UNIT.ico,u,61.14,z-1+k*.5,.72,.69,.72,k%2?ochre:clay);
    }
    tower(s*31,-13,15);
    a.prim(UNIT.cyl16,s*12,83,-14,9,8,9,brass,0,0,pi/2);
    for(let j=0;j<4;j++){
      const u=s*500+j*12-18;
      solid(u,-23,2,2,79,slate);
      acc(u,-23).box(u,79,-31,1.8,2,19,brass);
    }
    skySloop(acc(s*500,-29),s*500,75,-28,1.6,s<0?clothRed:blue);
  }
  solid(0,-14,19,5,83,slate,79);
  col.addBox(0,-11,1.1,1.1,0,60,81);
  nav.blockRect(0,-11,1.1,1.1,0);
  // Southern skyship berth. Climb from the plaza to the boarding bridge.
  const goldLink=new TorusGeometry(1,.22,8,24).toNonIndexed();
  // The old path still crosses the split below the berth. The two bridges
  // overlap in plan and have independent clearance and rail collisions.
  for(const s of sides){
    const a=acc(s*20,68);
    // Cataracts cut through the two flanks of the ravine, cascading into mist.
    const shelf=new Shape();
    shelf.moveTo(32,0);shelf.lineTo(32,59);shelf.lineTo(16,59);
    shelf.quadraticCurveTo(12,59,12,54);shelf.lineTo(11,0);shelf.closePath();
    const sheet=new ExtrudeGeometry(shelf,{depth:.81,bevelEnabled:false,curveSegments:10});
    for(let j=0;j<15;j++){
      const z=76+j*.69,x=s*(12.18+.28*Math.sin(j*.76)),top=59+.26*Math.sin(j*3.13);
      const colors=[0x3eabd2,0x7ce1f6,0xa9f2ff,0x75dafa,0x41bfdc];
      a.prim(sheet,x-s*12,top-59,z,1,1,1,colors[j%5],0,s<0?pi:0,0,0);
      a.prim(UNIT.ico1,x+2.31*s,top-.26,z,2.46,1.02,1.38,0xe8ffff);
      for(let k=0;k<3;k++){
        const v=24+k*9+6*Math.sin(j*.8);
        a.prim(UNIT.ico,x-s*1.67,v,z,.52,4.68,.57,k===1?0xf2ffff:0x97e1fb);
      }
      a.prim(UNIT.ico1,x-s*1.21,16+2*Math.cos(j),z,7,7,7,0xcbf5ff);
    }
    for(let j=0;j<15;j++){
      const x=s*(13+j*1.33),v=58.8+Math.cos(j*1.47),z=87.8+.3*Math.sin(j);
      a.prim(UNIT.ico1,x,v-17,z,6.36,34,6.5,j%3?slate:0x655063,.06,j);
      a.prim(UNIT.ico1,x,v-.34,z,5.96,2.7,5.21,j%2?0x88b443:0x508943);
      a.prim(UNIT.ico,x,v+1.05,z,3.14,2.24,3.77,j%3?leaf:0x8aae3c);
      if(j%3===2)if(!scenicFir(a,x,v+3.49,z,7+j*.24))a.prim(UNIT.cone,x,v+3.49,z,2.31,7+j*.24,2.31,0x165944);
    }
    for(let j=0;j<18;j++){
      const t=j/17,u=s*(4.36+1.43*t),v=56.6+4*t-8*Math.sin(t*pi),w=76+t*25;
      a.prim(goldLink,u,v,w,j%2?.98:.59,1.48,1.48,j%3?brass:bronze,1.41*Math.cos(pi*t)-1.57,j%2?pi/2:0);
    }
    for(const z of [64,76,88,100,112]){
      const u=s*3.82,p=acc(u,z);
      p.prim(UNIT.cyl,u,43,z,3.45,56,3.45,cream);
      for(const v of [36,53,57,65,71])p.prim(UNIT.cyl,u,v,z,4.26,.66,4.26,v===57?brass:white);
      banner(p,u,68.41,z+1.79,1.28);
      if(z===112)continue;
      for(let j=0;j<18;j++){
        const t=(j+.5)*pi/18;
        p.box(u,64.73+6.36*Math.sin(t),z+6+6*Math.cos(t),2.63,1.36,1.46,j%2?cream:0xdab988,-t);
        p.box(u+s*1.29,64.73+5.94*Math.sin(t),z+6+5.64*Math.cos(t),.21,1.27,.24,brass,-t);
      }
    }
    for(let j=0;j<23;j++){
      const z=55+j*1.86,r=4+2*Math.sin(j*5),x=s*(17+r+3*Math.cos(j));
      const top=56-j*.87+3*Math.cos(j*3);
      a.prim(UNIT.ico1,x,top-19,z,2*r+4,42,11,j%2?0x786777:0x847789,.18,j);
      a.prim(UNIT.ico1,x,top,z,2*r+5,3.3,10,j%2?leaf:0x82af38);
      if(j%3===2)if(!scenicFir(a,x,top+5,z,9))a.prim(UNIT.cone,x,top+5,z,3.4,9,3.4,0x29634a);
    }
    for(let j=0;j<8;j++){
      const x=s*(7+j*.79);
      a.box(x,29,57+.45*Math.sin(j),.84,55,1.81,j%3?0x60c2dc:0xceffff,.12);
      a.prim(UNIT.ico1,x,4,60,6,7,7,0xe0f8ff);
    }
    for(const j of [0,1,2]){
      const x=s*(2+j*6);
      a.prim(UNIT.ico1,x,5,85+j*6,16,9,15,0xefffff);
    }
    solid(s*16,70,32,4,60.11,bronze,59.48);
    for(let i=0;i<32;i++){
      const x=s*(i+.5);
      a.box(x,60.13,70,.96,.07,4,i%2?0xc49155:0x96633d);
      for(const t of sides){
        if(i%4===0)a.box(x,60.76,70+t*1.91,.19,1.59,.22,ink);
        a.box(x,61.42,70+t*1.91,1.04,.14,.13,brass);
      }
    }
    for(const t of sides)col.addBox(s*16,70+t*1.91,16,.1,0,60.11,61.48);
  }
  for(let j=0;j<50;j++){
    const z=27+j*.74,y=60+.26*(j+1),a=acc(0,z);
    solid(0,z,8,.76,y,j%6?cream:white,y-1.4);
    a.box(0,y-.08,z-.36,8,.14,.09,brass);
    for(const side of sides){
      a.box(side*3.8,y+.96,z,.26,.22,.86,bronze,-.34);
      if(j%3===0)a.box(side*3.8,y+.35,z,.4,1.46,.4,brass);
      if(j%8===7)solid(side*3,z,1.6,1.6,y-.4,cream,58);
    }
  }
  for(let j=0;j<52;j++){
    const z=64+j,a=acc(0,z);
    solid(0,z,8,1.02,73,j%3?0xb07b50:0x94633e,71.8);
    for(const side of sides){
      const x=side*3.82;
      for(const y of [73.32,74.22])a.box(x,y,z,.27,.21,1.02,bronze);
      if(j%4===0){
        a.box(x,73.42,z,.6,1.91,.6,cream);
        a.box(x,74.4,z,.84,.25,.84,brass);
        a.prim(UNIT.cone4,x,74.74,z,.92,.56,.92,ochre,0,pi/4);
      }
      if(j%12===0){
          solid(x,z,1.4,1.4,72,slate,1);
      }
    }
  }
  skySloop(acc(-13,98),-13,77,98,1.12,clothRed);
  const anchor=acc(0,0);
  wheel(anchor,0,80.3,-10.82,2.23);
  for(let i=0;i<5;i++){
    const d=10-i*1.2,v=60.23+i*.23;
    solid(0,-11,d,d,v,i===4?brass:cream,v-.23);
    anchor.box(0,v-.12,-11+d/2,d,.11,.07,brass);
  }
  const anchorWing=new Shape();
  anchorWing.moveTo(0,0);anchorWing.bezierCurveTo(4,.4,6.2,2.1,7.61,4.42);
  anchorWing.lineTo(8.64,4.05);anchorWing.lineTo(8.1,7.42);anchorWing.lineTo(4.35,5.38);
  anchorWing.lineTo(5.53,5.12);anchorWing.quadraticCurveTo(4.16,2.27,0,2.13);anchorWing.closePath();
  const wing=new ExtrudeGeometry(anchorWing,{depth:1.55,bevelSize:.2,bevelThickness:.2,bevelSegments:3,curveSegments:16});
  for(const t of sides)anchor.prim(wing,0,61.27,-11-.775*t,1,1,1,brass,0,t===1?0:pi,0,.03);
  anchor.box(0,71,-11,2.1,19,2.1,brass);
  anchor.box(0,75,-11,12,1.6,2.1,brass);
  for(const s of sides){
    banner(anchor,s*31,68,-8.26,1.05);
    for(let j=0;j<7;j++){
      const x=s*(36+j*4.4),z=12;
      anchor.box(x,60.48,z,4.41,.95,1.01,cream);
      anchor.box(x,61.01,z,4.45,.21,1.18,white);
      anchor.box(x,61.76,z,.44,1.43,.45,bronze);
      anchor.prim(UNIT.ico,x,62.56,z,.92,1.12,.92,brass);
      if(j<6)anchor.box(x+s*2.2,62.09,z,4.4,.24,.21,brass);
    }
    col.addBox(s*49,12,15.3,.58,0,60,62.2);
    nav.blockRect(s*49,12,15.3,.58,0);
    anchor.box(s*.75,71,-9.87,.19,16,.19,bronze);
  }
  arcade(0,-320,84,11);
  arcade(0,-339,84,8);
  tower(0,-368,39);
  for(const s of sides){
    const a=acc(0,-320);
    for(let j=0;j<6;j++){
      const u=s*(13+j*4.4);
      a.box(u,103,-320,4.5,2,3.1,white);
      a.box(u,104,-320,4.5,.39,3.38,brass);
      a.box(u,104.77,-320,2.71,1.28,3,cream);
    }
    tower(s*34,-320,16);
  }
  const mills=sides.map(s=>{
    tower(270+s*25,-32,16);
    const a=new GeoAcc();
    for(let j=0;j<4;j++){
      const t=j*pi/2;
      a.box(6*Math.cos(t),6*Math.sin(t),0,11,2.7,.35,cream,0,0,t);
      a.box(6*Math.cos(t),6*Math.sin(t),.27,12,.43,.4,brass,0,0,t);
    }
    const m=moving(a);m.position.set(270+s*25,73,-26);
    return m;
  });
  // Guild mills above the Anchor. Separate stairs on both sides of the vaulted
  // undercroft let a runner change levels without backtracking.
  for(const sign of sides){
    const x=sign*54,z=-28,a=acc(x,z);
    solid(x,z,18,15,68,cream,67);
    for(const side of sides){
      const u=x+side*6;
      solid(u,z,5,14,67,white,59);
      banner(a,u,65,-20.9,.82);
      solid(u,z-3,2,1,69.2,cream,68);
      for(let i=0;i<32;i++){
        const v=60+.25*(i+1),q=-6.325-.45*i;
        solid(u,q,4,.45,v,i%4===0?white:0xd9c7a4,59.7);
        for(const t of sides){
          a.box(u+t*1.93,v+.91,q,.18,.17,.54,brass,.507);
          if(i%4===0)a.box(u+t*1.93,v+.34,q,.21,1.3,.22,bronze);
        }
      }
      for(let j=0;j<12;j++){
        const v=z-6.61+j*1.2;
        a.box(x+8.66*side,68.67,v,.2,1.32,.2,bronze);
        if(j%3===0){
          a.prim(UNIT.ico,x+8.66*side,69.52,v,.74,.81,.74,brass);
          a.prim(UNIT.ico,x+8.66*side,68.31,v,1,1.6,2,leaf);
        }
      }
      a.box(x+8.66*side,69.32,z,.23,.17,14,brass);
    }
    for(let j=0;j<16;j++){
      const t=pi*(j+.5)/16;
      a.box(x+3.78*Math.cos(t),63.1+3.78*Math.sin(t),z,1,.76,14.9,j%2?cream:white,0,0,t);
    }
    solid(x,-32,7,6,82,cream,68);
    a.prim(UNIT.cone4,x,85,-32,12,7,12,clay,0,pi/4);
    for(const t of sides){
      a.box(x+t*3.35,75,-32,.41,14,6.4,white);
      for(let k=0;k<3;k++){
        a.box(x+t*3.52,70.34+4*k,-32,.32,2.25,1.58,blue);
        a.box(x+t*1.96,70.34+4*k,-28.94,1.31,2.13,.34,blue);
        a.box(x,68.52+4*k,-32,7.65,.33,6.64,white);
      }
    }
    const vanes=new GeoAcc();
    for(let j=0;j<4;j++){
      const t=j*pi/2+.38,c=Math.cos(t),s=Math.sin(t);
      vanes.box(5*c,5*s,0,10,.38,.44,bronze,0,0,t);
      for(let k=0;k<8;k++){
        const r=2.7+k*.88;
        vanes.box(r*c-s,r*s+c,-.15,.83,2,.2,k===7?clay:white,0,0,t);
      }
      vanes.box(5.82*c-2*s,5.82*s+2*c,0,7,.18,.18,brass,0,0,t);
    }
    vanes.prim(UNIT.cyl16,0,0,.15,1.72,1.3,1.72,brass,pi/2);
    const spinner=moving(vanes);
    spinner.position.set(x,80,-28.1);
    mills.push(spinner);
  }
  const ship=new GeoAcc();
  skySloop(ship,0,0,0,2.2,clothRed);
  const ferry=moving(ship);
  return (seconds:number)=>{
    for(const m of mills)m.rotation.z=seconds*.45;
    ferry.position.set(Math.sin(seconds*.056)*420,128+Math.cos(seconds*.24)*3,75*Math.cos(seconds*.056));
  };
}
const clothRed=0xb83734;
