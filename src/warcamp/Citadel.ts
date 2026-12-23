import { lab } from '../render/LivingWorld';
import { windBanner } from '../render/Wind';
import * as THREE from 'three/webgpu';
import { attribute, positionGeometry, sin, time, vec3 } from 'three/tsl';
import { LOOK } from '../render/Look';
import { shade, quad, tri, type V3 } from '../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../world/Geo';
import { MAT_STONE, MAT_WOOD } from '../world/Colliders';
import { flowingFlag } from '../world/Standards';
import { hash2 } from '../core/math';
import type { Workshop, Inscribe } from './Settlement';
import { crownGate } from './CrownGate';

const sides=[-1,1];
const lime=0xa299a2, ivory=0xe1c8aa, ash=0x756a79, deep=0x483c4a;
const oak=0x764331, cedar=0x432934, bronze=0xab6222, brass=0xffb639, gilt=0xffd269;
const red=0xa4171c, wine=0x620e1e, roof=0xa43329, slate=0x4b3740;
const flame=new THREE.Color(3.35,1.23,.145);
const light=new THREE.Color(1.88,.817,.167);
const banked=new THREE.Color(1.495,.487,.105);
const paneFace=new THREE.PlaneGeometry(1,1).toNonIndexed();
type Paint=number|THREE.Color;
const level=7.75;

/** A row of sandstone voussoirs follows each arch. The opening beneath the
 * spring line stays empty for walkable gates and bridge spans. */
function arch(a:GeoAcc,x:number,y:number,z:number,r:number,rise:number,band:number,depth:number,glazed=false) {
  const n=13;
  const pt=(i:number,d:number,v:number):V3=>{
    const q=i*Math.PI/n;
    return [x+(r+d)*Math.cos(q),y+(rise+d)*Math.sin(q),z+v];
  };
  for(let j=0;j<n;j++){
    const t=j===6?band*1.46:band, paint=j===6?gilt:shade(ivory,j%2?.927:.85);
    const a0=pt(j,0,0),a1=pt(j+1,0,0),b0=pt(j,t,0),b1=pt(j+1,t,0);
    quad(a,a0,b0,b1,a1,paint);
    quad(a,a0,a1,pt(j+1,0,-depth),pt(j,0,-depth),ash);
    quad(a,b1,b0,pt(j,t,-depth),pt(j+1,t,-depth),paint);
    if(glazed)tri(a,[x,y,z-.04],pt(j,0,-.04),pt(j+1,0,-.04),0xffb43b);
  }
}

/** Glazing and leadwork sit flush on the stone, with solid sills and
 * reveals only where they project far enough to see their side faces. */
function windowAt(a:GeoAcc,x:number,y:number,z:number,width:number,h:number,yaw=0) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const pane=(u:number,v:number,d:number,w:number,height:number,depth:number,paint:Paint,roll=0)=>{
    const flat=y>12&&depth<.125;
    const face=flat?d+depth*.5:d;
    a.prim(flat?paneFace:UNIT.box,x+u*c+face*s,y+v,z-u*s+face*c,w,height,flat?1:depth,paint,0,yaw,roll);
  };
  const w=width*.5, cap=Math.min(w*1.45,h*.36), base=h-cap;
  pane(0,base*.48,.018,width*1.25,base*1.08,.123,deep);
  const glass=hash2(Math.round(x*10),Math.round(z*10),Math.floor(y))>.42?light:banked;
  pane(0,base*.5,.083,width,base,.096,glass);
  for(const t of sides){
    pane(t*w*.5,base+cap*.5,.12,.096,Math.hypot(w,cap)+.066,.122,ash,Math.atan2(t*w,cap));
    pane(t*w*1.14,base*.5,.107,width*.129,base+.087,.167,ash);
  }
  const p=(u:number,v:number,d:number):V3=>[x+u*c+d*s,y+v,z-u*s+d*c];
  const left=p(-w,base,.11),right=p(w,base,.11),top=p(0,h,.11);
  tri(a,left,right,top,0xffab39);
  pane(0,base*.46,.157,width*1.24,.107,.082,cedar);
  pane(0,base,.157,width*1.24,.129,.081,cedar);
  pane(0,h*.48,.158,width*.099,h,.086,cedar);
  pane(0,-.043,.135,width*1.612,.162,.338,ivory);
}

/** Brick red, flared eight-sided roofs, with raised seams between tile
 * courses and heavier gold edging at the eaves. */
function spire(a:GeoAcc,x:number,y:number,z:number,r:number,h:number,paint:number) {
  const path=[[1,0],[.766,.139],[.578,.331],[.382,.562],[.219,.786],[.076,.981]];
  const p=(angle:number,radius:number,height:number):V3=>[x+Math.sin(angle)*r*radius,y+h*height,z+Math.cos(angle)*r*radius];
  for(let j=0;j<8;j++){
    const u=(j-.5)*Math.PI/4,v=(j+.5)*Math.PI/4;
    for(let i=1;i<path.length;i++){
      const [lo,b]=path[i-1],[hi,t]=path[i];
      quad(a,p(u,lo,b),p(v,lo,b),p(v,hi,t),p(u,hi,t),shade(paint,.79+.051*i+(j%2)*.093));
      quad(a,p(u,lo*1.015,b),p(v,lo*1.015,b),p(v,lo*1.015,b+.012),p(u,lo*1.015,b+.012),i===1?gilt:shade(paint,.72));
      const point=p(u,(lo+hi)/2,(b+t)/2);
      a.box(...point,.073,.088,Math.hypot((lo-hi)*r,(t-b)*h)+.03,i===1?brass:shade(paint,1.31),Math.atan2((t-b)*h,(lo-hi)*r),u);
    }
  }
  a.prim(UNIT.cyl,x,y-.142,z,2*r,.261,2*r,cedar,0,Math.PI/8);
  a.prim(UNIT.cyl,x,y-.026,z,2*r+.018,.131,2*r+.018,brass,0,Math.PI/8);
  a.prim(UNIT.cyl,x,y+h-.013,z,.24,.381,.24,bronze);
  a.prim(UNIT.ico,x,y+h+.224,z,.392,.572,.392,gilt);
  a.prim(UNIT.cone,x,y+h+.625,z,.217,.615,.217,brass);
}

