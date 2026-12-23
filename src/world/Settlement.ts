import {paintBoard,dressWheel} from './WaterWheelFinish';
import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT } from './Geo';
import { mix, shade, quad, tri } from '../render/creatures/Sculpt';
import { worldMat } from '../render/Look';
import { type Frame, lantern } from './CampDetails';
import { hash2 } from '../core/math';
import { MAT_METAL, MAT_WOOD } from './Colliders';
import { FINISH } from './Finishes';
import { displayShelf, shopPoint as local, type Trade } from './Shopfittings';

const oak=0x895333, dark=0x492c24, brass=0xeab455, lime=0xe3c599;
const light = new THREE.Color(2.8,1.52,.39);
const candle = new THREE.Color(1.79,.82,.25);
const signs=[-1,1];

/** Flax sails on four timber sweeps, or a breastshot wheel. Origin on the axle. */
export function millWheel(x:number,y:number,z:number,yaw:number,water:boolean) {
  const a=new GeoAcc();
  const boards:number[]=[];
  const radial=(theta:number,u:number,v:number,z:number,w:number,h:number,d:number,c:number)=>{
    const first=a.vertexCount;
    a.box(u*Math.cos(theta)-v*Math.sin(theta),u*Math.sin(theta)+v*Math.cos(theta),z,w,h,d,c,0,0,theta);
    if(water&&a.vertexCount>first)paintBoard(a,boards,first,w,h,d);
  };
  if(water) {
    for(let i=0;i<18;i++) {
      const angle=i*Math.PI/9;
      for(const t of signs) {
        radial(angle,2.398,0,t*.644,.255,.89,.179,dark);
        if(i%3===0)radial(angle,1.16,0,t*.644,2.43,.159,.183,oak);
      }
      radial(angle,2.6,0,0,.58,.138,1.473,i%3?oak:0xaf7040);
    }
  } else {
    for(let i=0;i<4;i++) {
      const angle=i*Math.PI/2;
      radial(angle,3.4,0,0,6.84,.161,.184,dark);
      radial(angle,4.67,1.31,0,4.26,.111,.092,oak);
      for(let j=0;j<6;j++) {
        radial(angle,2.497+j*.844,.664,0,.096,1.48,.132,oak);
        if(j<5)radial(angle,2.918+j*.844,.656,0,.797,1.22,.056,j%2?0xe4c294:0xffebc5);
      }
      radial(angle,6.26,.659,.046,.372,1.173,.046,0x903926);
    }
  }
  const hub=a.vertexCount;
  a.prim(UNIT.cyl,.0,.0,0,.828,1.681,.828,dark,Math.PI/2);
  const cap=a.vertexCount;
  a.prim(UNIT.ico,.0,.0,.873,.489,.468,.315,brass);
  const mesh=water&&a.vertexCount?dressWheel(a,boards,hub,cap):new THREE.Mesh(a.build(),worldMat);
  mesh.position.set(x,y,z);
  mesh.rotation.set(0,yaw,.483,'YXZ');
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.userData.spinSpeed=water?-.387:.264;
  mesh.name=water?'Millrace wheel':'Flax sails';
  return mesh;
}

export function windmill(f:Frame,a:GeoAcc,yaw:number) {
  for(const s of signs) {
    f.box(s*.699,0,2.45,.14,2.64,.192,dark,false);
    f.beam(s*.92,2.54,0,3.25,2.64,.132,oak);
    f.box(s*.301,0,2.352,.608,2.488,.152,oak,false);
    for(const h of [.32,1.97])f.box(s*.302,h,2.449,.58,.102,.089,dark,false);
  }
  for(let j=0;j<8;j++) {
    const theta=j*Math.PI/4;
    const n=(r:number,h:number,w:number,hh:number,d:number,col:number|THREE.Color)=>{
      a.box(...local(f,Math.sin(theta)*r,h,Math.cos(theta)*r),w,hh,d,col,0,yaw+theta);
    };
    n(2.407,5.68,1.274,2.14,.156,oak);
    n(2.508,5.68,.781,1.49,.103,light);
    n(2.553,5.84,.1,1.69,.078,dark);
    n(2.574,5.72,1.039,.085,.06,dark);
    n(2.41,7.083,2.073,.229,.329,dark);
    n(2.41,8.922,2.072,.229,.329,oak);
  }
  for(const y of [.27,4.51,7.24,8.99])a.prim(UNIT.cyl,...local(f,0,y,0),5.044,.229,5.044,dark,0,yaw+Math.PI/8);
  a.prim(UNIT.cone,...local(f,0,10.45,0),6.35,3.11,6.35,0x953a24);
  a.prim(UNIT.ico,...local(f,0,12.071,0),.414,.725,.411,brass);
  f.box(0,8.32,2.338,.49,.657,2.01,dark,false);
  f.box(0,8.411,3.16,.578,.508,.259,brass,false);
}

