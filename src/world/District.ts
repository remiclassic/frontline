import type { GeoAcc } from './Geo';
import type { WonderSite } from './Wonders';
import type { Shell } from './Dynamic';
import type { Collider, ColliderWorld } from './Colliders';
import { districtHouse } from './DistrictHouses';
import { districtShop } from './DistrictShops';
import { rosette, spires } from './BorderPlants';
import { quad, type V3 } from '../render/creatures/Sculpt';

export type DistrictSite = Pick<WonderSite,'map'|'acc'|'h'|'adorn'> & {
  shells:readonly Shell[];
  clear:(x:number,z:number,width:number,depth:number,yaw:number)=>boolean;
  plant:(type:string,x:number,y:number,z:number,scale:number,aspect:number,rotation:number,r:number,g:number,b:number)=>void;
  solid:(x:number,y:number,z:number,w:number,h:number,d:number,yaw:number)=>void;
  paving?:(x:number,y:number,z:number,w:number,d:number,yaw:number)=>void;
  reserve:(x:number,z:number,hx:number,hz:number,yaw:number)=>void;
  path:(x:number,z:number,hx:number,hz:number)=>void;
};

/** Check both sets of local axes so that a skewed building doesn't seal
 * an existing door or bury a supply point in the corner of its footprint. */
export function lotSurvey(col:ColliderWorld,h:DistrictSite['h']):DistrictSite['clear'] {
  const near:Collider[]=[];
  return (x,z,w,d,yaw)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),u=w/2,v=d/2;
    col.near(x,z,Math.hypot(u,v),near);
    for(const b of near) {
      const dx=x-b.x,dz=z-b.z;
      const dc=Math.abs(c*b.c+s*b.s),ds=Math.abs(s*b.c-c*b.s);
      if(Math.abs(dx*c-dz*s)>u+dc*b.hx+ds*b.hz || Math.abs(dx*s+dz*c)>v+ds*b.hx+dc*b.hz ||
        Math.abs(dx*b.c-dz*b.s)>b.hx+dc*u+ds*v || Math.abs(dx*b.s+dz*b.c)>b.hz+ds*u+dc*v)continue;
      const ground=h(b.x,b.z);
      if(b.y1>=ground+.6 && b.y0<=ground+3.2)return false;
    }
    return true;
  };
}