function streamer(w:Workshop,x:number,y:number,z:number,size:number,gold=false) {
  const a=w.acc(x,z);
  a.prim(UNIT.cyl,x,y+size*.713,z,.097,1.926*size,.094,brass);
  a.prim(UNIT.ico,x,y+size*1.66,z,.163,.282,.163,gilt);
  const flag=flowingFlag(gold?brass:red,x+z,true);
  flag.position.set(x,y+1.222*size,z);
  flag.scale.set(1.48*size,.85*size,size);
  w.world.scenery.add(flag);
}

/** An optional upper storey raises the watch gallery above its neighbours
 * without changing the footprint or collision height of the stone shaft. */
function turret(w:Workshop,x:number,z:number,base:number,r:number,shaft:number,h:number,flag=0,paint=roof,storey=0) {
  const eave=shaft+storey;
  const a=w.acc(x,z),low=eave-r*1.24;
  const ring=(y:number,radius:number,height:number,c:number)=>
    a.prim(UNIT.cyl,x,y,z,radius*2,height,radius*2,c,0,Math.PI/8);
  ring((base+eave)/2,r,eave-base,lime);
  ring(base+.38,r+.148,.778,ash);
  ring(low-.44,r+.119,.248,ash);
  ring(low-.183,r+.237,.217,ivory);
  ring(eave-.379,r+.071,.115,brass);
  for(let j=0;j<8;j++){
    const angle=j*Math.PI/4, c=Math.cos(angle),s=Math.sin(angle);
    windowAt(a,x+s*.924*r,low+.18,z+c*.924*r,r*.33,r*.827,angle);
    if(low-base>5.55 && j%2===0)windowAt(a,x+s*.924*r,low-r*1.26,z+c*.924*r,r*.259,r*.714,angle);
    a.box(x+s*(r+.025),low-.621,z+c*(r+.025),.35,.707,.41,ivory,0,angle);
  }
  if(storey>0) {
    ring(shaft-.171,r+.082,.322,ash);
    ring(shaft+.052,r+.174,.134,ivory);
  }
  if(base<8)w.col.addCyl(x,z,r*.96,base,shaft,MAT_STONE);
  spire(a,x,eave,z,r*1.299,h,paint);
  if(flag)streamer(w,x,eave+h,z,Math.abs(flag),flag<0);
}

/** One wind-driven sheet batch. Sew the fox and laurel directly onto the
 * folded surface and pin both faces to their horizontal poles. */
class Regalia {
  private sheet=new GeoAcc();
  private sway:number[]=[];
  private anchors:number[]=[];
  banner(w:Workshop,x:number,top:number,z:number,width:number,h:number,cut=false){
    const a=this.sheet, support=w.acc(x,z);
    support.box(x,top,z,width*1.19,.144,.153,bronze);
    for(const t of sides){
      support.prim(UNIT.ico,x+t*.592*width,top,z,.291,.287,.31,brass);
      support.box(x+t*.457*width,top,z-.217,.139,.241,.611,gilt);
    }
    const start=a.vertexCount;
    const p=(u:number,v:number,layer=0):V3=>[
      x+u*width,top-v*h,z+width*(.014*Math.cos(12.566*u)+.012*Math.sin(v*7.15+6*u)*v+layer)
    ];
    const end=(u:number)=>cut?.796+.384*Math.abs(u):1-.339*Math.abs(u);
    for(let j=0;j<12;j++){
      const l=j/12-.5,r=l+1/12;
      for(let k=0;k<7;k++) {
        const v=k/7,n=(k+1)/7;
        quad(a,p(l,v*end(l)),p(l,n*end(l)),p(r,n*end(r)),p(r,v*end(r)),shade(red,.87+Math.cos(j*1.017)*.092+k*.016));
      }
      quad(a,p(l,end(l)-.024,.004),p(l,end(l),.004),p(r,end(r),.004),p(r,end(r)-.024,.004),gilt);
    }
    for(const t of sides){
      for(let j=0;j<7;j++) {
        const k=j/7,n=(j+1)/7;
        quad(a,p(t*.462,k*end(.462),.005),p(t*.462,n*end(.462),.005),p(t*.499,n*end(.5),.005),p(t*.499,k*end(.5),.005),brass);
      }
      const q=(u:number,v:number,d=.038)=>p(t*u,v,d);
      // Crown points, ears and tapered muzzle. The eye slits are cloth.
      tri(a,q(0,.127),q(.109,.201),q(0,.212),gilt);
      tri(a,q(.217,.146),q(.173,.207),q(.029,.208),brass);
      quad(a,q(0,.191),q(0,.239),q(.179,.233),q(.193,.191),gilt);
      tri(a,q(0,.369),q(.341,.31),q(0,.626),gilt);
      tri(a,q(.341,.31),q(.274,.466),q(.127,.427),gilt);
      tri(a,q(0,.626),q(.274,.466),q(.054,.402),gilt);
      tri(a,q(.224,.419,.083),q(.024,.46,.083),q(.087,.503,.083),wine);
      for(let j=0;j<7;j++) {
        const theta=(j+1)*.188;
        const u=Math.sin(theta)*.357,v=.733-(1-Math.cos(theta))*.223;
        const leaf=(dx:number,dy:number)=>q(u+dx*Math.cos(theta)-dy*Math.sin(theta),v-(dx*Math.sin(theta)+dy*Math.cos(theta))*.561,.043);
        tri(a,leaf(-.058,-.006),leaf(.037,.077),leaf(.003,-.006),brass);
        tri(a,leaf(-.052,0),leaf(.049,-.071),leaf(.013,.003),gilt);
      }
    }
    for(let i=start;i<a.vertexCount;i++) {
      this.sway.push((top-a.pos[i*3+1])/h*Math.min(width*.058,.274));
      if(lab)this.anchors.push(x,top,z);
    }
  }
  finish(w:Workshop){
    const geo=this.sheet.build(),amplitude=attribute('sway','float');
    if(lab)geo.setAttribute('hoist',new THREE.Float32BufferAttribute(this.anchors,3));
    geo.setAttribute('sway',new THREE.Float32BufferAttribute(this.sway,1));
    const mat=new THREE.MeshLambertNodeMaterial({side:THREE.DoubleSide,flatShading:true,vertexColors:true});
    const angle=positionGeometry.y.mul(1.12).add(positionGeometry.x.mul(.47)).add(time.mul(2.414));
    const still=positionGeometry.add(vec3(0,0,sin(angle).mul(amplitude).mul(LOOK.windOn)));
    mat.positionNode=lab?windBanner(still, amplitude):still;
    const banners=new THREE.Mesh(geo,mat);
    banners.name='The Golden Crown · embroidered standards';
    banners.castShadow=banners.receiveShadow=true;
    w.world.scenery.add(banners);
  }
}

