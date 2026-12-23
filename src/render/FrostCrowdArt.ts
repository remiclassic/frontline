import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import type { Occupation } from '../sim/FrostCrowd';
import { sculptEar, sculptHead } from './creatures/Faces';
import { both, EAR_POS, FOX, mat4, withCharacter, type CharacterId } from './creatures/Fox';
import { CHARACTERS } from './creatures/Species';
import { loft, ring, transformSince } from './creatures/Sculpt';
import { rescuePack } from './FrostRescueArt';

const charcoal=0x272633,leather=0x5c392a,cream=0xf7e6bc,walnut=0x482b21,brass=0xe5ab51;
const teal=0x247373,red=0x9d3026,dark=0x222437,linen=0xdcb990;
const fire=new T.Color(3.1,1.61,.49);

/** Reuse the roster's actual face sculpt, fur, ears and antlers. Build the
 * ear in its own accumulator because the sculpt converts millimetres to m. */
export function crowdHead(id:CharacterId,close:boolean){
  const def=CHARACTERS[id];
  return withCharacter(id,def?.look??null,()=>{
    const a=new GeoAcc();
    sculptHead(a,id,FOX,both,!close);
    if(def?.ears||id==='fox'){
      const ear=def?.ears,pos=ear?.pos??EAR_POS,tilt=ear?.rest??[0,0,0];
      for(const s of [-1,1] as const){
        const part=new GeoAcc();
        sculptEar(part,id,FOX,s);
        const scale=ear?.scale??[1,1,1];
        const m=mat4(pos[0]*s,pos[1],pos[2],tilt[0],tilt[1]*s,tilt[2]*s);
        m.scale(new T.Vector3(...scale));
        transformSince(part,0,m);
        a.pos.push(...part.pos);a.nor.push(...part.nor);a.col.push(...part.col);
      }
    }
    const h=def?.headScale??1.31;
    transformSince(a,0,new T.Matrix4().makeScale(h,h,h));
    return a.build();
  });
}

/** Dyed quilted greatcoat. Undyed binding, scarf ends, buttons and tail
 * follow the chest on a second, species-specific layer. */
export function crowdCoat(){
  const a=new GeoAcc();
  const shape=[[-.177,.272,.209],[-.124,.277,.21],[.068,.212,.173],[.17,.23,.178],
    [.382,.279,.201],[.462,.295,.178],[.505,.198,.152],[.534,.131,.128]];
  loft(a,shape.map(([y,w,d])=>ring('y',[0,y,0],w,d,10)),p=>p.y<-.13?0xaab2b5:0xfffaf5,{capStart:true,capEnd:true});
  for(const s of [-1,1]){
    a.box(s*.146,.159,-.141,.115,.126,.036,0xdcdcdc,0,-s*.48);
    a.box(s*.145,.224,-.154,.128,.035,.042,0xf4f4fa,0,-s*.48);
  }
  return a.build();
}
export function crowdTrim(id:CharacterId,rescue=false){
  const a=new GeoAcc(),def=CHARACTERS[id];
  const trim=rescue?0xfc3023:id==='badger'||id==='otter'||id==='stag'?brass:id==='fox'||id==='owl'?teal:red;
  a.prim(UNIT.cyl,0,.065,0,.49,.079,.39,walnut);
  a.box(0,.068,-.193,.108,.08,.028,brass);
  a.box(0,.068,-.21,.069,.044,.022,walnut);
  for(let k=0;k<3;k++)for(const s of [-1,1]){
    a.prim(UNIT.ico,.049*s,.18+k*.106,-.18-k*.012,.031,.031,.03,brass);
  }
  loft(a,[[.44,.272,.184],[.489,.23,.213],[.56,.178,.183],[.598,.138,.137]]
    .map(([y,w,d])=>ring('y',[0,y,-.014],w,d,10)),
    p=>!rescue&&p.y>.55?cream:trim,{capEnd:true});
  for(const s of [-1,1]){
    const u=s*.115,z=s>0?.12:-.224,drop=s>0?.49:.258;
    a.box(u,.45-drop/2,z,.114,drop,.044,trim,0,0,s*.18);
    a.box(u+s*.013,.48-drop,z,.116,.029,.049,cream,0,0,s*.18);
  }
  // Some travellers tied a strip of blanket across their shoulders.
  // Keep it on the existing trim batch, away from the ear pivots.
  if(rescue){
    rescuePack(a,id==='rabbit');
    // A second fold tucked up to the chin keeps the scarf together
    // when the frightened passenger cranes their head to listen.
    loft(a,[[.546,.185,.191],[.593,.191,.185],[.628,.175,.158],[.685,.148,.141]]
      .map(([y,w,d])=>ring('y',[0,y,.009],w,d,12,{lift:i=>.012*Math.sin(i*Math.PI/6)})),
      p=>p.y<.59?0xae1e15:trim,{capEnd:true});
    a.box(-.183,.305,-.205,.102,.446,.049,trim,-.13,0,-.32);
    for(let i=0;i<3;i++)a.box(-.244,.121+i*.036,-.217,.105,.017,.031,cream,-.13,0,-.32);
  }else if(id==='rabbit'||id==='badger'||id==='otter'||id==='owl'){
    const c=id==='badger'?0x765077:id==='otter'?0x33746d:0xa45c3a;
    loft(a,[[.287,.304,.192],[.318,.302,.211],[.346,.299,.219],[.456,.299,.213],[.53,.192,.171]]
      .map(([y,w,d])=>ring('y',[0,y,.014],w,d,12,{lift:i=>(y<.4?.052:.013)*Math.sin(i*Math.PI/6)})),
      p=>p.y<.326?linen:c);
    for(let j=0;j<6;j++){
      const theta=j*Math.PI/5;
      a.prim(UNIT.cone4,.285*Math.cos(theta),.228+.048*Math.cos(theta),-.179*Math.sin(theta),
        .036,.12,.036,cream,Math.PI);
    }
  }
  const start=a.vertexCount;
  withCharacter(id,def?.look??null,()=>{
    if(def?.look.lowTail)def.look.lowTail(a);
    else loft(a,[ring('z',[0,0,0],.095,.101,7),ring('z',[0,-.14,.3],.13,.173,7),
      ring('z',[0,-.307,.55],.098,.144,7)],p=>p.z>.54?FOX.white:FOX.fur,{capEnd:[0,-.49,.74]});
  });
  transformSince(a,start,mat4(0,-.033,.137,0,id==='squirrel'?-.82:id==='fox'?.64:0));
  return a.build();
}

