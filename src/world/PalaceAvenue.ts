import { Color } from 'three/webgpu';
import { quad, tri, loft, ring, type V3 } from '../render/creatures/Sculpt';
import type { DistrictSite } from './District';
import type { WonderSite } from './Wonders';
import { UNIT, type GeoAcc } from './Geo';
import { gonfalon } from './WonderCraft';
import { plane } from './Palace';

const sides=[-1,1], pi=Math.PI;
const pearl=0xffefcd, stone=0xe7c9a1, shadow=0x9a7763, bronze=0x553e35;
const gold=0xf9b83d, teal=0x106457, jade=0x0a423b;
const light=new Color(2.97,1.49,.28);

/** Polished limestone set into dark mortar. The mosaic follows the height
 * field, including the low saddle at the entrance from the river road. */
function court(w:DistrictSite) {
  const a=w.acc(90,-39);
  const p=(u:number,z:number,dy=0):V3=>[90+u,w.h(90+u,z)+.068+dy,z];
  const band=(u:number,z:number,W:number,D:number,c:number,dy=0)=>
    quad(a,p(u,z,dy),p(u,z+D,dy),p(u+W,z+D,dy),p(u+W,z,dy),c);
  const diamond=(u:number,z:number,l:number,r:number,col:number,h:number)=>
    quad(a,p(u-l,z,h),p(u,z+r,h),p(u+l,z,h),p(u,z-r,h),col);
  // An uninterrupted strip of green marble is inlaid with brass lozenges.
  const shades=[0xe7cda9,0xe2c7a9,0xecd4b8,0xdec3a4];
  for(let i=0;i<45;i++){
    const z=-69+i*1.8;
    const half=z< -42?10:8;
    for(let j=0;j<4;j++)band((j-2)*half,z,half,1.8,0x89736a,-.029);
    for(let j=-half;j<half;j++){
      const x=j*2;
      band(x+.018,z+.015,1.964,1.77,shades[(i*7+j*3+Math.abs(i-j)%3+128)%4]);
    }
    for(const s of sides) {
      const x=s*5.35;
      band(x-.48,z,.96,1.8,teal,.02);
      band(x-.33,z,.66,1.8,jade,.031);
      if(i%2===0)diamond(x,z+.9,.243,.641,gold,.042);
      if(z< -42)continue;
      const X=90+6.09*s;
      // The bevel is deeper than the mortar. Cut the kerbs into individual
      // lengths and leave a flush crossing in front of the sculpture court.
      if(z> -40&&z< -36)continue;
      const y=w.h(X,z+.9)+.107;
      a.box(X,y-.12,z+.9,.405,.405,1.77,pearl);
    }
  }
  // Three eight-pointed stars mark the approach, the court and the crossing.
  for(const z of [-58.2,-38.4,-18.6]) {
    const rad=(i:number,r:number,h:number)=>p(Math.sin(i*pi/8)*r,z+Math.cos(i*pi/8)*r,h);
    for(let j=0;j<16;j++){
      quad(a,rad(j,1.94,.042),rad(j,2.18,.042),rad(j+1,2.18,.042),rad(j+1,1.94,.042),gold);
      tri(a,p(0,z,.043),rad(j,1.94,.043),rad(j+1,1.94,.043),jade);
      tri(a,p(0,z,.059),rad(j,j%2?.72:1.81,.059),rad(j+1,j%2?1.81:.72,.059),j%2?gold:pearl);
    }
  }
  w.path(90,-28,16,41);
  w.reserve(90,-28,16,41,0);
}

