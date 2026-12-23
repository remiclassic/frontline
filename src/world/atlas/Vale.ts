import {carvedColumn,sunDisc} from './Carving';
import {compareRegisters} from './Memory';
import {worldMat} from '../../render/Look';
import {Color,Mesh,TorusGeometry,type Group,MeshBasicNodeMaterial,AdditiveBlending,DoubleSide} from 'three/webgpu';
import type { MapDef, Prop } from '../MapDef';
import type { buildSunspire } from '../Sunspire';
import { curtain } from '../maps/curtain';
import { UNIT, GeoAcc } from '../Geo';
import type { ModeRules } from '../../sim/Modes';
import type { Match } from '../../sim/Match';

export function vale(base:MapDef,archive:boolean):MapDef{
  const props:Prop[]=[];
  const points:[string,number,number][] = archive ?
    [['Temple Landing',-95,0],['Departure Tablets',-41,0],['Bronze Register',-4,-13],['Chamber of Names',41,0]] :
    [['Tidal Flats',-243,12],['Ceremonial Avenue',-124,0],['Flooded Market',0,0],['Imperial Bridge',111,0],['Upper Palace',236,0]];
  if(!archive){
    curtain(props,88,0,1,400,2);
    curtain(props,213,0,-1,400,2);
    for(const s of [-1,1]){
      for(let i=-3;i<=3;i++)props.push({k:'house',x:i*56,z:s*63,w:13,d:11,yaw:s===1?Math.PI:0});
      props.push({k:'statue',x:235,z:s*18},{k:'fountain',x:8,z:s*24});
    }
  }
  const edge=archive?138:346;
  return {...base,id:archive?'ledger':'ebbgate',name:archive?'Ledger Steps':'Ebbgate',size:archive?350:800,
    biome:'Sunken Vale',description:archive?'Find the three records at low tide. Return to the temple with the missing names.':'Cross the marble avenue before the sea reclaims it. Raised side galleries remain above the tide.',
    terrain:{seed:archive?3308:3307,amp:0,detail:0,base:1,freq:.007,siteMin:1,siteMax:1,border:42,
      coast:{z0:archive?48:100,z1:archive?98:185}},
    palette:{...base.palette,grassA:0xe0cead,grassB:0xc4d5c4,dirt:0xe9d5ab,village:0xe7d6bb,hq:0xd5bb9c},
    water:{color:0x099d98,opacity:.65},lighting:{sun:0xfff0cc,sky:0xc9fafa,exposure:1,fog:.9},
    hq:[{x:-edge,z:0},{x:edge,z:0}],
    objectives:points.map(([name,x,z],i)=>({name,id:'ABCDE'[i],x,z,r:archive?7:18,site:'plaza',raise:archive&&i===0?4:!archive&&i===4?4:0})),
    roads:[[[-edge,0],...points.map(([,x,z])=>[x,z]),[edge,0]]],fields:[],trenches:[],props,koth:2,
    vegetation:{...base.vegetation,forest:.77,lone:.006,grass:300,bushes:190,treeA:'palm',treeB:'cypress'},
    groves:points.map(([,x,z])=>({x,z,r:46,clear:true})),vehicles:[],
    modes:archive?['survival','sandbox']:['siege','conquest','sandbox']};
}

