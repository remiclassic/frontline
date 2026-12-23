import {falloff,finishRange,ironwildBrushV1,occlusion} from './IronwildBrushV1';
import {fabricRoll,sewingMachine} from './IronwildAtelier';
import {reliefs} from './IronwildReliefs';
import {hewn,turned} from './Heroic';
import * as T from 'three/webgpu';
import { hash2 } from '../core/math';
import { loft, quad, ring, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { GeoAcc, UNIT } from '../world/Geo';
import { armorDyes, pieceDyes } from '../core/ArtisanLook';
import { recipes } from '../core/Recipes';
import type { Handcraft } from './Handcraft';

const oak=0x9a522d,cut=0xd48b4b,walnut=0x4b271e,iron=0x333440,steel=0x8997a5;
const brass=0xd68a31,gold=0xffcc61,cream=0xffe7ba,wine=0xa92536,sea=0x256887;
const sides=[-1,1];
const dye=[wine,0x624081,sea,0xd79835,0x31795d,0x8c2e58,0xf8cf9c];

function rod(a:GeoAcc,start:V3,end:V3,width:number,paint:number) {
  const x=end[0]-start[0],y=end[1]-start[1],z=end[2]-start[2];
  a.prim(UNIT.cyl6,start[0]+x*.5,start[1]+y*.5,start[2]+z*.5,width,Math.hypot(x,y,z),width,
    paint,Math.atan2(Math.hypot(x,z),y),Math.atan2(x,z));
}

/** A joiner's bench with brass corner straps. The front faces local +Z. */
function workbench(a:GeoAcc,smith:boolean) {
  for(const side of sides){
    for(const end of sides){
      const x=side*1.11,z=end*.417;
      if(smith)a.prim(hewn(1,side+3*end),x,.45,z,.257,.9,.256,oak);
      else a.prim(hewn(1,side+end),x,.45,z,.235,.9,.242,oak);
      for(const y of [.091,.635]) {
        if(smith)a.prim(hewn(1,0,true),x,y,z,.31,.167,.31,iron);
        else a.prim(hewn(1,0,true,true),x,y,z,.281,.14,.282,brass);
        a.prim(UNIT.cyl,x,y,z+(smith?.158:.146),smith?.079:.043,.033,smith?.079:.043,brass,Math.PI/2);
      }
    }
    a.box(side*1.11,.702,0,.14,.212,.975,walnut);
    a.box(0,.68,side*.435,2.241,.213,.12,walnut);
    a.box(side*1.17,1.544,-.494,.092,1.332,.113,walnut);
    a.box(side*1.17,2.211,-.494,.125,.087,.153,brass);
  }
  if(smith)for(const sign of sides){
    a.prim(hewn(0,sign),sign*.862,.55,.441,.735,.13,.145,oak,0,0,-sign*.665);
    a.prim(hewn(0,0,true),sign*1.103,.815,0,.176,.261,1.324,iron);
  }
  a.box(0,.258,0,2.353,.103,.89,oak);
  if(smith)a.prim(hewn(0,1),0,.774,0,2.71,.247,1.25,walnut);
  else a.prim(hewn(0,5),0,.795,0,2.676,.192,1.17,walnut);
  for(let i=0;i<7;i++){
    const z=(i-3)*.177;
    const plank=shade(cut,.83+hash2(i,4)*.39);
    if(smith)a.prim(hewn(0,i),0,.897,z,2.725,.132,.188,plank);
    else a.prim(hewn(0,i,false,true),0,.912,z,2.71,.1,.18,plank);
    for(let j=0;j<9;j++)a.box(hash2(i,j)*2-1,.962,z+.12*(hash2(j,i)-.5),
      .062+hash2(i,j,5)*.29,.001,.003+hash2(j,i,3)*.006,shade(oak,.84+hash2(i,j,2)*.46));
  }
  for(const s of sides) {
    a.box(s*1.268,.85,0,.101,.224,1.265,iron);
    for(const y of [.796,.914])a.prim(UNIT.ico1,s*1.268,y,.639,.041,.041,.026,gold);
    for(const z of [-.49,.49])a.prim(UNIT.cyl,s*1.268,.966,z,.041,.01,.041,gold);
    a.box(s*.695,.693,.507,.658,.186,.125,oak);
    a.box(s*.695,.69,.577,.55,.116,.026,walnut);
    a.prim(UNIT.ico1,s*.695,.69,.617,.076,.076,.08,gold);
  }
  const board=smith?0x502122:0x1c444d;
  a.box(0,2.07,-.473,2.557,.356,.107,walnut);
  a.box(0,2.07,-.409,2.49,.299,.031,board);
  for(const s of sides) {
    a.box(0,2.07+.17*s,-.414,2.602,.024,.063,gold);
    a.box(1.242*s,2.07,-.388,.019,.313,.027,brass);
    a.box(1.095*s,2.07,-.386,.105,.105,.022,gold,0,0,.785);
    a.box(1.095*s,2.07,-.37,.053,.053,.022,board,0,0,.785);
  }
}

export function benchSign(smith:boolean) {
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=128;
  const ctx=sheet.getContext('2d');
  if(!ctx)return;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 93px Georgia, serif';
  ctx.letterSpacing='6px';
  ctx.fillStyle='#ffebbd';
  ctx.fillText(smith?'BLACKSMITH':'SEWING TABLE',512,70,1006);
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const label=new T.Mesh(new T.PlaneGeometry(2.04,.255),new T.MeshBasicMaterial({map,alphaTest:.28}));
  label.material.addEventListener('dispose',()=>map.dispose());
  label.position.set(0,2.07,-.385);
  return label;
}

export const forgeX=.786,smithX=-.183,smithY=1.439;

// The hoop and anvil hold a small sample in the actual project's dyes.
// Each completed stitch or embossed petal remains visible through checkout.
export function workpiece(job:Handcraft){
  const a=new GeoAcc(),recipe=recipes.find(r=>r.id===job.recipe);
  const [base,shadow,trim=gold]=recipe?.kind==='armor'?armorDyes[recipe.id as keyof typeof armorDyes]:
    recipe?.kind==='gear'?pieceDyes(job.recipe):[sea,iron,gold];
  if(job.station==='smith'){
    a.prim(UNIT.cyl16,smithX,smithY+.003,.092,.163,.009,.163,job.step?shadow:0xfd831a);
    for(let i=0;i<job.step*2;i++){
      const t=i*Math.PI/4,x=Math.sin(t),z=Math.cos(t);
      a.box(smithX+x*.046,smithY+.01,.092+z*.046,.024,.006,.051,i%2?trim:cream,0,t);
    }
    if(job.done)a.prim(UNIT.ico1,smithX,smithY+.013,.092,.057,.023,.057,base);
  }else{
    a.prim(UNIT.cyl16,0,1.045,.096,.601,.028,.601,base);
    const hole=(n:number):V3=>[(n%3-1)*.174,1.066,n<3?-.046:.238];
    for(let i=0;i<job.count;i++){
      const at=hole(job.pattern[i]);
      a.prim(UNIT.cyl, ...at,.046,.011,.046,i<job.step?trim:shadow);
      a.prim(UNIT.ico1,...at,.026,.017,.026,i<job.step?cream:iron);
      if(i&&i<job.step)rod(a,hole(job.pattern[i-1]),at,.014,cream);
    }
  }
  return a.build();
}

function kiln(a:GeoAcc) {
  const x=forgeX,y=1.331;
  turned(a,'z',x,y,-.25,[[-.239,.565,.591],[-.071,.534,.547],[.069,.493,.481]],12,0x553637);
  for(const t of sides)a.prim(hewn(1,t,true),x+t*.431,1.17,-.092,.214,.391,.689,iron);
  a.box(x,1.296,-.344,.846,.654,.299,0x4a2924);
  a.prim(UNIT.cyl16,x,y,-.337,.835,.32,.84,0x64382b,Math.PI/2);
  a.box(x,1.055,-.157,.937,.205,.726,0x573f37);
  for(const s of sides) {
    for(let j=0;j<2;j++)a.box(x+s*.354,1.189+j*.092,-.144,.155,.085,.573,j?0x884731:0xab6040);
    a.box(x+s*.34,1.327,-.15,.212,.064,.623,0xd39d74);
  }
  for(let i=0;i<9;i++){
    const t=(i+.5)*Math.PI/9,keystone=i===4;
    a.prim(hewn(2,i,true),x+.371*Math.cos(t),y+.371*Math.sin(t),-.106,
      keystone?.32:.248,.156,keystone?.812:.734,keystone?0xe3ae77:i%2?0x985536:0xba734b,0,0,t);
    a.box(x+.49*Math.cos(t),y+.49*Math.sin(t),-.13,.055,.142,.551,keystone?brass:0x7d432e,0,0,t);
  }
  a.box(x,1.145,.11,.984,.084,.364,iron);
  for(let i=0;i<5;i++)a.box(x+(i-2)*.185,1.04,.229,.173,.112,.124,i%2?0x854731:0xb46646);
  for(let j=0;j<46;j++) {
    const k=hash2(j,9);
    a.prim(UNIT.ico,x+(hash2(j,3)-.5)*.528,1.187+.037*k,hash2(j,4)*.32-.11,.111,.068,.109,
      k>.53?0xd12f0f:0x371e21,k,j,j);
  }
}

function anvil(a:GeoAcc) {
  a.prim(reliefs.anvil,smithX,1.156,.092,.765,.398,.417,0x445064);
  a.prim(hewn(0,0,true),smithX,1.355,.092,.79,.076,.419,steel);
  for(const t of sides){
    a.prim(hewn(2,0,true),smithX+t*.255,1.014,.092,.221,.105,.56,steel);
    a.prim(reliefs.socket,smithX,1.157,.092+t*.196,.185,.158,.066,brass,0,t<0?Math.PI:0);
  }
  loft(a,[ring('x',[smithX-.31,1.314,.092],.156,.095,10),
    ring('x',[smithX-.531,1.344,.092],.091,.045,10),
    ring('x',[smithX-.764,1.367,.092],.014,.012,10)],0x606774,{capEnd:true});
  for(const s of sides) {
    a.box(smithX+.274*s,1.018,.091,.057,.033,.409,0x84432b);
    for(const t of sides)a.prim(UNIT.cyl6,smithX+.274*s,1.047,.092+t*.149,.057,.041,.057,brass);
  }
  a.prim(UNIT.ico,smithX,1.156,.236,.072,.072,.052,iron);
  a.prim(UNIT.cyl16,smithX,1.406,.092,.266,.027,.266,0xee4a11);
  a.prim(UNIT.cyl16,smithX,1.428,.092,.242,.022,.242,0xffc351);
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5;
    a.prim(UNIT.cyl6,smithX+.098*Math.sin(t),smithY,.092+.098*Math.cos(t),.02,.009,.02,0xffed9c);
  }
}

