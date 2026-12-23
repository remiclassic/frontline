import { woodland } from './WoodlandBark';
import { skylineTree } from './SkylineTree';
import { Color, Matrix4, Vector3, type BufferGeometry } from 'three/webgpu';
import { mulberry32, TAU } from '../core/math';
import { region, type Region } from '../render/Atmosphere';
import { fin, loft, quad, ring, transformSince, tri, type V3 } from '../render/creatures/Sculpt';
import { limb } from './Botany';
import { GeoAcc, UNIT } from './Geo';
import type { MapDef } from './MapDef';

type Scene = 'arbor'|'palace'|'glacier'|'shrine'|'fossil'|'wreck'|'hamlet'|'caldera';
type Setting = [number, Scene, Scene, Scene];
type Site = { g:GeoAcc; rand:()=>number; rock:number; ridge:number; turf:number; light:number; tree:number };

// Angles run clockwise from the northern road. Stage one major silhouette
// and two smaller discoveries in gaps between the existing landmarks.
const sites:Partial<Record<string,Setting>>={
  valley:       [66,'arbor','hamlet','palace'],
  warcamp:      [33,'palace','arbor','hamlet'],
  'big-valley': [36,'arbor','wreck','shrine'],
  'ember-pass': [72,'glacier','shrine','wreck'],
  shatterpeaks: [102,'shrine','glacier','fossil'],
  oakheart:     [-24,'hamlet','arbor','shrine'],
  alpine:       [-78,'glacier','palace','wreck'],
  ironwood:     [19,'wreck','arbor','hamlet'],
  frost:        [142,'glacier','fossil','shrine'],
  frostbite:    [77,'wreck','glacier','palace'],
  hollowlands:  [113,'arbor','wreck','shrine'],
  dreadmarsh:   [48,'shrine','arbor','hamlet'],
  jungle:       [-21,'arbor','shrine','wreck'],
  emberfall:    [72,'caldera','fossil','shrine'],
  dust:         [125,'fossil','palace','shrine'],
  twinfang:     [-63,'shrine','fossil','palace'],
  'titans-reach':[98,'glacier','wreck','shrine'],
  coast:        [109,'wreck','shrine','palace'],
  medcoast:     [-4,'palace','hamlet','shrine'],
  shattered:    [-58,'shrine','wreck','arbor'],
};
const fallback:Record<Region,[Scene,Scene,Scene]>={
  meadow:['hamlet','palace','arbor'], forest:['arbor','wreck','shrine'],
  sea:['palace','wreck','shrine'], city:['palace','shrine','wreck'],
  sand:['fossil','shrine','palace'], cinder:['caldera','fossil','shrine'],
  frost:['glacier','shrine','wreck'], marsh:['shrine','hamlet','arbor'],
};
// Shadowed basalt, exposed faces, plateau cap, veins, foliage.
const stone:Record<Region,number[]>={
  meadow:[0x494761,0x998776,0x93b93e,0xffca58,0x30674d],
  forest:[0x313552,0x667277,0x74b557,0x51ffe0,0x135049],
  sea:   [0x504765,0xc78870,0xb8d862,0x43edff,0x2b6857],
  city:  [0x3a3d59,0x857371,0x959e52,0xffce71,0x346146],
  frost: [0x34436a,0x6d86b4,0xe0fcff,0x65faff,0x304764],
  marsh: [0x372f53,0x695479,0x43746e,0xcd8aff,0x184559],
  sand:  [0x7b424b,0xd88551,0xffbe66,0xff9944,0x7a4d3a],
  cinder:[0x302137,0x684350,0x963e34,0xff500b,0x542a3c],
};
const gold=0xffbe55, timber=0x5a3636;
const glow=(color:number,power=2.9)=>new Color(color).multiplyScalar(power);

/** A fluted mesa with slanted strata, asymmetric scree and exposed ribs.
 * Each goes below the terrain skirt so it also meets the sea at oblique angles. */