export function villageHouse(f:Frame & {groundedBox:Frame['box']},a:GeoAcc,yaw:number,w:number,d:number,h:number,rise:number,roof:number,shop:number,dw:number,doorH:number,regional=false) {
  const z=-d/2, hw=w/2, eave=z-.483;
  const post=dw/2+.236, lift=doorH-2.2;
  const b=(x:number,y:number,v:number,ww:number,hh:number,dd:number,c:number|THREE.Color)=>f.box(x,y,v,ww,hh,dd,c,false);
  const node=(x:number,y:number,z:number)=>local(f,x,y,z);
  const tone=shop===1?0x427565:shop===2?0xb86032:shop===3?0x8e2d29:dark;
  // Frame and infill on the inward gable; leave the breakable rear roof bay alone.
  if(rise>.9) {
    const left=node(-hw-.338,h+.016,eave),right=node(hw+.338,h+.016,eave),top=node(0,h+rise,eave);
    tri(a,left,top,right,lime);
    b(0,h-.12,eave-.049,w+.842,.183,.154,dark);
    b(0,h,eave-.04,.188,rise,.133,dark);
    for(const t of signs){
      f.beam(t*(hw+.4),h,0,h+rise,eave-.072,.207,dark);
      f.beam(t*hw*.785,h,t*.07,h+rise*.717,eave-.053,.153,oak);
      b(t*hw*.432,h,eave-.06,.119,rise*.578,.121,oak);
      if(!regional) for(let j=1;j<=3;j++) {
        const u=j/4, x=t*(hw+.4)*u;
        b(x,h+rise*(1-u),-.66,.069,.058,d-.74,shade(roof,.775));
      }
    }
    if(rise>2) {
      b(0,h+.19,eave-.137,1.011,.988,.12,dark);
      b(0,h+.282,eave-.214,.727,.724,.048,light);
      b(0,h+.242,eave-.239,.092,.854,.043,oak);
      b(0,h+.194,eave-.243,1.084,.118,.191,oak);
    }
  }
  for (const t of signs) {
    b(t*(hw-.063),.413,z-.097,.241,h-.403,.233,dark);
    b(t*post,.06,z-.104,.192,h-.06,.177,oak);
    b(t*(hw+.061),h-.273,0,.14,.249,d+.16,dark);
    // Tie side posts into the upper sill, clear of the central glass opening.
    const side=t*(hw+.065);
    b(side,.374,0,.133,.152,d+.14,oak);
    b(side,2.329,0,.163,.138,d+.14,dark);
    b(side,.72,0,.217,.185,2.618,oak);
    for(const end of signs) {
      const depth=end*(d*.5-.128);
      b(t*(hw+.029),.349,depth,.159,h-.33,.2,oak);
      const run=d*.5-1.755;
      b(side,.415,end*1.545,.154,1.97,.138,dark);
      a.box(...node(side,1.374,end*(1.58+run*.5)),.138,Math.hypot(run,1.72),.154,
        oak,Math.atan2(end*run,1.72),yaw);
      for(let j=0;j<3;j++)b(t*(hw+.087),.1+.207*j,depth-end*.142,.196,.192,.62-j*.12,j===1?0x917361:0xa9876b);
      if(h>3.7) {
        if(end<0) b(t*(hw+.05),2.672,0,.176,.131,d+.11,dark);
        const u=end*.807;
        b(t*(hw+.062),3.047,u,.091,.788,.64,dark);
        b(t*(hw+.12),3.154,u,.033,.574,.431,!regional?light:hash2(shop,end,t+8)>.36?candle:0x414754);
        if(regional) {
          b(t*(hw+.164),3.079,u,.081,.712,.063,oak);
          b(t*(hw+.165),3.477,u,.086,.058,.631,oak);
          b(t*(hw+.184),2.97,u,.377,.117,.849,oak);
          b(t*(hw+.098),3.076,u+end*.536,.138,.741,.347,tone);
          if(h>4.02) a.box(...node(side,(h+2.67)/2,end*(1.58+run*.5)),.156,
            Math.hypot(run,h-2.97),.165,oak,Math.atan2(-end*run,h-2.97),yaw);
        }
      }
    }
    if(h>3.7) {
      b(t*1.591,3.051,z-.116,.897,.933,.172,tone);
      b(t*1.591,3.178,z-.205,.694,.716,.048,light);
      b(t*1.591,3.167,z-.235,.066,.776,.043,dark);
    }
    // A small garden trough or stacked split logs beside the threshold.
    if (t<0 || !shop) {
      f.groundedBox(t*hw*.618,-.071,z-.271,1.274,.418,.56,oak,false);
      for(let j=0;j<5;j++) {
        const u=t*hw*.618+(j-2)*.228;
        a.prim(UNIT.ico,...node(u,.35,z-.301),.422,.422+.324*hash2(shop,j,32),.49,[0x69883f,0x839543,0x4e692f][j%3]);
        if(j%2===0)a.prim(UNIT.ico,...node(u,.648,z-.396),.159,.167,.145,j===2?0xffefbb:0xd4562f);
      }
    } else {
      f.groundedBox(hw*.621,-.1,z-.445,.904,.17,.684,dark,false);
      for(let i=0;i<6;i++) {
        const u=hw*.621+(i%3-1)*.269, y=.21+Math.floor(i/3)*.265;
        a.prim(UNIT.cyl6,...node(u,y,z-.401),.309,.721,.297,0x714933,Math.PI/2,yaw);
        a.prim(UNIT.cyl6,...node(u,y,z-.768),.233,.021,.239,0xc28c54,Math.PI/2,yaw);
      }
    }
  }
  b(0,doorH+.041,z-.095,dw+.68,.215,.315,dark);
  if(!shop) {
    f.prism(0,doorH+.26,z-.409,dw+.93,.573,1.293,roof);
    return;
  }
  // The trade sign and worktop are clear of the door's outward swing.
  const x=hw*.622;
  b(x,2.73+lift,z-.51,.113,.128,1.36,dark);
  b(x,2.126+lift,z-1.011,.133,.613,.834,tone);
  b(x,2.111+lift,z-1.011,.167,.091,.966,brass);
  b(x,2.511+lift,z-1.011,.18,.078,.977,brass);
  b(x,2.267+lift,z-1.011,.181,.142,.321,0xffd592);
  for(let i=-4;i<=4;i++) {
    const u=i*.449, tint=i%2?tone:0xf5d199;
    a.box(...node(u,2.683+lift,z-1.004),.449,.079,2.017,tint,-.165,yaw);
    b(u,2.361+lift,z-1.987,.449,.21,.062,tint);
    tri(a,node(u-.22,2.385+lift,z-2.023),node(u+.22,2.385+lift,z-2.023),node(u,2.224+lift,z-2.019),tint);
  }
  for(const t of signs) {
    b(t*1.994,2.143+lift,z-.124,.136,.679,.156,oak);
    b(t*1.994,2.488+lift,z-1,.112,.117,2.074,oak);
  }
  // Bakers, cloth traders and the forge use the same interior table footprint.
  const y=.804, u=-w*.22, v=d/2-.958;
  b(u,y,v,1.227,.053,.409,oak);
  if(shop===1) {
    for(let i=0;i<4;i++)a.prim(UNIT.ico,...node(u-.424+i*.282,y+.137,v),.329,.184,.47,0xeeb264,0,yaw);
  } else if(shop===2) {
    for(let i=0;i<4;i++)b(u,y+.107*i+.068,v,.74,.103,.329,i%2?tone:0xe6c189);
  } else {
    b(u,y+.072,v,.389,.314,.367,0x515362);
    b(u,y+.359,v,.803,.127,.392,0x656671);
  }
}