export function smithBench() {
  const a=new GeoAcc();
  workbench(a,true);
  finishRange(a,0,'timber',ironwildBrushV1);
  const brick=a.vertexCount;
  kiln(a);
  finishRange(a,brick,'masonry',ironwildBrushV1);
  const metal=a.vertexCount;
  anvil(a);
  finishRange(a,metal,'iron',ironwildBrushV1);
  // Pin the stock shelf, kiln rim and anvil feet to the bench.
  for(let k=0;k<a.pos.length;k+=3){
    const x=a.pos[k],y=a.pos[k+1],z=a.pos[k+2];
    const rim=falloff(Math.hypot(x-forgeX,y-1.331)-.51,.15)*falloff(z+.1,.65);
    const foot=falloff(y-.963,.12)*falloff(z,.58);
    const under=falloff(y-.68,.19)+falloff(y-.05,.17);
    const shade=occlusion(ironwildBrushV1,.57*rim+.44*under,.56*foot,a.nor[k+1]);
    const reflection=falloff(x-forgeX,1.37)*falloff(y-1.26,.73)*falloff(z-.12,.71);
    a.col[k]*=shade*(1+.46*reflection);
    a.col[k+1]*=shade*(1+.16*reflection);
    a.col[k+2]*=shade;
  }
  // Copper and silver stock on the lower shelf, a rail for the smaller tools.
  for(const s of sides)for(let j=0;j<3;j++) {
    const x=.585*s+(j-1)*.252;
    a.box(x,.357,.026,.236,.105,.564,s===1?0xac5e36:steel);
    if(j<2)a.box(x+.126,.469,.026,.237,.096,.551,s===1?0xd68d52:0xc2c9c8);
  }
  a.box(-.493,1.685,-.503,1.405,.127,.117,oak);
  for(let i=0;i<4;i++) {
    const x=-1.025+i*.301;
    a.prim(UNIT.cyl,x,1.682,-.381,.046,.188,.046,brass,Math.PI/2);
    a.box(x,1.628,-.337,.214,.111,.108,iron);
    a.box(x-.117,1.628,-.337,.033,.127,.116,steel);
    a.prim(UNIT.cyl,x,1.395,-.337,.045,.35,.045,cut);
    a.prim(UNIT.cyl,x,1.221,-.337,.061,.132,.061,walnut);
    a.prim(UNIT.cyl,x,1.161,-.337,.069,.032,.069,brass);
  }
  for(let j=0;j<3;j++){
    a.box(-1.022,.994+j*.066,.097,.264,.061,.294,j===2?0xc16e38:steel,0,.17*(j-1));
    a.prim(UNIT.cyl16,-1.022,.981+j*.038,.439,.182,.038,.182,j===2?gold:brass);
  }
  return a.build();
}