function brazier(w:Workshop,x:number,y:number,z:number,s:number) {
  const a=w.acc(x,z);
  const band=(v:number,r:number,h:number,c:Paint)=>a.prim(UNIT.cyl,x,y+v*s,z,s*r,h*s,s*r,c,0,Math.PI/8);
  band(.07,1.06,.142,bronze);
  band(.25,.48,.317,slate);
  a.prim(UNIT.cone,x,y+.41*s,z,1.59*s,.87*s,1.59*s,deep,Math.PI);
  band(.791,1.59,.104,brass);
  band(.893,1.228,.144,flame);
  for(let j=0;j<8;j++){
    const theta=j*Math.PI/4;
    a.prim(UNIT.ico,x+.48*s*Math.sin(theta),y+s*.957,z+.48*s*Math.cos(theta),.321*s,.297*s,.286*s,j%2?flame:bronze);
  }
  w.world.pendants.push({x,y:y+s*.933+.31,z,fire:true});
}

/** Every tread has the same rise and the terrain
 * grade sits just below it, so existing movement and foot contacts agree. */
function staircase(w:Workshop,cloth:Regalia) {
  const {world}=w;
  const a=w.acc(0,-15);
  const step=3.75/20;
  for(let i=0;i<20;i++) {
    const h=4+step*(i+1),z=-10-(i+.5)*.375;
    world.box(0,h-.263,z,8.56,.263,.375,0,i%2?lime:0xd1b28d,true);
    a.box(0,h-.036,z+.169,8.571,.083,.082,ivory);
    a.box(0,h-.092,z+.024,2.34,.229,.392,i%2?red:0x981424);
    for(const s of sides){
      a.box(s*1.114,h-.081,z+.025,.068,.222,.401,brass);
      a.box(s*4.398,h-.142,z,.548,.685,.395,ash);
      a.box(s*4.398,h+.183,z,.594,.109,.429,ivory);
      if(i%4===3){
        a.prim(UNIT.cyl,4.41*s,h+.676,z,.132,.932,.132,bronze);
        a.prim(UNIT.ico,4.41*s,h+1.134,z,.298,.327,.287,gilt);
        a.box(s*4.404,h+.308,z,.358,.132,.338,oak);
      }
    }
  }
  world.box(0,4,-27.45,19.5,3.75,19.9,0,ash,true);
  for (let j=0;j<23;j++){
    const z=-17.925-j*.864;
    for(let i=-7;i<=7;i++)a.box(i*1.29,level-.049,z,1.269,.119,.841,shade(lime,.903+.194*hash2(i,j,89)));
  }
  a.box(0,level+.023,-21.854,2.357,.026,8.667,red);
  for(const s of sides) {
    a.box(4.41*s,7.447,-14.301,.113,.12,7.037,brass,.464);
    a.box(1.115*s,level+.038,-21.856,.077,.008,8.679,gilt);
    // Conceal the inclined terrace behind the stone flanks.
    for(let i=0;i<10;i++){
      const h=4.375+i*.375,z=-10.375-i*.75;
      world.box(s*4.405,4,z,.573,h-3.7,.751,0,ash,true);
      a.box(s*4.404,h+.287,z,.611,.126,.792,ivory);
    }
    for(const [u,v,h,size] of [[4.613,-10.429,2.049,.935],[8.056,-13.904,4.782,1.315]]){
      const x=s*u;
      world.box(x,4,v,1.462,h,1.546,0,lime,true);
      a.box(x,4.249,v,1.753,.513,1.748,ash);
      a.box(x,4+h-.157,v,1.81,.351,1.85,ivory);
      a.box(x,4+h-.473,v,1.716,.083,1.771,brass);
      brazier(w,x,4+h,v,size);
      if(h>3)cloth.banner(w,x,7.456,v+.955,1.325,2.534,false);
    }
    // Deep foundations conceal the hillside under the side balconies.
    world.box(7.161*s,4,-15.675,5.178,3.759,3.734,0,ash,true);
    world.box(7.161*s,4,-12.618,5.178,2.042,2.393,0,ash,true);
    world.box(7.161*s,4,-10.916,5.178,.981,1.026,0,ash,true);
    for(const [v,y,rows] of [[-13.738,7.81,4],[-11.37,6.041,3],[-10.321,4.98,2]]){
      for(let j=0;j<rows;j++)for(let i=0;i<5;i++){
        const x=s*(5.113+i*1.018);
        a.box(x,y-.282-j*.544,v,.989,.529,.18,shade(lime,.81+.217*hash2(i,j,311)));
      }
      a.box(7.17*s,y,v,5.343,.173,.572,ivory);
    }
    a.box(s*7.173,7.824,-15.667,5.192,.156,3.877,lime);
    for(let j=0;j<4;j++){
      const z=-13.964-j*.891;
      a.box(9.472*s,8.197,z,.556,.817,.803,ash);
      a.box(9.472*s,8.649,z,.646,.158,.889,ivory);
    }
    for(let j=0;j<10;j++){
      const x=s*(5.078+j*.466);
      for(const [y,z] of [[5.02,-10.827],[6.093,-12.624]]){
        const n=hash2(j,z,x);
        w.plant('bush',x,y-.116,z,.592+n*.367,.84,.636*j,1.17,1.241,.831);
        w.plant('flower',x,y+.168,z+.257,.749,.923,j,1.871,.873,.487);
      }
    }
    w.plant('fir',6.351*s,4.89,-10.78,.294,1.087,s,1.258,1.228,.821);
    for(const u of [5.46,6.695]){
      const x=u*s;
      a.box(x,8.089,-13.981,1.164,.544,.586,ash);
      a.box(x,8.399,-13.981,1.258,.162,.67,ivory);
    }
    world.box(9.431*s,7.75,-27.48,.54,1.1,19.97,0,ash,true);
    a.box(9.431*s,8.839,-27.48,.793,.172,19.98,ivory);
    // Low crenellated wing walls leave a sightline from the upper court.
    for(let i=0;i<7;i++) {
      const z=-18.294-i*2.819;
      a.box(s*9.426,8.997,z,.743,.717,1.074,lime);
      a.box(s*9.426,9.357,z,.849,.17,1.18,ivory);
    }
  }
}

