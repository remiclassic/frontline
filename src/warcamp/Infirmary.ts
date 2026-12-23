import { GeoAcc,UNIT } from '../world/Geo';
import { MAT_SAND,MAT_WOOD } from '../world/Colliders';
import { loft,type V3 } from '../render/creatures/Sculpt';
import { pavilionRoof } from './InfirmaryRoof';
import { markStreet,streetTags } from '../render/StreetDetail';
import { BUILDING_OFFSET,site } from './Places';
import type { Workshop,Inscribe } from './Settlement';
import { Pavilion,pavilionWash } from './InfirmaryFinish';
import { cutBlock,finish } from './IronwildArchitecture';
import { medicalKit,medicalPalette } from './IronwildMedical';
import { turned } from './Heroic';

const {green,ivory,canvas,oak,shadow}=medicalPalette;
const {gold,brass,iron}=medicalPalette;
const {sin,cos,PI,abs}=Math,sides=[-1,1];

export function infirmary(w:Workshop,sign:Inscribe){
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent,f=w.frame(p.x,z,0);
  // Match CampDetails contact boxes. Keep WorldBuilder's grass, roof and nav mask.
  const solid=(x:number,y:number,d:number,l:number,h:number,r:number,mat=MAT_WOOD)=>
    w.col.addBox(...f.w(x,d),l/2,r/2,0,f.y0+y,f.y0+y+h,mat);
  solid(0,-.36,-3.435,4.4,2.68,.126,MAT_SAND);
  for(const s of sides){
    solid(2.2*s,-.31,0,.089,2.63,6.96,MAT_SAND);
    solid(1.62*s,-.31,3.446,1.16,2.63,.107,MAT_SAND);
  }
  for(let i=0;i<2;i++)solid(2.04+.171*i,-.03+i*.58,3.947,.941,.584,.788);
  // Carry the contact surface out to the trim and the swept cloth. Keep
  // the original doorway width and the interior wall faces unchanged.
  solid(-3.74,-.15,4.47,1.34,3.36,.56,MAT_SAND);
  solid(-2.159,-.08,3.963,1.04,1.29,.94);
  solid(2.12,-.08,3.98,1.2,1.29,1);
  solid(0,-.15,-3.53,4.54,2.62,.2,MAT_SAND);
  for(const s of sides){
    // The brass feet on the exterior uprights reach x = ±2.4975.
    solid(s*2.35,-.15,-.19,.3,2.58,6.9,MAT_SAND);
    solid(s*1.714,-.12,3.606,1.348,2.64,.91,MAT_SAND);
    for(const d of [-3.91,3.91])solid(s*3.065,-.15,d,.65,2.65,.23);
  }
  solid(-1.789,.02,-1.85,.696,.72,2.48);
  solid(1.789,.026,-1.24,.818,.48,2.35);
  solid(0,.04,-2.88,2.31,.82,.84);
  // Keep streamed meadow blades and planted clumps outside the canvas.
  w.paths.push([p.x,z,3.04,4.03]);
  w.world.tent(p.x,z,0,canvas,'medic',undefined,true);
  // Keep atlas lettering only. The mortised frame replaces the default backing.
  sign({...f,box(){}},p.name,0,2.979,4.02,2.38);
  if(!GeoAcc.geometryEnabled)return;
  const a=new Pavilion(true),k=medicalKit(a);
  const {block,b,bolt,cross}=k;
  const cloth:typeof k.cloth=(...args)=>{const first=a.vertexCount;k.cloth(...args);a.fabric(first)};
  const weave:typeof k.weave=(...args)=>{const first=a.vertexCount;k.weave(...args);a.fabric(first)};
  const beam=(x:number,y:number,u:number,v:number,d:number,h:number,depth:number,c:number)=>
    block((x+u)/2,(y+v)/2,d,Math.hypot(u-x,v-y),h,depth,c,Math.atan2(v-y,u-x));
  const wind=(first:number,base:number,scale:number)=>markStreet(a,first,'cloth',base,scale);
  // Deep mortised lintel behind the sign atlas.
  block(0,2.979,3.958,2.706,.636,.211,oak);
  block(0,2.979,4.044,2.487,.521,.112,shadow);
  for(const t of sides){
    block(0,2.979+t*.244,4.117,2.428,.042,.056,brass);
    block(t*1.234,2.979,4.107,.092,.544,.094,brass);
    block(t*.954,3.193,3.903,.144,.429,.141,shadow);
  }
  const peak=4.21,rise=1.68;
  for(const s of sides){
    const roof=(u:number,v:number)=>pavilionRoof(s,u,v);
    cloth(12,20,roof,canvas);
    for(const d of [.025,.25,.5,.75,.975]){
      cloth(10,2,(u,v)=>{const [x,y,z]=roof(u,d+(v-.5)*.009);return [x,y+.013+.021*sin(PI*v),z]},0xb99265);
    }
    for(const y of [.28,2.24])block(2.381*s,y,-.228,.106,.121,6.451,green);
    for(const d of [-3.38,0,2.96]){
      block(2.379*s,1.231,d,.176,2.678,.194,oak);
      for(const y of [.21,2.31])block(2.394*s,y,d,.207,.15,.234,brass);
    }
    cloth(2,20,(u,v)=>{const [x,y,d]=roof(.91+.09*u,v);return [x,y+.021,d]},green);
    cloth(1,20,(u,v)=>{const [x,y,d]=roof(.908+.012*u,v);return [x,y+.031,d]},gold);
    cloth(24,4,(u,v)=>[s*(2.226+.021*sin(31*u+v)+.029*sin(PI*v)),2.8-2.94*v,3.184-6.644*u],0xb79a78);
    block(2.084*s,2.512,-.146,.221,.226,6.613,oak);
    for(const t of sides){
      const d=t*3.89,post=t>0?2.96:-3.391;
      beam(0,peak,s*2.916,2.505,d,.289,.341,oak);
      beam(0,peak+.135,s*2.916,2.64,d,.052,.357,brass);
      beam(0,peak-.171,s*2.78,2.437,d,.132,.293,green);
      block(s*2.15,1.23,post,.344,2.79,.372,oak);
      for(const y of [.204,2.32])block(s*2.15,y,post,.394,.204,.417,brass);
      block(2.15*s,2.16,post,.407,.292,.418,shadow);
      block(2.15*s,.348,post,.393,.37,.412,oak);
      beam(2.15*s,1.81,1.583*s,2.466,post,.201,.22,oak);
      block(2.905*s,2.536,d,.124,.243,.295,shadow,-s*.53);
      for(const u of [.602,.954]){
        const x=2.88*u*s,y=peak-rise*u;
        block(x,y,d,.242,.401,.424,brass,-s*.53);
        bolt(x,y,d+t*.222,.099);
      }
    }
  }
  for(const t of sides){
    cloth(16,3,(u,v)=>[(u-.5)*5.61,2.39+(1-v)*(1.82-3.34*abs(u-.5)),t*(3.79+.022*sin(22*u)*v)],canvas);
    block(0,2.467,3.282*t,4.55,.198,.24,shadow);
    turned(a,'y',0,peak,t*3.91,[[-.13,.106],[.091,.151],[.26,.014]],6,gold);
  }
  cloth(16,4,(u,v)=>[4.41*(u-.5),2.56-2.68*v,-3.436+.036*sin(33*u+v)],0xbda581);
  // The escutcheon sits proud of the gable and clears the whole lettering strip.
  const outline=[[-.468,.246],[0,.478],[.468,.246],[.468,-.104],[.393,-.262],[.25,-.351],[0,-.461],[-.25,-.351],[-.393,-.262],[-.468,-.104]];
  block(0,3.719,3.998,.336,1.129,.253,shadow);
  for(const [d,r,c] of [[4.108,1.176,shadow],[4.185,1.123,brass],[4.222,1.048,gold],[4.237,.979,green]]){
    loft(a,[[d-.132,r*.93],[d-.048,r],[d-.012,r*.99],[d,r*.964]].map(([z,k])=>
      outline.map(([x,y]):V3=>[x*k,3.765+y*k,z])),c,{capStart:true,capEnd:true});
  }
  block(0,3.793,4.276,.159,.46,.081,ivory);
  block(0,3.793,4.286,.455,.153,.081,ivory);
  // Two swept branches, with a central rib on each lanceolate leaf.
  for(const s of sides){
    const branch=(t:number)=>[s*.389*sin(t),3.364+.49*(1-cos(t))];
    for(let i=0;i<8;i++){
      const t=.045+i*.18,[x,y]=branch(t),[u,v]=branch(t+.18);
      beam(x,y,u,v,4.267,.012,.013,brass);
      for(const side of sides){
        const angle=t+.56*side,dx=s*cos(angle),dy=sin(angle),length=.146-.004*i;
        if(i===7&&side===1)continue;
        const leaf=(f:number,w:number,h:number):V3=>[x+dx*f*length-dy*w,y+dy*f*length+dx*w,4.269+h];
        loft(a,[[.01,.002],[.44,.026],[.76,.018],[1,.001]].map(([f,w])=>
          [leaf(f,-w,.005),leaf(f,0,w),leaf(f,w,.005),leaf(f,0,-.003)]),side===1?brass:gold);
      }
    }
    block(s*1.258,2.98,4.12,.118,.559,.113,oak);
    for(const t of sides){
      block(s*1.218,2.979+t*.225,4.161,.203,.152,.077,iron);
      block(s*1.164,2.979+t*.185,4.201,.154,.047,.038,brass,s*t*.76);
      bolt(s*1.252,2.979+t*.241,4.21);
    }
    block(-3.74+s*.546,1.49,4.42,.158,3.34,.161,oak);
    for(const y of [.133,2.962,3.139])block(-3.74+s*.546,y,4.42,.206,.183,.205,brass);
    turned(a,'y',-3.74+s*.546,3.21,4.42,[[-.04,.114],[.033,.142],[.084,.133],[.21,.017]],5,gold);
  }
  block(-3.74,2.969,4.42,1.371,.159,.173,shadow);
  let start=a.vertexCount;
  const flag=(u:number,v:number):V3=>[-3.74+.876*(u-.5),2.955-v*(1.52+.29*(1-abs(2*u-1)))-.061*sin(PI*u)*(1-v),
    4.45+.053*sin(10*u+v)+.061*v];
  weave(20,9,flag,canvas,(u,v)=>.83+.13*sin(10*u+v)-.22*(1-v)**6);
  weave(20,2,(u,v)=>{const [x,y,d]=flag(u,.886+.114*v);return [x,y,d+.012]},green,(_,v)=>1-.3*v);
  cloth(20,1,(u,v)=>{const [x,y,d]=flag(u,1);return [x,y,d+.012-.052*v]},green);
  // Sew the emblem onto the sagging cloth instead of floating a flat
  // cross in front of the deepest fold. Split at the junctions.
  for(const [left,right,top,bottom] of [[.391,.609,.299,.51],[.16,.84,.51,.697],[.391,.609,.697,.898]]){
    weave(right-left>.3?18:6,4,(u,v)=>{
      const q=left+(right-left)*u;
      const drop=(top+(bottom-top)*v-.061*sin(PI*q))/(1.52+.29*(1-abs(2*q-1))-.061*sin(PI*q));
      const [x,y,d]=flag(q,drop);
      return [x,y,d+.013];
    },green,()=>1);
  }
  wind(start,2.95,.029);
  // Pin the two selvages. The maximum wind shader offset is just over
  // five times the packed weight. Preserve clearance to the right post.
  const tags=streetTags.get(a);
  if(tags)for(let i=start;i<a.vertexCount;i++){
    const u=(a.pos[i*3]+3.74)/.438;
    const panel=Math.trunc(tags[i]);
    tags[i]=panel+(tags[i]-panel)*Math.max(0,1-u*u)*.57;
  }
  start=a.vertexCount;
  const sag=(u:number)=>abs(sin(PI*8*u))**.89;
  const awning=(u:number,v:number):V3=>{
    const wave=sag(u),pull=sin(PI*v*.76);
    return [(u-.5)*5.71,2.628+.077*cos(PI*2*(u-.5))-v*(.249+.104*wave+.019*sin(23*u)),
      3.938+.189*v+pull*(.074+.064*wave)];
  };
  weave(64,6,awning,green,(u,v)=>.6+.37*sin(PI*v)+.24*sag(u)-.094*cos(33*u));
  weave(64,2,(u,v)=>{const [x,y,d]=awning(u,1);return [x,y+.01-.054*v,d+.01+.017*sin(PI*v)]},gold,(_,v)=>1-.42*v);
  cloth(64,1,(u,v)=>{const [x,y,d]=awning(u,1);return [x,y-.044,d+.01-.085*v]},brass);
  for(let j=0;j<=8;j++){
    const [x,y,d]=awning(j/8,.594);
    block(x,y,d+.009,.026,.111,.027,brass);
    bolt(x,y-.033,d+.024,.043);
  }
  wind(start,2.712,.035);
  for(const s of sides){
    start=a.vertexCount;
    // Flare outwards around a fixed 2.08 m clear passage.
    const wave=(u:number,v:number)=>sin(PI*(5.6*u+.21*v+s*.064+.115*sin(PI*u)));
    const gather=(v:number)=>Math.exp(-((v-.563)**2)*24);
    const drape=(u:number,v:number):V3=>{
      const g=gather(v),r=wave(u,v),width=1.379-.148*v-.771*g;
      const inner=1.043+.041*v+.335*g;
      // Pull the skirt behind the rear hinges. Keep the inner hem flowing
      // towards the player, with a smooth transition under the band.
      const x=inner+u*width;
      const skirt=Math.min(1,Math.max(0,(v-.344)*5.9));
      const tuck=Math.min(1,Math.max(0,(x-1.168)*4.41))*skirt;
      const front=3.647+(.163-.114*g)*r+.111*sin(v*PI*2)+.047*cos(5*u)+.071*(1-v)**3;
      return [s*x,2.52-2.403*v+(.024*r+.009*sin(9*u))*v,
        front*(1-tuck)+(3.354+.064*r)*tuck];
    };
    const shade=(u:number,v:number)=>.93+.229*wave(u,v)-.162*gather(v)-.237*(1-v)**7;
    weave(28,18,drape,canvas,shade);
    weave(28,3,(u,v)=>{const [x,y,d]=drape(u,.919+.081*v);return [x,y,d+.014+.014*sin(PI*v)]},
      0xe1c79f,(u,v)=>shade(u,.919+.081*v));
    cloth(28,1,(u,v)=>{const [x,y,d]=drape(u,1);return [x,y,d+.014-.062*v]},0xae895e);
    for(const edge of [0,1])cloth(1,18,(u,v)=>{const [x,y,d]=drape(edge,v);return [x,y,d-.057*u]},0xbca17b);
    wind(start,2.52,.003);
    loft(a,[[.999,.978],[1.027,1.01],[1.195,1],[1.229,.959]].map(([y,r])=>
      Array.from({length:16},(_,j):V3=>{
        const t=j*PI/8;
        return [s*(1.674+.352*r*cos(t)),y+.046*cos(t),3.382+.167*r*sin(t)];
      })),green,{capStart:true,capEnd:true});
    cross(1.674*s,1.117,3.562,.158);
  }
  // Reinforced lower hem and cross on the outward-facing back panel.
  block(0,.23,-3.526,4.26,.244,.092,green);
  block(0,2.352,-3.546,4.26,.16,.117,oak);
  for(const s of sides)block(s*1.262,1.29,-3.52,.106,2.23,.107,oak);
  cross(0,1.346,-3.511,.91,green);
  a.tierSince(0,0);
  const skyline=a.vertexCount;
  for(const s of sides){
    for(const d of [-3.391,0,2.96]){
      // The centre rafter bears on the outside post, clear of the cot.
      if(d===0)block(s*2.22,2.464,0,.384,.133,.163,oak);
      beam(0,3.949,2.72*s,2.316,d,.139,.15,shadow);
      if(d===0)beam(2.272*s,1.873,1.32*s,2.446,d,.142,.162,oak);
    }
    block(s*2.161,.084,-.151,.158,.266,6.441,shadow);
    for(const d of [3.91,-3.91]){
      const x=s*3.29;
      beam(2.767*s,2.474,x,.406,d,.04,.039,0xc89b5a);
      block(x,.165,d,.143,.544,.142,oak);
      block(x,.349,d,.175,.137,.176,brass);
      for(let j=0;j<3;j++)block(x,.429+j*.034,d,.172,.035,.17,0xd1a962);
    }
    k.lantern(s*1.576,1.957,4.236);
    block(s*1.576,2.501,4.218,.067,.048,.106,iron);
    // Lash the folded wall and carry the truss right to its socket.
    block(s*1.366,2.419,-.151,.143,.163,6.589,oak);
    block(s*1.966,2.473,-3.22,.206,.229,.211,brass);
  }
  block(0,4.032,0,.188,.152,7.89,oak);
  // A level subfloor closes the spaces under the irregular plank bevels.
  b(0,-.106,0,4.427,.283,7.105,shadow,0,UNIT.box,0,finish.plain);
  let edge=-3.49;
  for(let j=0;j<14;j++){
    const width=.5+.033*cos(j*PI);
    block(0,.012,edge+width/2,4.41,.129,width-.006,[oak,0x865337,0x855034][j%3]);
    edge+=width;
  }
  b(0,-.056,4.107,2.363,.154,1.267,shadow,0,UNIT.box,0,finish.plain);
  for(let j=0;j<3;j++)block(0,.009-.012*j,3.708+j*.411,2.383,.147,.417,0x915c38);
  for(const s of sides)bolt(s*1.054,.031,4.733,.046);
  block(0,.084,.48,1.815,.043,4.832,shadow);
  const rug=(u:number,v:number):V3=>[(u-.5)*(1.788+.014*cos(14*v)),.113+.004*sin(19*v+u),.48+(v-.5)*4.78+.009*sin(14*u)];
  weave(8,12,rug,green,(u,v)=>.77+.129*cos(7*u)+.088*sin(v*8));
  for(const s of sides){
    block(.833*s,.122,.48,.039,.009,4.649,gold);
    block(0,.122,.48+2.298*s,1.7,.009,.046,gold);
    for(const t of sides)block(.76*s,.126,.48+2.221*t,.179,.011,.133,brass);
  }
  for(const [x,y,d] of [[.799,.126,.248],[.253,.129,.799]])
    b(0,y,.48,x,.006,d,ivory,0,UNIT.box,0,finish.plain);
  k.chest(2.04,0,3.947,.941,.555,.788);
  k.chest(2.211,.572,4.012,.882,.549,.738);
  k.chest(-2.159,0,3.958,.901,.57,.743);
  a.tierSince(skyline,0);
  start=a.vertexCount;
  k.cot(1.74,-1.24);
  k.cabinet();
  k.chest(-2.32,.585,3.951,.48,.288,.392);
  k.bandages(-2.31,.892,3.964);
  for(const s of sides){
    k.lantern(s*.916,2.072,-2.744,.76);
    block(s*.916,2.513,-3.224,.106,.124,.107,oak);
    block(s*.916,2.49,-3.059,.121,.127,.739,oak);
    for(const d of [-1.94,1.94]){
      beam(2.776*s,2.465,3.29*s,.33,d,.031,.031,0xc89b5a);
      block(3.29*s,.106,d,.118,.497,.122,oak);
      block(3.29*s,.302,d,.141,.082,.147,brass);
    }
    for(let j=0;j<4;j++){
      const x=s*(2.58+j*.315),d=4.394+.218*sin(9*j);
      b(x,.015,d,.544,.203,.443,0x746562,j*.14,cutBlock(j),0,finish.stone);
    }
  }
  // A short apron of nearly flush, staggered paving stones.
  for(let row=0;row<2;row++)for(let j=0;j<7;j++){
    const x=(j-3)*.734+.168*row;
    b(x,-.054+.004*cos(j),5.14+row*.46,.723,.143,.445,0x907666,.012*sin(j),cutBlock(17+j+row*7,false,true),0,finish.stone);
  }
  a.tierSince(start,1);
  start=a.vertexCount;
  k.supplies();
  // Portable water jug, linen hamper and a pair of prepared instruments.
  turned(a,'y',.501,.92,-3.164,[[0,.078],[.13,.112],[.199,.102],[.223,.057],[.29,.053],[.313,.072]],10,0x638379);
  for(const t of sides)block(.251+t*.032,.982,-2.717,.016,.015,.213,iron);
  turned(a,'y',-1.78,.798,-1.365,[[0,.174],[.136,.223],[.164,.226],[.18,.192]],10,0x986638);
  k.linen(-1.776,.958,-1.365,.354,.089,.315);
  for(let i=0;i<4;i++)k.linen(-1.778,1.445+i*.074,-1.365,.451,.076,.377,ivory);
  for(let j=0;j<9;j++){
    const x=2.79*(j/4-1);
    beam(x*.08,4.033,x,2.593,3.84,.021,.029,0xc19866);
  }

  const herbs=a.vertexCount;
  for(const s of sides)for(let j=0;j<9;j++){
    const x=s*(2.65+.194*j),d=4.46+.37*sin(4*j);
    for(let i=0;i<5;i++)b(x+.096*sin(i*5),.11,d+.112*cos(i*5),.082,.25+.112*sin(i),.064,
      i%2?0x65792c:0x425928,(i-2)*.45,UNIT.ico,.4*cos(i),finish.leaf);
    if(j%2===0){
      const h=.28+.144*cos(3*j);
      b(x,h*.5,d,.016,h,.018,green);
      for(let i=0;i<5;i++)b(x+.035*sin(i*2.51),h+.04*i,d+.033*cos(i*2.51),.074,.096,.071,
        j%3?0x9964bc:ivory,i,UNIT.ico,0,finish.plain);
    }
  }
  markStreet(a,herbs,'flower',0,.29);
  a.tierSince(start,2);
  const pool=(x:number,y:number,z:number)=>Math.max(0,1-(x*x+y*y+z*z)*.446)**2;
  const fall=(v:number,r:number)=>Math.max(0,1-abs(v)/r);
  const light=(x:number,y:number,d:number)=>pool(abs(x)-1.58,y-1.96,d-4)+pool(abs(x)-.92,y-2.072,d+2.74);
  a.indirect((x,y,d)=>.118+.411*light(x,y,d)+.13*fall(d+1,3.9)*fall(y-1.41,1.91));
  for(let i=0;i<a.pos.length;i+=3){
    const x=abs(a.pos[i]),y=a.pos[i+1],d=a.pos[i+2],lamp=light(x,y,d);
    const under=fall(y-2.385,.425)*fall(d-3.574,.652);
    const corner=fall(x-2.19,.61)*fall(d+3.35,1.26);
    const base=fall(y,.36)*(.14+.29*fall(x-1.905,.871));
    const shelf=fall(x-1.8,.51)*fall(d+1.87,1.89)*fall(y-1,.97);
    const ao=(1-base)*(1-.39*under)*(1-.44*corner)*(1-.23*shelf)*(a.nor[i+1]<-.48?.685:1);
    const sky=fall(y-3.416,1.252)*Math.max(0,a.nor[i+1]);
    const warm=fall(d+2.78,2.36)*fall(y-1.6,1.92);
    const transmission=fall(d-3.66,.32)*fall(x-1.6,1.08)*fall(y-1.32,1.58);
    for(let j=0;j<3;j++)a.col[i+j]*=ao*([1,.99,.997][j]+lamp*[.47,.196,.029][j]+
      (warm+transmission)*[.37,.151,.006][j]+sky*.082);
    a.shade(i,a.pos[i],y,d);
    a.pos[i]+=p.x;a.pos[i+1]+=f.y0;a.pos[i+2]+=z;
  }
  const mesh=a.mesh(),g=mesh.geometry;
  pavilionWash(mesh);
  mesh.name='Infirmary';
  Object.assign(g.userData,{skyline,detailScale:.42,lowDetailScale:.26});
  let count=0;
  mesh.onBeforeShadow=()=>{count=g.drawRange.count;g.setDrawRange(0,Math.min(count,g.userData.ranges[0]))};
  mesh.onAfterShadow=()=>g.setDrawRange(0,count);
  w.world.scenery.add(mesh);
  if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(g);
}