function streetLamp(a:GeoAcc,x:number,y:number,z:number,banner:number) {
  const H=banner?8.8:4.7;
  a.box(x,y+.43,z,.92,.74,.92,shadow);
  a.box(x,y+.84,z,1.04,.16,1.04,pearl);
  a.box(x,y+1.16,z,.69,.66,.69,jade);
  a.box(x,y+(H+1.23)/2,z,.29,H-1.28,.29,bronze);
  for(const h of [1.47,H-.28])a.box(x,y+h,z,.56,.17,.56,gold);
  const lamp=(X:number,Y:number)=>{
    a.box(X,Y,z,.67,.16,.67,bronze);
    a.box(X,Y+.48,z,.44,.861,.44,light);
    a.prim(UNIT.cone4,X,Y+1.06,z,1.16,.55,1.16,teal,0,pi/4);
    a.prim(UNIT.ico,X,Y+1.34,z,.26,.47,.26,gold);
  };
  if(!banner){lamp(x,y+H);return;}
  const u=-banner;
  a.box(x+u*1.74,y+H,z,3.95,.26,.28,bronze);
  a.box(x+u*.69,y+H-.65,z,1.88,.17,.21,gold,0,0,u*.75);
  gonfalon(a,[x+u*2.09,y+H-.16,z],0,2.92,5.33,teal,'sprig');
  a.box(x,y+H*.62,z,.76,.332,.766,gold);
  a.prim(UNIT.ico,x,y+H+.33,z,.75,1.03,.75,gold);
  lamp(x+u*3.88,y+H-.16);
}

// Layered spikes of colour above a clipped hedge. Even the distant
// silhouette is part of the stone bed's mesh and doesn't need grass.
function flowers(a:GeoAcc,x:number,y:number,z:number,shade:number,phase:number) {
  const peak=(X:number,Z:number,w:number,H:number,c:number)=>{
    const point=(i:number):V3=>[X+w*Math.sin(i*pi*.5+phase),y,Z+w*Math.cos(i*pi*.5+phase)];
    for(let j=0;j<4;j++)tri(a,point(j),point(j+1),[X,y+H,Z],c,j===1?.76:1);
  };
  peak(x,z,.65,.48,0x73aa36);
  peak(x-.19,z-.09,.296,.58,shade);
  peak(x+.16,z+.148,.251,.77+.13*Math.sin(phase),shade);
  peak(x+.097,z-.17,.19,.83+.17*Math.cos(phase),0xffedc4);
}

function sward(w:DistrictSite,x:number,z:number,side:number,cypress:boolean) {
  const a=w.acc(x,z),y=w.h(x,z);
  if(!w.clear(x,z,3.21,5.68,0))return;
  a.box(x,y+.096,z,2.53,.751,5.14,stone);
  a.box(x,y+.489,z,2.781,.25,5.37,pearl);
  a.box(x,y+.64,z,2.38,.26,4.92,jade);
  a.box(x,y+.873,z,2.21,.41,4.71,0x3a712b);
  w.solid(x,y-.26,z,2.54,1.26,5.14,0);
  if(cypress)w.plant('cypress',x+side*.47,y+.65,z,.96,1.06,x+z,.75,1,.82);
  for(const s of sides)w.plant('bush',x+.34*side,y+1.026,z+1.62*s,.84,.68,x+s,.77,1.12,.64);
  for(let j=0;j<6;j++){
    const X=x-side*(.638+.147*(j%2)),Z=z-1.91+j*.75;
    flowers(a,X,y+1.056,Z,[0xf15580,0xfabd29,0xce6cd7][Math.abs(z)%3],j);
  }
}

function seat(w:DistrictSite,x:number,z:number,side:number) {
  if(!w.clear(x,z,1.35,3.28,0))return;
  const a=w.acc(x,z),y=w.h(x,z);
  for(const sign of sides){
    a.box(x,y+.35,z+sign*1.22,.81,.61,.37,stone);
    a.box(x,y+.645,z+sign*1.22,.89,.16,.42,pearl);
  }
  a.box(x,y+.65,z,.72,.205,2.84,teal);
  a.box(x+.351*side,y+1.03,z,.16,.77,2.74,jade);
  a.box(x+.351*side,y+1.41,z,.21,.096,2.87,gold);
  w.solid(x,y,z,.75,.76,2.72,0);
}

/** The rectangular parterres run along the gallery, with two clipped
 * hedges enclosing twin cypresses and a line of flowering plants. */