function entrance(w:Workshop, sign:Inscribe) {
  const {world,acc}=w, a=acc(0,-22), z=-21.874;
  // The split oak doors stand open. The arch above the lintel glows
  // through diamond tracery and a pair of deep limestone archivolts.
  arch(a,0,10.542,z,2.115,1.992,.399,.794,true);
  arch(a,0,10.542,z-.132,2.514,2.491,.224,.667);
  w.col.addBox(0,z-.314,2.161,.366,0,10.494,13.263,MAT_STONE);
  for(let j=-10;j<=10;j++){
    const u=j*.193,h=1.935*Math.sqrt(1-(u/2.053)**2);
    a.box(u,10.542+h*.5,z-.023,.181,h,.026,light);
  }
  for(let j=-3;j<=3;j++){
    const angle=Math.PI*j/8;
    a.box(.981*Math.sin(angle),10.543+.919*Math.cos(angle),z+.074,.052,1.919,.044,bronze,0,0,-angle);
  }
  for(const s of sides) {
    world.box(2.326*s,level,z-.387,.421,2.816,.821,0,ivory,true);
    world.box(2.395*s,level,z-1.458,.29,2.761,2.438,0,cedar,true,MAT_WOOD);
    for(let i=0;i<6;i++)a.box(2.235*s,9.165,z-.55-.341*i,.059,2.721,.321,i%2?oak:0x945230);
    for(const y of [8.18,9.59,10.18])a.box(2.196*s,y,z-1.477,.087,.137,2.357,brass);
    for(const u of [2.813,4.575]) {
      a.box(s*u,10.384,z-.353,.463,5.32,.554,ivory);
      for(const h of [7.92,10.664,12.634])a.box(s*u,h,z-.331,.652,.293,.759,shade(ash,1.24));
    }
    a.box(3.59*s,9.83,z-.317,.242,1.779,.447,bronze);
    a.box(3.59*s,10.013,z-.073,.413,.56,.46,light);
    a.prim(UNIT.cone4,s*3.59,10.511,z-.073,.89,.473,.833,bronze,0,Math.PI/4);
    a.box(s*1.417,11.221,z+.012,.064,2.024,.079,bronze,0,0,s*.767);
    a.box(s*.388,11.368,z+.014,.091,2.314,.087,bronze,0,0,-s*.858);
    a.box(s*2.813,14.394,z-.114,6.044,.38,.913,ivory,0,0,-s*.504);
    a.box(s*2.813,14.145,z+.29,6.044,.102,.152,gilt,0,0,-s*.504);
    a.box(s*4.896,13.4,z+.1,1.05,.907,.98,lime);
    a.prim(UNIT.cone,s*4.88,14.097,z+.09,.544,.888,.535,brass);
    world.box(s*5.09,level,-22.657,5.55,5.517,.772,0,lime,true);
  }
  a.box(0,10.544,z+.051,4.21,.138,.084,bronze);
  a.prim(UNIT.cyl,0,10.641,z+.11,.563,.127,.563,brass,Math.PI/2);
  a.box(0,11.557,z+.014,.133,2.11,.092,brass);
  a.box(0,13.449,z-.074,10.881,.587,1.132,ash);
  a.prim(UNIT.prism,0,14.765,z-.342,8.396,2.145,.91,cedar);
  a.prim(UNIT.cyl,0,14.677,z+.198,1.542,.433,1.542,brass,Math.PI/2);
  a.prim(UNIT.cyl,0,14.677,z+.241,1.324,.467,1.324,wine,Math.PI/2);
  tri(a,[-.537,15.02,z+.507],[0,14.247,z+.507],[.537,15.02,z+.507],gilt);
  tri(a,[-.261,15.057,z+.517],[0,14.906,z+.517],[.261,15.057,z+.517],wine);
  for(const t of sides) {
    const p=(u:number,v:number):V3=>[t*u,14.929-v,z+.518];
    tri(a,p(.207,.147),p(t===1?.043:.108,t===1?.194:.291),p(t===1?.108:.043,t===1?.291:.194),wine);
  }
  sign(w.frame(0,z,0),'Golden Crown',0,13.348-level,.547,5.422);
}