/** Four shared clothing segments. The joints are posed independently so
 * feet plant during a step and a carried basket stays upright. */
export function crowdLimb(kind:'sleeve'|'mitt'|'pants'|'boot'){
  const a=new GeoAcc();
  if(kind==='sleeve'){
    loft(a,[[.065,.05],[-.019,.105],[-.091,.101],[-.23,.085],[-.31,.076]]
      .map(([y,r])=>ring('y',[0,y,0],r,r,7)),p=>p.y<-.248?0xb3b7b9:0xfafafa,{capStart:true,capEnd:true});
  }else if(kind==='mitt'){
    loft(a,[[.025,.078],[-.139,.081],[-.182,.087],[-.225,.074],[-.279,.083],[-.348,.064]]
      .map(([y,r])=>ring('y',[0,y,0],r*.87,r,7)),
      p=>p.y>-.148?leather:p.y>-.207?linen:walnut,{capStart:true,capEnd:[0,-.382,0]});
    a.prim(UNIT.ico,0,-.276,-.077,.066,.102,.063,leather,.3);
  }else if(kind==='pants'){
    loft(a,[[.01,.116],[-.17,.106],[-.352,.084],[-.442,.09]]
      .map(([y,r])=>ring('y',[0,y,0],r,r*1.18,6)),charcoal,{capStart:true,capEnd:true});
  }else{
    loft(a,[[.022,.092,.098,0],[-.065,.108,.11,0],[-.101,.103,.108,0],
      [-.27,.079,.083,.007],[-.32,.088,.134,-.047],[-.386,.102,.166,-.064],[-.42,.102,.163,-.064]]
      .map(([y,w,d,z])=>ring('y',[0,y,z],w,d,8)),
      p=>p.y>-.05?charcoal:p.y>-.105?linen:p.y>-.378?leather:dark,{capStart:true,capEnd:true});
  }
  return a.build();
}