// A parcel is measured from the facade, with +Z facing the street.
// The footpath is shared by the row. The occupied core stops at the counter.
export function tenement(site:DistrictSite,x:number,z:number,yaw:number,w:number,d:number,kind:number) {
  const a=site.acc(x,z), s=Math.sin(yaw), c=Math.cos(yaw);
  const at=(u:number,v:number):[number,number]=>[x+c*u+s*v,z-s*u+c*v];
  const ground=site.h(x,z);
  const level=ground+.155+.038*(kind%3);
  const p=(u:number,h:number,v:number):V3=>[x+c*u+s*v,level+h,z-s*u+c*v];
  const box=(u:number,h:number,v:number,b:number,t:number,l:number,col:number)=>
    a.box(...p(u,h,v),b,t,l,col,0,yaw);
  const [cx,cz]=at(0,-d/2);
  const bottom=Math.min(...[-1,1].flatMap(i=>[0,-d].map(v=>site.h(...at(i*w/2,v)))))-.27;
  const base=level-bottom;
  const dark=0x503539,stone=0x83756a;
  box(0,-base/2,-d/2,w+.06,base,d+.08,stone);
  box(0,1.59,-d/2,w,3.18,d,kind===4||kind===9?0x927f71:0xc49e79);
  box(0,.26,-d/2,w+.08,.52,d+.09,0x746263);
  box(0,.56,-d/2,w+.13,.11,d+.16,0xa98b75);
  for(const sign of [-1,1]) {
    const u=sign*w/2;
    for(const v of [-d,-d*.48,-.07])box(u,1.83,v,.16,2.74,.15,dark);
    box(u,2.89,-d*.5,.17,.19,d,dark);
    box(u,1.69,-d*.75,.18,1.21,.94,0x443336);
    for(const t of [-1,1])box(u+sign*.06,1.69,-d*.75+t*.226,.09,1.03,.34,0x745043);
    box(u,1.05,-d*.75,.29,.14,1.19,0xb09079);
    box(sign*w*.24,1.82,-d,.17,2.72,.16,dark);
    box(sign*w*.364,1.68,-d,.86,1.17,.14,0x443436);
    box(sign*w*.364,1.68,-d-.08,.71,1,.08,0xc5834a);
    box(sign*w*.364,1.68,-d-.14,.08,1,.07,dark);
  }
  box(0,2.89,-d,w,.19,.15,dark);
  // Continuous threshold and square-cut channel stones. The gradient under
  // the awning is baked into the paving, including on shadowless presets.
  const slabs=Math.round(w/.85), pitch=w/slabs;
  const snow=site.map.weather.precip==='snow';
  site.paving?.(...p(0,0,1.25),w,2.5,yaw);
  for(let i=0;i<slabs;i++){
    const u=-w/2+pitch*(i+.5),ink=(i*7+kind)%4;
    box(u,-.215,1.044,pitch-.012,.43,2.132,(snow?[0xb9cada,0xc0d1dd,0xd1d9dc,0xaec1d2]:[0xa4907c,0xb7a18a,0xa58c76,0xb39b86])[ink]);
    box(u,-.20,2.32,pitch-.022,.425,.39,snow?0xe7f1fc:ink===0?0xc7b49a:0xbfa78c);
    box(u,-.272,2.655,pitch-.021,.313,.26,snow?0x849bad:0x726966);
  }
  for(let i=0;i<slabs;i++){
    const u=-w/2+i*pitch+.009, t=u+pitch-.018;
    const first=a.vertexCount;
    quad(a,p(u,.009,0),p(u,.009,2.09),p(t,.009,2.09),p(t,.009,0),snow?0xaebed2:0xac947d);
    for(let j=first*3;j<a.pos.length;j+=3){
      const v=(a.pos[j]-x)*s+(a.pos[j+2]-z)*c;
      const shade=.16+.38*v;
      for(let k=0;k<3;k++)a.col[j+k]*=shade;
    }
  }
  const eaves=districtHouse(a,x,level,z,yaw,w,d,kind,site.map.id);
  // Iron drains sit down in the gutter, between two courses of channel
  // stones. Tumbled edging on the street side stops below the kerb.
  if(!snow) {
    const k=kind%2?1:slabs-2;
    for(let i=0;i<slabs;i++) {
      const u=-w/2+pitch*(i+.5);
      box(u,-.213,2.831,pitch-.023,.317,.117,i%3?0x867778:0x9b8681);
      if(i===k) {
        box(u,-.112,2.648,pitch-.046,.071,.268,0x403844);
        for(let j=-3;j<=3;j++)box(u+pitch*j/8,-.065,2.65,.05,.057,.305,0x685959);
      } else if((kind+i)%4===0) {
        rosette(a,...p(u,-.084,2.675),.222,kind+i);
      }
    }
  }
  districtShop(a,x,level,z,yaw,w,kind,site.map.id);
  site.solid(cx,bottom,cz,w,base+eaves,d,yaw);
  const [fx,fz]=at(0,.41);
  site.solid(fx,ground,fz,w-.16,1,.82,yaw);
  site.reserve(cx,cz,w/2+.3,d/2+2.9,yaw);
  if(!snow && (kind%3!==0||kind===6)){
    const u=(kind%2?1:-1)*(w*.5-.33);
    box(u,.146,1.51,.55,.29,.58,0x714434);
    box(u,.286,1.51,.63,.09,.64,0xbb6c48);
    rosette(a,...p(u,.31,1.51),.57,kind);
    spires(a,...p(u,.31,1.51),.82,kind%2?0xffb44d:0xea88d2);
  }
  if(site.map.id==='valley' && (kind===5||kind===6||kind===3||kind===2)){
    // A short planting pocket replaces a gutter stone. Offset the ends
    // so the two verges do not mirror one another across the avenue.
    const u=(kind===6||kind===2?-1:1)*(w*.5-.91);
    box(u,-.025,2.76,1.74,.24,.64,0x675345);
    for(const t of [-1,1]){
      box(u+.83*t,.017,2.76,.13,.31,.71,0x917668);
      box(u,.017,2.76+.31*t,1.61,.31,.085,0xa88c73);
    }
    for(let i=-1;i<=1;i++){
      rosette(a,...p(u+i*.49,.1,2.74),.59+i*.07,kind+i);
      spires(a,...p(u+i*.46,.12,2.78),i?.64:.89,kind%2?0xffba48:i?0xffefd6:0xce5087);
      rosette(a,...p(u+i*.538,.181,2.92),.404+i*.063,kind*3-i,[0x244736,0x66954a,0xafbb46],true);
      spires(a,...p(u+i*.487+.121,.164,2.93),i?.487:.552,kind%2?0xc967be:0xffb34f);
    }
  }
}