const lamp=new Color(3.5,1.55,.39);
const marble=0xffefcf,shade=0xcbb697,bronze=0xb58239,gold=0xffc858,jade=0x18837d;
export function buildVale(...[{map,acc,h},col,nav,_dyn,group]:[...Parameters<typeof buildSunspire>,Group]){
  const archive=map.id==='ledger';
  const pier=(x:number,z:number,top:number)=>{
    const g=acc(x,z),b=h(x,z),t=top-b;
    for(const [level,width,color] of [[.25,4,shade],[.65,3.6,marble],[1.3,3,bronze],[t-1,3,gold],[t-.4,4,marble]])
      g.prim(UNIT.cyl,x,b+level,z,width,.65,width,color);
    g.prim(UNIT.cyl,x,b+t/2,z,2.55,t,2.55,marble);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      g.prim(UNIT.cyl6,x+1.26*Math.sin(a),b+t/2,z+1.26*Math.cos(a),.25,t-2,.25,shade);
    }
    col.addCyl(x,z,1.6,b-1,top);
    nav.blockRect(x,z,1.5,1.5,0);
  };
  const slab=(x:number,z:number,top:number,w:number,d:number,c=marble,depth=.6)=>{
    acc(x,z).box(x,top-depth/2,z,w,depth,d,c);
    col.addBox(x,z,w/2,d/2,0,top-depth,top);
  };
  const bloom=(x:number,y:number,z:number)=>{
    const g=acc(x,z);
    for(let i=0;i<11;i++){
      const t=i*2.4;
      g.prim(UNIT.ico,x+Math.cos(t),y+.7,z+Math.sin(t),.85,1.9,.74,i%2?0x376851:0x608340,.57,t,.72);
      if(i%3)g.prim(UNIT.ico,x+1.18*Math.cos(t),y+1.34,z+1.18*Math.sin(t),.8,.77,.8,i%2?0xe46350:0xf7a27b);
    }
  };
  // The fallen sea gardens cling to ledges and bronze gutters.
  const vines=(x:number,y:number,z:number,length:number)=>{
    const g=acc(x,z);
    for(let i=0;i<length;i++){
      const r=Math.cos(x+i*7.23+z),w=z+.43*r,u=x+.25*Math.sin(i);
      g.prim(UNIT.ico,u,y-i*.51,w,.91,1.02,.84,i%2?0x295e42:0x418549);
      for(const side of [-1,1]){
        g.prim(UNIT.ico,u-.32,y-i*.51,w+side*.54,.68,.45,.86,i%3?0x5b8b37:0x235a43,0,0,side*.65);
        if(i%3===0)g.prim(UNIT.ico1,u-.46,y-i*.51,w+side*.51,.67,.62,.75,i%2?0xf78966:0xc53247);
      }
    }
  };
  const brazier=(x:number,y:number,z:number)=>{
    const v=acc(x,z);
    for(const [w,k,c] of [[1.2,0,bronze],[1.5,.22,gold],[1.94,.5,bronze],[2.06,.68,gold]])
      v.prim(UNIT.cyl16,x,y+k,z,w,.24,w,c);
    for(let i=0;i<7;i++){
      v.prim(UNIT.cone,x+.48*Math.cos(i),y+1.22,z+.48*Math.sin(i),.49,1+.55*Math.sin(i*4),.54,lamp,.14*i);
    }
  };
  const floret=(x:number,y:number,z:number,scale:number)=>{
    const g=acc(x,z);
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6;
      g.prim(UNIT.ico,x,y+.74*scale*Math.sin(a),z+.74*scale*Math.cos(a),.29*scale,.28*scale,1.26*scale,k%2?gold:bronze,-a);
    }
    g.prim(UNIT.cyl16,x-.12*scale,y,z,.78*scale,.46*scale,.78*scale,gold,0,0,Math.PI/2);
  };
  // The west face of the triumphal arch carries the gilded register.
  const gate=(x:number,z:number,y:number,r:number)=>{
    const g=acc(x,z),rise=y+r*1.46;
    for(const s of [-1,1]){
      const p=z+s*(r+4);
      slab(x,p,rise+r+3,8,8,shade,rise+r+5);
      nav.blockRect(x,p,4,4,0);
      for(const k of [-1,1])pier(x-4,p+k*3,rise+r+3);
      for(const [height,c] of [[rise,marble],[rise+r+1,gold],[rise+r+2,jade],[rise+r+3,marble]]){
        g.box(x,height,p,12,1.3,12,c);
      }
      g.box(x-4.15,rise+1,p,.24,15,4,gold);
      g.box(x-4.33,rise+1.4,p,.17,14.2,3.64,archive?jade:0xa1233b);
      g.box(x-4.55,rise-1,p,.14,2,2,gold,Math.PI/4);
      bloom(x-4,rise+r+3.5,p);
      for(const k of [-1,1]){
        carvedColumn(g,x-4.74,y,p+k*3,1.06,rise+r+2-y,marble,bronze);
        sunDisc(g,x-5.18,rise+r-1.2,p+k*3,1.05,gold,jade);
      }
      for(let n=0;n<11;n++){
        const t=(n+.5)*Math.PI/22;
        sunDisc(g,x-5.65,rise+(r+1.78)*Math.sin(t),z+s*(r+1.78)*Math.cos(t),.78,gold,bronze);
      }
      floret(x-4.77,rise+2,p,1.23);
      for(const k of [-1,1]){
        vines(x-5.7,rise+r+3.67,p+k*3.6,12);
        for(let j=0;j<6;j++){
          const X=x-5.35,Y=rise-7.3-j*.97,Z=p+k*3;
          g.box(X,Y,Z,.42,.32,2.3,j%2?shade:marble);
        }
      }
      for(let j=0;j<5;j++){
        const Z=p+(j-2)*.72;
        g.prim(UNIT.cone4,x-4.4,rise-6,Z,.31,1.72,.9,gold,Math.PI);
      }
      const base=rise+r+5;
      for(let j=0;j<4;j++){
        g.box(x,base+1.75*j,p,3.6-.48*j,1.84,3.6-.48*j,j%2?shade:marble);
        g.box(x,base+1.75*j+.94,p,4.18-.48*j,.34,4.18-.48*j,gold);
      }
      g.prim(UNIT.cone,x,base+8.7,p,3,4,3,bronze);
      g.prim(UNIT.cone,x,rise+r+6,p,3,6,3,gold);
    }
    for(let j=0;j<33;j++){
      const a=(j+.5)*Math.PI/33;
      for(const [rad,d,c] of [[r,8,marble],[r+.95,9,gold],[r+1.7,10,shade],[r+2.4,11,marble]])
        g.box(x,rise+rad*Math.sin(a),z+rad*Math.cos(a),d,1.08,rad*.098,j===16?gold:c,Math.PI/2-a);
    }
    for(const [k,c] of [[3,bronze],[4,marble],[5,gold]])slab(x,z,rise+r+k,11,2*r+17,c,1);
    for(const s of [-1,1])g.box(x,rise+r+7,z+s*r*.72,10,1.1,r*1.66,marble,s*.29);
    for(const sign of [-1,1]){
      for(let j=0;j<9;j++){
        const t=(j+.3)*Math.PI/21;
        const w=z+sign*(3.1*Math.sin(t)+.24),b=rise+r+2.4+3.81*(1-Math.cos(t));
        g.prim(UNIT.ico1,x-6.15,b,w,.6,.82,1.68,gold,sign*(.42-t));
      }
      for(let j=0;j<15;j++){
        const t=(j+.5)*Math.PI/31;
        const w=z+sign*(r+1.75)*Math.cos(t),b=rise+(r+1.75)*Math.sin(t);
        g.box(x-5.35,b,w,.68,.98,.97,j%2?gold:bronze,Math.PI/4-t);
      }
    }
    for(let j=-12;j<=12;j++)g.box(x-5.33,rise+r+2.5,z+j*1.28,.92,.94,.67,marble);
    const crest=new TorusGeometry(2.7,.37,5,28).toNonIndexed();
    g.prim(crest,x-6,rise+r+5,z,1,1,1,gold,0,Math.PI/2);
    crest.dispose();
    for(let i=-3;i<=3;i++)g.box(x-6,rise+r+5,z+i*.44,.6,4-Math.abs(i),.25,gold,i*.21);
  };
  const sentinel=(x:number,z:number,b:number)=>{
    const g=acc(x,z);
    slab(x,z,b+3,6,6,shade,4);
    slab(x,z,b+3.7,7,7,gold,.75);
    nav.blockRect(x,z,3,3,0);
    // Stone manes, shoulder plates and separate claws read above the tide.
    g.prim(UNIT.ico1,x,b+7,z,4.8,8,4.6,marble);
    for(let j=0;j<17;j++){
      const a=j*Math.PI*2/17;
      g.prim(UNIT.ico1,x-.75,b+10+2.36*Math.sin(a),z+2.45*Math.cos(a),3.21,1.51,1.86,j%2?shade:marble,-a,0,-.27);
    }
    for(const t of [-1,1]){
      g.prim(UNIT.ico1,x-.69,b+6.5,z+1.7*t,3.22,3.91,2.1,shade);
      g.prim(UNIT.ico1,x-2.89,b+10.2,z+.55*t,1.61,1.42,1.25,marble);
      g.prim(UNIT.ico,x-2.95,b+11.36,z+1.13*t,.63,.44,1.74,shade,-t*.31);
      for(let j=-1;j<=1;j++)g.prim(UNIT.ico1,x-3.24,b+4,z+1.35*t+j*.43,.8,.82,.51,shade);
      vines(x-3.46,b+4,z+t*2.31,7);
    }
    g.prim(UNIT.cyl16,x,b+7.17,z,5.3,.66,5.12,bronze);
    floret(x-2.7,b+7.17,z,.71);
    g.prim(UNIT.ico1,x-.3,b+10,z,5.6,5.8,5.6,shade);
    g.prim(UNIT.ico1,x-1,b+10.5,z,5,4.8,4.8,marble);
    g.prim(UNIT.ico,x-3,b+10,z,2.3,2.1,2.5,marble);
    g.prim(UNIT.ico,x-4,b+10.4,z,1,1,1,bronze);
    for(const s of [-1,1]){
      g.prim(UNIT.cone,x-.6,b+12.8,z+s*1.5,1.7,2.8,1.7,marble,s*.26);
      g.prim(UNIT.ico,x-2.86,b+11,z+s*.98,.52,.44,.47,bronze);
      g.prim(UNIT.cyl,x-1.65,b+5.5,z+s*1.35,1.35,4.2,1.35,marble);
      g.prim(UNIT.ico1,x-2.1,b+4,z+s*1.35,2.5,1.5,1.7,marble);
      bloom(x,b+3.7,z+s*2.6);
    }
  };
  if(archive){
    gate(51,0,4,10);
    // Broken transverse arch, sanctuary between the landing and the vault.
    for(const s of [-1,1]){
      const z=s*12;
      for(let j=0;j<6;j++){
        const x=-39+13*j,v=acc(x,z);
        const top=10.42;
        v.box(x+6.5,top,z,13.2,.62,1.72,marble);
        for(let k=0;k<15;k++){
          const t=Math.PI*(k+.5)/15;
          v.box(x+6.5+6.2*Math.cos(t),3.7+5.74*Math.sin(t),z,1.43,1.38,1.53,k===7?bronze:marble,0,0,t);
        }
        carvedColumn(v,x,-.5,z,.74,11,marble,bronze);
        sunDisc(v,x-.96,9.21,z,1.1,gold,jade);
        for(const k of [-1,1]){
          const w=z+k*1.28;
          for(let n=0;n<8;n++)v.box(x+1.55*n,10.54,w,.98,.26,.34,bronze);
        }
        col.addCyl(x,z,.7,-2,10.7);
        nav.blockRect(x,z,.65,.65,0);
        brazier(x,10.8,z);
        vines(x-.92,10.2,z,9);
      }
      for(let j=0;j<4;j++){
        const x=-44+j*21;
        vines(x,28,s*20,19+j);
        vines(x+2,27,s*19,15);
      }
      for(let j=0;j<9;j++){
        const x=-43-j*2.25,b=h(x,0),p=7.66*s,v=acc(x,p);
        v.box(x,b+.37,p,2.46,1.8,.61,marble,0,0,-.3);
        v.box(x,b+1.43,p,2.4,.35,.78,shade,0,0,-.3);
        if(j%2===0)brazier(x,b+1.65,p);
      }
    }
    // Stone tablets inset into the broad stair, each with a ruled register.
    for(let j=0;j<19;j++){
      const x=-66+1.21*j;
      for(const s of [-1,1]){
        const z=s*4.4,y=h(x,z),a=acc(x,z);
        a.box(x,y+.046,z,1.17,.105,4.7,shade);
        for(let i=0;i<17;i++){
          const u=z+(i-8)*.25;
          a.box(x,y+.105,u,.27+.34*Math.abs(Math.sin(i+j*4)),.025,.061,bronze);
          if(i%3)a.box(x+.24,y+.108,u+.055,.067,.028,.16,jade);
        }
      }
    }
    // Votive alcoves, draped ivy and broken masonry below the clerestory.
    for(const s of [-1,1])for(let j=0;j<6;j++){
      const x=-42+j*15,z=s*17,v=acc(x,z);
      carvedColumn(v,x,10.7,z,1,17,marble,bronze);
      col.addCyl(x,z,1.02,10.7,27.7);
      for(let k=0;k<5;k++){
        const u=x+1+k*2.2;
        vines(u,27.3-k*.29,z-s*2,5+((j*4+k)%8));
        v.prim(UNIT.ico1,u,28,z-s*2,3,2,4,k%2?0x4c7747:0x295246);
      }
      for(let k=-4;k<=4;k++){
        const u=x+k*1.32;
        v.box(u,11,z-s*2.7,.21,1.6,.25,shade);
        v.box(u,11.8,z-s*2.7,1.35,.28,.37,marble);
      }
    }
    // Fragmented stone ribs and gilded coffers above the pool.
    for(const x of [-48,-26,-4,18]){
      const v=acc(x,0);
      for(const s of [-1,1]){
        for(let i=0;i<18;i++){
          if(i>12&&((x+48)/22+(s+1)/2)%2===0)continue;
          const t=(i+.5)*Math.PI/36,w=20*s*Math.cos(t),y=16+17*Math.sin(t);
          v.box(x,y,w,2.8,1.68,1.67,shade,s*(Math.PI/2-t));
          for(const k of [-1,1])v.box(x+k*1.44,y,w,.28,1.84,1.88,i%4?marble:bronze,s*(Math.PI/2-t));
          if(i%3===1)sunDisc(v,x-1.75,y,w,.71,gold,jade);
        }
      }
    }
    // Scribes' landings, desk lamps, suspended baskets and the temple's broken drain.
    for(const side of [-1,1]){
      for(const x of [-59,-43,-27,-11,5,21]){
        const z=side*13,v=acc(x,z);
        const rope=x+3;
        v.box(rope,14,z,.13,19,.13,bronze);
        v.box(rope,4.6,z,2.2,.28,1.6,bronze);
        for(const k of [-1,1]){
          v.box(rope+k,5,z,.15,1.2,1.5,shade);
          v.box(rope+k*.55,6,z,.09,2.8,.09,bronze,0,0,k*.43);
        }
        v.prim(UNIT.ico1,rope,5,z,1.6,.83,1.5,gold);
        v.box(x,18,z+side,3.12,9,.27,gold);
        v.box(x,18.34,z+side*.75,2.89,8.5,.21,0x10575e);
        v.box(x,17,z+side*.6,1.6,1.6,.19,gold,0,0,.785);
        for(let j=0;j<4;j++){
          const u=x+.8*j;
          v.prim(UNIT.ico,u,22-.46*j,z+side*7,1.8,3+j*.61,2.3,0x416641);
        }
      }
      for(let k=0;k<5;k++){
        const x=-56+2*k,z=side*6,b=h(x,z);
        acc(x,z).box(x,b+.35,z,1.7,.8,1.5,k%2?bronze:shade);
        acc(x,z).box(x,b+.91,z,1.5,.32,1.15,marble,0,.3*k);
        col.addBox(x,z,.84,.76,0,b,b+1.02);
      }
    }
    // A sealed register under the upper landing. Reconstruct its seal from the two inscriptions.
    slab(41,0,11,24,20,jade,1.5);
    slab(41,0,11.5,25,21,marble);
    sentinel(41,0,11.5);
    slab(51,0,31,1,33,0x184c51,36);
    for(const side of [-1,1]){
      slab(41,side*8,11,23,1.8,shade,13);
      slab(30,side*6,11,2,6,marble,13);
      nav.blockRect(41,side*8,11.5,.9,0);
      nav.blockRect(30,side*6,1,3,0);
      bloom(30,11.5,side*8);
      for(let i=0;i<6;i++){
        const t=(i+.5)*Math.PI/12;
        acc(30,0).box(29,6+3.4*Math.sin(t),side*3.4*Math.cos(t),2.6,1.2,1,bronze,side*(Math.PI/2-t));
      }
      const v=acc(39,0);
      v.box(39,2.65,side*4,1,3,3,jade);
      for(let i=0;i<(side>0?3:2);i++)v.box(38.43,2.2+i*.47,side*4,.21,.22,2,gold);
    }
    for(let i=0;i<28;i++){
      const x=-36+i*2.3,z=i%2?10:-10;
      bloom(x,h(x,z),z);
      if(i%5===0)acc(x,z).prim(UNIT.cyl,x,.1,z,2.3,5,2.3,shade,0,0,1.25);
    }
    for(const s of [-1,1]){
      // Matching side balconies meet the stair at the same elevation.
      const z=s*18;
      slab(1,s*25,31,136,3,0x447376,34);
      slab(2,z,10.7,105,8,marble,1);
      for(let i=0;i<35;i++){
        const x=-78+i*.8;
        slab(x,s*12,Math.max(h(x,0),10.7),.82,8,marble);
      }
      for(let i=-6;i<=6;i++){
        const x=i*8,g=acc(x,z);
        g.box(x,10,s*14,8,1,.5,jade);
        g.box(x,11.8,s*14,8,.4,.6,marble);
        for(let k=0;k<4;k++)g.box(x-3+2*k,11.3,s*14,.3,1,.3,bronze);
        g.box(x,15.4,s*22,7,9,1.7,bronze);
        for(let row=0;row<5;row++)for(let k=-2;k<=2;k++)
          g.box(x+1.28*k,12+row*1.6,s*21,1.07,1.3,.64,(row+i+k)%3?shade:gold);
        if(i%2===0){
          pier(x,s*14,10);
          bloom(x,10.7,s*15);
          g.box(x,18,s*13,.17,11,.17,bronze);
          g.prim(UNIT.cyl,x,13,s*13,1.35,1.6,1.35,gold);
          g.prim(UNIT.cone,x,14.3,s*13,2,1.1,2,bronze);
        }
      }
      for(let i=0;i<11;i++){
        const x=-83+i*4,b=h(x,0);
        slab(x,s*8,b+1.4,1.6,1.6,marble,2.4);
        acc(x,0).prim(UNIT.cyl,x,b+1.5,s*8,2,.4,2,gold);
        if(i%2)bloom(x,b+1.7,s*8);
      }
    }
  }else{
    gate(5,0,0,12);
    // Bridge the market gallery into the central stairs at four level landings.
    for(const sign of [-1,1]){
      for(const x of [-17,17]){
        for(let j=0;j<11;j++){
          const z=sign*(14+j);
          slab(x,z,4.65-.034*j,4.6,1.01,marble);
          for(const side of [-1,1]){
            const u=x+side*2.32;
            acc(u,z).box(u,5.2-.034*j,z,.21,.21,1.04,gold);
            if(j%3===0)acc(u,z).box(u,4.73-.034*j,z,.3,1,.33,bronze);
          }
        }
      }
      for(let j=0;j<6;j++){
        const x=-25+j*9,z=sign*12.8;
        if(Math.abs(x)<9)continue;
        const b=1.05+.3*Math.min(13,22-Math.round(Math.abs(x)/1.65));
        const v=acc(x,z);
        v.box(x,b+.74,z,1.1,1.49,1.1,shade);
        v.box(x,b+1.57,z,1.44,.24,1.44,marble);
        brazier(x,b+1.76,z);
        col.addBox(x,z,.55,.55,0,b,b+1.8);
      }
      // The centre market connects to the high roofs without dropping
      // the player through the overlapping stairwell or the adjacent awnings.
      for(let i=0;i<37;i++){
        const x=-16+i*.86,z=sign*35.3,y=4.31+.3*i,v=acc(x,z);
        slab(x,z,y,.87,3.3,i%5?marble:shade);
        for(const edge of [-1,1]){
          v.box(x,y+.92,z+edge*1.56,.96,.16,.17,bronze,0,0,.34);
          if(i%3===0)v.box(x,y+.38,z+edge*1.56,.22,1.18,.22,gold);
        }
        if(i%8===0)slab(x,z,y-.6,.84,2,shade,y+.41);
      }
      slab(-17,sign*33.6,4.31,3.4,5,marble);
      slab(15.6,sign*32,15.11,2.1,9,marble);
      slab(7.4,sign*29,15.11,16,5,shade);
      for(let j=-1;j<2;j++)vines(-17+12*j,12.3+j*2,sign*23.6,11);
      for(const x of [-29,-17,-5]){
        const top=11+(x+29)/6;
        for(let k=0;k<9;k++){
          const u=x+5.72-k*.57;
          if(x===-5)break;
          slab(u,sign*29,top+2-.24*k,.59,2.4,shade);
        }
      }
      for(const x of [-30,-19,-6,7]){
        const z=sign*37;
        const v=acc(x,z);
        v.prim(UNIT.cyl,x,3.4,z,1,5,1,bronze);
        v.prim(UNIT.ico1,x,6.3,z,1.65,2,1.65,lamp);
      }
    }
    // A second order of arcades frames the submerged approach.
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const x=34+i*15,z=s*24,v=acc(x,z),b=31+i*4;
        pier(x,z,b);
        if(i===3)continue;
        v.box(x+7.5,b,z,16,2.3,6,marble,0,0,.26);
        v.box(x+7.5,b+1.6,z,16,1,6,0xb2473b,0,0,.26);
        for(let j=0;j<15;j++){
          const t=(j+.5)*Math.PI/15;
          v.box(x+7.5+7*Math.cos(t),b-9+7*Math.sin(t),z,2.2,1.66,4.2,j===7?gold:marble,0,0,t);
        }
        for(const u of [-3,0,3]){
          v.prim(UNIT.cone,x+u,b+4,z,2,8,2,0x307455);
          v.prim(UNIT.cyl,x+u,b+1,z,.5,2,.5,bronze);
        }
      }
      // Elevated watchhouses shelter the stalls. Ladders of steps reach the upper level.
      for(let i=0;i<3;i++){
        const x=-29+i*12,z=s*29,v=acc(x,z),top=11+i*2;
        for(const k of [-1,1])for(const t of [-1,1])pier(x+5*k,z+4*t*s,top);
        slab(x,z,top,12,11,marble,1);
        // A narrow tiled canopy leaves the roof centre free as a promenade.
        v.prim(UNIT.prism,x,top+.72,z-4*s,12,1.74,2.5,0xb95446);
        for(let j=0;j<9;j++)v.box(x+5-j*1.24,top-.95,z-5.61*s,.48,1.2,.16,bronze);
        v.box(x,top-.95,z-s*5.5,10,1.7,.22,jade);
        for(let j=0;j<5;j++)bloom(x-4+2*j,top,z-s*5);
      }
    }
    for(const side of [-1,1]){
      const x=-24,z=side*15;
      for(let i=0;i<16;i++){
        const u=x+(i-8)*2,b=h(u,z);
        if(i%4===0)acc(u,z).prim(UNIT.cyl,u,b+.33,z,2,2.4,2,shade);
        bloom(u,b+.8,z);
        if(i%2===0)bloom(u,b,z-side*6);
      }
      for(let i=0;i<9;i++){
        const t=i*Math.PI/4;
        acc(-4,0).prim(UNIT.ico,-4+Math.cos(t)*3,5+i*.41,side*17+Math.sin(t)*3,1,1,1,0xef7759);
      }
    }
    // A high aqueduct ties the hillside temples to the canal. Its central
    // span clears both the street and the moving boats.
    for(const side of [-1,1])for(let j=0;j<5;j++){
      const x=58,z=side*(12+j*18),v=acc(x,z);
      if(j!==2){
        const y=h(x,z);
        carvedColumn(v,x,y,z,1.72,33-y,marble,bronze);
        col.addCyl(x,z,1.85,y-1,33);
        nav.blockRect(x,z,1.8,1.8,0);
      }
      if(j===0 && side<0)continue;
      // Transfer the unsupported canal pier into the spans on either side.
      if(j===2){
        v.box(x,32,z,4.5,9,3.2,marble);
        for(let k=0;k<17;k++){
          const t=(k+.5)*Math.PI/17;
          v.box(x,14+16*Math.sin(t),z+17*Math.cos(t),4.52,2.26,3.36,shade,Math.PI/2-t);
        }
      }
      const r=j===0?12:9,centre=j===0?0:z-9*side;
      for(let k=0;k<17;k++){
        const t=(k+.5)*Math.PI/17;
        for(const [radius,color] of [[r,marble],[r+1,shade]])
          v.box(x,28+radius*Math.sin(t),centre+radius*Math.cos(t),4.5,1.3,radius*.19,color,Math.PI/2-t);
      }
      for(const [y,c] of [[39,shade],[40,gold],[41,marble]])
        v.box(x,y,centre,5.1,1.04,r*2,c);
      for(let k=-3;k<=3;k++)v.prim(UNIT.cone,x,44,centre+k*2.47,2,7,2,0x2c704d);
      if(j!==2)vines(x-2.1,39,z,18);
    }
    // Cliffside basilicas behind the civic gate break up the distant curtain.
    for(const side of [-1,1])for(let j=0;j<5;j++){
      const x=59-j*15,z=side*(76+j*5),g=acc(x,z),top=41+j*5,b=h(x,z);
      g.prim(UNIT.ico1,x,(top+b)*.5-7,z,38,top-b+18,35,j%2?0x70938b:0x728283);
      col.addBox(x,z,10,10,0,b-2,top+16);
      nav.blockRect(x,z,11,11,0);
      g.box(x,top-1,z,18,3,21,marble);
      for(let k=-2;k<=2;k++){
        g.prim(UNIT.cyl16,x-8,top+6,z+4*k,1.67,14,1.67,marble);
        g.prim(UNIT.cyl16,x+4*k,top+6,z-side*9,1.44,14,1.44,marble);
        g.prim(UNIT.cone,x+4*k,top*.72,z-side*14,4.7,15,4.7,0x306043);
      }
      g.box(x,top+13,z,19,1.67,21,marble);
      g.prim(UNIT.prism,x,top+16,z,19,5,22,0xbf5449);
      g.prim(UNIT.dome,x,top+17,z,11,13,11,marble);
      g.prim(UNIT.cone,x,top+24,z,1.88,5,1.88,gold);
    }
    // Ochre flood marks spiral around the mooring posts. The last brass
    // ring sits just above spring high water so a swimmer can read it.
    for(const sign of [-1,1])for(const centre of [-243,-124,0,111,236]){
      for(const side of [-1,1]){
        const x=centre+side*11,z=sign*7.2,v=acc(x,z);
        v.prim(UNIT.cyl16,x,1.9,z,.56,5.7,.56,0x6a3c25);
        for(let i=0;i<=8;i++)v.prim(UNIT.cyl16,x,.48*i,z,i%2?.67:.81,.13,i%2?.67:.81,i%2?marble:gold);
        v.prim(UNIT.dome,x,4.68,z,.81,1.1,.81,gold);
        col.addCyl(x,z,.31,-1,4.91);
        nav.blockRect(x,z,.3,.3,0);
      }
    }
    // A ferry berth at the west end of the flooded market.
    for(let i=0;i<7;i++){
      const x=-32+i*1.34;
      slab(x,5,.46,1.32,3.8,bronze,.33);
      for(const s of [-1,1])acc(x,5).box(x,.69,5+s*1.8,1.33,.52,.23,shade);
    }
    for(let j=0;j<3;j++){
      const r=4+2*j;
      const ring=new TorusGeometry(r,.16,4,36).toNonIndexed();
      acc(-15,0).prim(ring,-15,-.92,0,1,1,1,gold,Math.PI/2);
      ring.dispose();
    }
    for(const s of [-1,1]){
      sentinel(-4,s*17,1);
      for(const x of [-198,-69,69,171]){
        // Climb from the quay, cross a flat shop roof and descend on the far side.
        for(let i=-34;i<=34;i++){
          const X=x+i,z=s*30,y=1.12+.31*Math.min(16,34-Math.abs(i));
          slab(X,z,y,1.01,8,i%7?marble:shade);
          if(i%6===0 && y>2.2){
            slab(X,z,y-.6,1.8,7,jade,y+.3);
            bloom(X,y,z+3*s);
          }
        }
      }
      for(let i=-4;i<=4;i++){
        const x=i*44,z=-126-22*(i%2),b=h(x,z),g=acc(x,z);
        if(s===1){
          slab(x,z,b+4,37,24,shade,15);
          for(let k=-3;k<=3;k++)for(const t of [-1,1])
            g.prim(UNIT.cyl,x+k*5,b+12,z+t*9,2.4,17,2.4,marble);
          slab(x,z,b+21,37,24,marble,2);
          g.prim(UNIT.prism,x,b+24,z,39,7,25,0xcd8266);
          g.prim(UNIT.dome,x,b+26,z,15,15,15,gold);
        }
        for(const t of [-1,1]){
          const u=x+t*9;
          for(let j=0;j<6;j++)bloom(u+j*.43,1,s*22+j);
        }
      }
    }
  }
  for(const side of [-1,1]){
    const z=side*(archive?22:18);
    for(let i=archive?-4:-15;i<=(archive?4:15);i++){
      const x=i*16,g=acc(x,z),top=23;
      if(!archive && Math.abs(x)<31)continue;
      if(!archive && (Math.abs(x-88)<12||Math.abs(x-213)<12))continue;
      pier(x,z,top);
      if((!archive && x===-32)||i===(archive?4:15)||(!archive&&[64,192].includes(x)))continue;
      for(let j=0;j<15;j++){
        const a=(j+.5)*Math.PI/15;
        g.box(x+8+7.9*Math.cos(a),top-9+7.9*Math.sin(a),z,1.9,1.61,3,j===7?gold:marble,0,0,a);
      }
      g.box(x+8,top,z,16,1,4.6,jade);
      g.box(x+8,top+.75,z,16,.5,5,gold);
      if(i%3===0){
        g.box(x,top-5,z-side*1.65,2.9,8,.15,jade);
        g.box(x,top-5,z-side*1.76,1.35,1.35,.15,gold,0,0,Math.PI/4);
      }
    }
    if(!archive){
      // Short stair flights join the dry upper walks to each flooded plaza.
      for(const x of [-124,0,124]){
        for(let i=-22;i<=22;i++){
          const px=x+i*1.65,pz=side*11,top=1.05+.3*Math.min(13,22-Math.abs(i));
          const a=acc(px,pz);
          a.box(px,top-.3,pz,1.65,.6,5,marble);
          if(i%5===0 && top>1.8){
            a.box(px,top/2,pz,1.45,top-.5,4,shade);
            a.box(px,top-.72,pz,1.63,.34,4.6,gold);
            col.addBox(px,pz,.72,2,0,0,top-.6);
          }
          for(const edge of [-1,1])a.box(px,top-.17,pz+edge*2.44,1.65,.2,.14,jade);
          col.addBox(px,pz,.825,2.5,0,top-.6,top);
        }
      }
    }else{
      for(let i=0;i<56;i++){
        const x=-85+i*.8,b=h(x,0),g=acc(x,0);
        if(side===1){
          g.box(x,b-.28,0, .82,.72,16,marble);
          col.addBox(x,0,.4,8,0,b-.6,b+.08);
        }
        g.box(x+.32,b+.09,side*4,.08,.04,7,shade);
        for(let k=0;k<13;k++)g.box(x,b+.094,side*(k*.54+.39),.06,.028,.2+.12*Math.sin(i+k),bronze);
      }
      for(let i=0;i<21;i++){
        const x=-52+i*5,z=side*18,b=h(x,z),g=acc(x,z);
        g.box(x,b+2.6,z,4.8,5.4,1,shade);
        for(let row=0;row<4;row++){
          g.box(x,b+.42+row*1.28,z,4.9,.16,1.8,bronze);
          for(let k=-2;k<=2;k++){
            g.box(x+k*.85,b+1+row*1.28,z-side*.61,.7,1,.36,marble);
            for(let q=0;q<3;q++)g.box(x+k*.85,b+.82+row*1.28+q*.18,z-side*.81,.42,.06,.06,bronze);
          }
        }
        col.addBox(x,z,2.4,.9,0,b,b+5.3);nav.blockRect(x,z,2.4,.9,0);
      }
    }
  }
  if(archive){
    // Vault ribs meet at the apex. Open oculi throw light onto the register.
    for(let x=-64;x<=64;x+=16){
      const g=acc(x,0);
      for(let j=0;j<24;j++){
        const a=Math.PI*(j+.5)/24;
        const z=22*Math.cos(a),b=23+22*Math.sin(a);
        g.box(x,b,z,2.6,1.7,2.94,j%6?marble:gold,Math.PI/2-a);
        if(x<64 && (j<9||j>=15||x%32===0))
          g.box(x+8,b+.6*Math.sin(a),z+.6*Math.cos(a),14,.36,3,j%2?jade:0x379799,Math.PI/2-a);
      }
      for(const s of [-1,1]){
        g.box(x,12,s*16,.11,14,.11,bronze);
        g.prim(UNIT.cyl6,x,5,s*16,1,1.8,1,gold);
        g.prim(UNIT.cone,x,6.3,s*16,1.6,1,1.6,bronze);
      }
    }
  }else{
    // Stilt shops along the dry upper edge of the market.
    for(const s of [-1,1])for(let i=-3;i<=3;i++){
      const x=i*11,z=s*28,g=acc(x,z);
      for(const t of [-1,1])for(const u of [-1,1])
        g.box(x+t*4.5,4,z+u*3,.38,7,.38,bronze);
      g.box(x,4.1,z,10,.43,7,shade);
      g.box(x,5,z+s*2.5,9.2,2,1,bronze);
      col.addBox(x,z,5,3.5,0,3.88,4.31);
      for(let k=-4;k<=4;k++){
        g.box(x+k*1.18,7.7,z,1.19,.25,8.4,k%2?marble:i%2?jade:0xc15349,-s*.18);
        g.box(x+k*1.18,6.65,z-s*4.1,1.19,.65,.14,k%2?marble:i%2?jade:0xc15349);
        g.prim(UNIT.ico,x+k,4.76,z,1,1.2,1,k%2?0xcd6754:gold);
      }
    }
  }
  for(const o of map.objectives){
    const g=acc(o.x,o.z),y=h(o.x,o.z);
    if(archive){
      g.box(o.x,y+.66,o.z,2,1.3,1,bronze);
      g.box(o.x,y+1.4,o.z,2.3,.2,1.5,gold);
      col.addBox(o.x,o.z,1,.5,0,y,y+1.5);
    }else for(const s of [-1,1]){
      const z=o.z+s*(o.id==='C'?41:37);
      pier(o.x,z,29);
      g.prim(UNIT.dome,o.x,29,z,12,11,12,jade);
      g.prim(UNIT.cone,o.x,36,z,2,6,2,gold);
    }
  }
  if(!archive)return;
  const rays=new GeoAcc();
  for(let i=1;i<18;i+=2)rays.prim(UNIT.cone,-52+5.3*i,23,Math.sin(i*4)*7,4+i%4,48,7,0x73e9ee,.22,0,-.14);
  const sun=new Mesh(rays.build(),new MeshBasicNodeMaterial({vertexColors:true,blending:AdditiveBlending,side:DoubleSide,opacity:.014,transparent:true,depthWrite:false}));
  group.add(sun);
  const screen=new GeoAcc();
  screen.box(30,4.4,0,.7,11,6.1,jade);
  for(let i=-3;i<=3;i++)screen.box(29.55,4.4,i,.27,11,.17,gold);
  screen.box(29.4,4,0,.25,2,2,bronze,Math.PI/4);
  const door=new Mesh(screen.build(),worldMat);
  door.name='Archive seal';
  group.add(door);
  const fish=new GeoAcc();
  for(let i=0;i<24;i++){
    const x=4*Math.cos(i*4),z=1.8*Math.sin(i*17);
    fish.prim(UNIT.ico,x,.14*Math.cos(i),z,.68,.32,.18,i%2?gold:0x70e4c3);
    fish.prim(UNIT.cone,x-.36,.14*Math.cos(i),z,.34,.26,.12,bronze,0,0,-Math.PI/2);
  }
  const shoal=new Mesh(fish.build(),worldMat);
  group.add(shoal);
  const lock=col.addBox(30,0,.35,3,0,-1,10);
  let closed=true;
  return (t:number,m?:Match|null)=>{
    const sealed=!!m && m.battle.mode==='survival' && (manifests.get(m)??0)<2;
    if(sealed!==closed){
      if(sealed)col.restore(lock);
      else col.remove(lock);
      closed=sealed;
    }
    door.visible=closed;
    sun.position.z=Math.sin(t*.26)*1.1;
    shoal.position.set(14*Math.sin(t*.23),-.49+.14*Math.sin(t),5*Math.cos(t*.23));
    shoal.rotation.y=t*.23;
  };
}

