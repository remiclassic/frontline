import { scenicTrees } from '../ScenicTrees';
import { Color, Mesh, type Group } from 'three/webgpu';
import type { Match } from '../../sim/Match';
import { worldMat } from '../../render/Look';
import type { MapDef } from '../MapDef';
import type { ColliderWorld } from '../Colliders';
import type { DynamicWorld } from '../Dynamic';
import type { NavGrid } from '../NavGrid';
import type { WonderSite } from '../Wonders';
import { GeoAcc, UNIT } from '../Geo';

export function silt(base:MapDef):MapDef {
  const points:[string,number,number][]=[
    ['Dry Riverbed',-208,27],['Caravan Market',-101,-69],['Ancient Aqueduct',0,0],
    ['Oasis Palace',107,73],['Seed Vault',208,-26],
  ];
  return {...base,id:'silt',name:'Silt Gardens',size:750,biome:'Southern Expanse',
    description:'Take the Ancient Aqueduct to restart the waterwheels. Hold the red circle for the caravan cistern or teal for the seed nursery.',
    modes:['conquest','koth','tdm','sandbox'],koth:2,
    terrain:{...base.terrain,seed:7821,border:86,siteMin:8,siteMax:8,
      ponds:[{x:83,z:124,r:23,depth:2},{x:151,z:39,r:19,depth:1.8}],
      hills:[{x:-130,z:106,h:21,r:44},{x:122,z:-135,h:18,r:56},{x:49,z:241,h:27,r:69}]},
    hq:[{x:-324,z:0},{x:324,z:0}],
    objectives:points.map(([name,x,z],i)=>({id:'ABCDE'[i],name,x,z,r:22,site:'plaza'})),
    roads:[[[-324,0],[-208,27],[-107,8],[0,0],[107,-8],[208,-26],[324,0]],
      [[-208,27],[-164,-54],[-101,-69],[-40,-50],[0,0],[46,63],[107,73],[192,78],[208,-26]],
      [[-101,-69],[-77,-140],[12,-114],[107,-8]],[[-107,8],[-81,101],[21,99],[107,73]]],
    props:points.flatMap(([,x,z])=>[{k:'crates',x:x-14,z:z+20,s:3},{k:'barrels',x:x+18,z:z-9,s:3}]),
    fields:[],trenches:[],groves:points.map(([,x,z])=>({x,z,r:38,clear:true})),
    paint:[{x:105,z:75,r:65,key:'fieldA'},{x:22,z:12,r:18,key:'fieldA'}],
    palette:{...base.palette,fieldA:0x849f43},
    water:{color:0x16a9af,opacity:.89},
    lighting:{sun:0xffe6be,sky:0xd4eaff,fog:.78,exposure:1},
  };
}