function crag({g,rand,rock,ridge,turf}:Site,x:number,z:number,y:number,r:number) {
  const top:V3[]=[], lip:V3[]=[], mid:V3[]=[], base:V3[]=[];
  const n=r>40?19:10, drift=(rand()-.5)*.43;
  for(let i=0;i<n;i++){
    const t=i*TAU/n, dx=r*Math.sin(t), dz=.64*r*Math.cos(t);
    const k=.87+rand()*.24, offset=(rand()-.27)*r*.057;
    top.push([x+dx*k,y+offset,z+dz*k]);
    lip.push([x+dx*k*1.02,y-r*(.045+rand()*.07),z+dz*k*1.02]);
    const u=k*(.8+rand()*.31);
    mid.push([x+dx*u+r*drift*.36,y-23-rand()*37,z+dz*u]);
    base.push([x+dx*1.42+r*drift,-42,z+dz*1.45]);
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    tri(g,[x,y,z],top[i],top[j],turf,.7+rand()*.28);
    quad(g,top[i],lip[i],lip[j],top[j],turf);
    tri(g,lip[i],mid[i],lip[j],i%3?ridge:rock,.66+rand()*.29);
    tri(g,mid[i],mid[j],lip[j],i%2?ridge:rock,.72);
    quad(g,mid[i],base[i],base[j],mid[j],rock);
    if(i%3===0){
      const q=lip[i], p=mid[i];
      const heel:V3=[x+(p[0]-x)*1.1,p[1]-19,z+(p[2]-z)*1.27];
      tri(g,q,heel,lip[j],ridge,1.12);
      tri(g,heel,p,mid[j],rock,.84);
      tri(g,heel,mid[j],lip[j],ridge,.65);
    }
  }
}

// Distinct, thin tree line against the upper cliff gives the ruins scale.
function grove(s:Site,count:number,x:number,y:number,z:number,width:number) {
  const {g,rand,tree}=s;
  for(let i=0;i<count;i++){
    const h=6+rand()**2*19, u=x+width*((i+rand())/count-.5);
    const v=z+5*rand(), r=h*(.27+rand()*.18);
    skylineTree(g,u,y-h*.07,v,h*1.08,r*.54,i,tree,tree);
  }
}

/** Arching buttress roots leave an opening through the heartwood.
 * Tiers of broad asymmetric fans keep the crown porous against the sun. */
function arbor(s:Site,petals:boolean) {
  const {g,rand,tree,light}=s, y=72;
  const bark=woodland?0x635343:0x53334b, sun=petals?0xff94a6:0x66d09b, edge=petals?0xc74b7c:0x228789;
  crag(s,0,0,y,78);
  grove(s,18,0,y,26,112);
  crag(s,-63,17,61,32);
  crag(s,46,29,53,31);
  for(const sign of [-1,1]){
    const knots=[[55,-5,2,9],[38,8,-1,9],[32,24,-4,9],[23,35,-4,8],[5,47,0,14],
      [-4,63,5,13],[-19,79,13,9],[-23,97,12,4]];
    loft(g,knots.map(([x,h,z,r],i)=>ring('y',[x*sign,h+y,z*sign],r,r,8,{rot:i*.29,jitter:.2,seed:i})),
      (_,n)=>n.x>.55?(woodland?0x958064:0x855042):bark,{capEnd:true});
    for(let k=0;k<4;k++){
      const x=sign*(31+k*8), z=k%2?21:-19;
      const knuckle:V3=[x*.83,y+13+k, z*.8];
      limb(g,[x,y-2,z],knuckle,5,3,bark);
      limb(g,knuckle,[sign*24,y+33,-5*sign],3,2,0x764350);
    }
  }
  // A tear of luminous sap hangs in the hollow between the roots.
  limb(g,[0,y+46,0],[0,y+29,0],.64,.45,bark,3);
  g.prim(UNIT.ico,0,y+24,0,7.6,15,7.6,glow(light));
  for(let j=0;j<11;j++){
    const a=j*2.4, reach=89-j*6.5, h=y+76+j*5;
    const x=Math.cos(a)*reach,z=Math.sin(a)*reach*.59;
    const b:V3=[x*.57,h-18,z*.38], tip:V3=[x,h,z];
    const foot:V3=[0,j>5?y+71:y+53,0];
    limb(g,foot,b,6.1,4.3,bark,6);
    limb(g,b,tip,4.4,2,bark,5);
    if(j===8)limb(g,[0,y+63,0],tip,7,4,bark,6);
    for(let k=0;k<5;k++){
      const theta=k*2.4+j, r=k===0?37:14+rand()*13;
      const u=x+Math.sin(theta)*(k?29:0), v=z+Math.cos(theta)*(k?20:0), w=h+(k?(rand()-.5)*16:6);
      g.prim(UNIT.ico,u,w,v,r*2,r*.92,r*1.36,k%3?edge:tree,0,theta,.11);
      g.prim(UNIT.ico,u-3,w+r*.18,v,r*1.87,r*.7,r*1.48,k%3?sun:edge,0,theta,.11);
      if(k%2 && w>y+58){
        const end:V3=[u+2,w-18-rand()*23,v+4];
        limb(g,[u,w,v+4],end,.94,.4,tree,3);
        limb(g,[u,w,v+4],[u+4,end[1]+9,v+4],4.2,.75,edge,4);
        g.prim(UNIT.ico,...end,2.5,5,2.5,glow(light));
      }
    }
  }
}