/** The upper lantern projects over a skirt of scarlet tiles. Model only
 * the exposed panels, leaving the original octagonal drum as the backing. */
function lanternCrown(a:GeoAcc) {
  const z=-28.408;
  const at=(j:number,r:number,y:number):V3=>[Math.sin(j*Math.PI/4)*r,y,z+Math.cos(j*Math.PI/4)*r];
  const profile=[[5.45,27.061],[5.45,27.356],[5.563,27.431],[5.63,27.612],[4.617,27.96],[3.794,28.631]];
  for(let j=0;j<8;j++){
    const angle=j*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle);
    for(let k=0;k<profile.length-1;k++) {
      const [r,y]=profile[k],[R,Y]=profile[k+1];
      quad(a,at(j-.5,r,y),at(j+.5,r,y),at(j+.5,R,Y),at(j-.5,R,Y),[cedar,bronze,gilt,0xae3436,0xbc3e35][k]);
    }
    quad(a,at(j-.5,5.45,27.061),at(j-.5,3.685,27.061),at(j+.5,3.685,27.061),at(j+.5,5.45,27.061),cedar);
    const b=(x:number,y:number,v:number,w:number,h:number,d:number,ink:Paint,roll=0)=>
      a.box(x*c+s*v,y,z-x*s+c*v,w,h,d,ink,0,angle,roll);
    for(const t of sides) {
      b(t*1.36,30.922,3.696,.228,4.496,.349,cedar);
      b(t*1.358,32.636,3.781,.424,.403,.428,brass);
      b(t*.614,31.684,3.886,.246,1.621,.328,ivory,t*.816);
      b(t*.899,30.108,3.883,.288,2.626,.375,ivory);
      b(t*.967,32.572,3.904,.217,1.277,.288,oak,-t*.936);
      b(t*1.251,28.855,3.824,.562,.241,.519,gilt);
    }
    b(0,30.195,3.868,1.407,2.304,.162,flame);
    b(0,30.126,3.974,.107,2.337,.084,bronze);
    b(0,30.455,3.981,1.403,.127,.094,bronze);
    b(0,29.011,3.947,2.347,.203,.524,gilt);
    b(0,31.842,3.971,.48,.48,.157,brass,.785);
    b(0,32.978,3.762,3.229,.267,.512,cedar);
  }
}

/** Raised, half-timbered links behind the gate towers broaden the hall
 * at the shoulder. The void beneath remains open toward the side courts. */
function upperGallery(a:GeoAcc,side:number){
  const x=11.261*side,z=-25.693;
  a.box(x,19.141,z-2.542,8.224,1.502,6.357,ash);
  a.box(x,19.867,z-2.662,8.477,.454,6.609,ivory);
  a.box(x,22.062,z-2.642,8.044,4.116,6.281,0xe4bb89);
  a.prim(UNIT.prism,x,25.752,z-2.691,7.338,3.488,8.952,0xb43832,0,Math.PI/2);
  a.box(x,27.533,z-2.691,9.174,.238,.233,brass);
  for(let i=0;i<4;i++) {
    const offset=(i-1.5)*1.936;
    windowAt(a,x+offset,20.656,z+.569,1.058,2.707);
    for(const t of sides) {
      a.box(x+offset+t*.675,23.438,z+.644,.129,1.104,.219,oak,0,0,-t*.613);
      a.box(x+offset+t*.618,19.329,z+.439,.281,1.119,.866,ivory,.455);
    }
  }
  for(let i=-2;i<=2;i++)a.box(x+i*1.936,22.032,z+.601,.173,4.138,.337,cedar);
  for(let j=0;j<4;j++){
    const u=(j+.5)/4;
    a.box(x,27.514-3.488*u,z-2.681+u*3.71,9.083,.117,1.358,
      j%2?0xb9362e:0xc74034,.702);
  }
  for(const [height,depth,ink] of [[20.091,.977,cedar],[20.283,.857,brass],[23.945,1.078,cedar],[24.093,1.114,gilt]])
    a.box(x,height,z+depth,9.064,.197,.473,ink);
  for(const u of [-3,0,3]){
    a.box(x+u,20.531,z+.899,2.262,.411,.875,oak);
    for(let k=-2;k<=2;k++)
      a.prim(UNIT.ico,x+u+k*.432,20.883+.101*Math.cos(k),z+1.048,.843,.729,.799,k%2?0x709536:0x91ac38);
  }
}