/** Jobs read through what the resident carries, even from across a street. */
export function crowdProp(job:Occupation){
  const a=new GeoAcc();
  if(job==='bundle'){
    // A blanket wrapped around the last things carried off the quay.
    a.prim(UNIT.ico1,0,0,0,.425,.285,.235,0x9d503c,0,0,-.29);
    a.prim(UNIT.ico1,-.056,.057,.007,.377,.233,.23,0xd79d5b,0,0,.23);
    for(const s of [-1,1]){
      a.prim(UNIT.cyl6,.109*s,.013,0,.278,.045,.283,leather,0,0,Math.PI/2);
      a.box(.108*s,.004,-.139,.057,.05,.021,brass);
    }
    a.box(0,.101,-.073,.115,.102,.03,cream,-.36,0,-.22);
    a.box(.014,.118,-.091,.062,.031,.014,teal,-.36,0,-.22);
  }else if(job==='radio'){
    a.box(0,0,0,.146,.243,.087,0x273944);
    a.box(0,.052,-.049,.118,.064,.023,brass);
    for(let i=0;i<4;i++)a.box(0,-.013-i*.019,-.049,.101,.011,.011,walnut);
    a.prim(UNIT.cyl6,.043,.232,0,.014,.242,.014,charcoal);
    a.prim(UNIT.cyl6,-.046,.128,0,.042,.06,.041,leather);
    a.prim(UNIT.ico,-.041,.056,-.064,.023,.024,.023,fire);
  }else if(job==='porter'||job==='traveller'||job==='medic'){
    const c=job==='medic'?cream:job==='traveller'?teal:0xab6436;
    a.box(0,-.138,0,.074,.245,.067,walnut);
    a.box(0,-.322,0,.235,.333,.486,c);
    for(const s of [-1,1]){
      a.box(0,-.326,.172*s,.25,.348,.035,leather);
      a.box(0,-.253,.172*s,.26,.064,.052,brass);
      if(job==='medic')for(const t of [-1,1])a.box(.122*s,-.314,0,.022,t<0?.063:.202,t<0?.202:.063,red);
    }
    a.box(0,-.408,0,.246,.049,.496,walnut);
    if(job==='porter')a.box(0,-.294,0,.245,.08,.138,linen);
  }else if(job==='guide'){
    a.prim(UNIT.cyl6,0,-.109,0,.026,.188,.026,brass);
    a.prim(UNIT.cone,0,-.19,0,.294,.129,.294,walnut);
    a.prim(UNIT.cyl6,0,-.339,0,.162,.223,.162,fire);
    for(const h of [-.228,-.448])a.prim(UNIT.cyl,0,h,0,.211,.042,.211,walnut);
    for(const s of [-1,1])a.box(.081*s,-.329,0,.019,.244,.022,brass);
  }else if(job==='reader'){
    a.box(-.083,.104,-.049,.348,.252,.049,red,-.4);
    a.box(-.083,.112,-.02,.33,.221,.029,cream,-.4);
    for(let i=0;i<5;i++)a.box(-.08,.065+i*.03,.017-.013*i,.24,.011,.012,walnut,-.4);
  }else if(job==='vendor'){
    a.box(0,-.12,0,.028,.27,.051,leather);
    for(const z of [-.14,.14])a.box(0,-.17,z,.022,.18,.032,walnut,0,0,.2);
    a.box(0,-.088,0,.019,.025,.307,leather);
    a.prim(UNIT.cyl,0,-.31,0,.316,.182,.412,leather);
    for(const h of [-.22,-.3,-.38])a.prim(UNIT.cyl,0,h,0,.331,.023,.435,linen);
    for(let i=0;i<6;i++)a.prim(UNIT.ico,.068*Math.sin(i*2),-.213,.13*Math.cos(i*2),.109,.122,.121,i%2?red:brass);
  }else{
    const cook=job==='cook';
    a.prim(UNIT.cyl,0,.019,-.083,.154,.167,.154,cook?red:teal);
    a.prim(UNIT.cyl,0,.114,-.083,.171,.028,.171,cream);
    a.prim(UNIT.cyl,0,.13,-.083,.13,.014,.13,walnut);
    a.box(0,.03,.021,.038,.121,.083,cream);
  }
  return a.build();
}

/** At skyline distance the full skeleton collapses to one silhouette. */
export function crowdDistant(){
  const a=new GeoAcc();
  loft(a,[[.55,.23],[1.06,.217],[1.18,.274],[1.3,.194],[1.51,.164]]
    .map(([y,w])=>ring('y',[0,y,0],w,w*.82,6)),p=>p.y>1.28?0xffdfa7:0xf1eae2,{capStart:true,capEnd:true});
  for(const s of [-1,1]){
    a.prim(UNIT.cyl6,s*.11,.31,0,.191,.62,.19,0x715c57);
    a.prim(UNIT.cyl6,s*.274,.95,-.043,.156,.56,.16,0xdcc8af,.18,0,.12*s);
    a.prim(UNIT.cone4,s*.087,1.53,0,.116,.182,.138,0xe3ba8b);
  }
  return a.build();
}

export function crowdShadow(){
  const geo=new T.CircleGeometry(.62,12),n=geo.getAttribute('position').count;
  const tint=new Float32Array(n*4).fill(1);
  for(let i=1;i<n;i++)tint[i*4+3]=0;
  geo.setAttribute('color',new T.BufferAttribute(tint,4));
  geo.rotateX(-Math.PI/2);
  return geo;
}
