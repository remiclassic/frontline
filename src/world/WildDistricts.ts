import { beginWood, endWood } from './WoodlandBark';
import { Color } from 'three/webgpu';
import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import { type DistrictSite as Site, tenement } from './District';
import { BRIDGE, roadDist, trenchDist } from './Layout';
import { UNIT, GeoAcc } from './Geo';
import { markStreet } from '../render/StreetDetail';
import { bole, bough, limb } from './Botany';
import { lobe } from './Forest';
import { spires, rosette } from './BorderPlants';
import { gonfalon } from './WonderCraft';
import { hash2 } from '../core/math';
import { festiveLine, landscapeCraft } from './LandscapeCraft';
import { frontierVillages } from './FrontierVillages';
import { cascade } from './Orchard';

const gold=0xefad46, oak=0x5d3830, timber=0x934f32, slate=0x374359;
const glow=new Color(3.08,1.41,.24), signs=[-1,1];
type Style='abbey'|'jungle'|'canal'|'temple'|'ice'|'quarry'|'elven';
const order={
  abbey:[0x756861,0xc5ac87,0x91312c,0x779638],
  jungle:[0x445d51,0x8b9a6b,0x146c64,0x659f29],
  canal:[0x495558,0x8a9b87,0x126370,0x506828],
  temple:[0x763c34,0xeecb8f,0x932731,0xff97ae],
  ice:[0x54657d,0xb9cddd,0x345b84,0xeef6ff],
  quarry:[0x76584a,0xc99869,0xa74928,0x93905a],
  elven:[0x65746d,0xd8b786,0x135a54,0x95b23e],
};

/** A row of vaulted bays. Ground supports are chosen before building the
 * spans. Missing piers become breaks in the ruin, never invisible walls. */