function greatHall(w:Workshop,sign:Inscribe,cloth:Regalia) {
  const {world,acc}=w, a=acc(0,-27);
  entrance(w,sign);
  world.box(0,13.073,-27.812,15.48,1.061,11.433,0,ash,true);
  world.box(0,level,-33.23,15.48,6.5,.45,0,lime,true);
  for (const t of sides) {
    world.box(7.49*t,level,-27.881,.479,6.074,11.371,0,lime,true);
    for(const v of [-24.122,-27.621,-31.688]) {
      const x=6.544*t;
      a.box(x,10.429,v,.51,5.352,.569,oak);
      a.box(5.691*t,12.06,v,.296,2.553,.372,oak,0,0,-t*.785);
      a.box(x,10.459,v,.672,.158,.712,brass);
      a.box(x,8.168,v,.847,.933,.881,ash);
      windowAt(a,t*7.173,8.742,v+1.32,1.34,3.487,-t*Math.PI/2);
      if(t===1)a.box(0,12.849,v,14.398,.408,.543,oak);
    }
    world.box(t*5.29,level,-28.82,.76,.596,6.134,0,oak,true,MAT_WOOD);
    a.box(t*5.29,8.346,-28.82,.814,.118,6.233,red);
    for (const u of [1.627,5.364])windowAt(a,t*u,8.417,-32.93,1.117,3.68,0);
    // Glazed book cabinets and bound volumes flank the relief table.
    const sx=3.646*t;
    world.box(sx,level,-32.527,1.797,2.968,.724,0,cedar,true,MAT_WOOD);
    for(let j=0;j<4;j++){
      a.box(sx,level+.159+j*.651,-32.112,1.954,.118,.352,oak);
      for(let i=-4;i<=4;i++) {
        const h=.298+.176*hash2(i,j,t),x=sx+i*.182;
        a.box(x,level+.232+j*.651+h*.5,-32.069,.157,h,.289,[slate,red,oak,0x225558][(i+j+4)%4]);
        a.box(x,level+.305+j*.651,-31.917,.159,.021,.027,brass);
      }
    }
    cloth.banner(w,t*3.623,12.559,-31.865,1.512,1.87);
  }
  for(const s of sides){
    a.box(.67*s,9.41,-32.83,1.32,3.32,.22,cedar);
    for(const y of [8.18,9.28,10.59])a.box(.67*s,y,-32.67,1.29,.112,.14,brass);
    a.prim(UNIT.ico,.24*s,9.42,-32.54,.23,.23,.23,gilt);
  }
  arch(a,0,10.86,-32.62,1.29,.69,.19,.22,true);
  sign(w.frame(0,-32.3,0),'Inner Keep',0,4.614,0,4.014);
  // The old hall still opens onto the stairs through the new foregate.
  world.box(0,13.566,-28.077,14.026,5.568,9.68,0,lime,false);
  a.prim(UNIT.prism,0,20.617,-28.087,15.881,3.641,10.642,roof);
  world.box(0,14.19,-26.879,6.404,11.412,7.42,0,ash,false);
  for(const t of sides) {
    a.box(t*3.024,19.664,-23.132,.554,11.842,.872,ivory);
    for (const y of [17.983,21.111,24.086])a.box(t*3.042,y,-23.107,.662,.233,1.041,lime);
    a.box(t*4.973,20.087,-22.717,6.516,.337,.723,ivory,0,0,-t*.431);
    a.box(t*5.046,19.936,-22.364,6.7,.077,.104,brass,0,0,-t*.431);
    turret(w,t*7.428,-21.467,7.75,1.62,16.202,3.942,0,roof,9.556);
    cloth.banner(w,t*8.39,19.48,-15.814,2.041,5.765);
    turret(w,t*7.787,-30.698,7.75,2.42,t===1?22.371:23.194,4.106,t===1?0:-.893,0x982735,6.334);
    turret(w,t*5.012,-35.37,4,1.653,26.391,t===1?5.968:5.532,t===1?-.581:0,slate);
  }
  turret(w,0,-28.408,14.031,3.922,33.416,5.855,1.687,roof);
  lanternCrown(a);
  crownGate(w.acc(0,-16));
  const front=w.acc(0,-19);
  front.box(0,21.986,-20.241,4.928,4.258,7.684,lime);
  front.box(0,24.053,-20.235,5.163,.316,7.876,ivory);
  front.box(0,24.362,-20.235,5.456,.342,8.022,ash);
  cloth.banner(w,0,24.23,-15.806,4.62,8.12);
  for(const t of sides) {
    upperGallery(a,t);
    // Two half-timbered gables rise out of the parapet.
    const x=4.462*t,z=-20.823;
    front.box(x,22.007,z,4.28,4.213,5.963,0xcba77c);
    front.prim(UNIT.prism,x,25.407,z,4.28,2.735,5.966,0xcba77c);
    front.prim(UNIT.prism,x,25.743,z-.25,5.063,3.262,6.289,roof);
    for(const side of sides){
      // Stepped verge, gilt fascia and a returned eave on each gable.
      const angle=-side*.881;
      front.box(x+side*1.407,25.762,z+3.275,4.536,.378,.635,0xb93631,0,0,angle);
      front.box(x+side*1.407,25.563,z+3.586,4.587,.163,.194,brass,0,0,angle);
      front.box(x+side*1.868,23.873,z+3.387,.514,.296,.662,oak);
      front.box(x+side*1.868,23.674,z+3.445,.365,.182,.56,gilt);
      front.box(x+side*1.277,22.302,z+3.281,.149,2.601,.202,cedar);
      front.box(x+side*.615,22.491,z+3.194,.111,2.05,.137,oak);
      front.box(x+side*1.52,22.393,z+3.186,.166,1.979,.254,oak,0,0,-side*.399);
      front.box(x+side*1.937,22.182,z+2.99,.284,4.481,.351,cedar);
      front.box(x+side*1.332,25.58,z+3.074,4.29,.276,.455,cedar,0,0,-side*.896);
      front.box(x+side*1.325,21.796,z+3.056,.24,2.069,.224,oak,0,0,-side*.697);
      front.box(x+side*1.325,24.634,z+3.075,2.033,.21,.272,oak,0,0,-side*.609);
    }
    front.box(x,27.374,z+3.121,.326,.737,1.047,cedar);
    front.prim(UNIT.ico,x,27.696,z+3.645,.544,.605,.374,brass);
    front.box(x,25.402,z+3.318,.851,.851,.224,brass,0,0,.785);
    front.box(x,25.402,z+3.444,.574,.574,.196,wine,0,0,.785);
    front.box(x,25.402,z+3.571,.31,.31,.158,flame,0,0,.785);
    front.box(x,21.247,z+3.879,3.604,.321,1.98,oak);
    front.box(x,21.464,z+4.675,3.716,.127,.445,gilt);
    for(let j=-4;j<=4;j++){
      front.prim(UNIT.ico,x+.372*j,21.629+.097*Math.cos(j),z+4.571,.682,.627,.697,j%2?0x9eac3a:0x6c922e);
    }
    for(const y of [21.06,24.009])front.box(x,y,z+3.019,4.733,.242,.383,cedar);
    front.box(x,25.38,z+3.006,.237,2.77,.326,cedar);
    windowAt(front,x,21.35,z+3.019,1.347,2.438);
    // A pair of deep glowing openings flanks the banner above the guardians.
    const u=t*6.112;
    windowAt(front,u,15.109,-16.503,1.168,2.365);
    arch(front,u,16.665,-16.209,.85,.975,.218,.275);
    for(const k of sides)front.box(u+k*.908,15.883,-16.34,.224,1.716,.259,ivory);
    front.box(u,15.083,-16.23,2.378,.24,.694,ivory);
  }
}