const manifests=new WeakMap<Match,number>();
export const archiveStep=(m:Match)=>manifests.get(m)??0;
export function syncArchive(m:Match,step:number){
  if(Number.isInteger(step)&&step>=0&&step<=4)manifests.set(m,step);
}
export function departureTablet({x,y,z}:{x:number;y:number;z:number}){
  return Math.hypot(x-41,z)<=7&&y<=8&&x>=35&&z>=2.4;
}
const inscriptions=new WeakMap<Match,number>();
const wrongSeal=new WeakSet<Match>();
export const ledgerRules:ModeRules={
  objectives:()=>[0,1,2,3].map(defIdx=>({defIdx,owner:-1})),
  spawnCost:()=>0,canCapture:()=>false,
  focus:m=>m.objectives[((manifests.get(m)??0)+1)%4].def,
  tick(m){
    const i=manifests.get(m)??0,p=m.player;
    if(i===4||p.state!=='alive'||m.time%150>83)return;
    if(i===0&&Math.abs(p.pos.z)<7 && Math.abs(p.pos.y-m.terrain.heightAt(p.pos.x,p.pos.z))<1.6){
      const tread=Math.floor((p.pos.x+66)/7);
      if(tread>=0&&tread<3){
        const bit=1<<tread,seen=inscriptions.get(m)??0;
        if(!(seen&bit)){
          inscriptions.set(m,seen|bit);
          m.notice(['First register · A family of three requested passage.','Second register · Three boarding marks. All bear the same lantern.','Third register · Only two arrival marks. The last line has been scraped away.'][tread]);
        }
      }
    }
    if(i===2){
      if(Math.hypot(p.pos.x-41,p.pos.z)>7)return;
      if(p.pos.y>8 || p.pos.x<35 || Math.abs(p.pos.z)<2.4)return;
      if(p.pos.z<0){
        if(!wrongSeal.has(m)){wrongSeal.add(m);m.notice('Two bars · the number of arrivals. Find the departure mark opposite.');}
        return;
      }
    }
    const o=m.objectives[(i+1)%4];
    if(Math.hypot(p.pos.x-o.def.x,p.pos.z-o.def.z)>o.def.r)return;
    manifests.set(m,i+1);
    o.owner=m.opts.playerTeam;
    const paired=i===2?compareRegisters('departure'):'';
    m.notice(paired||['Three bars mark the departures. Compare the register at C.','Two arrivals. The seal at D has opened. Stand beside the departure mark.','A family name survives in the margin. Return to A.','Records delivered to the temple.'][i]);
  },
  status(m){
    const t=m.time%150;
    const target=manifests.get(m)===2?'D · choose the departure tablet': ['B','C','D','A','home'][manifests.get(m)??0];
    return t>83?'Archive flooded · reopens in '+Math.ceil(150-t)+'s':'Find '+target+' · tide in '+Math.ceil(83-t)+'s';
  },
  verdict:m=>manifests.get(m)===4?{winner:m.opts.playerTeam,reason:'The missing list recovered'}:
    m.time>=m.duration?{winner:1-m.opts.playerTeam,reason:'Expedition recalled'}:null
};
