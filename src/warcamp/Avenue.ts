import { lab } from '../render/LivingWorld';
import { windBanner } from '../render/Wind';
import * as THREE from 'three/webgpu';
import { attribute, positionGeometry, sin, time, vec3 } from 'three/tsl';
import { LOOK } from '../render/Look';
import { loft, quad, tri, type V3 } from '../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../world/Geo';
import { MAT_STONE, MAT_WOOD } from '../world/Colliders';
import type { Inscribe, Workshop } from './Settlement';
import { paving, verges } from './AvenueGround';
import { shops, displayBay } from './AvenueShops';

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

function standard(w:Workshop,cloth:GeoAcc,weights:number[],anchors:number[],x:number,z:number,side:number,s:number) {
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
  loft(a,[section(.546,-.04),section(.546,.15),section(.478,.235),section(.453,.244),
    section(.37,.735),section(.409,.758),section(.399,.838),section(.353,.893),
    section(.277,.896),section(.25,1.027),section(.20,1.07)],(c,n)=>
      n.y>.35?0xd5b7a6:((c.y-f.y0)/s<.21?0x856f68:0x98857e),{capEnd:true});
  f.box(0,.261*s,.423*s,.398*s,.46*s,.047*s,0x695656,false);
  crest(a,(u,h,d)=>point(u*.445,.706-.445*h,.449+d),0x695656,0xeab257,false);
  w.col.addBox(x,z,.44*s,.44*s,yaw,f.y0,f.y0+s*1.07,MAT_STONE);
  const front=s===1, y=front?4.989:4.857, width=front?1.49:1.196, span=width*.77;
  // The outer timbers clad the existing mast, preserving the navigation hull.
  f.box(0,.928*s,0,.255*s,4.101*s,.244*s,oak,true,MAT_WOOD);
  f.box(0,1.05*s,0,.364*s,(y-.702)*s,.343*s,oak,false);
  f.box(0,(y+.261)*s,0,.483*s,.105*s,.477*s,gold,false);
  a.prim(UNIT.cone4,...point(0,y+.464,0),.685*s,.203*s,.685*s,timber,0,yaw+Math.PI/4);
  f.box(0,(y-.109)*s,.248*s,span*2*s,.218*s,.205*s,timber,false);
  for(const t of sides) {
    f.box(.147*t*s,1.071*s,.173*s,.027*s,(y-.823)*s,.015*s,cut,false);
    a.prim(UNIT.cyl,...point(t*span,y,.248),.269*s,.116*s,.269*s,gold,0,yaw,Math.PI/2);
    a.prim(UNIT.cone,...point(t*(span+.103),y,.248),.229*s,.139*s,.229*s,brass,0,yaw,-t*Math.PI/2);
    f.box(t*width*.431*s,(y-.17)*s,.258*s,.146*s,.32*s,.266*s,gold,false);
    for(const h of [-.1,.092])a.prim(UNIT.ico,...point(t*width*.431,y+h,.399),.06*s,.06*s,.042*s,timber);
    f.box(t*width*.235*s,(y-.116)*s,.248*s,.049*s,.232*s,.227*s,0x393139,false);
  }
  for(const h of [1.052,1.856,y-2.429]) {
    f.box(0,h*s,0,.429*s,.156*s,.419*s,brass,false);
    f.box(0,(h+.128)*s,0,.434*s,.032*s,.426*s,gold,false);
    for(const u of [-.143,0,.143])a.prim(UNIT.ico,...point(u,h+.074,.219),.051*s,.051*s,.038*s,timber);
  }
  const hook=side*(span-.166);
  f.box(hook*s,(y-.14)*s,.248*s,.069*s,.264*s,.241*s,0x393139,false);
  f.hang?.(hook*s,(y-.119)*s,.248*s,.743*s);
  const p=(u:number,v:number,d=0):V3=>point(width*u,y-.109-v*width,.255+Math.abs(u)*.123+d);
  const before=cloth.vertexCount;
  for(const t of sides) {
    const edge=(u:number,v:number)=>quad(cloth,p(u,0),p(u,1.391-Math.abs(u)*.661),p(v,1.391-Math.abs(v)*.661),p(v,0),gold);
    edge(Math.min(0,t*.501),Math.max(0,t*.501));
    const u=Math.min(0,t*.473),v=Math.max(0,t*.473);
    quad(cloth,p(u,.009,.006),p(u,1.325-Math.abs(u)*.647,.006),p(v,1.325-Math.abs(v)*.647,.006),p(v,.009,.006),t===1?red:wine);
    quad(cloth,p(u,.009,-.006),p(u,1.325-Math.abs(u)*.647,-.006),p(v,1.325-Math.abs(v)*.647,-.006),p(v,.009,-.006),t===1?wine:red);
    quad(cloth,p(t*.501,0),p(t*.501,1.06),p(t*.501,1.06,-.018),p(t*.501,0,-.018),brass);
    const l=Math.min(0,t*.474),r=Math.max(0,t*.474);
    const hem=(x:number,d:number)=>p(x,1.346-Math.abs(x)*.655+d,.01);
    quad(cloth,hem(l,0),hem(l,.019),hem(r,.019),hem(r,0),wine);
    const tassel=(x:number,v:number)=>p(t*x,v,-.01);
    quad(cloth,tassel(.379,1.107),tassel(.366,1.262),tassel(.46,1.25),tassel(.433,1.1),gold);
    quad(cloth,tassel(.374,1.111),tassel(.374,1.151),tassel(.442,1.151),tassel(.442,1.111),brass);
  }
  crest(cloth,p,wine,gold,s>.74);
  crest(cloth,(u,v,d)=>p(-u,v,-d),wine,gold,false);
  for(let i=before;i<cloth.vertexCount;i++) {
    weights.push(Math.max(0,f.y0+(y-.109)*s-cloth.pos[i*3+1])*.062);
    if(lab)anchors.push(x,f.y0+y*s,z);
  }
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
  for(const id of ['tailor','market'] as const){
    const {x,z,yaw}=displayBay(id);
    shade(x,z,2.856,1.61,.61,yaw);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(paint,4));
  const m=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  const mesh=new THREE.Mesh(g,m);
  mesh.name='Avenue · contact shade';
  mesh.userData.inkContact='baked';
  w.world.scenery.add(mesh);
}