function cloister(w:Site,x:number,z:number,yaw:number,style:Style,bays:number,span:number,rise:number,broken=false) {
  const [rock,light,cloth,moss]=order[style];
  const s=Math.sin(yaw),c=Math.cos(yaw), y=w.h(x,z)+rise;
  const p=(u:number,h:number,v=0):V3=>[x+c*u+s*v,y+h,z-s*u+c*v];
  const pier=span*.195, depth=pier*1.12, arch=(span-pier)/2;
  const pillars=[];
  const lush=style==='jungle'||style==='elven'||style==='abbey';
  for(let i=0;i<=bays;i++){
    const u=(i-bays*.5)*span,[px,,pz]=p(u,0), base=w.h(px,pz);
    const a=w.acc(px,pz);
    if(!w.clear(px,pz,pier+.4,depth+.4,yaw) || roadDist(px,pz)<4.45 || trenchDist(px,pz)<3.1 || base>y-arch-1.5)continue;
    const ruin=broken && (i===0||i===bays), top=ruin?-rise*.55:0;
    pillars[i]=!ruin;
    const h=y+top-base;
    w.solid(px,base-1.6,pz,pier,h+1.6,depth,yaw);
    w.reserve(px,pz,pier*.65,depth*.65,yaw);
    a.box(px,base+h*.5-.8,pz,pier,h+1.6,depth,rock,0,yaw);
    for(const [v,n,k,b] of [[top,.54,.54,light],[top-.51,.16,.3,rock],[base-y+.29,1.45,.64,rock],
      [base-y+1.06,.24,.41,light],[top-.34,.18,.38,gold],[top-arch-1.59,.38,.42,light]]){
      if(v<base-y)continue;
      a.box(...p(u,v),pier+k,n,depth+k,b,0,yaw);
    }
    for(const side of signs){
      const v=side*depth*.5;
      a.box(...p(u,top-.55,v),pier*.69,1.08,.26,rock,0,yaw);
      a.box(...p(u,top-.62,v+side*.16),.54,.54,.13,gold,0,yaw,.785);
      if(!ruin&&i%2===0)gonfalon(a,p(u,top-1.05,v+side*.35),yaw+(side<0?Math.PI:0),pier*.88,Math.min(h-.8,pier*2.58),cloth,lush?'sprig':'spire');
      if(lush){
        const [bx,,bz]=p(u+side*.78,0,depth*.78);
        rosette(a,bx,w.h(bx,bz),bz,1.2,i);
        spires(a,bx,w.h(bx,bz),bz,1.59,i%2?0xff995b:0xef8fbf);
      }
    }
    if(lush||style==='ice')a.prim(UNIT.ico,...p(u,top+.3),pier*1.54,.87,depth*1.67,moss,0,yaw+.17);
    if(ruin)continue;
    if(style==='quarry'||style==='ice'){
      // Riveted impost and deep buttress on the valley face.
      for(const sign of signs){
        a.box(...p(u+sign*pier*.39,-arch*.52-1.3,depth*.53),.31,arch+.68,.42,light,0,yaw);
        if(style==='ice')for(let j=0;j<3;j++){
          const drop=.72+hash2(i,j,92)*2.09;
          a.prim(UNIT.cone,...p(u+sign*(j+.35)*.4,-drop*.5,depth*.66),.47,drop,.52,0x9dd4fe,Math.PI);
        }
      }
    }
    if(i%2===0||!lush){
      const r=pier*.46;
      a.box(...p(u,.53),r*1.93,.61,r*1.93,rock,0,yaw);
      a.box(...p(u,1.48),r*1.26,1.41,r*1.26,glow,0,yaw);
      for(const side of signs)for(const t of signs)a.box(...p(u+side*r*.67,1.47,t*r*.67),.17,1.56,.17,oak,0,yaw);
      a.box(...p(u,2.22),2.41*r,.28,2.41*r,slate,0,yaw);
      a.prim(UNIT.cone4,...p(u,2.98),3.29*r,1.36,3.29*r,style==='ice'?moss:cloth,0,yaw+.785);
      a.prim(UNIT.ico,...p(u,3.66),.38,.71,.38,gold);
    }
  }
  for(let i=0;i<bays;i++){
    if(!(pillars[i]&&pillars[i+1]))continue;
    const u=(i+.5-bays*.5)*span, [px,,pz]=p(u,0),a=w.acc(px,pz);
    const pt=(j:number,v:number,b=0):V3=>p(u-(arch+b)*Math.cos(j*Math.PI/11),-arch-1.51+(arch+b)*Math.sin(j*Math.PI/11),v);
    const d=depth*.45;
    a.box(...p(u,-.22),span-pier,.64,depth,rock,0,yaw);
    a.box(...p(u,.12),span-pier,.31,depth+.27,light,0,yaw);
    w.solid(px,y-1.48,pz,span-pier,1.77,depth,yaw);
    for(let j=0;j<11;j++){
      quad(a,pt(j,d),pt(j,-d),pt(j+1,-d),pt(j+1,d),rock);
      for(const side of signs){
        const k=j+(side===1?0:1),t=k+side, v=side*d;
        const fill=(k:number):V3=>[pt(k,v)[0],y-.44,pt(k,v)[2]];
        quad(a,pt(k,v),pt(t,v),fill(t),fill(k),rock);
        const off=v+side*.051;
        quad(a,pt(k,off),pt(t,off),pt(t,off,.53),pt(k,off,.53),j===5?gold:j%2?0x998d78:light);
      }
    }
    if(lush)for(let k=0;k<6;k++){
      const off=u+arch*(k/3-.87);
      a.prim(UNIT.ico,...p(off,.29,.12),span*.37,.89,depth*1.18,moss,.08,k);
      for(let n=0;n<1+(k+i)%4;n++){
        a.prim(UNIT.ico,...p(off+.1*Math.sin(n),-.44*n,d+.23),.64-.094*n,.81,.4,n%2?0x668730:0x397132,0,yaw,n*.43);
      }
    }
    if(style==='abbey'||style==='jungle')cascade(a,...p(u+arch*.691,.227,d+.15),1.53,yaw,2.67,style==='abbey'?'apple':'lilac');
    if(style==='canal'||style==='elven')festiveLine(a,p(u-arch,.38,d+.36),p(u+arch,.38,d+.36),.61,6,cloth);
    for(const sign of signs){
      const edge=sign*(d-.18);
      if(!lush) {
        a.box(...p(u,1.046,edge),span-pier,.23,.236,light,0,yaw);
        for(let j=-2;j<=2;j++)a.box(...p(u+j*arch*.414,.643,edge),.228,.781,.23,rock,0,yaw);
      }
    }
  }
}