export function flameBed() {
  const a=new GeoAcc();
  for(let i=0;i<9;i++) {
    const x=(i-4)*.052,z=.077*Math.cos(i);
    const h=.15+hash2(i,3)*.11-.013*Math.abs(i-4);
    a.prim(UNIT.ico,x,.036,z,.149,.11,.189,new T.Color(3.4,.38,.03));
    a.prim(UNIT.cone,x,h*.48,z,.104,h,.111,new T.Color(4.1,.85,.043),0,0,.27*Math.sin(i));
    a.prim(UNIT.cone,x,h*.34,z+.061,.085,h*.66,.077,new T.Color(4,2.29,.43),0,0,.2*Math.sin(i));
  }
  return a.build();
}

/** The fabric bends over the lip of the bench. Each strip carries the same
 * fold profile so the woven trim follows the underlying cloth. */
function runner(a:GeoAcc) {
  for(let i=0;i<18;i++){
    const point=(j:number,z:number,y:number):V3=>[(j-9)*.058,y,z+.011*Math.cos(j*.673)];
    const rows=[[-.449,.97],[.626,.97],[.652,.954],[.669,.917],[.681,.636],[.661,.405]];
    for(let k=1;k<rows.length;k++){
      const [z,y]=rows[k], [v,h]=rows[k-1];
      quad(a,point(i,v,h),point(i,z,y),point(i+1,z,y),point(i+1,v,h),
        i===1||i===16?gold:shade(sea,.94+.096*Math.sin(i)));
    }
    a.prim(UNIT.cyl6,(i-8.5)*.058,.356,.661,.028,.103,.028,i%2?brass:gold);
    a.prim(UNIT.ico,(i-8.5)*.058,.408,.661,.042,.042,.046,gold);
  }
  for(let j=0;j<5;j++)a.box((j-2)*.14,.543,.693,.087,.087,.012,gold,0,0,.785);
}

