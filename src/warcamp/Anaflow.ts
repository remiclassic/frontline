import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import { FIGURE } from '../render/creatures/Figure';
import { KIT } from '../render/creatures/Fox';
import { boot, gauntlet } from '../render/creatures/Limbs';
import { fin, loft, ring, shade, type V3 } from '../render/creatures/Sculpt';
import type { CampRig } from './CampActor';

const rose=0xe61462, berry=0x95144c, bubblegum=0xff77ae, plum=0x451752;
const gold=0xffc541, mint=0x43ecbf, teal=0x18746f, pearl=0xfff0c1;
const sides=[-1,1], shape=FIGURE.rabbit;

function star(a:GeoAcc,x:number,y:number,z:number,r:number) {
  for(let j=0;j<5;j++) {
    const at=(k:number,d:number):V3=>[x+Math.sin(k)*r*d,y+Math.cos(k)*r*d,z];
    const t=j*Math.PI*.4;
    fin(a,at(t-.63,.48),at(t+.63,.48),at(t,1),.011,gold);
  }
  a.prim(UNIT.ico,x,y,z-.004,.96*r,.96*r,.45*r,pearl);
}

function headpiece(a:GeoAcc) {
  const band=(h:number,w:number)=>ring('y',[0,h,-.007],w,w*.99,16);
  loft(a,[band(.236,.124),band(.244,.131),band(.275,.122),band(.284,.116)],
    p=>p.y<.245||p.y>.274?gold:mint,{capStart:true});
  // The side bow rises between her brow and the two independently animated ears.
  const x=.066,y=.311,z=-.115;
  for(const s of sides) {
    const at=(d:number,h:number,t:number)=>ring('x',[x+s*d,y+s*d*.196+d*.26,z+d*.132],h,t,8);
    loft(a,[at(.005,.021,.014),at(.083,.063,.033),at(.103,.066,.029),at(.117,.045,.023)],
      (p,n)=>n.y>.4?bubblegum:n.y<-.1?berry:rose,{capEnd:true});
    fin(a,[x,y-.013,z-.026],[x+s*.024,y+.013,z-.026],
      [x+s*.095,y+.015+s*.029,z-.023],.006,berry);
    a.prim(UNIT.ico,s*.111,.134,-.075,.027,.041,.019,gold);
    a.prim(UNIT.ico,s*.112,.109,-.075,.026,.034,.027,mint);
  }
  a.prim(UNIT.ico,x,y,z,.079,.073,.063,plum);
  star(a,x,y,z-.035,.043);
  for(let i=0;i<4;i++){
    const u=i/3;
    a.prim(UNIT.ico,-.117+.105*u,.257,-.061-.079*Math.sin(u*1.48),.016,.019,.014,pearl);
  }
}

function tunic(a:GeoAcc) {
  const row=(y:number,w:number,d:number)=>ring('y',[0,y,0],w,d,12);
  loft(a,[row(-.053,.174,.129),row(.086,.164,.124),row(.149,.154,.114),
    row(.334,.185,.134),row(.455,.214,.132),row(.519,.162,.11),row(.579,.088,.081)],
    (p,n)=>p.y<.111?plum:n.z>.45?berry:rose,{capStart:true,capEnd:true});
  // Fluted peplum. A second, longer turquoise layer shows through the folds.
  for(const j of [1,0]) {
    const silk=(u:number)=>ring('y',[0,.112-u*(.183+.043*j),0],.169+u*.113,.14+u*.072,28,{
      shape:i=>1-u*.094*(i%2),lift:(i,t)=>u*(.027*(i%2)+.03*Math.cos(t))
    });
    loft(a,[silk(0),silk(.886)],(_,n)=>j?n.y>.1?mint:teal:n.x>.24?rose:bubblegum);
    loft(a,[silk(.886),silk(1)],j?teal:gold);
    loft(a,[silk(1),ring('y',[0,-.012,0],.155,.121,28)],j?plum:berry);
  }
  loft(a,[row(.075,.196,.156),row(.094,.187,.146),row(.139,.165,.127),row(.15,.162,.121)],
    p=>p.y>.139||p.y<.094?gold:teal);
  a.prim(UNIT.ico,0,.108,-.145,.137,.104,.051,gold);
  a.prim(UNIT.ico,0,.108,-.17,.084,.076,.042,mint);
  for(const s of sides) {
    a.box(.081*s,.348,-.128,.032,.21,.02,plum,.05,-s*.24,-s*.832);
    a.box(.081*s,.388,-.126,.018,.214,.017,gold,.05,-s*.24,-s*.832);
  }
  star(a,0,.291,-.148,.072);
  // A feather boa rather than the standard uniform's scarf and equipment.
  for(let i=0;i<21;i++) {
    const t=i*2*Math.PI/21;
    a.prim(UNIT.ico,.165*Math.sin(t),.526-.074*Math.cos(t),-.133*Math.cos(t),
      .114,.083+.043*(i%2),.114,i%3?mint:teal,0,t,.19*i);
  }
}