// Root buttresses emerge from the terrain at multiple heights. The angular
// fans at each branch end belong to the same batch as the trunks.
function elder(w:Site,x:number,z:number,k:number,autumn=false) {
  if(!w.clear(x,z,2.1*k,2.1*k,0)||roadDist(x,z)<4||trenchDist(x,z)<3)return;
  const a=w.acc(x,z),y=w.h(x,z);
  const p=(u:number,h:number,v:number):V3=>[x+u*k,y+h*k,z+v*k];
  const bark=0x744731, leaves=autumn?[0x882628,0xbc3522,0xea6418,0xffad27]:[0x39785c,0x629b3c,0xa6c939,0xe3f348];
  w.solid(x,y-.5,z,1.59*k,5.9*k,1.6*k,0);
  w.reserve(x,z,1.8*k,1.8*k,0);
  if(!GeoAcc.geometryEnabled)return;
  const first=a.vertexCount;
  beginWood(a,'elderFig',x+z,x,y,z,k);
  const twist=Math.abs(x)%2?2.38:5.57;
  const leader=p(-.36,5.43,.28);
  bole(a,p(0,-.45,0),leader,1.17*k,.69*k,bark,twist,true);
  // Roots hug the sampled hillside. Long buttresses fork into sunken toes.
  for(let i=0;i<8;i++){
    const t=i*2.4+x,s=Math.sin(t),c=Math.cos(t);
    const r=3.31+1.72*hash2(i,x,87);
    const toe=(angle:number,d:number,h:number):V3=>{
      const [u,,v]=p(Math.cos(angle)*d,0,Math.sin(angle)*d);
      return [u,w.h(u,v)+h*k,v];
    };
    const joint=toe(t+.17,1.59,.47),mid=toe(t,r*.73,.13);
    limb(a,p(0,1.68+hash2(i,x),0),joint,.73*k,.46*k,bark,6);
    limb(a,joint,mid,.465*k,.24*k,bark,6);
    limb(a,mid,toe(t+.12,r,-.16),.25*k,.04*k,bark,5);
    if(i%2===0)limb(a,mid,toe(t-.27,r*.94,-.12),.16*k,.02*k,bark,4);
    const reach=5.96-i*.43+.64*hash2(i,z,73);
    const h=6.09+.69*i;
    const crook=p(c*reach*.35-s*.78-.3,4.68+i*.41,s*reach*.35+c*.78+.26);
    const fork=p(c*reach*.76-s*.38,h-1.32,s*reach*.76+c*.38);
    const start=p(-.36,4.45+Math.min(i*.24,.98),.28);
    const width=(.53-.021*i)*k;
    const bend=p(c*reach*.16-s*.32-.21,4.32+i*.439,s*reach*.16+c*.32+.21);
    bough(a,[start,bend,crook,fork],width,width*.56,bark);
    for(const side of signs){
      const tip=p(c*reach+s*side*1.33,h+side*.64,s*reach-c*side*1.33);
      const knuckle=p(c*reach*.94+s*side*.83,h-.84+side*.46,s*reach*.94-c*side*.83);
      bough(a,[fork,knuckle,tip],width*.61,k*.046,bark,4,5);
      const seed=i*4+side+Math.abs(x);
      // A short lateral fork carries an underslung tuft into the open sky.
      const spur=p(c*(reach+.64)+s*side*.42,h-.52+side*.53,s*(reach+.64)-c*side*.42);
      limb(a,knuckle,spur,.107*k,.026*k,bark,4);
      lobe(a,spur,.76*k,.39*k,leaves,seed+97,0,1.15,false,.18);
      lobe(a,tip,k*(2.13+.34*side),1.33*k,leaves,seed,0,.91+.046*i,false,.06,true);
      if(i<4 && side===1){
        const spray:V3=[tip[0]+c*k*1.78,tip[1]-k*.96,tip[2]+s*k*1.72];
        limb(a,knuckle,spray,.126*k,.043*k,bark);
        lobe(a,spray,k*1.36,.85*k,leaves,seed+62,0,1.09,false,.16,true);
      }
    }
    if(i%2===0){
      const [u,,v]=p(c*2.45,0,s*2.45);
      rosette(a,u,w.h(u,v),v,k,i);
      spires(a,u,w.h(u,v),v,1.25*k,autumn?0xffbf2b:0xd696ee);
    }
  }
  endWood(a);
  markStreet(a,first,'tree',y+2.35*(k-1),.022/k);
}

function bower(w:Site,x:number,z:number,r:number,autumn=false){
  for(let j=0;j<8;j++){
    const t=j*2.4, px=x+Math.sin(t)*r*.86,pz=z+Math.cos(t)*r*.7;
    const a=w.acc(px,pz),y=w.h(px,pz);
    if(roadDist(px,pz)<3.3||y<.12||!w.clear(px,pz,1,1,0))continue;
    const k=.65+hash2(x,z,j)*.89;
    a.prim(UNIT.ico,px,y,pz,k*1.7,k*.76,k*1.48,0x705f61,0,t);
    a.prim(UNIT.ico,px,y+k*.204,pz,k*1.47,k*.46,k*1.22,autumn?0xb97525:0x839635,0,t);
    rosette(a,px+.32,y+.057,pz+.37,k*.88,t);
    spires(a,px-.52,y,pz-.25,k,autumn?0xff9f39:j%2?0xfce7c0:0xcc77c4);
  }
}