/** A tapering split geode, with a bright inner bevel and a shaded root. */
function needle(s:Site, from:V3,h:number,w:number,lean:number,ice:boolean){
  const {g,light,rock,rand}=s;
  const [x,y,z]=from;
  const heel=ring('y',from,w,w*.83,5), shoulder=ring('y',[x+lean*.75,y+h*.78,z],w*.73,w*.65,5,
    {lift:()=>h*(rand()-.5)*.18});
  const point:V3=[x+lean,y+h,z-2];
  const shade=ice?0x447db0:rock;
  loft(g,[heel,shoulder],(_,n)=>n.x>.18?(ice?0x72bbd6:0x9d4845):shade);
  for(let i=0;i<shoulder.length;i++){
    const p=shoulder[i],q=shoulder[(i+1)%shoulder.length];
    tri(g,point,q,p,ice?0xc6f6fc:shade,i%2?.94:1.39);
    if(i===2 || i===3) {
      const glowWidth=ice?.36:.18;
      const e:V3=[p[0],p[1],p[2]+1], f:V3=[p[0]+(q[0]-p[0])*glowWidth,
        p[1]+(q[1]-p[1])*glowWidth,p[2]+(q[2]-p[2])*glowWidth+1];
      tri(g,[heel[i][0],y+h*.11,heel[i][2]+1],e,f,light,2.24);
    }
  }
}

function fault(s:Site,ice:boolean){
  const {g,rand,light}=s;
  crag(s,0,-5,77,87);
  for(const sign of [-1,1]){
    const x=sign*43;
    crag(s,x,-3,ice?128:102,34);
    for(let i=0;i<10;i++){
      const k=i/10;
      const h=ice?(sign<0?146:88)*(1-k*.62):101*(1-k*.8);
      needle(s,[x+sign*(k-.43)*79,59,rand()*43-21],
        h+rand()*36,11+rand()*12,sign*(rand()*32+k*21-12),ice);
    }
  }
  if(!ice){
    crag(s,-49,11,94,38);
    crag(s,48,14,102,37);
    // A broken lava cascade runs down the split between the ridges.
    for(let k=0;k<5;k++){
      const x=k*4-9;
      const stream=[[0,128],[29,94],[51,83],[60,44],[77,8]].map(([z,y],i):V3=>[x+Math.sin(i+k)*3,y,z]);
      for(let i=1;i<stream.length;i++){
        const a=stream[i-1],b=stream[i];
        const p:V3=[a[0]+2.8,a[1],a[2]],q:V3=[b[0]+2.8,b[1],b[2]];
        tri(g,a,b,q,light,2.87);
        tri(g,a,q,p,light,2.87);
      }
    }
    for(let k=0;k<22;k++){
      const w=2+rand()*9;
      g.prim(UNIT.ico,(rand()-.5)*56,130+rand()*104,rand()*29,w,w*1.6,w,k%5?0x5a3944:glow(light),0,k,k);
    }
  }else{
    for(let i=-4;i<=4;i++)needle(s,[i*12,48,50],31+rand()*61,14,9*i,true);
    crag(s,-42,51,66,39);
    crag(s,18,43,54,36);
    crag(s,52,45,82,30);
  }
}

/** A mountain city growing up the rock in steps. Small copper roofs,
 * narrow lantern windows and open archways set off the central spire. */
