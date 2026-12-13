import * as THREE from 'three/webgpu';
import { attribute, positionGeometry, sin, time, vec3 } from 'three/tsl';
import { LOOK } from '../render/Look';
import { loft, quad, tri, type V3 } from '../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../world/Geo';
import { MAT_STONE, MAT_WOOD } from '../world/Colliders';
import type { Workshop } from './Settlement';
import { paving, verges } from './AvenueGround';
import { shops } from './AvenueShops';

const sides=[-1,1];
const gold=0xf9b949, brass=0xbd742e, wine=0x801c24, red=0xaa1d20;
const oak=0x764128, cut=0xb47640, timber=0x432a22;

// The two halves meet in a shallow fold. The embroidery and cloth use the
// same linear fold and wind weights so the motif doesn't slip off the fabric.
function crest(a:GeoAcc,p:(x:number,y:number,d:number)=>V3, cloth:number, trim:number, laurel:boolean) {
  for(const s of sides) {
    const face=(x:number,y:number,u:number,v:number,l:number,h:number,c=trim,d=.014) => {
      const reverse=((u-x)*(h-y)-(l-x)*(v-y))*s>0;
      const b=p(s*u,v,d),e=p(s*l,h,d);
      tri(a,p(s*x,y,d),reverse?e:b,reverse?b:e,c);
    };
    face(0,.445,.317,.445,0,.917);
    face(.31,.244,.309,.5,.043,.447);
    face(.195,.516,.046,.585,.112,.631,cloth,.021);
    face(0,.225,.122,.282,0,.282);
    face(0,.225,.147,.178,.122,.282);
    face(0,.125,.077,.231,0,.264);
    face(0,.306,.112,.306,.111,.327);
    face(0,.306,0,.327,.111,.327);
    if(laurel)for(let j=0;j<7;j++) {
      const u=j/7, x=.008+.387*u,y=1.105-.113*u-.255*u*u;
      face(x,y,x+.042,y-.057-.036*u,x+.016-.013*u,y-.089-.037*u);
      face(x,y,x+.076,y-.039-.066*u,x+.115-.035*u,y-.009-.05*u);
    }
  }
}

function standard(w:Workshop,cloth:GeoAcc,weights:number[],x:number,z:number,side:number,s:number) {
  const yaw=-side*.083, f=w.frame(x,z,yaw),a=w.acc(x,z);
  const point=(x:number,y:number,z:number):V3=>{
    const [u,v]=f.w(x*s,z*s);
    return [u,f.y0+y*s,v];
  };
  const section=(r:number,h:number)=> {
    const q=r*.79;
    return [[q,r],[r,q],[r,-q],[q,-r],[-q,-r],[-r,-q],[-r,q],[-q,r]].map(([u,v])=>point(u,h,v));
  };
  // Carved limestone plinth with stepped mouldings, dark inset and gilt seal.
  loft(a,[section(.501,-.04),section(.5,.152),section(.446,.217),section(.38,.692),
    section(.389,.719),section(.389,.756),section(.312,.827),section(.224,.833),
    section(.218,1.012),section(.188,1.065)],(c,n)=>
      n.y>.35?0xd8b493:((c.y-f.y0)/s<.21?0x907a69:0xb5997e),{capEnd:true});
  f.box(0,.232*s,.423*s,.438*s,.429*s,.035*s,0x826b55,false);
  crest(a,(u,h,d)=>point(u*.426,.67-.427*h,.446+d),0x826b55,0xeab257,false);
  w.col.addBox(x,z,.44*s,.44*s,yaw,f.y0,f.y0+s*1.07,MAT_STONE);
  const y=4.857;
  f.box(0,.928*s,0,.255*s,(y-.756)*s,.244*s,oak,true,MAT_WOOD);
  f.box(.081*s,s, .121*s,.042*s,(y-.868)*s,.026*s,cut,false);
  f.box(0,(y-.068)*s,.164*s,1.589*s,.129*s,.134*s,timber,false);
  for(const t of sides) {
    a.prim(UNIT.cyl,...point(t*.793,y,.158),.167*s,.095*s,.167*s,gold,0,yaw,Math.PI/2);
    a.prim(UNIT.cone,...point(t*.865,y,.158),.154*s,.117*s,.154*s,brass,0,yaw,-t*Math.PI/2);
    for(const u of [.186,.449,.586])f.box(t*u*s,(y-.083)*s,.171*s,.052*s,.18*s,.191*s,gold,false);
  }
  for(const h of [1.082,2.117,2.872,4.42])f.box(0,h*s,0,.296*s,.09*s,.303*s,h===2.872?timber:brass,false);
  const post=side===1?-1:1;
  f.box(.338*post*s,3.415*s,0,1.11*s,.118*s,.165*s,oak,false);
  f.beam(0,2.995*s,post*.491*s,3.452*s,0,.103*s,cut);
  f.box(post*.895*s,s*3.406,0,.064*s,.143*s,.185*s,gold,false);
  f.hang?.(post*.747*s,3.441*s,0,1.208*s);
  const width=1.196;
  const p=(u:number,v:number,d=0):V3=>point(width*u,y-v*width,.251+Math.abs(u)*.122+d);
  const before=cloth.vertexCount;
  for(const t of sides) {
    const edge=(u:number,v:number)=>quad(cloth,p(u,0),p(u,1.391-Math.abs(u)*.661),p(v,1.391-Math.abs(v)*.661),p(v,0),gold);
    edge(Math.min(0,t*.501),Math.max(0,t*.501));
    const u=Math.min(0,t*.473),v=Math.max(0,t*.473);
    quad(cloth,p(u,.009,.006),p(u,1.325-Math.abs(u)*.647,.006),p(v,1.325-Math.abs(v)*.647,.006),p(v,.009,.006),t===1?red:wine);
    quad(cloth,p(u,.009,-.006),p(u,1.325-Math.abs(u)*.647,-.006),p(v,1.325-Math.abs(v)*.647,-.006),p(v,.009,-.006),t===1?wine:red);
    quad(cloth,p(t*.501,0),p(t*.501,1.06),p(t*.501,1.06,-.018),p(t*.501,0,-.018),brass);
  }
  crest(cloth,p,wine,gold,s>.74);
  crest(cloth,(u,v,d)=>p(-u,v,-d),wine,gold,false);
  for(let i=before;i<cloth.vertexCount;i++)weights.push((f.y0+y*s-cloth.pos[i*3+1])*.062);
}