/** Worn stepping stones conform to the actual hillside, with gaps to
 * expose the meadow. No change to terrain collision or the vehicle grid. */
function trail(w:Site,x:number,z:number,dx:number,dz:number) {
  const n=Math.ceil(Math.hypot(dx,dz)/.94), yaw=Math.atan2(dx,dz);
  for(let j=0;j<n;j++){
    const t=j/n, curve=2.35*Math.sin(7*t);
    const px=x+dx*t+Math.cos(yaw)*curve,pz=z+dz*t-Math.sin(yaw)*curve;
    const a=w.acc(px,pz);
    if(j%3===0)w.path(px,pz,1.56,1.56);
    for(let i=-1;i<=1;i++){
      if(hash2(i,j,52)<(i?.35:.055))continue;
      const p=(u:number,v:number):V3=>{
        const ax=px+Math.cos(yaw)*(u+i*.93)+Math.sin(yaw)*v;
        const az=pz-Math.sin(yaw)*(u+i*.93)+Math.cos(yaw)*v;
        return [ax,w.h(ax,az)+.054,az];
      };
      const c=[0x9c8976,0xa8977a,0x897e6a,0xb4a88b][(i+1+j)%4];
      const centre=p(0,0);
      for(let k=0;k<7;k++){
        const q=(s:number)=>p(.51*Math.cos(s*.8976),.48*Math.sin(s*.8976));
        tri(a,centre,q(k+1),q(k),c);
      }
    }
  }
}

// Extend the crossing's four lantern columns out over the pier aprons.
// Everything sits outside the deck and beyond the breakable central span.
function bridgeWard(w:Site) {
  const b=BRIDGE;
  for(const end of signs)for(const side of signs){
    const x=b.x+end*11,z=b.z+side*5.33, a=w.acc(x,z),y=b.y;
    const tower=end*side===1, h=tower?9.84:6.3;
    const box=(v:number,r:number,d:number,col:number|Color)=>a.box(x,y+v,z,r,d,r,col);
    w.solid(x,-2,z,3.04,h+y+2,3.04,0);
    box(h/2-2,3,h+4,0x8b796e);
    for(let k=0;k<h;k+=.81){
      const r=k===0?3.48:3.12;
      box(k,r,.78,k===0?0x685762:k%2>1?0x988676:0xaa9582);
      for(const sx of signs)for(const sz of signs)
        a.box(x+sx*1.33,y+k,z+sz*1.33,.56,.785,.56,k%2>1?0xd4b897:0xc4a98f);
    }
    for(const [v,r,d,col] of [[h-.49,3.34,.18,oak],[h-.09,3.6,.55,0xd2ae8b],[h+.28,3.94,.23,oak],
      [h+.49,3.79,.15,timber],[h+1.59,1.41,1.89,glow],[h+2.52,4.19,.16,gold],[h+2.72,4.44,.28,slate]] as const)box(v,r,d,col);
    for(const sx of signs){
      for(const sz of signs)a.box(x+sx*1.46,y+h+1.52,z+sz*1.46,.24,2.06,.24,oak);
      a.box(x+sx*1.46,y+h+.82,z,.2,.13,3.07,timber);
      a.box(x,y+h+.82,z+sx*1.46,3.07,.13,.2,timber);
      a.box(x+sx*1.59,y+h-2.36,z,.24,2.29,.39,0x423339);
      a.box(x+sx*1.67,y+h-3.56,z,.29,.16,.91,0xeac69c);
      for(let j=-1;j<=1;j++)a.box(x+sx*1.55,y+h+1.59,z+j*.45,.09,1.98,.086,oak);
      a.box(x+sx*.9,y+h-.93,z+side*1.67,.31,1.67,.37,timber,0,0,-sx*.68);
    }
    a.prim(UNIT.cone4,x,y+h+3.68,z,6.24,1.99,6.24,0x773a36,0,.785);
    a.prim(UNIT.ico,x,y+h+4.72,z,.43,.78,.43,gold);
    a.box(x,y+h+5.21,z,.119,1.42,.119,gold);
    const pennant:V3=[x+1.924,y+h+5.235,z+.442];
    tri(a,[x,y+h+5.893,z],[x,y+h+5.05,z],pennant,0xb8332b);
    tri(a,[x,y+h+5.05,z],[x,y+h+5.893,z],pennant,0xb8332b);
    for(const t of signs) {
      cascade(a,x+t*1.01,y+h+.36,z+side*1.84,.97,side>0?0:Math.PI,t>0?2.7:1.59,'apple');
      a.box(x+end*1.59,y+h-3.42,z+t*1.184,.197,4.98,.41,0xc6a181);
      a.box(x+end*1.64,y+h-3.37,z+t*1.184,.19,1.12,.236,glow);
    }
    gonfalon(a,[x,y+h-.58,z+side*1.66],side>0?0:Math.PI,1.78,4.29,0x902434,'star');
  }
  // Watermill, drying loft and split-log gantry on the high bank.
  for(const [x,z,kind] of [[101,-74,11],[100,-65,1],[100,-56,10],[111,-80,4]]){
    if(w.clear(x+2.3,z,5.08,7.54,0))tenement(w,x,z,-Math.PI/2,7.15,4.86,kind);
  }
  const x=92,z=-71,a=w.acc(x,z),y=w.h(x,z);
  for(const i of [0,1,2,3,4,5]) {
    const n=i<3?i-1:i<5?i-3.5:0;
    a.prim(UNIT.cyl,x,y+(i<3?.27:i<5?.75:1.21),z+n*.55,.53,4,.53,i%2?oak:timber,0,0,Math.PI/2);
    a.prim(UNIT.cyl,x-2,y+(i<3?.27:i<5?.75:1.21),z+n*.55,.42,.07,.42,0xe4b679,0,0,Math.PI/2);
  }
  w.solid(x,y,z,4,1.21,1.53,0);
  elder(w,98,-61,1.29);
  bower(w,54,-87,2.8);
}