export function avenue(w:Workshop,inscribe:Inscribe) {
  const cloth=new GeoAcc(), weights:number[]=[], anchors:number[]=[];
  standard(w,cloth,weights,anchors,-4.37,24.775,-1,1);
  standard(w,cloth,weights,anchors,5.23,24.875,1,1);
  for(const t of sides)standard(w,cloth,weights,anchors,t*5.63,11.02,t,.898);
  const geo=cloth.build();
  if(lab)geo.setAttribute('hoist',new THREE.Float32BufferAttribute(anchors,3));
  geo.setAttribute('drape',new THREE.Float32BufferAttribute(weights,1));
  const m=new THREE.MeshLambertNodeMaterial({side:THREE.DoubleSide,vertexColors:true,flatShading:true});
  const flutter=sin(time.mul(2.21).add(positionGeometry.z.mul(.272)).add(positionGeometry.x.mul(.069)));
  const weight=attribute('drape','float').mul(LOOK.wind.clamp(.6,1.35)).mul(LOOK.windOn);
  const still=positionGeometry.add(vec3(flutter.mul(.39),flutter.mul(.109),flutter.mul(.44)).mul(weight));
  m.positionNode=lab?windBanner(still, attribute('drape','float').mul(1.46)):still;
  const royal=new THREE.Mesh(geo,m);
  royal.name='Gold thread · processional banners';
  royal.castShadow=royal.receiveShadow=true;
  w.world.scenery.add(royal);
  paving(w);
  verges(w);
  shops(w,inscribe);
  contact(w);
}