/** A single alpha-gradient contact pass anchors props even on mobile, where
 * distant building and vegetation shadows are unavailable. */
function contact(w:Workshop) {
  const pos:number[]=[],paint:number[]=[];
  function shade(x:number,z:number,rx:number,rz:number,alpha:number,yaw=0) {
    const c=Math.cos(yaw),s=Math.sin(yaw),h=w.frame(x,z,0).y0+.008;
    function vertex(k:number,r:number,opacity:number) {
      const u=Math.cos(k*Math.PI/8)*rx*r,v=Math.sin(k*Math.PI/8)*rz*r;
      pos.push(x+c*u+s*v,h,z-s*u+c*v);
      paint.push(.044,.018,.025,opacity);
    }
    for(let i=0;i<16;i++) {
      vertex(i,0,alpha);vertex(i+1,.487,alpha*.77);vertex(i,.487,alpha*.77);
      vertex(i,.487,alpha*.77);vertex(i+1,.487,alpha*.77);vertex(i,1,0);
      vertex(i,1,0);vertex(i+1,.487,alpha*.77);vertex(i+1,1,0);
    }
  }
  for(const s of sides) {
    shade(s*5.63,11.02,1.09,1.06,.67);
    shade(s*3.2,27.21,.96,.78,.73);
    shade(s*4.3,26.14,.89,.84,.73);
    shade(s*5.1,26,2.43,2.641,.32);
    shade(s*5.4,22.22,2.25,1.89,.26);
    shade(s*5.6,12.18,1.89,2.73,.26);
  }
  shade(-4.37,24.775,1.212,1.176,.77);
  shade(5.23,24.875,1.212,1.176,.77);
  shade(-6.379,22.12,2.218,.517,.46,-.252);
  shade(8.05,21.23,1.482,.91,.53,-.265);
  for(const [x,z,yaw] of [[10.28,14.21,.396],[-11.706,11.576,-.212]]) {
    shade(x,z,2.436,1.732,.52,yaw);
    const f=w.frame(x,z,yaw);
    for(const s of sides)for(const t of sides)shade(...f.w(s*.97,t*.99),.547,.343,.65,yaw);
  }
  shade(11.56,21.458,2.856,1.61,.61,-.578);
  shade(-10.988,21.898,2.856,1.61,.61,.669);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(paint,4));
  const m=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  const mesh=new THREE.Mesh(g,m);
  mesh.name='Avenue · contact shade';
  w.world.scenery.add(mesh);
}

export function avenue(w:Workshop) {
  const cloth=new GeoAcc(), weights:number[]=[];
  standard(w,cloth,weights,-4.37,24.775,-1,1);
  standard(w,cloth,weights,5.23,24.875,1,1);
  for(const t of sides)standard(w,cloth,weights,t*5.63,11.02,t,.898);
  const geo=cloth.build();
  geo.setAttribute('drape',new THREE.Float32BufferAttribute(weights,1));
  const m=new THREE.MeshLambertNodeMaterial({side:THREE.DoubleSide,vertexColors:true,flatShading:true});
  const flutter=sin(time.mul(2.21).add(positionGeometry.z.mul(.272)).add(positionGeometry.x.mul(.069)));
  const weight=attribute('drape','float').mul(LOOK.wind.clamp(.6,1.35)).mul(LOOK.windOn);
  m.positionNode=positionGeometry.add(vec3(flutter.mul(.39),flutter.mul(.109),flutter.mul(.44)).mul(weight));
  const royal=new THREE.Mesh(geo,m);
  royal.name='Gold thread · processional banners';
  royal.castShadow=royal.receiveShadow=true;
  w.world.scenery.add(royal);
  paving(w);
  verges(w);
  shops(w);
  contact(w);
}