// Double shrine gate with upturned corners, carved gold rosettes and
// suspended prayer boards. Mounted on the temple's existing columns.
function vows(w:Site){
  const a=w.acc(0,-6),y=w.h(0,-6),red=0xb62f24;
  for(const side of signs){
    // Nested rafter tails, enamel spacers and paper lanterns. The ends
    // return around the posts instead of terminating at the street face.
    festiveLine(a,[side*6,y+10,-6],[side*6,y+10,-14],1.14,8,red);
    for(let j=0;j<5;j++) {
      const x=side*(5.01+j*.464);
      for(let k=0;k<3;k++)a.box(x,y+10.24+k*.279,-5.423-.298*k,.216,.235,2.473+k*.172,k===1?0x12615d:red);
      a.box(x,y+10.27,-4.17,.19,.195,.077,gold);
    }
    cascade(a,side*8.21,y+11.04,-5.12,2.69,0,2.13,'cherry');
    for(const z of [-6,-14]){
      for(const [v,d,c] of [[2,2.6,0xe89b4e],[2.27,2.42,slate],[9.95,2.37,gold]]){
        a.box(side*6,y+v,z,d,.24,d,c);
      }
      const q=(u:number,h:number,v:number):V3=>[side*(6+u),y+h,z+v];
      for(let i=0;i<6;i++){
        const x=i*.65+1.21;
        a.box(...q(x,10.95,.41),.104,1.57,.17,gold);
        a.box(...q(x,10.11,.41),.48,.86,.13,i%2?red:0xe3a24d,0,0,.09*i-.15);
      }
      a.box(...q(2.65,11.67,.41),4.75,.26,.39,red);
      for(let j=0;j<4;j++){
        const t=j*1.37;
        lobe(a,q(1.11+.81*j,10.65+.15*Math.sin(t),1.05),1.36,.57,[0x883854,0xd14779,0xf976a4,0xffb6d3],j,1);
      }
    }
    for(const [h,depth] of [[10.16,.34],[9.63,.19]]){
      a.box(side*6,y+h,-10,.61,depth,7.6,red);
      a.box(0,y+h,-6,12.55,depth,.51,red);
    }
    gonfalon(a,[side*3.87,y+9.61,-5.72],0,1.28,4.22,0x187969,'sprig');
  }
  for(let j=0;j<9;j++){
    const x=j-4;
    a.box(x,y+9.92,-5.97,.49,.58,.51,j%2?gold:0x165a56,0,0,.785);
  }
}