function palace(s:Site){
  const {g,light}=s, plaster=0xf5d2a0, copper=0xac393c;
  crag(s,-2,-10,94,53);
  for(const [x,y,z,r] of [[-76,66,-8,35],[64,81,1,31],[-24,103,0,26],[17,117,0,27]]){
    crag(s,x,z,y,r);
  }
  crag(s,-58,24,56,32);
  crag(s,43,22,62,29);
  for(let k=-4;k<5;k++){
    const x=k*16, y=91, z=38-Math.abs(k)*4;
    g.box(x,y,z,17,5,13,plaster).box(x-8,y-57,z,4,114,6,0xbd8262);
    for(const sign of [-1,1])fin(g,[x+sign*7,y-1,z],[x+sign*7,y-10,z],[x,y-2,z],8,plaster);
  }
  for(const [x,y,z,r,h] of [[-75,65,-10,12,37],[-58,59,-22,8,37],[-31,83,12,10,36],
    [-18,91,-11,13,51],[45,78,-8,8,64],[63,78,10,9,33],[82,73,0,7,21],
    [15,103,5,18,63],[0,99,18,9,47],[34,107,11,7,25]]){
    const tower=(u:number,k:number)=>ring('y',[x,y+u,z],r*k,r*k,7);
    const crown=tower(h,1.24);
    loft(g,[tower(-9,1.08),tower(h-11,.88),tower(h-7,1.15),crown],
      p=>p.y>y+h-12&&p.y<y+h-5?gold:plaster);
    const peak:V3=[x,y+h+r*2.56,z];
    for(let j=0;j<crown.length;j++)tri(g,crown[j],peak,crown[(j+1)%crown.length],copper,j%2?.74:1);
    for(const u of [-.78,0,.78]){
      g.box(x+Math.sin(u)*r*.97,y+h-16,z+Math.cos(u)*r*.94,1.87,6,2.2,glow(light),0,u);
    }
    if(r>=10){
      g.box(x,y+h*.37,z+r,5,h*.74,1.3,copper).box(x,y+h*.37,z+r+.6,1,h*.73,1,gold);
      loft(g,[tower(h+5,1.21),tower(h+7,1.1)],gold);
      limb(g,peak,[x,peak[1]+12,z],.64,.36,gold,4);
      fin(g,[x,peak[1]+12,z],[x,peak[1]+5,z],[x+20,peak[1]+11,z+4],.7,copper);
    }
  }
  grove(s,12,-56,56,33,42);
  grove(s,10,47,62,33,38);
}

/** Two broken horns rise out of a burial mound. The chest and long
 * spine follow the saddle, with every other rib broken or buried. */
function fossil(s:Site) {
  const {g,rand,rock}=s, bone=0xffdfac;
  crag(s,0,0,90,105);
  crag(s,-34,0,114,39);
  crag(s,24,7,106,31);
  crag(s,-81,24,98,24);
  for(let k=0;k<9;k++){
    const x=-88+k*15, y=102+Math.sin(k*.35)*13, h=46+25*Math.sin(k*.42);
    g.prim(UNIT.ico,x,y,-5,24,18,27,bone,.3,k,.2);
    for(const side of [-1,1]){
      const high=h*(side<0?1.13:.82)*(k===2?.55:.9+rand()*.25);
      const row=[[0,0,0,6],[6,high*.26,24,4],[1,high*.66,29,3.8],[-9,high*.98,20,2.6],[-18,high,2,.42]];
      loft(g,row.map(([u,v,w,r])=>ring('y',[x+u,y+v,-5+w*side],r,r,5)),bone,{capEnd:true});
    }
  }
  // Cheek bones, cavities and a heavy jaw. Larger surfaces stay unlit.
  const first=g.vertexCount;
  g.prim(UNIT.ico,0,0,0,60,57,43,bone)
    .prim(UNIT.ico,24,-6,0,52,29,34,bone,0,0,-.26)
    .prim(UNIT.ico,25,-22,1,49,13,31,0xcf9d79,0,0,-.09);
  for(const sign of [-1,1]){
    g.prim(UNIT.ico,7,6,sign*19,18,19,8,rock);
    g.prim(UNIT.ico,39,-8,sign*12,9,8,7,rock);
    for(let k=0;k<6;k++)fin(g,[k*6+11,-12,14*sign],[k*6+16,-12,14*sign],[k*6+17,-23,14*sign],4,bone);
    const path=[[0,13,15,9],[-11,30,21,7],[-26,40,25,5],[-33,57,23,3],[-26,72,16,.51]];
    loft(g,path.map(([x,y,z,r])=>ring('y',[x,y,z*sign],r,r,6)),bone,{capEnd:true});
  }
  transformSince(g,first,new Matrix4().makeRotationY(-.33)
    .multiply(new Matrix4().makeRotationZ(.15)).setPosition(58,116,0));
}