function spool(a:GeoAcc,x:number,y:number,z:number,s:number,tint:number) {
  a.prim(UNIT.cyl16,x,y+.119*s,z,.144*s,.183*s,.144*s,tint);
  for(const h of [.022,.216])a.prim(UNIT.cyl16,x,y+h*s,z,.177*s,.033*s,.177*s,cut);
  for(let i=0;i<5;i++)a.prim(UNIT.cyl16,x,y+(.065+i*.024)*s,z,.149*s,.007*s,.149*s,shade(tint,1.3));
  a.prim(UNIT.cyl,x,y+.235*s,z,.054*s,.006*s,.054*s,walnut);
}

function embroidery(a:GeoAcc) {
  a.prim(UNIT.cyl16,0,.986,.096,.803,.031,.803,brass);
  a.prim(UNIT.cyl16,0,1.011,.096,.812,.024,.812,gold);
  a.prim(UNIT.cyl16,0,1.023,.096,.746,.007,.746,0x174157);
  for(let i=0;i<32;i++){
    const t=i*Math.PI/16;
    a.box(.33*Math.sin(t),1.03,.096+.33*Math.cos(t),.038,.007,.013,cream,0,t);
  }
  // Four cardinal diamonds and four shorter rays of the North Star.
  for(let i=0;i<8;i++){
    const t=i*Math.PI/4,x=Math.sin(t),z=Math.cos(t),r=i%2?.172:.284;
    const p=(d:number,w:number):V3=>[x*d+z*w,1.032,.096+z*d-x*w];
    tri(a,p(.019,0),p(.091,-.051),p(r,0),i%2?brass:gold);
    tri(a,p(.019,0),p(r,0),p(.091,.051),i%2?gold:cream);
  }
  a.prim(UNIT.ico1,0,1.038,.096,.114,.037,.114,0xe14b35);
  a.box(0,1.014,-.314,.147,.058,.061,brass);
}