function fieldHospital(w:Site){
  // Belfries and covered walk above the stockade, behind the tent backs.
  for(const side of signs){
    const x=side*305, a=w.acc(x,8),y=w.h(x,8),cloth=side<0?0x912937:0x275573;
    for(const z of [-8,9,26]){
      const base=w.h(x,z);
      a.box(x,(y+12+base)/2-4,z,6,y+12-base+8,6,0x896c5d);
      for(const k of [4,8,12]){
        a.box(x,y+k,z,6.49,.48,6.49,0xbb987d);
        for(const t of signs)a.box(x-side*3,y+k-2,z+t*1.41,.14,1.88,.53,0x433239);
      }
      a.box(x,y+13.75,z,4,3.18,4,glow);
      for(const t of signs)for(const v of signs)a.box(x+t*2.62,y+13.59,z+v*2.62,.49,3.49,.49,oak);
      a.box(x,y+15.44,z,7.76,.65,7.76,oak);
      for(const t of signs){
        const px=x-side*3.09;
        for(let j=0;j<10;j++)a.box(px,y+1.17*j+.46,z+t*2.69,.453,1.12,j%2?.771:.994,j%2?0xb49479:0xcdae8c);
        a.box(px,y+13.64,z+t*1.14,.263,3.31,.187,oak);
        a.box(px,y+13.51,z+t*1.29,.271,.166,2.646,oak);
        a.box(px,y+15.19,z+t*2.19,.934,.217,2.844,gold);
        limb(a,[px,y+10.18,z+t*2.12],[px-side*.738,y+11.86,z+t*2.12],.251,.21,oak,4);
      }
      a.box(x,y+12.324,z,7.27,.276,7.27,oak);
      a.box(x,y+12.53,z,7.43,.141,7.43,gold);
      a.box(x,y+20.99,z,.152,1.74,.156,oak);
      const tip:V3=[x+1,y+21.22,z+2.88];
      tri(a,[x,y+21.81,z],[x,y+20.94,z],tip,cloth);
      tri(a,[x,y+20.94,z],[x,y+21.81,z],tip,cloth);
      a.prim(UNIT.cone4,x,y+18.1,z,11.02,5.19,11.02,cloth,0,.785);
      gonfalon(a,[x-side*3.38,y+11.78,z],-side*Math.PI/2,2.35,6.24,cloth,'star');
    }
    for(const z of [.5,17.5]) {
      a.box(x,y+3,z,3,12,11,0x987759);
      for(let j=0;j<7;j++)a.box(x-side*1.54,y+4.24,z-4.74+j*1.58,.16,9.13,1.507,j%2?0x846346:0xac8056);
      for(let j=0;j<3;j++){
        a.box(x-side*1.66,y+4.46,z+(j-1)*4.61,.49,9.12,.461,oak);
        a.box(x-side*1.74,y+4.1+j*2.325,z,.427,.328,11.27,oak);
        if(j<2)a.box(x-side*1.717,y+6.39,z+(j-.5)*4.63,.31,6.51,.305,timber,(j-.5)*1.52);
      }
      for(let j=0;j<6;j++)a.box(x-side*1.29,y+9.6,z-4.75+1.9*j,.79,1.65,1.05,0xb5997f);
    }
    for(const z of [4.42,19.02]){
      const px=side*276.62, base=w.h(px,z);
      a.box(px,base+2.22,z,.24,4.52,.24,oak);
      a.box(px,base+4.41,z,.29,.15,2.71,oak);
      gonfalon(a,[px-side*.13,base+4.34,z],-side*Math.PI/2,1.37,2.17,cloth,'star');
      a.prim(UNIT.ico,px,base+4.72,z,.36,.76,.36,gold);
      for(const t of signs)a.box(px,base+4.07,z+t*1.12,.29,.55,.29,glow);
    }
  }
}

/** Small outcrops tie the exposed roots to the trail. A few mushroom
 * caps and split fans catch the light under the lowest, darkest boughs. */