/** The empty middle stays open to the sky. Ancient rings frame the
 * floating keystone, with stray chips arrested in the missing arc. */
function shrine(s:Site){
  const {g,rock,light,ridge,rand}=s;
  crag(s,0,0,74,77);
  const arch=(radius:number,a:number,b:number,z:number,depth:number,thick:number)=>{
    const n=Math.ceil(Math.abs(b-a)*5);
    const p=(t:number,u:number,d:number):V3=>[Math.cos(t)*(radius+u),133+Math.sin(t)*(radius+u),z+d];
    for(let i=0;i<n;i++){
      const lo=a+(b-a)*i/n, hi=a+(b-a)*(i+.963)/n;
      const slab=(t:number)=>[p(t,0,depth),p(t,thick,depth),p(t,thick,-depth),p(t,0,-depth)];
      loft(g,[slab(lo),slab(hi)],i%4?rock:ridge,{capStart:true,capEnd:true});
      const u=p(lo,1,depth+.1), v=p(lo,2.2,depth+.1), w=p(hi,2.2,depth+.1), t=p(hi,1,depth+.1);
      tri(g,u,v,w,light,3);
      tri(g,u,w,t,light,3);
    }
  };
  arch(47,-1.28,.68,0,8,11);
  arch(47,1.03,4.35,0,8,11);
  arch(34,.07,2.93,-4,2,4.4);
  for(let k=0;k<8;k++){
    const w=rand()*4+2;
    g.prim(UNIT.ico,23+rand()*21,166+rand()*21,rand()*8,w,w*1.4,w,rock,0,k,k*.9);
  }
  for(const sign of [-1,1]){
    const x=sign*36;
    g.box(x,86,0,27,39,28,ridge).box(x,102,0,30,5,31,gold).box(x,88,14,2.7,19,1,glow(light));
    needle(s,[x*1.62,73,3],43,7,sign*16,false);
  }
  const girdle=ring('y',[0,135,4],12,10,5);
  loft(g,[girdle,ring('y',[0,140,4],12,10,5)],gold,{capStart:[0,108,4],capEnd:[0,160,4]});
  g.prim(UNIT.ico,0,137,12,16,26,10,glow(light));
  grove(s,13,0,74,26,108);
}

function wreck(s:Site){
  const {g,light}=s;
  crag(s,-11,0,77,85);
  grove(s,17,0,77,-19,131);
  // The envelope has collapsed around a bent keel. Bare struts
  // continue the contour through a long tear in the painted fabric.
  const first=g.vertexCount, cream=0xeacc94, red=0xa13141;
  const spans=[[-63,4],[-47,17],[-24,23],[6,25],[28,22],[49,16],[62,4]];
  const ribs=spans.map(([x,r])=>ring('x',[x,0,0],r,r,10));
  for(let j=0;j<ribs[0].length;j++){
    const next=(j+1)%ribs[0].length;
    for(let k=0;k<ribs.length-1;k++){
      const a=ribs[k],b=ribs[k+1];
      if(k!==1&&k!==2 || j<2 || j>6){
        quad(g,a[j],a[next],b[next],b[j],k===4||j%3===0?red:cream);
      }else{
        limb(g,a[j],a[next],.83,.83,timber,3);
        limb(g,a[j],b[j],.78,.78,timber,3);
        if(j%2)fin(g,b[j],b[next],[-18,b[j][1]-13,b[j][2]+3],1,red);
      }
    }
  }
  for(const [x,r] of [spans[1],spans[4]]){
    loft(g,[ring('x',[x-2,0,0],r+1,r+1,10),ring('x',[x+2,0,0],r+1,r+1,10)],timber);
  }
  g.box(0,-32,0,64,9,13,timber).box(0,-26,0,70,3,16,gold);
  for(const sign of [-1,1]){
    for(const x of [-28,-19,17,29])limb(g,[x,-28,7*sign],[x*1.16,0,22*sign],.63,.52,timber,3);
    fin(g,[-56,0,0],[-32,0,0],[-66,27*sign,0],4,red);
  }
  for(let i=0;i<5;i++)g.box(-20+i*10,-31,7,4,3,1,glow(light));
  transformSince(g,first,new Matrix4().makeRotationZ(-.43).setPosition(0,128,0));
  for(let i=0;i<7;i++){
    const x=-58+17*i, behind=i>0&&i<4;
    const h=behind?64+(6-i)*7:17+(6-i)*4, z=behind?-30:25;
    limb(g,[x,72,z],[x-8,77+h,z],2.3,.8,timber,4);
    skylineTree(g,x-7,64+h*.78,z,44,12,i,s.tree,s.tree,3);
  }
}