function garden(w:DistrictSite,x:number,z:number,side:number){
  if(!w.clear(x,z,6.12,9.12,0))return;
  const y=w.h(x,z),a=w.acc(x,z);
  a.box(x,y-.24,z,5.82,1.12,8.84,stone);
  a.box(x,y+.36,z,5.98,.22,8.99,pearl);
  a.box(x,y+.46,z,5.48,.18,8.48,0x58903c);
  w.solid(x,y-.31,z,5.8,1.04,8.84,0);
  for(const s of sides){
    a.box(x+2.17*s,y+.87,z,.84,.76,7.96,0x356528);
    a.box(x,y+.78,z+3.61*s,3.52,.57,.76,0x477624);
    for(let i=0;i<4;i++)w.plant('bush',x+s*.824,y+.41,z-2.45+1.64*i,1.29,.89,i+s,.74,1.16,.73);
    w.plant('cypress',x+side*.44,y+.47,z+s*2.41,.82,1.08,s*x,.71,1,.68);
  }
  for(let i=0;i<9;i++)flowers(a,x-side*2.16,y+1.218,z-3.52+i*.87,z===-18?0xff6987:0xce7ae5,i);
}

const portalZ=-.62;
// A high, unobstructed central span faces the river, with narrower
// arcades leading back to the two ministries across the lawns.
function galleries(w:DistrictSite|WonderSite){
  const arcade=(x:number,z:number,yaw:number,r:number,H:number,d:number,N:number)=>{
    const y=w.h(x,z),p=plane(x,y,z,yaw),major=N===1;
    const width=major?3.17:1.32, span=2*r+width;
    for(let j=0;j<=N;j++){
      const u=(j-N/2)*span,[X,,Z]=p(u,0,0);
      if('solid' in w){
        w.solid(X,y-1,Z,width,H+1.13,d*2,yaw);
        continue;
      }
      const a=w.acc(X,Z);
      a.box(X,y+H*.5-.34,Z,width,H+.74,d*2,stone,0,yaw);
      a.box(X,y+H+r*.5,Z,width,r+(major?3.71:1.96),2*d-.04,stone,0,yaw);
      for(const h of [1.09,H-.29]){
        a.box(X,y+h,Z,width+.42,.54,d*2+.41,pearl,0,yaw);
        a.box(X,y+h+.31,Z,width+.47,.14,d*2+.46,gold,0,yaw);
      }
      if(major) {
        a.box(X,y+H*.5,Z,1.76,H-3.48,d*2+.28,teal,0,yaw);
        for(const t of sides) {
          a.box(...p(u+width*.34*t,H*.5,0),.46,H-2,d*2+.47,pearl);
          gonfalon(a,p(u,H+r+.68,t*(d+.14)),t<0?pi:0,2.68,7.71,teal,'spire');
        }
        const eave=H+r+3.51;
        a.box(X,y+eave-.35,Z,3.31,2.1,3.38,stone);
        a.box(X,y+eave+.69,Z,3.68,.28,3.69,pearl);
        a.prim(UNIT.cyl,X,y+eave+1.81,Z,1.83,2.14,1.83,light);
        for(const t of sides)for(const s of sides)a.box(X+t,y+eave+1.79,Z+s,.36,2.15,.36,jade);
        a.prim(UNIT.cone4,X,y+eave+3.68,Z,4.9,2.02,4.9,teal,0,pi/4);
        a.prim(UNIT.ico,X,y+eave+4.74,Z,.78,1.18,.78,gold);
      }
    }
    const top=H+r+(major?1.72:.92),length=span*N+width;
    if('solid' in w) {
      w.solid(x,y+H+r,z,length,top-H-r+.61,d*2,yaw);
      return;
    }
    const a=w.acc(x,z);
    a.box(x,y+top+.25,z,length+.42,.62,d*2+.64,pearl,0,yaw);
    a.box(x,y+top+.71,z,length+.64,.31,d*2+.89,major?gold:teal,0,yaw);
    for(let j=0;j<N;j++){
      const u=(j-(N-1)/2)*span,n=major?16:8;
      const arch=(i:number,R:number,v:number)=>p(u+R*Math.sin(pi*(i/n-.5)),H+R*Math.sin(pi*i/n),v);
      const trim=major?.84:.48;
      for(let i=0;i<n;i++){
        quad(a,arch(i,r,d),arch(i,r,-d),arch(i+1,r,-d),arch(i+1,r,d),shadow);
        for(const s of sides){
          const k=s===1?i:i+1,l=k+s;
          const rim=(t:number)=>p(u+(r+trim)*Math.sin(pi*(t/n-.5)),top,d*s);
          quad(a,arch(k,r,d*s),arch(l,r,d*s),arch(l,r+trim,d*s),arch(k,r+trim,d*s),i%2?pearl:gold);
          quad(a,arch(k,r+trim,d*s),arch(l,r+trim,d*s),rim(l),rim(k),stone);
        }
      }
    }
    if(major) {
      a.box(x,y+top+1.59,z,9.14,1.56,2.91,teal);
      for(const t of sides) {
        a.box(x+t*3.76,y+top+2.73,z,8.51,.53,2.81,gold,0,0,-t*.266);
        a.prim(UNIT.cyl16,x,y+top+1.33,z+t*1.71,3.66,.42,3.66,jade,pi*.5);
        a.box(x,y+top+1.33,z+t*2.04,1.57,1.57,.23,gold,0,0,pi*.25);
      }
    }
  };
  arcade(90,portalZ,0,8.62,8,1.68,1);
  for(const side of sides)arcade(90+24.75*side,-32.57,pi*.5,3.48,5.13,.72,4);
}