function sleeve(a:GeoAcc) {
  const ringAt=(k:number,r:number)=>ring('y',[0,-k*shape.arm,0],r,r,10);
  loft(a,[ringAt(-.142,.052),ringAt(.157,.101),ringAt(.46,.088),ringAt(.67,.057)],
    (p,n)=>n.y>.17?bubblegum:rose,{capStart:true});
  loft(a,[ringAt(.657,.065),ringAt(.749,.06)],gold);
  loft(a,[ringAt(.734,.056),ringAt(1.042,.054)],plum,{capEnd:true});
}

function tights(a:GeoAcc) {
  const at=(k:number,r:number)=>ring('y',[0,-k*shape.thigh,0],r,r*1.094,10);
  loft(a,[at(-.067,.091),at(.424,.089),at(1,.054)],plum,{capStart:true,capEnd:true});
  for(const [h,r,dye] of [[.624,.081,rose],[.713,.075,gold]]) {
    loft(a,[at(h,r),at(h+.047,r-.002)],dye);
  }
}

function warmers(a:GeoAcc) {
  const at=(k:number,r:number)=>ring('y',[0,-k*shape.shin,0],r,r,10);
  loft(a,[at(-.03,.057),at(.46,.063),at(.977,.047)],plum,{capStart:[0,.033,0],capEnd:true});
  for(let j=0;j<6;j++) {
    const t=.172+j*.114,w=.089-.0037*j;
    loft(a,[at(t-.018,w*.74),at(t+.013,w),at(t+.106,w*.972),at(t+.124,w*.75)],
      (p,n)=>shade([mint,mint,gold,rose,bubblegum,rose][j],n.y<-.25?.75:1));
  }
}

/** Tailor only the instructor's meshes. Other rabbits retain their own wardrobe. */
export function dressAnaflow(rig:CampRig) {
  const {armU,armL,legU,legL,head,spine}=rig.joints;
  const pieces:THREE.BufferGeometry[]=[];
  function tailor(name:string,build:(a:GeoAcc)=>void,...targets:THREE.Mesh[]) {
    const a=new GeoAcc();
    build(a);
    const part=a.build();
    part.name='Anaflow · '+name;
    pieces.push(part);
    for(const m of targets)m.geometry=part;
    return part;
  }
  tailor('Dance tunic',tunic,spine.children[0] as THREE.Mesh);
  tailor('Puff sleeves',sleeve,...armU);
  tailor('Wristbands',a=>gauntlet(a,'rabbit',KIT,[plum,mint,gold]),...armL);
  tailor('Tights',tights,...legU);
  tailor('Leg warmers',warmers,...legL);
  tailor('Gold shoes',a=>boot(a,'rabbit',[gold,berry,mint]),...rig.boot);
  const bow=new THREE.Mesh(tailor('Star bow',headpiece),sharedMat);
  bow.castShadow=true;
  head.add(bow);
  return pieces;
}