function banks(w:Site,x:number,z:number,yaw:number,autumn:boolean){
  for(const sign of signs)for(let i=0;i<6;i++){
    const d=sign*(3.32+1.21*Math.cos(i*2.73)),v=2.03+i*2.51;
    const px=x+d*Math.cos(yaw)-v*Math.sin(yaw),pz=z-d*Math.sin(yaw)-v*Math.cos(yaw);
    if(!w.clear(px,pz,.71,.71,0)||roadDist(px,pz)<3.14)continue;
    const a=w.acc(px,pz),y=w.h(px,pz),r=.742+.43*Math.cos(i*1.74+sign);
    a.prim(UNIT.ico1,px,y-.01,pz,r*2.34,r*1.25,1.63*r,0x756461,.14,i);
    a.prim(UNIT.ico,px,y+r*.39,pz,r*2.17,.65*r,r*1.49,autumn?0xa88728:0x718832,.11,i);
    rosette(a,px+.43,y+.05,pz+.72,1.11,i*4,autumn?[0x812520,0xb43e18,0xf08625]:[0x274629,0x52772d,0x91b938],true);
    for(let k=0;k<4;k++){
      const q=px-.821+.142*k,p=pz+.711+.211*Math.sin(k),h=.207+.139*Math.cos(i+k*4.1),ground=w.h(q,p);
      a.prim(UNIT.cyl6,q,ground+h*.5,p,.114,h,.114,0xefd2a6);
      a.prim(UNIT.cone,q,ground+h,p,.37+h*.21,.214,.37+h*.21,k%2?0xd46231:0xedb445,.167,k);
    }
  }
}

function orchard(w:Site){
  for(const [x,z] of [[80,215],[-158,-45],[235,-85]]){
    const a=w.acc(x,z);
    for(const sign of signs)for(let j=0;j<7;j++){
      const u=x+sign*(18+.23*j),v=z-21+j*7.4;
      if(!w.clear(u,v,3,3,0)||roadDist(u,v)<4)continue;
      const h=w.h(u,v);
      // Small trained fruit espaliers; free-standing hunt trees retain
      // their own impact response and fall animation.
      a.box(u,h+.7,v,.16,1.58,.16,oak);
      a.box(u,h+1.42,v,3.4,.13,.13,timber);
      for(let i=-1;i<=1;i++){
        lobe(a,[u+i,h+1.8,v],1.31,.92,[0x485726,0x5a762e,0x85a42b,0xaac943],j+i,1);
        a.prim(UNIT.ico,u+i,h+1.51,v-.88,.34,.34,.32,0xd44325);
      }
    }
    for(const sign of signs){
      const u=x+sign*12,v=z+13;
      if(w.clear(u,v,6,5,0)&&roadDist(u,v)>8)tenement(w,u,v,Math.PI,5.66,4.26,sign===1?11:5);
    }
    // The twin drying kilns mark the back of the
    // orchard. Keep the hunt path through the middle of the field.
    for(const sign of signs){
      const px=x+sign*6.2,pz=z+24,y=w.h(px,pz);
      if(roadDist(px,pz)<6 || !w.clear(px,pz,6,6,0))continue;
      w.solid(px,y-1,pz,4.36,10,4.36,0);
      a.prim(UNIT.cyl,px,y+3.8,pz,5.1,10.4,5.1,0xe3b88e);
      for(const h of [1,5,8.85])a.prim(UNIT.cyl,px,y+h,pz,5.48,.42,5.48,oak);
      for(let i=0;i<8;i++){
        const t=i*Math.PI/4;
        a.box(px+2.51*Math.sin(t),y+6.91,pz+2.51*Math.cos(t),.67,1.69,.21,timber,0,t);
      }
      a.prim(UNIT.cone,px,y+11.24,pz,7.31,4.81,7.31,0x98352c);
      a.prim(UNIT.cyl6,px,y+13.26,pz,1.3,1.94,1.3,0xe6d2ab);
      a.prim(UNIT.cone,px,y+14.61,pz,2.2,1.24,2.2,slate);
      gonfalon(a,[px,y+8.63,pz-2.67],Math.PI,1.86,4.42,0x286555,'sprig');
    }
  }
}