export function tailorBench() {
  const a=new GeoAcc();
  workbench(a,false);
  finishRange(a,0,'timber',ironwildBrushV1);
  const linen=a.vertexCount;
  runner(a);embroidery(a);
  finishRange(a,linen,'canvas',ironwildBrushV1);
  const machine=a.vertexCount;
  sewingMachine(a);
  finishRange(a,machine,'iron',ironwildBrushV1);
  const fabric=a.vertexCount;
  const roll=(x:number,y:number,z:number,r:number,d:number,tint:number)=>fabricRoll(a,x,y,z,r,d,tint);
  for(let i=0;i<6;i++)roll((i-2.5)*.325,.456,.015,.146,.856,dye[i]);
  for(let i=0;i<3;i++){
    roll(-1.077+i*.208,1.069,.084,.104,.789,dye[i]);
    if(i<2)roll(-.972+i*.208,1.251,.084,.104,.789,dye[3+i]);
  }
  roll(-.871,1.432,.084,.104,.789,dye[5]);
  finishRange(a,fabric,'canvas',ironwildBrushV1);
  // Shade the rolled edges and shelf contacts without changing the dyes.
  for(let k=0;k<a.pos.length;k+=3){
    const x=a.pos[k],y=a.pos[k+1],z=a.pos[k+2],up=a.nor[k+1];
    const foot=falloff(y-.05,.16)+falloff(y-.67,.17);
    const rim=falloff(y-.97,.085)*falloff(z-.06,.51);
    const fold=k>=fabric*3?Math.max(0,-up):0;
    const shade=occlusion(ironwildBrushV1,.38*foot+.37*fold,.44*rim,up);
    const sheen=1+.14*Math.max(0,.65*up+.54*a.nor[k+2]-.43*a.nor[k]);
    for(let c=0;c<3;c++)a.col[k+c]*=shade*sheen;
  }
  a.box(0,1.478,-.47,2.246,.061,.252,walnut);
  for(let i=0;i<12;i++)spool(a,(i-5.5)*.177,1.506,-.467,.804+hash2(i,6)*.37,dye[i%7]);

  // Measuring rule, polished shears, pincushion with coloured glass heads.
  a.box(.934,.985,.543,.774,.043,.093,0xffcc72);
  for(let i=0;i<31;i++)a.box(.57+.024*i,1.008,.565,.004,.005,i%5?.023:.045,walnut);
  const hoop=(x:number,z:number)=>{
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      a.box(x+.074*Math.sin(t),.983,z+.052*Math.cos(t),.045,.021,.019,gold,0,t);
    }
  };
  for(const s of sides){
    hoop(1.098,.309+s*.064);
    rod(a,[1.031,.987,.309+s*.057],[.87,.99,.309],.028,brass);
    a.box(.732,.99,.309-s*.039,.321,.018,.049,steel,0,-s*.238);
  }
  a.prim(UNIT.cyl,.881,1.008,.309,.042,.017,.042,gold);
  a.prim(UNIT.ico1,.779,1.031,.119,.313,.157,.239,wine);
  for(let i=0;i<9;i++) {
    const x=.779+Math.sin(i*2.4)*.088,z=.119+Math.cos(i*2.4)*.068;
    const pin:V3=[x+.035*Math.sin(i),1.202+hash2(i,9)*.052,z];
    rod(a,[x,1.063,z],pin,.007,steel);
    a.prim(UNIT.ico1,...pin,.029,.029,.029,i%2?cream:gold);
  }
  return a.build();
}