/** West warehouse. The public side faces local -Z. The canopy spans the
 * original loading portal without reducing its 5 m by 3.8 m clearance. */
export function railStation(f:Frame,a:GeoAcc,yaw:number,map:string) {
  const green=map==='capital'?0x1b6259:map==='iron'?0x812f23:0x385168;
  const iron=0x23383c, stone=0xe9d3aa;
  const z=-9;
  const b=(x:number,y:number,v:number,w:number,h:number,d:number,col:number|THREE.Color)=>
    f.box(x,y,z-v,w,h,d,col,false);
  const p=(x:number,y:number,v:number)=>local(f,x,y,z-v);

  // Copper roof, raised seams, gilded fascia and paired cast-iron brackets.
  a.box(...p(0,4.48,1.87),12.94,.18,3.94,green,-.162,yaw);
  for(let i=-6;i<=6;i++)a.box(...p(i,4.573,1.87),.063,.082,3.96,iron,-.162,yaw);
  b(0,3.91,3.68,13,.31,.29,iron);
  b(0,4.06,3.85,13.11,.078,.092,brass);
  b(0,5.83,.16,12.31,.218,.38,green);
  // Fluted valance follows the copper roof seams. Keep every crosspiece
  // above the loading portal and the existing door animation.
  for(let i=-6;i<6;i++){
    const pt=(x:number,h:number)=>p(x,h,3.848);
    const l=i+.037,r=i+.963;
    quad(a,pt(l,4.06),pt(r,4.06),pt(r,3.932),pt(l,3.932),green);
    tri(a,pt(l,3.932),pt(r,3.932),pt(i+.5,3.806),green);
    tri(a,p(i+.312,3.954,3.857),p(i+.688,3.954,3.857),p(i+.5,3.868,3.857),brass);
  }
  for(const s of signs) {
    const x=s*5.78;
    f.box(x,-.42,z-3.53,.22,4.53,.22,iron,true,MAT_METAL);
    b(x,-.38,3.53,.429,.93,.429,green);
    b(x,3.16,3.53,.322,.112,.322,brass);
    b(x,3.79,1.85,.2,.21,3.65,iron);
    f.beam(x,2.98,x-s*1.32,3.974,z-3.53,.159,green);
    f.beam(x,3.38,x-s*.714,3.96,z-3.53,.077,brass);
    b(s*4.01,3.53,3.54,.073,.45,.071,iron);
    lantern(f,s*4.01,2.886,z-3.54,1.47);
    for(const u of [2.68,5.82])b(s*u,0,.125,.252,5.89,.241,green);
    // Clerestory, ticket window with brass sill and a bench below.
    b(s*4.24,4.916,.055,2.51,.731,.122,iron);
    for(let i=-1;i<=1;i++)b(s*4.24+i*.796,5.025,.121,.701,.532,.063,light);
    b(s*4.24,1.134,.096,2.24,1.681,.19,green);
    b(s*4.24,1.25,.214,1.984,1.421,.073,light);
    b(s*4.24,2.16,.258,2.162,.093,.073,iron);
    for(const u of signs)b(s*4.24+u*.339,1.24,.264,.096,1.48,.079,iron);
    b(s*4.24,1.091,.248,2.424,.118,.52,oak);
    b(s*4.24,1.138,.511,2.451,.051,.039,brass);
    for(const u of signs)b(s*4.24+u*.81,-.25,.763,.153,.722,.479,iron);
    f.box(s*4.24,.419,z-.741,2.183,.117,.56,oak,true,MAT_WOOD);
    for(const h of [.591,.796])b(s*4.24,h,.486,2.16,.167,.095,oak);
    for(const u of signs)b(s*4.24+u*.94,.49,.474,.085,.486,.148,iron);
    // A matched pair of travelling cases, brass-ended at the capital and
    // bound in charcoal iron in the industrial depots.
    const caseX=s*4.681, latch=map==='iron'?FINISH.iron[1]:brass;
    b(caseX,.539,.821,.729,.419,.355,map==='capital'?0x934031:FINISH.leather[1]);
    b(caseX,.813,.831,.756,.037,.377,FINISH.leather[0]);
    for(const t of signs){
      b(caseX+t*.227,.539,.831,.048,.428,.384,FINISH.leather[0]);
      b(caseX+t*.227,.783,1.027,.083,.084,.021,latch);
      b(caseX+t*.098,.939,.831,.036,.087,.051,latch);
    }
    b(caseX,1.011,.831,.219,.042,.062,dark);
    // Brass wing motif on either side of the dial.
    for(let i=0;i<3;i++)b(s*(2.344-.124*i),6.008-.153*i,.671,1.78-.248*i,.094,.122,brass);
  }
  // Projecting clock pavilion with a faceted spire.
  b(0,4.68,-.314,3.257,3.173,1.927,stone);
  for(const s of signs)b(s*1.543,4.696,.637,.191,3.151,.188,green);
  b(0,7.695,-.373,3.597,.233,2.412,iron);
  b(0,7.914,-.373,3.639,.088,2.437,brass);
  f.prism(0,8,z+.368,3.884,1.466,2.63,green);
  for(const s of signs){
    f.beam(s*1.942,8,0,9.46,z-1.001,.119,iron);
    f.beam(s*1.639,8.029,0,9.261,z-1.004,.068,brass);
    // Winged cog in the ironworks, a sunburst in the capital and ports.
    for(let i=0;i<4;i++){
      const angle=.215+i*.399;
      const reach=map==='iron'?.512:.708-i*.086;
      const pt=(r:number,h:number)=>p(s*r*Math.cos(h),8.113+r*Math.sin(h),1.021);
      const l=pt(.204,angle-s*.159),r=pt(.204,angle+s*.159);
      tri(a,l,r,pt(reach,angle),brass);
    }
  }
  b(0,9.422,-.327,.12,.72,.118,iron);
  a.prim(UNIT.ico,...p(0,10.14,-.327),.367,.489,.367,brass);
  const dial=(depth:number,width:number,d:number,col:number|THREE.Color)=>
    a.prim(UNIT.cyl16,...p(0,6.31,depth),width,d,width,col,Math.PI/2,yaw);
  dial(.762,2.67,.302,iron);
  dial(.949,2.46,.143,brass);
  dial(1.047,2.248,.094,new THREE.Color(1.46,1.133,.638));
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6;
    f.beam(.837*Math.cos(t),6.31+.837*Math.sin(t),1.036*Math.cos(t),6.31+1.036*Math.sin(t),z-1.108,i%3?.065:.106,iron);
  }
  dial(1.22,.232,.116,green);
  return [12,1].map(period=>{
    const length=period===1?.804:.624, width=period===1?.081:.123;
    const a=new GeoAcc().box(0,length/2,0,width,length,.038,iron);
    const hand=new THREE.Mesh(a.build(),worldMat);
    hand.position.set(...p(0,6.31,period===1?1.172:1.126));
    hand.rotation.set(0,yaw,0,'YXZ');
    hand.name=period===1?'Station minutes':'Station hours';
    hand.userData.clockPeriod=period;
    return hand;
  });
}