export function wildDistricts(w:Site){
  landscapeCraft(w);
  frontierVillages(w);
  switch(w.map.id){
    case 'valley':
      bridgeWard(w);
      fieldHospital(w);
      banks(w,-143,118,-2.31,false);
      cloister(w,-115,146,.83,'abbey',5,10.1,14.2,true);
      trail(w,-143,118,34,36);
      elder(w,-139,137,1.05);
      elder(w,-120,124,1.18);
      for(const [x,z] of [[-141,124],[-135,119],[-120,140],[-124,131]])bower(w,x,z,2.12);
      break;
    case 'jungle':
      cloister(w,-70,-188,.02,'jungle',9,14.7,42);
      for(const side of signs){
        cloister(w,-70+side*24,-122,side*1.35,'jungle',4,8,11.4,true);
        elder(w,-70+side*18,-106,2.32);
        bower(w,-70+side*8,-109,3.4);
        for(let i=0;i<7;i++){
          const x=-70+side*(5.68+Math.sin(i*1.72)*1.418),z=-104-i*3.63,y=w.h(x,z);
          const a=w.acc(x,z);
          rosette(a,x,y,z,3.11,i,[0x0f463e,0x197456,0x7ea92c],true);
          spires(a,x+.31,y,z+.71,3.18,i%2?0xe4482d:0xff9e22);
        }
      }
      break;
    case 'hollowlands':
      trail(w,-45,-51,0,-64);
      cloister(w,-45,-128,0,'elven',6,14,17.3);
      for(const side of signs) {
        elder(w,-45+side*19,-113,2.37,true);
        cloister(w,-45+side*23,-76,side*1.29,'elven',5,11,13.6,true);
      }
      break;
    case 'ironwood':
      trail(w,-66,-51,36,29);
      for(const [x,z,r] of [[-18,22,2.9],[4,-44,2.7],[-62,8,3.1],[7,-21,2.61]])elder(w,x,z,r);
      cloister(w,-6,5,.92,'elven',8,11.9,23);
      cloister(w,-34,-24,.92,'elven',4,10.4,11.35);
      // Graded radial beds around the observatory. Their low leaves keep
      // the base of the instrument and its four access lanes visible.
      for(let i=0;i<8;i++){
        const t=(i+.5)*Math.PI/4;
        bower(w,-27+14*Math.cos(t),-19+14*Math.sin(t),2.7);
      }
      break;
    case 'dreadmarsh':
      // Ropes along the bank mark the high water line.
      for(const side of signs) {
        let prev:V3|undefined;
        for(let j=0;j<7;j++){
          const x=-51+j*3.79+side*1.79,z=26-j*1.71+side*4.14,a=w.acc(x,z),y=w.h(x,z);
          if(y<.1||!w.clear(x,z,.43,.43,0)||roadDist(x,z)<3.8){prev=undefined;continue}
          const h=1.12+(j%3===0?1.23:0);
          a.prim(UNIT.cyl6,x,y+h*.5-.119,z,.34,h+.384,.34,oak);
          for(const k of [.82,1.03])a.prim(UNIT.cyl6,x,y+k,z,.371,.083,.371,0xe2bb86);
          if(h>2){
            a.box(x,y+h+.18,z,.44,.591,.44,glow);
            a.prim(UNIT.cone4,x,y+h+.708,z,1.04,.535,1.04,0x25574e);
          }
          const next:V3=[x,y+.926,z];
          if(prev)festiveLine(a,prev,next,.331,1,oak);
          prev=next;
          rosette(a,x-.32,y,z+.29,.934,j);
        }
      }
      cloister(w,-13,13,-1.29,'canal',4,10.2,11.1);
      cloister(w,14,-16,-1.24,'canal',6,12.8,17.3,true);
      for(const [x,z] of [[-24,33],[-36,-4],[27,-31]])elder(w,x,z,1.35);
      break;
    case 'briarwood':
      banks(w,-52,20,-1.19,true);
      trail(w,-56,22,35,-15);
      // Survey markers leading down the fern bank to the rail crossing.
      for(const [x,z] of [[-44,20],[-36,10],[-25,14]]){
        const a=w.acc(x,z),y=w.h(x,z);
        if(!w.clear(x,z,.64,.64,0))continue;
        a.box(x,y+1.67,z,.23,3.62,.23,timber);
        a.box(x,y+3.17,z,2.68,.19,.19,oak,0,1.18);
        gonfalon(a,[x,y+3.12,z],-1.18,1.14,1.84,0x812338,'sprig');
        a.box(x,y+3.72,z,.47,.71,.47,glow);
        a.prim(UNIT.cone4,x,y+4.19,z,1.02,.42,1.02,slate,0,.785);
      }
      cloister(w,-20,6,1.11,'abbey',3,10.51,15.9);
      for(const [x,z] of [[-47,14],[-41,22],[-29,8],[-49,24]])bower(w,x,z,2.1,true);
      break;
    case 'bellgarden':vows(w);break;
    case 'shatterpeaks':
      cloister(w,30,-147,.15,'quarry',7,11.4,24.31);
      cloister(w,23,-124,.16,'quarry',5,9.46,16.4);
      for(const side of signs)cloister(w,23+side*15,-100,side*1.44,'quarry',3,8.62,10.8,true);
      break;
    case 'ember-pass':
      cloister(w,-145,72,-.74,'ice',6,11.74,17.74);
      cloister(w,-102,87,-.68,'ice',7,13.61,18.8);
      cloister(w,-51,22,.94,'ice',8,16.8,26.6);
      break;
    case 'big-valley':orchard(w);break;
  }
}