/** Wall galleries run out to the raised gatehouses. The arched
 * openings through the outer ward remain clear at ground level. */
function curtain(w:Workshop,s:number,cloth:Regalia) {
  const {world}=w,a=w.acc(s*18,-34);
  const x=s*15.814,z=-35.238;
  world.box(x,4,z,13.874,8.061,6.884,0,ash,true);
  world.box(x,11.923,z,14.293,.536,7.651,0,ivory,false);
  world.box(x,12.363,z,13.442,4.251,6.577,0,lime,false);
  a.prim(UNIT.prism,x,17.791,z,8.046,2.572,14.192,s===1?roof:wine,0,Math.PI/2);
  a.box(x,19.078,z,14.527,.182,.25,brass);
  a.box(x,16.562,z+4.024,14.655,.238,.347,cedar);
  for(let j=0;j<8;j++) {
    const u=s*(10.267+j*1.572);
    if(j%3===1)windowAt(a,u,13.139,z+3.289,1.29,2.994);
    windowAt(a,u,13.139,z-3.292,.837,2.769,Math.PI);
    a.box(u,12.748,z+3.615,1.603,.377,.269,ash);
    a.box(u,12.153,z+3.89,1.611,.127,.145,brass);
    const p=u+s*.774;
    a.box(p,14.399,z+3.389,.246,4.16,.281,ash);
    a.box(p,12.682,z+3.759,.25,1.341,.36,ivory);
    a.box(p,13.262,z+3.781,.318,.133,.413,brass);
    a.box(p,16.037,z+3.563,.576,.926,.502,ash,.244);
    a.box(p,17.093,z+3.988,1.002,1.077,.784,lime);
    a.box(p,17.674,z+3.988,1.096,.154,.904,ivory);
  }
  for(let j=0;j<4;j++) {
    const u=s*(11.031+3.294*j);
    arch(a,u,9.294,z+3.78,1.225,1.514,.254,.31);
    for(const t of sides) {
      a.box(u+1.321*t,6.661,z+3.657,.239,5.398,.259,lime);
      a.box(u+1.321*t,9.174,z+3.657,.388,.248,.372,ivory);
    }
    windowAt(a,u,8.141,z+3.531,.466,1.739);
    windowAt(a,u,8.051,z-3.456,.529,1.84,Math.PI);
    a.box(u+s*1.436,7.932,z-3.498,.512,8.191,.462,lime);
    a.box(u,5.309,z+3.513,2.232,.288,.299,lime);
  }
  // Upper red-roofed gallery joins the inner watch to the end towers.
  // The two high courses sit behind the battlements of the lower arcade.
  const wing=s*14.653;
  a.box(wing,19.35,z+.311,11.628,5.747,5.101,lime);
  a.prim(UNIT.prism,wing,23.96,z+.311,6.362,3.632,11.953,roof,0,Math.PI/2);
  a.box(wing,25.799,z+.311,12.077,.238,.318,brass);
  a.box(wing,22.174,z+3.432,12.179,.269,.294,cedar);
  a.box(wing,18.229,z+3.11,12.034,.279,.558,ivory);
  for(let i=0;i<5;i++){
    const x=s*(9.976+2.306*i);
    if(i!==2)windowAt(a,x,18.661,z+2.871,1.053,2.977);
    a.box(x+s*1.154,20.048,z+2.942,.265,4.12,.342,cedar);
    for(const t of sides)a.box(x+s*1.154+t*.372,21.443,z+3.019,.155,1.538,.196,oak,0,0,-t*.608);
  }
  turret(w,s*12.253,-36.951,4,1.985,s===1?21.61:22.568,4.242,s===1?.63:0,roof,6.948);
  turret(w,s*15.081,-31.498,16.238,2.081,24.539,4.217,0,0xac3131);
  turret(w,s*20.239,-31.498,4,1.971,15.961,3.436,.678,roof,4.685);
  cloth.banner(w,20.239*s,13.314,-29.336,1.769,4.737);
  const high=s===1?22.227:20.011;
  // The east bell tower and lower western watch are intentionally offset.
  const u=25.073*s, v=s===1?-38.66:-36.73;
  world.box(u,4,v,6.426,high-4,8.622,0,lime,true);
  for(const y of [7.051,11.185,high-5.572,high-.358]){
    a.box(u,y,v,6.664,.34,8.837,ash);
    a.box(u,y+.203,v,6.759,.138,8.956,ivory);
  }
  for(const t of sides) {
    a.box(u+t*2.851,high*.5+2,v+4.396,.628,high-4,.61,ash);
    windowAt(a,u+t*1.291,high-4.838,v+4.374,1.372,3.959);
    windowAt(a,u+t*1.291,high-4.838,v-4.375,1.372,3.959,Math.PI);
  }
  for(let j=-2;j<=2;j++)a.box(u+j*1.427,high+.284,v+4.11,.86,.877,.974,ivory);
  turret(w,u-1.8*s,v+1.462,high-.385,2.083,high+2.917,4.126,s===1?-.975:.674,roof);
  cloth.banner(w,u,high-5.431,v+4.612,2.721,5.357,true);
  // Stone bridge, recesses and a smaller outer lantern tower over the ridge.
  const vz=v-2.083, top=s===1?16.657:15.264;
  for(let j=0;j<3;j++) {
    const cx=s*(31.392+j*5.814);
    const baseY=top-5;
    world.box(cx,top-2.018,vz,5.833,2.018,3.614,0,ash,true);
    for(const t of sides) {
      world.box(cx+t*2.621,3.711,vz,.638,top-5.548,3.647,0,lime,true);
      a.box(cx+t*2.618,baseY-.193,vz,.801,.39,3.831,ivory);
      a.box(cx+t*2.621,5.846,vz,.766,4.337,3.793,ash);
    }
    arch(a,cx,baseY,vz+1.91,2.274,2.989,.312,3.717);
    // Fill the spandrels above the springing on both ends of the arch.
    for(let k=0;k<12;k++){
      const edge=(i:number,ceiling:boolean,d:number):V3=>[
        cx+2.492*Math.cos(i*Math.PI/12),
        ceiling?top-1.931:baseY+3.129*Math.sin(i*Math.PI/12),vz+d*1.788
      ];
      quad(a,edge(k,false,1),edge(k,true,1),edge(k+1,true,1),edge(k+1,false,1),ash);
      quad(a,edge(k,false,-1),edge(k+1,false,-1),edge(k+1,true,-1),edge(k,true,-1),ash);
    }
    a.box(cx,top-.617,vz,5.846,.208,3.964,ivory);
    for(const t of [-1,0,1])a.box(cx+1.933*t,top+.286,vz+1.581,1.074,.798,.571,lime);
  }
  turret(w,46.541*s,vz,3.895,2.121,top+3.733,3.471,.758,roof,7.362);
}