/** Both tools share a stitched work glove. The hand pivots at the cuff. */
export function workGlove(smith:boolean) {
  const a=new GeoAcc(), hide=0x87402a, dark=0x542720;
  // Continue through the near clipping plane at every supported camera aspect.
  loft(a,[ring('z',[0,0,.032],.078,.078,10),ring('z',[.024,-.012,.127],.101,.095,10),
    ring('z',[.193,-.127,.408],.114,.105,10),ring('z',[.463,-.396,.825],.142,.136,10),
    ring('z',[1.46,-1.32,2.35],.174,.166,10)],
    (_,n)=>n.y>.33?0x95442a:0x642a25,{capEnd:true});
  for(const [z,d,c] of [[.127,.217,dark],[.158,.224,brass],[.179,.218,dark]]){
    a.prim(UNIT.cyl16,.036,-.025,z,d,.028,d,c,1.93,.45);
  }
  a.prim(UNIT.ico1,.035,.012,.017,.192,.184,.203,hide);
  for(let i=0;i<4;i++){
    const z=.039-i*.046;
    a.prim(UNIT.ico1,-.025,.04,z,.136,.111,.065,shade(hide,1.17-i*.05),-.127,0,-.28);
    a.prim(UNIT.ico1,-.069,-.014,z,.071,.113,.058,dark);
  }
  a.prim(UNIT.ico1,.019,.089,-.055,.144,.09,.073,0xaf6338,0,-.52,-.15);
  if(smith){
    a.prim(UNIT.cyl,0,0,-.289,.053,1.088,.053,cut,Math.PI/2);
    for(const z of [.222,-.133,-.152,-.682,-.714])
      a.prim(UNIT.cyl,0,0,z,.067,.018,.067,brass,Math.PI/2);
    a.prim(UNIT.cyl,0,0,-.843,.215,.306,.215,iron,0,.392);
    for(const s of sides) {
      a.prim(UNIT.cyl,0,.134*s,-.843,.226,.038,.226,steel,0,.392);
      a.prim(UNIT.cyl,0,.095*s,-.843,.222,.018,.222,gold,0,.392);
      a.prim(UNIT.cyl,0,.161*s,-.843,.197,.019,.197,0xd1bbaa,0,.392);
    }
    a.prim(UNIT.cyl,0,0,-.843,.125,.227,.125,brass,Math.PI/2);
    a.prim(UNIT.cyl6,0,0,-.724,.077,.018,.077,iron,Math.PI/2);
  } else {
    rod(a,[-.113,-.264,-.137],[-.054,.126,-.096],.012,0xf3ece1);
    rod(a,[-.071,.126,-.096],[-.059,.091,-.099],.007,cream);
    rod(a,[-.071,.126,-.096],[-.054,.126,-.096],.007,cream);
  }
  return a.build();
}

/** Vertex alpha keeps both the ground contact and the furnace halo soft. */
export function radial(heat:boolean) {
  const geometry=new T.CircleGeometry(1,32);
  const rgba:number[]=[];
  for(let i=0;i<geometry.attributes.position.count;i++) {
    if(heat)rgba.push(1.46,.22,.021,i===0?.6:0);
    else rgba.push(.053,.023,.014,i===0?.81:0);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  const shape=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,blending:heat?T.AdditiveBlending:T.NormalBlending}));
  if(!heat) {
    shape.position.y=.024;
    shape.scale.set(1.93,.995,1);
    shape.rotation.x=-Math.PI/2;
  }
  return shape;
}