const redSeal=0x9f3b2e;
const sand=0xd39764, cream=0xffda99, brick=0xab6140, ivory=0xffefc9;
const gold=0xfeba44, bronze=0x7b4326, teal=0x0a7683, shade=0x40323a;
const sides=[-1,1], pi=Math.PI;
export function buildSilt(site:Omit<WonderSite,'vista'>,col:ColliderWorld,nav:NavGrid,dyn:DynamicWorld,group:Group){
  const y=site.h(0,0), acc=site.acc;
  function solid(x:number,z:number,w:number,d:number,h:number,c:number){
    acc(x,z).box(x,y+h/2-1,z,w,h+2,d,c);
    col.addBox(x,z,w/2,d/2,0,y-2,y+h);
    nav.blockRect(x,z,w/2,d/2,0);
  }
  function arch(x:number,z:number,h:number,r:number,d:number){
    const a=acc(x,z);
    for(let j=0;j<15;j++){
      const t=(j+.5)*pi/15;
      a.box(x+r*Math.cos(t),y+h+r*Math.sin(t),z,r*.25,r*.27,d,j===7?gold:j%2?sand:cream,0,0,t);
    }
    a.box(x,y+h+r+1,z,r*2.5,1.36,d,cream)
      .box(x,y+h+r+1.73,z,r*2.5,.22,d+.2,teal);
    col.addBox(x,z,r*1.25,d*.5,0,y+h+r-.4,y+h+r+1.84);
  }
  function villa(x:number,z:number,h:number,dome=false){
    const a=acc(x,z);
    solid(x,z,10,9,h,sand);
    a.box(x,y+h-.62,z,10.4,.3,9.4,brick).box(x,y+h,z,11,.47,10,ivory)
      .box(x,y+h+.32,z,10.7,.19,9.7,teal);
    for(const s of sides){
      for(const t of sides)a.box(x+s*4.64,y+h/2,z+t*4.12,1,h+1.5,1,cream);
      for(let v=2;v<h-1;v+=4){
        for(const u of [-3,0,3]) {
          a.box(x+u,y+v,z+s*4.52,1.65,2.3,.13,shade)
            .box(x+u,y+v+.01,z+s*4.63,.1,2.4,.18,gold)
            .box(x+u,y+v-1.19,z+s*4.72,2,.27,.67,ivory)
            .box(x+s*5.02,y+v,z+u, .16,2.3,1.38,teal);
        }
      }
    }
    if(dome)a.prim(UNIT.cyl16,x,y+h+1,z,8,1.3,8,cream)
      .prim(UNIT.dome,x,y+h+1.5,z,8,8,8,teal)
      .prim(UNIT.cone,x,y+h+6,z,.86,2.8,.86,gold);
  }
  function bed(x:number,z:number){
    solid(x,z,3,8,.79,brick);
    const a=acc(x,z);
    a.box(x,y+.81,z,3.26,.26,8.28,cream);
    for(let j=0;j<20;j++){
      const u=x+Math.sin(j*4),v=z-3.6+j*.37;
      a.prim(UNIT.ico,u,y+1.1,v,1.45,1.35,1.36,j%2?0x678932:0x226f44)
        .prim(UNIT.ico,u,y+1.65,v,.73,.52,.61,j%3?0xed3779:0xffb936);
    }
  }
  // Dry west bank and its textile market.
  for(const s of sides){
    for(let i=-4;i<=4;i++){
      const x=-208+i*7,z=27+s*(8+3*Math.sin(i*.95));
      solid(x,z,5,1.8,1.1+Math.sin(i*5+s)*.87,sand);
      if(i%3===0)acc(x,z).prim(UNIT.cyl,x,y+1.6,z,1.6,4.7,1.6,cream);
    }
    villa(-228,27+s*24,7);
    for(const i of [-1,0,1]){
      const x=-101+14*i,z=-69+s*12,a=acc(x,z);
      solid(x,z,8,2,1,bronze);
      for(const t of sides)a.box(x+t*3.8,y+2,z,.22,4,.22,bronze);
      for(let j=-4;j<=4;j++)a.prim(UNIT.prism,x+j,y+3.75,z,6,1.34,1,j%2?brick:ivory,0,pi/2)
        .prim(UNIT.ico,x+j*.8,y+1.17,z,.9,.6,1.21,j%3?0xf5922f:0x8cb443);
      villa(x,-69+s*26,6+2*(i+1));
    }
    for(const i of [-1,0,1]){
      villa(107+s*22,73+i*12,13-i*4,i<0);
      bed(107+s*11,73+i*12);
      villa(208+s*21,-26+i*12,6+(i+1)*2);
    }
    if(s<0)villa(-37,-27,10);
    if(s<0)villa(-38,-12,6);
    if(s>0)for(let j=0;j<2;j++)bed(15+j*4,3-j*9);
  }
  villa(107,49,24,true);
  // Recessed seed store beneath a sand-covered terrace with a clerestory.
  solid(208,-52,26,2,8,sand);
  for(const s of sides){
    solid(208+s*12,-42,2,20,8,sand);
    solid(208+s*8,-33,8,2,8,cream);
    for(let j=0;j<4;j++){
      const x=208+s*10,z=-38-j*3;
      solid(x,z,1.7,2.7,2,bronze);
      for(let k=0;k<3;k++)acc(x,z).prim(UNIT.cyl6,x,y+2.52,z+k*.74-.74,.68,1,.68,k===1?teal:brick);
    }
  }
  const vault=acc(208,-42);
  vault.box(208,y+7.5,-42,26,1,20,cream).box(208,y+8.3,-42,23,.75,17,sand)
    .box(208,y+6,-33,8,2,2,teal);
  col.addBox(208,-42,13,10,0,y+7,y+8.68);
  col.addBox(208,-33,4,1,0,y+5,y+7);
  function flowerWall(x:number,z:number,H:number,n:number,base=0){
    const a=acc(x,z);
    for(let i=0;i<n;i++){
      const px=x+i*.75,py=y+H+.25*Math.sin(2*i),pz=z+.24*Math.sin(i*7);
      a.prim(UNIT.ico,px,py,pz,1.51,.95,1.53,[0x41743b,0x6d9b24,0x326c32][i%3],0,i);
      for(let k=0;k<3;k++){
        const hue=base||[0xe4256d,0xe668aa,0xffafb7][(i+k)%3];
        a.prim(UNIT.ico,px+.29*Math.cos(i+k*2),py+.41-.19*k,pz+.28*k,.42,.35,.46,hue);
      }
      if(!(i%4)){
        a.prim(UNIT.ico,px,py-.72,pz+.37,.75,1.9,.83,0x478539);
        a.prim(UNIT.ico,px,py-.9,pz+.72,.58,.7,.53,base||0xff3377);
      }
    }
  }
  const datePalm=scenicTrees('palm');
  function palm(x:number,z:number,H:number,base=0){
    const a=acc(x,z),Y=y+base+H;
    datePalm(a,x,y+base,z,H,x+z,base?1:0);
    if(!base)col.addCyl(x,z,.3,y,Y);
  }
  function banner(x:number,z:number,H:number,height:number,color:number){
    const a=acc(x,z);
    a.box(x,y+H,z,2.55,.19,.28,gold)
      .box(x,y+H-height/2,z,2,height,.13,color)
      .box(x,y+H-height,z,1.41,1.41,.12,color,0,0,pi/4)
      .box(x,y+H-height*.5,z+.086,.085,height*.65,.06,gold);
    for(const s of sides)for(let j=0;j<3;j++){
      a.prim(UNIT.ico,x+s*.29,y+H-height*.33-j*.49,z+.13,.27,.86,.13,ivory,0,0,-s*.81);
    }
  }
  function arcade(x:number,z:number,H:number,count:number){
    const a=acc(x,z);
    for(let j=0;j<=count;j++){
      const px=x+4*j;
      a.prim(UNIT.cyl,px,y+H+2.25,z,.79,4.5,.79,ivory)
        .box(px,y+H+4.1,z,1,.4,1,cream)
        .box(px,y+H+.31,z,1.19,.61,1.19,cream);
      if(j<count){
        for(let i=0;i<9;i++){
          const t=(i+.5)*pi/9;
          a.box(px+2+1.92*Math.cos(t),y+H+4.3+1.92*Math.sin(t),z,.53,.74,.91,i%2?sand:ivory,0,0,t);
        }
      }
    }
    a.box(x+2*count,y+H+6.42,z,4*count+1,.61,1.62,cream);
    flowerWall(x,z+.49,H+6.9,Math.ceil(4*count/.75));
  }
  vault.box(208,y+.006,-42,22,.08,18,0x965637);
  const light=new Color(3.2,1.76,.58);
  // Keep the seed shelves above the old flood line. Clay jars are grouped
  // by the red and turquoise seals of the two communities.
  for(const s of sides){
    for(let j=0;j<4;j++){
      const x=208+s*9.7,z=-38-j*3;
      for(let k=0;k<2;k++){
        vault.box(x,y+3.2+k*1.41,z,2.2,.14,3,cream);
        for(let u=-1;u<=1;u++){
          vault.prim(UNIT.ico,x-s*.46,y+3.85+k*1.41,z+.89*u,.77,1.11,.74,u===0?brick:sand)
            .prim(UNIT.cyl,x-s*.46,y+4.33+k*1.41,z+.89*u,.48,.23,.48,s<0?redSeal:teal);
        }
      }
      vault.box(x-s*1.05,y+3,z-1.45,.21,6,.23,bronze);
    }
    for(const z of [-35,-42,-49]){
      const x=208+s*6.4;
      solid(x,z,1,1,7,cream);
      vault.box(x,y+.34,z,1.5,.68,1.5,brick)
        .box(x,y+6.3,z,1.5,.76,1.5,gold)
        .box(x-s*.79,y+3.3,z,.57,.91,.64,light)
        .box(x-s*.79,y+3.88,z,.76,.28,.82,bronze);
    }
    banner(208+s*6.3,-32,7.5,5.2,s<0?redSeal:teal);
    banner(208+s*4,-50.6,6.2,4.1,s<0?redSeal:teal);
  }
  for(let j=0;j<12;j++){
    const t=j*pi/6;
    vault.box(208+2.65*Math.cos(t),y+3.6+2.65*Math.sin(t),-50.82,.43,1.42,.25,gold,0,0,t);
  }
  vault.box(208,y+3.5,-50.84,.19,3.3,.33,light);
  for(let j=0;j<3;j++)for(const s of sides)vault.prim(UNIT.ico,208+s*.56,y+3+j*.76,-50.87,.6,1.35,.31,gold,0,0,-s*.84);
  for(let j=0;j<9;j++){
    const z=-34-j*1.86;
    vault.box(208,y+.09,z,6,.12,1.84,j%2?0x174f63:0x145e69)
      .box(208,y+.17,z,1.13,.045,1.13,bronze,0,pi/4);
    for(const s of sides)vault.box(208+s*2.82,y+.18,z,.14,.04,1.85,gold);
  }
  solid(208,-47,5.6,1.8,1.32,bronze);
  for(let j=-2;j<=2;j++){
    vault.prim(UNIT.cyl,208+j,y+1.46,-47,.86,.21,.86,ivory)
      .prim(UNIT.ico,208+j,y+1.67,-47,.73,.34,.73,j%2?0x83bf37:0xe9881f);
  }
  for(const z of [-35,-42,-49]){
    vault.box(208,y+6.84,z,15,.4,.95,bronze)
      .prim(UNIT.cyl,208,y+5.93,z,.12,1.68,.12,bronze)
      .prim(UNIT.cyl,208,y+5.1,z,1.41,.94,1.41,light)
      .prim(UNIT.cyl,208,y+4.59,z,1.63,.18,1.63,bronze);
  }
  // Hand-cut corner blocks on the high aqueduct. Above each keystone
  // an inlaid fan repeats the radial pattern on the distribution pads.
  for(const s of sides){
    const x=s*9.3,z=-10;
    const a=acc(x,z);
    for(let k=0;k<8;k++){
      for(const e of sides){
        const X=x+e*1.59;
        a.box(X,y+.73+k*1.28,z,.42,1.2,1.61,k%2?sand:cream)
          .box(X,y+1.24+k*1.28,z,.49,.13,1.86,ivory);
      }
    }
    for(let k=0;k<11;k++){
      const t=k*pi/10;
      a.box(x+1.49*Math.cos(t),y+10.35+1.49*Math.sin(t),z,.56,.38,1.48,k%2?bronze:gold,0,0,t);
    }
    for(let k=0;k<13;k++){
      const t=k*pi/6.5;
      a.prim(UNIT.ico1,x+1.39*Math.cos(t),y+10.26+.19*Math.sin(k*4),z+.72*Math.sin(t),.92,.82,.73,k%2?0x559339:0x79972e);
      for(let n=0;n<3;n++)a.prim(UNIT.ico,x+1.39*Math.cos(t)+n*.1,y+10.42-n*.22,z+.97*Math.sin(t),.26,.23,.28,k%2?0xff4b9a:0xffcc7b);
    }
  }
  // The upper spring cuts a sequence of scalloped sandstone scarps
  // above the arcade. Miners left dark seams between the beds.
  for(let j=0;j<37;j++){
    const x=(j-18)*3.1,z=-78+3.7*Math.sin(j*.5),Y=site.h(x,z),a=acc(x,z);
    const H=9+7*Math.sin(j*.76)+2.6*Math.cos(j*.39);
    a.prim(UNIT.cyl6,x,Y+H*.41,z,8,H+9,9,j%2?0xad6445:0xb16747,0,j,.05)
      .prim(UNIT.cyl6,x,Y+H*.91+4.61,z,8.46,1.18,9.54,0xeca874,0,j,.05)
      .prim(UNIT.cyl6,x,Y+H*.91+3.68,z,8.51,.77,9.38,0x753f35,0,j,.05);
    col.addCyl(x,z,3.8,Y-5,Y+H+4.7,0);
    nav.blockRect(x,z,3.8,3.8,0);
    if(j%4===1)palm(x,z,8,Y-y+H*.91+5);
  }
  // West bank: stepped clay retaining walls above a broken intake.
  for(let i=0;i<4;i++){
    const x=-19-i*5,h=1.02+i*1.5;
    solid(x,9,5,19,h,brick);
    const a=acc(x,9);
    for(let j=0;j<12;j++){
      const z=.29+1.59*j;
      a.box(x,y+h,z,5.04,.27,1.55,j%2?sand:cream)
        .prim(UNIT.ico,x+2,y+h+.47,z,.91,.92,1.67,j%2?sand:cream,0,0,.25);
      if(j%3===1)a.prim(UNIT.ico,x+1,y+h+.5,z,1.4,.94,.76,0xb08b42);
    }
  }
  // Place a descending two-colour arcade behind the sluice house.
  for(let i=-5;i<=4;i++){
    const x=i*16+8,z=-36,a=acc(x,z),H=16-i*1.1;
    const floor=Math.min(site.h(x,z),y)-6;
    a.box(x,(floor+y+H)/2,z,3.6,y+H-floor,4.4,sand);
    for(const h of [1,H-1,H])a.box(x,y+h,z,4.2,.72,5,cream);
    banner(x,z+2.46,H+5.5,6.4,i%2?0xa23729:teal);
    col.addBox(x,z,1.8,2.2,0,floor,y+H);
    nav.blockRect(x,z,1.8,2.2,0);
    if(i<4){
      arch(x+8,z,H-.55,6.4,4);
      a.box(x+8,y+H+8.24,z,16,.24,4.33,ivory);
      for(let k=0;k<12;k++)a.box(x+1+k*1.23,y+H+7.52,z+2.12,.48,.55,.27,brick);
    }
  }
  // Tiered palms and citrus terraces frame the intact eastern palace.
  for(let i=0;i<3;i++){
    const x=33,z=-14-i*10,H=4+i*7;
    solid(x,z,21,10,H,sand);
    acc(x,z).box(x,y+H,z,21.7,.58,10.6,ivory);
    arcade(23,z+4,H,5);
    flowerWall(23,z+5,H+.7,28);
    for(const s of sides)palm(x+s*8,z,7+i,H);
  }
  villa(32,-45,32,true);
  villa(46,-39,25);
  villa(54,-26,18,true);
  for(const s of sides){
    const x=s*9.54;
    solid(x,-13.68,3.74,4.9,10,cream);
    const a=acc(x,-14);
    a.box(x,y+10,-13.68,4.15,.48,5.3,ivory)
      .box(x,y+10.49,-13.68,3.71,.47,4.77,teal)
      .box(x,y+11.4,-13.68,3.3,1.5,4.33,shade)
      .box(x,y+12.15,-13.68,4,.28,5.3,cream)
      .prim(UNIT.cone4,x,y+13,-13.68,5.74,1.67,6.92,teal,0,pi/4)
      .prim(UNIT.cone,x,y+14.23,-13.68,.38,1.82,.38,gold);
    for(let k=-2;k<=2;k++)a.box(x+k*.78,y+11.4,-11.52,.21,1.6,.3,cream);
    banner(x,-11.1,9.53,5.8,teal);
    flowerWall(x-1.4,-10.78,1.64,5);
    for(const z of [-26,8])palm(s*21,z,10);
  }
  // Market awning in the shelter of the west sluice.
  const stall=acc(-12,-4);
  for(const s of sides)for(const t of sides){
    stall.box(-12+s*4,y+2,-4+t*2,.14,4,.14,bronze);
  }
  solid(-12,-4,8,1.45,1,bronze);
  for(let j=-5;j<=5;j++){
    stall.prim(UNIT.prism,-12+j*.83,y+3.94,-4,5.6,1.54,.83,j%2?0xad3e27:ivory,0,pi/2)
      .box(-12+j*.83,y+2.99,-1.32,.84,.4,.17,j%2?brick:cream);
    if(Math.abs(j)<5){
      stall.prim(UNIT.cyl,-12+j*.83,y+1.2,-4,.73,.48,.73,brick)
        .prim(UNIT.ico,-12+j*.83,y+1.49,-4,.69,.45,.73,j%3?0xff9322:0x88a52c);
    }
  }
  // Baskets of dates, citrus and herbs beneath the awning.
  for(let k=-4;k<=4;k++){
    const x=-12+k*.82;
    stall.prim(UNIT.cyl,x,y+1.38,-4,.78,.07,.78,cream);
    for(let n=0;n<11;n++){
      const t=n*2.41;
      stall.prim(UNIT.ico,x+.28*Math.sin(t),y+1.49+.15*Math.sin(n*7),-4+.28*Math.cos(t),.22,.23,.21,k%3===0?0x829d32:k%2?0xfaad20:0xae3a25);
    }
    for(const Z of [-3.41,-4.55])stall.box(x,y+.49,Z,.73,.87,.38,k%3?brick:sand)
      .box(x,y+.71,Z,.82,.23,.49,bronze);
    stall.prim(UNIT.cone4,x,y+2.71,-1.32,.37,.56,.38,k%2?redSeal:cream,pi);
  }
  for(let i=0;i<6;i++){
    const X=-15.44+i*1.39;
    stall.box(X,y+3.21,-1.71,.067,1.18,.067,bronze)
      .prim(UNIT.cyl6,X,y+2.63,-1.71,.36,.48,.36,light)
      .prim(UNIT.cone4,X,y+2.96,-1.71,.63,.27,.63,bronze);
  }
  banner(-12,-1.22,4.8,2.3,0x982528);
  // A mirror of standing water remains even before the sluices open.
  const mirror=acc(0,6);
  mirror.box(0,y+.044,6,8.61,.084,34,0x248d87);
  for(let i=0;i<83;i++){
    const x=Math.sin(i*9.348)*3.2,z=-10+i*.397;
    mirror.box(x,y+.095,z,.45+(i%7)*.26,.018,.12+.007*i,i%3?0x45b7ae:0x6ed1ce);
    if(i%6===3){
      mirror.prim(UNIT.cyl,x,y+.103,z,.64,.046,.72,0x548d3c);
      for(let k=0;k<6;k++){
        const t=k*pi/3;
        mirror.prim(UNIT.ico,x+.09*Math.cos(t),y+.21,z+.09*Math.sin(t),.19,.27,.21,k%2?0xff9bb1:ivory,0,t,.4);
      }
    }
  }
  for(const s of sides)for(let j=0;j<16;j++){
    const x=s*4.52,z=-9.8+j*2.12;
    if(Math.abs(z)<2.4)continue;
    mirror.box(x,y+.42,z,.42,.73,2.08,sand)
      .box(x,y+.82,z,.55,.19,2.08,ivory);
    for(const t of sides){
      mirror.box(x,y+.41,z+.43*t,.45,.54,.52,brick)
        .box(x,y+.46,z+.43*t,.48,.42,.11,gold);
    }
    for(const t of sides){
      const Z=z+t*.5;
      for(let k=0;k<7;k++){
        const u=k*pi/6;
        mirror.box(x,y+.41+.311*Math.sin(u),Z+.363*Math.cos(u),.56,.106,.17,cream,-u);
      }
      mirror.box(x,y+.31,Z,.49,.31,.55,brick)
        .box(x,y+.41,Z,.51,.21,.21,gold,pi/4)
        .box(x,y+.61,Z,.53,.09,.09,ivory,pi/4);
    }
    if(j%3===0){
      mirror.box(x,y+.57,z,.8,1.22,.88,cream).box(x,y+1.18,z,1,.23,1.09,ivory);
      if(j%2)flowerWall(x-.31,z,1.58,2);
    }
    col.addBox(x,z,.27,1.06,0,y,y+.91);
    nav.blockRect(x,z,.27,1.06,0);
  }
  // Vault entrance on the far bank, framed by broken terrace walls.
  const west=acc(-24,-24);
  for(const s of sides){
    const x=-26+s*6;
    solid(x,-21,2,4,10,cream);
    west.box(x,y+1,-21,2.6,1.9,4.4,brick)
      .box(x,y+10,-21,2.7,.61,4.7,ivory);
    banner(x,-18.81,9.87,5.6,redSeal);
  }
  solid(-26,-22,10,1,9,shade);
  for(let j=0;j<9;j++){
    const t=(j+.5)*pi/9;
    west.box(-26+5.2*Math.cos(t),y+8+5.2*Math.sin(t),-21,.96,1.91,3.59,gold,0,0,t)
      .box(-26+6.3*Math.cos(t),y+8+6.3*Math.sin(t),-21,1.32,2.38,3.61,cream,0,0,t)
      .box(-26+2.42*Math.cos(2*t),y+6.4+2.42*Math.sin(2*t),-21.35,.38,1.79,.38,gold,0,0,2*t);
  }
  for(let j=0;j<5;j++){
    const H=11+j*1.2,X=-58+j*10;
    villa(X,-43,H,j===1);
  }
  // Sandstone wharf with inset tile runs, storage jars and mooring posts.
  for(const s of sides){
    const a=acc(s*8,12);
    for(let j=0;j<22;j++){
      const z=-9.8+j*1.74;
      for(let i=0;i<3;i++)a.box(s*(5.94+1.97*i),y+.024,z,1.94,.09,1.7,[0xd6a57e,0xdab58b,0xd6a778,0xe2b78a][(j*3+i)%4]);
      a.box(s*10.82,y+.06,z,.22,.13,1.7,ivory);
    }
  }
  for(let j=0;j<4;j++){
    const x=-11.9+1.4*Math.sin(j*2.5),z=18+j*2.53,H=.61+.51*Math.cos(j)*Math.cos(j);
    const a=acc(x,z);
    a.prim(UNIT.ico1,x,y+H*.63,z,H,H*1.5,H,brick)
      .prim(UNIT.cyl,x,y+H*1.31,z,H*.62,H*.19,H*.62,sand)
      .prim(UNIT.cyl,x,y+H*1.41,z,H*.5,H*.04,H*.5,shade);
  }
  // Flower baskets trail down the wet side of the wharf. Clay cistern
  // jars on the other side still show the old blue high-water mark.
  for(const s of sides)for(const z of [3.1,9.3,15.62,21.8]){
    const x=4.53*s,a=acc(x,z);
    a.box(x,y+1.16,z,.98,.8,.99,sand)
      .box(x,y+1.63,z,1.11,.18,1.08,ivory)
      .box(x,y+1.73,z,1.14,.07,1.14,teal);
    for(let k=0;k<14;k++){
      const t=k*pi/7,X=x+.63*Math.sin(t),Z=z+.64*Math.cos(t),Y=y+1.89+.12*Math.cos(k*7);
      a.prim(UNIT.ico,X,Y,Z,.39,.63,.31,k%3?0x416816:0x74972b,0,t,-.72)
        .prim(UNIT.ico,X,Y+.21,Z,.29,.27,.35,k%3?0xea1b61:0xffafbe,0,t);
      if(k%4===0)for(let n=0;n<5;n++){
        const u=X+.15*Math.sin(n*.56);
        a.prim(UNIT.ico,u,Y-n*.21,Z,.23,.34,.34,0x739724,0,t,.27)
          .prim(UNIT.ico,u+.13*s,Y-n*.21,Z+.16,.2,.24,.22,n%2?0xffaea4:0xdc1253);
      }
    }
  }
  for(const s of sides)for(let i=0;i<32;i++){
    const z=-8.74+i*.96,x=s*10.51,a=acc(x,z);
    a.box(x,y+.076,z,.38,.057,.924,bronze)
      .box(x,y+.117,z,.19,.046,.19,i%2?cream:teal,0,pi/4);
    if(i%3===0)continue;
    for(let k=0;k<6;k++){
      const X=s*(5.36+.83*k);
      a.box(X,y+.081,z,.08+.017*k,.017,.05,0xbf906c,0,i+k);
    }
  }
  for(let n=0;n<5;n++){
    const x=-17.4,z=3.2+n*4.5,a=acc(x,z);
    a.prim(UNIT.cyl16,x,y+.47,z,2.61,1.1,2.61,sand)
      .prim(UNIT.cyl16,x,y+1.01,z,2.71,.12,2.71,teal)
      .prim(UNIT.cyl16,x,y+1.14,z,2.82,.17,2.82,cream)
      .prim(UNIT.cyl6,x,y+2.34,z,.37,2.37,.37,bronze);
    for(let k=0;k<15;k++){
      const t=k*2.41,X=x+1.07*Math.sin(t),Z=z+1.07*Math.cos(t),Y=y+3.65+.7*Math.sin(1.78*k);
      a.prim(UNIT.ico,X,Y,Z,2.17,1.9,2.04,k%2?0x597e29:0x2d6120,0,t);
      for(let j=0;j<3;j++)a.prim(UNIT.ico1,X+.88*Math.sin(t+j*.34),Y+j*.33-.56,Z+.88*Math.cos(t+j*.34),.36,.36,.36,j?0xff9615:0xffca20);
    }
    col.addCyl(x,z,1.37,y,y+1.23,0);nav.blockRect(x,z,1.37,1.37,0);
  }
  // Twin spillways, their bronze ratchets, axle bearings and gatehouse.
  const mill=acc(0,-12);
  mill.box(0,y+10,-13.4,16,.77,1.55,cream)
    .box(0,y+10.57,-13.4,16,.27,1.6,teal)
    .box(0,y+5.23,-10.9,1.43,10.44,1.54,bronze)
    .box(0,y+5.23,-10.06,.47,10.44,.23,gold)
    .box(0,y+10.6,-10.9,2.23,.88,2.23,gold)
    .prim(UNIT.cone4,0,y+11.49,-10.9,3.42,1.18,3.42,bronze,0,pi/4)
    .prim(UNIT.ico,0,y+12.41,-10.9,.74,.82,.74,gold);
  for(const s of sides){
    const x=s*4.06;
    mill.box(x,y+3.25,-10.67,4.54,.81,1.88,bronze)
      .box(x,y+5.27,-10.68,7,.59,.51,gold)
      .box(x,y+5.27,-10.32,6.71,.21,.27,bronze);
    for(const t of sides){
      const u=x+t*1.85;
      mill.box(u,y+1.96,-10.41,.64,4.14,1.67,bronze)
        .box(u,y+3.78,-10.38,.85,.27,1.82,gold)
        .box(u,y+.61,-10.38,1,.79,1.94,cream);
      col.addBox(u,-10.41,.33,.86,0,y,y+4.08);
    }
    for(let i=0;i<10;i++){
      const u=x-1.39+i*.31;
      mill.box(u,y+1.78,-9.85,.31,3.36,.38,[0x29a2b0,0x8adfe9,0x63d4df,0x2ab5c7][i%4],.16,0,0)
        .prim(UNIT.ico,u,y+.25,-9.56,.81,.58+.26*Math.sin(i),1.16,0xbcebef);
    }
  }
  col.addBox(0,-10.9,.78,.78,0,y,y+11);
  // The first terrace is reached by a limestone stair east of the outlet.
  for(let j=0;j<14;j++){
    const z=-1.3-j*.56,H=(j+1)*.32;
    mill.box(28,y+H/2,z,6,H,.58,cream)
      .box(28,y+H,z,6.05,.11,.6,ivory);
    col.addBox(28,z,3,.28,0,y,y+H+.055);
  }
  nav.blockRect(28,-4.91,3,3.88,0);
  for(let j=0;j<3;j++){
    const X=18+j*3;
    solid(X,12,2.7,10,1.18+j*.85,cream);
    for(let k=0;k<7;k++){
      const Z=7.93+1.29*k;
      flowerWall(X-.78,Z,1.58+j*.85,3,[0x9f68de,0xffcf27,0xdd3271][j]);
    }
  }

  // The dry portal still bears the seed emblem seen again in the vault.
  west.box(-26,y+10,-21.64,7,3,.31,shade)
    .box(-26,y+6.3,-21,.18,3.83,.29,gold);
  for(const s of sides){
    for(let j=0;j<3;j++)west.prim(UNIT.ico,-26+s*.59,y+5.9+j*.7,-20.93,.46,1.39,.19,gold,0,0,-s*.78);
    for(let j=0;j<4;j++)west.box(-26+s*(j+.5),y+1.7,-21.1,.93,3.27,.24,bronze);
  }
  // Retaining pools lead down from each arcade to the lower palms.
  for(let j=0;j<3;j++){
    const x=23.3,z=-8.4-j*10,H=4+j*7;
    for(let i=0;i<12;i++){
      const u=x+i*.24;
      const a=acc(x,z);
      a.box(u,y+H*.54,z,.25,H*.92,.27,[0x52c4c7,0x98e4df,0x3eadbb,0x239f99][i%4],.044)
        .prim(UNIT.ico,u,y+.45,z+.32,.62,.41+.36*Math.sin(i*4),.96,0xb0f2eb);
    }
    for(const k of sides){
      const u=x+1.3+k*1.61;
      acc(x,z).box(u,y+H*.5,z,.35,H,.67,cream)
        .box(u,y+H,z,.63,.51,.85,gold);
    }
  }
  for(let i=0;i<7;i++){
    const x=-55+i*10, z=-63-7*Math.sin(i*2);
    const a=acc(x,z);
    const H=14+i%3*6.3;
    a.prim(UNIT.ico,x,y+4,z,31,H,24,brick)
      .prim(UNIT.cyl6,x,y+7,z,15,H,15,sand)
      .prim(UNIT.cyl6,x,y+8+H*.5,z,16,1.2,16,cream);
    col.addCyl(x,z,11,y-15,y+8+H*.5,0);
    nav.blockRect(x,z,10,10,0);
  }
  for(const z of [-27,-16,2]){
    palm(z===2?24:19,z,9+Math.sin(z)*3);
  }
  for(let k=0;k<6;k++){
    const x=6.6+.8*Math.cos(2.5*k),z=15.7+1.59*k;
    flowerWall(x,z,.71,2,0xdc2171);
  }
  for(const s of sides){
    const a=acc(s*7,13);
    for(let i=0;i<7;i++){
      const x=s*(5.59+.94*Math.cos(i*3.6)),z=10+i*.48;
      if(s<0){
        a.box(x,y+.42,z,.84,.84,.83,bronze,0,i*.64);
        for(const t of sides)a.box(x,y+.41,z+t*.31,1,.92,.075,gold);
      }else a.prim(UNIT.ico,x,y+.52,z,.7,1.22,.77,sand);
    }
  }

  const make=(a:GeoAcc)=>{
    const mesh=new Mesh(a.build(),worldMat);
    group.add(mesh);
    return mesh;
  };
  // Bidirectional sluice lanes. Snowmelt throws a trail of drifting
  // petals and broken specular streaks around the bridge piers.
  const drift=[0,1,2].map(n=>{
    const patch=new GeoAcc();
    for(let j=0;j<24;j++){
      const x=3.49*Math.sin(j*2.64+n*1.3),z=1.52+j*.99;
      patch.prim(UNIT.ico,x,.22,z,.81,.038,.16,j%3?0x7ac1c8:0xbcebe2,0,.27*Math.cos(j));
      if(j%4===0){
        patch.prim(UNIT.cyl,x,.24,z,.63,.04,.66,0x487834);
        for(let k=0;k<8;k++){
          const t=k*pi/4;
          patch.prim(UNIT.ico,x+.13*Math.sin(t),.34,z+.13*Math.cos(t),.17,.26,.16,k%2?0xdf3d83:0xff91b4,.42,t);
        }
      }
    }
    return make(patch);
  });
  const wheels=sides.map(s=>{
    const a=new GeoAcc();
    for(let i=0;i<24;i++){
      const t=i*pi/12;
      a.box(3.42*Math.cos(t),3.42*Math.sin(t),0,.42,1,1.2,i%3?bronze:gold,0,0,t);
      if(i%3===0)a.box(1.75*Math.cos(t),1.75*Math.sin(t),0,3.5,.27,.54,gold,0,0,t);
    }
    for(let k=0;k<32;k++){
      const t=k*pi/16;
      a.box(3.64*Math.cos(t),3.64*Math.sin(t),0,.41,.36,1.37,k%2?gold:bronze,0,0,t)
        .box(2.92*Math.cos(t),2.92*Math.sin(t),.51,.14,.62,.21,gold,0,0,t);
    }
    a.prim(UNIT.cyl,0,0,0,1.6,2.52,1.6,bronze,pi/2)
      .prim(UNIT.cyl,0,0,.98,1.19,1.58,1.19,gold,pi/2)
      .prim(UNIT.cyl,0,0,1.82,.68,.24,.68,bronze,pi/2);
    const mesh=make(a);
    mesh.position.set(s*4.06,y+5.9,-12);
    return mesh;
  });
  solid(0,-13.6,15,1,10,shade);
  solid(0,-12,17,2,1.25,bronze);
  const basin=acc(0,0);
  for(const s of sides){
    basin.box(s*4.5,y+.14,6,.5,.34,34,cream);
    for(let j=0;j<4;j++)basin.box(s*4.5,y+.25,-10+10*j,.83,.54,.81,sand);
  }
  const water=new GeoAcc().box(0,.09,17,8.56,.15,34,0x169da4);
  for(let j=0;j<38;j++)water.box(Math.sin(j*1.7)*3,.18,.6+j*.88,1.6,.036,.19,0x75ebdc);
  const canal=make(water);
  canal.position.set(0,y,-11);
  canal.visible=false;
  const flow=new GeoAcc();
  for(const s of sides)for(let i=-3;i<=3;i++){
    flow.box(s*4.06+i*.43,-3,-.12, .45,6,.3,i%3?0x42c7cb:0xb3ffff,.21);
    flow.prim(UNIT.ico,s*4.06+i*.45,-5.8,.52,.96,.84,1.4,0xc1f6f3);
  }
  const falls=make(flow);
  falls.position.set(0,y+6,-10.2);
  falls.visible=false;
  // The last distributor on the east bank overflows into the flower beds.
  const f=acc(12,21);
  f.prim(UNIT.cyl16,12,y+.36,21,6,.82,6,cream)
    .prim(UNIT.cyl16,12,y+.78,21,5.55,.12,5.55,teal)
    .prim(UNIT.cyl,12,y+1.62,21,.8,2.1,.8,bronze)
    .prim(UNIT.cyl16,12,y+2.52,21,2.7,.42,2.7,ivory)
    .prim(UNIT.cyl,12,y+3.1,21,.55,1.1,.55,gold);
  col.addCyl(12,21,2.9,y,y+1,0);
  col.addCyl(12,21,.55,y+1,y+3.6,0);
  nav.blockRect(12,21,2.9,2.9,0);
  const spray=new GeoAcc();
  for(let j=0;j<10;j++){
    const t=j*pi/5;
    for(let i=0;i<7;i++){
      const u=i/6,r=.22+1.14*u;
      spray.prim(UNIT.ico,r*Math.cos(t),2.76+4*u*(1-u),r*Math.sin(t),.32,.58,.32,0xc7ffff);
    }
    spray.prim(UNIT.cyl6,1.42*Math.cos(t),1.74,1.42*Math.sin(t),.16,1.85,.16,0x66e2ec);
  }
  const jets=make(spray);
  jets.position.set(12,y,21);
  jets.visible=false;
  const gates=sides.map(s=>{
    const x=s*16,z=-16, cells:number[]=[];
    const a=new GeoAcc();
    for(let j=-5;j<=5;j++)a.box(j,2.7,0,.36,5.4,.36,bronze);
    for(const v of [1,4.6])a.box(0,v,0,12.4,.55,.45,gold);
    const mesh=make(a);
    mesh.position.set(x,y,z);
    nav.blockRect(x,z,6.2,.25,0,false,cells);
    const collider=col.addBox(x,z,6.2,.25,0,y,y+5.4);
    return {cells,mesh,collider};
  });
  // West supplies the caravan cisterns. East waters the seed nursery.
  // A held pad is deliberate, allowing passers-by to cross without choosing.
  const branches=sides.map(s=>{
    const x=s*8,z=6,c=s<0?redSeal:teal;
    const branch=new GeoAcc(),pad=acc(x,z);
    pad.prim(UNIT.cyl16,x,y+.09,z,3.74,.07,3.74,gold)
      .prim(UNIT.cyl16,x,y+.14,z,3.41,.05,3.41,c);
    for(let j=0;j<3;j++){
      const t=j*pi*2/3;
      pad.box(x+.74*Math.sin(t),y+.18,z+.74*Math.cos(t),.29,.04,1.13,ivory,0,t);
    }
    const bx=s*14,bz=13;
    pad.box(bx,y+.12,bz,3.8,.34,8,cream)
      .box(bx,y+.3,bz,3.48,.11,7.68,bronze);
    branch.box(bx,y+.38,bz,3.4,.09,7.58,0x1cbaba);
    for(let j=0;j<10;j++){
      const u=bx+Math.sin(j),v=bz-3+j*.61;
      if(s>0)branch.prim(UNIT.ico,u,y+.77,v,1.26,1.14,1.38,0x6e9b24)
        .prim(UNIT.ico,u,y+1.25,v,.6,.61,.53,0xffe569);
      else branch.box(u,y+.48,v,1.04,.06,.18,0xb8eaff);
    }
    const mesh=make(branch);
    mesh.name=s<0?'Caravan cistern':'Seed nursery';
    mesh.visible=false;
    // A float on the filled branch raises its pedestrian gate. Each
    // passage has a walk-around route while the other district waits.
    const X=s*11.51,Z=8.14,cells:number[]=[],frame=acc(X,Z);
    for(const t of sides){
      const px=X+t*2.17;
      solid(px,Z,.61,.75,3.42,sand);
      frame.box(px,y+3.45,Z,.84,.27,.92,ivory)
        .box(px,y+3.7,Z,.76,.21,.85,c)
        .prim(UNIT.cone4,px,y+4,Z,1.12,.53,1.12,gold,0,pi/4);
    }
    frame.box(X,y+3.24,Z,4.52,.31,.61,bronze)
      .box(X,y+3.51,Z,4.33,.16,.59,ivory);
    col.addBox(X,Z,2.21,.31,0,y+3.07,y+3.63);
    const grille=new GeoAcc();
    for(let n=-5;n<=5;n++){
      grille.box(n*.36,1.46,0,.14,2.92,.19,bronze)
        .box(n*.36,1.53,0,.19,.82,.25,c)
        .box(n*.36,1.69,0,.21,.21,.28,gold,0,0,pi/4);
    }
    for(const Y of [.46,2.15,2.8])grille.box(0,Y,0,3.78,.15,.25,gold);
    const screen=make(grille);
    screen.position.set(X,y,Z);
    nav.blockRect(X,Z,1.87,.16,0,false,cells);
    const barrier=col.addBox(X,Z,1.87,.16,0,y,y+2.91);
    const meter=new GeoAcc();
    for(let n=0;n<24;n++){
      const t=n*pi/12;
      meter.box(1.74*Math.sin(t),.194,1.74*Math.cos(t),.42,.11,.13,light,0,t);
    }
    const dial=make(meter);
    dial.name=s<0?'West distributor progress':'East distributor progress';
    dial.position.set(x,y,z);
    return {mesh,s,screen,cells,barrier,dial};
  });
  let selected=0,held=0,prior=0,announced=false;

  let last:Match|null=null, elapsed=0,open=false;
  return (dt:number,m:Match|null)=>{
    if(m!==last){
      elapsed=0;selected=0;held=0;prior=0;announced=false;
      last=m;
    }
    if(m&&!m.over&&(elapsed>0||m.objectives.some(o=>o.def.id==='C'&&o.owner>=0)))elapsed+=dt;
    if(m&&elapsed>=9&&!selected&&!m.over&&m.player.state==='alive'){
      const {x,z}=m.player.pos;
      if(!announced&&Math.hypot(x,z)<24){
        m.notice('Stand on red to fill the caravan cistern or teal to grow the seed nursery.',true);
        announced=true;
      }
      const pad=Math.hypot(Math.abs(x)-8,z-6)<1.86?Math.sign(x):0;
      held=pad&&pad===prior?held+dt:0;
      prior=pad;
      if(held>=1.5){
        selected=pad;
        m.notice(pad<0?'Caravan cistern filled. Market gate opened.':'Nursery watered. Nursery gate opened.',true);
      }
    }
    for(const branch of branches){
      const filled=branch.s===selected;
      const progress=filled?1:!selected&&m?.player.state==='alive'&&branch.s===prior?Math.min(1,held/1.5):0;
      branch.dial.visible=progress>0;
      branch.dial.geometry.setDrawRange(0,Math.floor(progress*24)*(branch.dial.geometry.getAttribute('position').count/24));
      if(branch.mesh.visible===filled)continue;
      branch.mesh.visible=filled;
      branch.screen.visible=!filled;
      if(filled)col.remove(branch.barrier);
      else col.restore(branch.barrier);
      nav.setFootprint(branch.cells,!filled);
      dyn.navDirty=true;
    }
    const clamp=(v:number)=>Math.max(0,Math.min(1,v));
    canal.visible=elapsed>1;
    jets.visible=elapsed>9;
    canal.scale.z=Math.max(.001,clamp((elapsed-1)/8));
    falls.visible=elapsed>0;
    falls.scale.y=Math.max(.001,clamp(elapsed));
    drift.forEach((m,i)=>{
      m.position.set(.34*Math.sin(elapsed*.61+i),y,-9+2.44*Math.sin(elapsed*.51+i));
      m.visible=elapsed>=8;
    });
    for(const wheel of wheels)wheel.rotation.z=elapsed*.5*Math.sign(wheel.position.x);
    for(const gate of gates)gate.mesh.position.y=y+clamp((elapsed-7)/2)*6;
    if(open!==(elapsed>=9)){
      open=!open;
      for(const gate of gates){
        if(open)col.remove(gate.collider);
        else col.restore(gate.collider);
        nav.setFootprint(gate.cells,!open);
      }
      dyn.navDirty=true;
    }
  };
}