function hamlet(s:Site){
  const {g,tree,rock,ridge,rand}=s;
  crag(s,0,-6,77,83);
  crag(s,57,29,64,31);
  crag(s,-53,33,63,32);
  grove(s,16,0,77,-16,140);
  for(let j=0;j<8;j++){
    const x=-61+j*18,h=13+rand()*23,z=rand()*18;
    g.box(x,71+h*.5,z,17,h+9,15,ridge);
    if(j%3)g.prim(UNIT.prism,x,76+h,z,20,14,19,0x743f40,.08,Math.PI/2,j*.04);
    g.box(x,72+h,z+7.5,5,9,1,rock);
    for(let k=0;k<3;k++)g.prim(UNIT.ico,x-6+rand()*11,75+h-k*3,z+8,16,10,13,k===0?s.turf:tree,0,j,k);
    limb(g,[x-5,74+h,z+9],[x-4,67,z+11],3.2,.17,tree,4);
  }
  // A wind-bent spire grows out of a crumbling bell tower.
  g.box(-22,110,-5,24,76,27,ridge).box(-22,147,-5,29,7,31,rock);
  for(const x of [-32,-12])g.box(x,160,-5,5,27,19,ridge);
  g.box(-22,174,-5,29,6,29,ridge).prim(UNIT.cone,-25,186,-5,37,28,37,0x704450,0,.42,.26);
  g.prim(UNIT.ico,-22,164,-5,11,15,11,gold).box(-22,133,8,6,18,2,rock);
  for(let j=0;j<12;j++){
    const x=-36+j*2.4,y=147-j*3;
    g.prim(UNIT.ico,x,y,10,13,12,9,j%2?s.turf:tree,0,j);
  }
  grove(s,21,0,77,18,107);
}

/** Static skyline in the islands' miniature landscape. Each site faces
 * inward (+Z locally). Bases stay out of the scaled playable square. */
export function ancientLands(map:MapDef):BufferGeometry {
  let seed=map.terrain.seed;
  for(const c of map.id)seed=Math.imul(seed,31)+c.charCodeAt(0);
  const rand=mulberry32(seed+487);
  const area=region(map,map.weather.precip);
  const [rock,ridge,turf,light,tree]=stone[area];
  const [bearing,...motifs]=sites[map.id]??[Math.round(rand()*360),...fallback[area]];
  const g=new GeoAcc(), s={g,rand,rock,ridge,turf,light,tree};
  for(const [i,kind] of motifs.entries()){
    const first=g.vertexCount;
    switch(kind){
      case 'arbor': arbor(s,area==='meadow'||area==='sea'); break;
      case 'glacier': case 'caldera': fault(s,kind==='glacier'); break;
      case 'shrine': shrine(s); break;
      case 'palace': palace(s); break;
      case 'fossil': fossil(s); break;
      case 'wreck': wreck(s); break;
      case 'hamlet': hamlet(s); break;
    }
    const a=(bearing+[0,119,-121][i])*TAU/360;
    const r=[457,478,492][i], size=[1,.81,.74][i];
    transformSince(g,first,new Matrix4().makeRotationY(-a)
      .scale(new Vector3(size,size,size)).setPosition(Math.sin(a)*r,0,-Math.cos(a)*r));
  }
  return g.build();
}