export function citadel(w:Workshop,sign:Inscribe) {
  const livery=new Regalia();
  staircase(w,livery);
  greatHall(w,sign,livery);
  for(const t of sides)curtain(w,t,livery);
  // The north range steps back behind the existing gallery roofs. Its
  // parapet is shared with the first open-air walk at 24.25.
  for(const [z,width,depth] of [[-48,42,16],[-62,20,12]]){
    const a=w.acc(0,z);
    w.world.box(0,3,z,width,21,depth,0,ash,true);
    for(const y of [7.6,13.1,18.6,23.84]){
      a.box(0,y,z,width+.28,.21,depth+.28,ivory);
      if(y>23)continue;
      for(const s of sides){
        for(let k=2;k<depth;k+=4)windowAt(a,s*(width/2+.02),y+.97,z-depth/2+k,1.37,3.05,s*Math.PI/2);
        for(let k=2;k<width/2;k+=4)if(width===20||k>10)
          windowAt(a,s*k,y+.97,z-depth/2-.03,1.45,3.15,Math.PI);
      }
    }
    for(const s of sides)for(const end of sides){
      const x=s*(width/2-.54),v=z+end*(depth/2-.54);
      a.box(x,13.6,v,1.55,20.7,1.55,lime);
      for(const y of [7.6,13.1,18.6,23.77])a.box(x,y,v,1.78,.33,1.78,ivory);
    }
    w.paths.push([0,z,width/2,depth/2]);
  }
  w.world.box(0,4,-36.75,6,10,6.5,0,ash,true);
  livery.finish(w);
  w.paths.push([0,-25,10,15]);
}