export function palaceAvenue(w:DistrictSite) {
  court(w);
  galleries(w);
  for(const side of sides){
    for(const z of [-20,-36,-62,4]) {
      const x=90+(z===-62?11.9:9.11)*side,y=w.h(x,z);
      if(!w.clear(x,z,1.28,1.28,0))continue;
      streetLamp(w.acc(x,z),x,y,z,z===-36||z===-62?side:0);
      w.solid(x,y,z,.63,4.8,.63,0);
    }
    for(const z of [-30,-46,-8,7])sward(w,90+8.04*side,z,side,z!==-46);
    for(const z of [-15,-31])sward(w,90+14.17*side,z,side,true);
    for(const z of [-18,-39])garden(w,90+(z===-18?18.92:20.4)*side,z,side);
    for(const z of [-19,-31,-43]) {
      const X=90+side*(z===-31?32:36);
      if(!w.clear(X,z,3,3,0))continue;
      w.plant('broad',X,w.h(X,z)-.31,z,1.23,1.14,z+side,1.06,1,.74);
      w.solid(X,w.h(X,z)-.21,z,1.1,3.61,1.1,0);
      for(const s of sides)w.plant('bush',X+s*1.41,w.h(X,z)-.07,z+.53,1.69,1,z+s,.83,1.13,.61);
    }
    seat(w,90+7.25*side,-13,side);
    seat(w,90+7.25*side,-35,side);
    seat(w,90+13.42*side,-21,side);
    // The sculpted guardians are detailed with the other permanent plaza
    // ornament. Their solid footprints belong to the street.
    const x=90+7.72*side;
    w.solid(x,w.h(x,-25)-.14,-25,2.58,2.48,2.73,0);
    sward(w,x+side*2.96,-25,side,false);
    w.solid(90+side*10,w.h(90+side*10,-54)+2.18,-54,.67,1.89,.67,0);
  }
}

/** Fountain shells have a shared gilt coping and eight streams. The
 * pools rest on the two circular fixtures in the assembly square. */