/** Timber market stall with slung linen strips and seasonal produce. */
export function market(f:Frame,a:GeoAcc,yaw:number,cloth:number,weather?:'rain'|'dust'|'snow',trade?:Trade) {
  const p=(x:number,y:number,z:number)=>local(f,x,y,z);
  f.box(0,-.246,0,3.44,1.139,1.21,oak,true,MAT_WOOD);
  f.box(0,.86,0,3.624,.122,1.373,dark,false);
  for(const t of signs) {
    for(const r of signs)f.box(t*1.613,-.13,r*.534,.139,2.787,.161,dark,false);
    f.box(0,2.387,t*.556,3.533,.121,.143,oak,false);
    f.beam(t*1.641,1.897,t*1.11,2.398,.554,.103,oak);
  }
  for(let i=0;i<8;i++) {
    const x=(i-3.5)*.518;
    const col=weather?shade(i%2?mix(cloth,0xf4c987,.18):0xebd1a8,.915+hash2(i,41,cloth)*.142):i%2?cloth:0xf7d795;
    for (const t of signs) {
      a.box(...p(x,2.758,t*.61),.525,.089,1.417,col,t*.424,yaw);
      f.box(x,2.217,t*1.245,.521,.286,.073,col,false);
      if(weather) {
        const flap=(u:number,y:number)=>p(x+t*u,y,t*1.292);
        tri(a,flap(-.258,2.233),flap(0,2.095),flap(.258,2.233),col);
        f.box(x,2.342,t*1.289,.518,.053,.033,shade(cloth,.71),false);
        const u=x*.739;
        f.box(u,.119,t*.614,.367,.717,.057,shade(oak,.75+.41*hash2(i,t,99)),false);
      }
    }
    for (let j=0;j<2;j++) {
      a.prim(UNIT.ico,...p(x*.663+(j?-.086:.076),1.085,j*.26-.112),.362,.317,.32,[0xb63629,0xe39837,0x73963a][i%3]);
    }
  }
  f.box(0,3.047,0,4.328,.125,.168,dark,false);
  if(trade)displayShelf(f,a,yaw,1,trade,cloth);
  if(!weather)return;
  if(weather==='snow') f.box(0,3.151,0,4.361,.112,.345,0xe5edf2,false);
  for(const t of signs) {
    f.box(0,.736,t*.658,3.54,.107,.072,dark,false);
    f.box(0,.221,t*.658,3.54,.088,.072,dark,false);
    f.box(0,.968,t*.345,3.111,.16,.071,oak,false);
    f.box(t*1.596,1.838,-.566,.251,.291,.246,candle,false);
    f.box(t*1.596,2.113,-.566,.299,.131,.308,dark,false);
    f.box(t*1.596,1.78,-.566,.299,.077,.308,brass,false);
    for(let j=0;j<3;j++) f.box(t*(.299+j*.611),.984,0,.066,.172,.731,dark,false);
  }
}