function fountain(a:GeoAcc,x:number,y:number,z:number) {
  const pt=(i:number,r:number,h:number):V3=>[x+Math.sin(i*pi/8)*r,y+h,z+Math.cos(i*pi/8)*r];
  a.prim(UNIT.cyl16,x,y+.273,z,8.47,.917,8.47,stone);
  a.prim(UNIT.cyl16,x,y+.761,z,8.12,.058,8.12,0x42a4b2);
  a.prim(UNIT.cyl,x,y+1.64,z,1.21,1.733,1.21,teal);
  for(let i=0;i<16;i++){
    const skin=(r:number,h:number,R:number,H:number,c:number)=>
      quad(a,pt(i,r,h),pt(i+1,r,h),pt(i+1,R,H),pt(i,R,H),c);
    skin(4.31,.45,4.31,.86,jade);
    skin(4.31,.86,4.33,.955,gold);
    skin(4.33,.955,3.87,.955,pearl);
    skin(3.87,.955,3.87,.73,0x89d6d1);
    skin(.44,1.36,1.65,2.18,pearl);
    skin(1.65,2.18,1.65,2.41,gold);
    skin(1.65,2.41,.056,2.49,0x76d9dc);
    skin(.41,2.4,.18,4.04,jade);
    skin(.18,3.43,.84,3.9,pearl);
    skin(.84,3.9,.84,4.09,gold);
    skin(.84,4.09,.088,4.09,0xcafafa);
    if(i%2)continue;
    for(let j=0;j<5;j++){
      const jet=(k:number,s:number)=>pt(i+s*.074,.54+k*.573,4.1+.282*k-.19*k*k);
      quad(a,jet(j,-1),jet(j,1),jet(j+1,1),jet(j+1,-1),0x97e7ed);
      quad(a,jet(j,1),jet(j,-1),jet(j+1,-1),jet(j+1,1),0x58c9dc);
    }
    quad(a,pt(i-.223,2.97,.816),pt(i-.21,3.48,.816),pt(i+.21,3.48,.816),pt(i+.22,2.97,.816),0xdcfaff);
  }
  a.prim(UNIT.ico,x,y+4.497,z,.62,1.08,.62,gold);
}

// Seated limestone lions. The projecting chest, tapered muzzle, ruff and
// paws carry the silhouette even when the smaller plinth mouldings recede.
function lion(a:GeoAcc,x:number,y:number,z:number,sign:number) {
  for(const [n,b,h,d,c] of [[.24,2.93,.52,3.07,shadow],[.53,2.82,.27,2.93,pearl],
    [1.38,2.45,1.48,2.63,stone],[2.07,2.66,.21,2.82,teal],[2.24,2.83,.165,3.01,gold],[2.42,2.95,.25,3.17,pearl]]){
    a.box(x,y+n,z,b,h,d,c);
  }
  for (const side of sides) {
    a.box(x,y+1.38,z+1.32*side,1.88,1.14,.12,jade);
    a.box(x,y+1.38,z+1.39*side,.67,.67,.09,gold,0,0,.785);
  }
  const yaw=-sign*.524, s=Math.sin(yaw),c=Math.cos(yaw);
  const p=(u:number,v:number,d:number):V3=>[x+c*u+s*d,y+2.51+v,z-s*u+c*d];
  const part=(u:number,v:number,d:number,w:number,H:number,D:number,k:number,tilt=0)=>
    a.prim(UNIT.ico,...p(u,v,d),w,H,D,k,tilt,yaw);
  const hide=0xf2d6a7, mane=0xd3a46b;
  loft(a,[[.05,.82,.91,-.32],[.68,.93,1,-.306],[1.71,.72,.73,.135],[2.28,.69,.52,.335]]
    .map(([h,w,d,f])=>ring('y',[0,h,f],w,d,8).map(q=>p(...q))),hide,{capEnd:true});
  part(0,2.41,.26,2.39,2.36,2.23,mane);
  part(0,2.68,.904,1.72,1.54,1.34,hide);
  part(0,2.46,1.45,1.16,.709,.743,pearl);
  part(0,2.697,1.759,.52,.235,.28,shadow);
  for(const u of sides) {
    part(.659*u,.695,-.533,1.04,1.56,1.71,hide);
    part(.559*u,1.06,.671,.635,2.32,.81,pearl,-.16);
    part(.547*u,.219,1.051,.665,.574,.885,hide);
    part(.728*u,3.177,.567,.529,.636,.49,hide);
    part(.376*u,2.878,1.404,.221,.129,.18,shadow);
    for(const j of [0,1,2])a.prim(UNIT.cone,...p(u*(.62+j*.104),1.69+j*.349,.72),
      .806,1.447,.757,j===1?0xe0b56b:mane,pi,yaw,u*.26);
  }
}

export function civicMonuments(w:WonderSite) {
  galleries(w);
  for(const side of sides){
    const x=90+side*7.72,u=90+side*10;
    lion(w.acc(x,-25),x,w.h(x,-25),-25,side);
    fountain(w.acc(u,-54),u,w.h(u,-54),-54);
  }
}

