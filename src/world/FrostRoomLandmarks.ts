import {Color} from 'three/webgpu';
import {loft,ring,tri,type V3} from '../render/creatures/Sculpt';
import {UNIT} from './Geo';
import {Print} from './FrostRoomPrint';
import {cord,type Inside} from './FrostRoomWeather';

const iron=0x263440,lead=0x616b75,steel=0x88a5af,brass=0xb28b56,red=0x923d32,white=0xeee3cc;
const cloth=0x99735c,wood=0x644733,teal=0x35716e,blue=0x324d6a,coal=0x212333,plum=0x682e43;
const alarm=new Color(2.8,.165,.051),bulb=new Color(2.61,1.39,.4);
const both=[-1,1];

function casework({a,f}:Inside,x:number,y:number,z:number,s:number,tint:number){
  a.box(x,y+.281*s,z,1.19*s,.55*s,.694*s,tint);
  a.box(x,y+.469*s,z,1.203*s,.049*s,.701*s,brass);
  for(const j of both){
    a.box(x+j*.415*s,y+.281*s,z,.086*s,.57*s,.73*s,wood);
    a.box(x+j*.42*s,y+.356*s,z+.368*s,.127*s,.164*s,.024*s,brass);
    a.box(x+j*.124*s,y+.616*s,z,.038*s,.125*s,.045*s,wood);
  }
  a.box(x,y+.684*s,z,.293*s,.041*s,.051*s,wood);
  f.face(Print.Tag,x+.097*s,y+.28*s,z+.351*s,.372*s,.39*s,1,1.36);
}

function rabbit({a}:Inside,x:number,y:number,z:number){
  // The red scarf matches the passenger in the missing family notice.
  a.prim(UNIT.ico1,x,y+.19,z,.314,.399,.28,cloth);
  a.prim(UNIT.ico1,x,y+.453,z,.36,.39,.34,0xd4b093);
  a.prim(UNIT.cyl6,x,y+.334,z,.366,.079,.338,red);
  a.box(x+.08,y+.254,z+.151,.066,.23,.039,red,.23,0,.27);
  for(const j of both){
    a.prim(UNIT.ico,x+j*.09,y+.709,z,.143,.364,.106,cloth,.15,0,-j*.217);
    a.prim(UNIT.ico,x+j*.09,y+.714,z+.031,.076,.24,.066,0xbb765f,.15,0,-j*.217);
    a.prim(UNIT.ico,x+j*.09,y+.484,z+.146,.041,.053,.046,coal);
    a.prim(UNIT.ico,x+j*.124,y+.071,z+.104,.159,.156,.24,cloth);
    a.prim(UNIT.ico,x+j*.16,y+.226,z,.116,.204,.103,cloth,0,0,.47*j);
  }
  a.prim(UNIT.ico,x,y+.423,z+.162,.06,.047,.051,wood);
}

/** Two pairs of caster wheels carry a folded emergency cot. The trolley
 * occupies the strip under the high end of the stair, not its landing. */
function triage(ctx:Inside){
  const {a,f,D,W,variant}=ctx;
  const x=-2.79,z=-2.736;
  for(const j of both){
    const u=x+j*.43;
    a.box(u,.697,z,.059,.071,2.17,steel);
    a.box(u,.332,z,.047,.052,1.68,lead);
    for(const k of both){
      const v=z+k*.816;
      a.prim(UNIT.cyl,u,.149,v,.247,.094,.247,iron,0,0,Math.PI/2);
      a.prim(UNIT.cyl6,u+j*.07,.149,v,.155,.053,.155,steel,0,0,Math.PI/2);
      a.box(u,.446,v,.054,.52,.054,lead);
      a.box(u,.913,v,.039,.392,.04,steel);
    }
    a.box(u,1.097,z,.057,.057,1.726,steel);
  }
  a.box(x,.721,z,.895,.114,2.03,teal);
  a.box(x,.851,z,.818,.161,2.018,white);
  a.prim(UNIT.ico1,x,.965,z-.692,.753,.226,.48,white);
  a.box(x,.971,z+.264,.811,.076,1.11,teal);
  f.floor(Print.Quilt,x,1.015,z+.264,.81,1.135,0,1.32);
  a.box(x,.471,z,.515,.164,1.175,red);
  a.box(x,.479,z+.599,.37,.083,.043,white);
  const u=x-.254,v=z-.572;
  a.prim(UNIT.cyl6,u,1.55,v,.064,1.73,.064,lead);
  a.box(u+.16,2.394,v,.45,.053,.059,steel);
  a.box(u+.289,2.135,v,.278,.462,.123,white);
  for(const t of both)a.box(u+.289,2.142,v+.074,t>0?.043:.149,t>0?.16:.034,.022,red);
  cord(a,[u+.29,1.925,v],[x+.26,1.104,z+.201],.272,0xa9b5ab,.018);
  f.floor(Print.Stain,x+.641,.079,z-.479,1.88,1.74,.41);
  // Ward sign above the nurses' strip and battered first-aid lockers.
  const wardX=-W+.43;
  f.side(Print.Hospital,wardX,2.01,-1.95,3.11,2.76,1,1.46);
  const bank=W-1.68,end=D-1.19;
  for(let i=-1;i<=1;i++){
    const u=bank+.552*i;
    a.box(u,1.229,end,.532,2.366,.56,i?teal:lead);
    a.box(u,1.276,end-.308,.48,2.11,.068,i?0x729a92:coal);
    if(i){
      f.face(Print.Grate,u,1.996,end-.35,.361,.227,-1);
      a.box(u+.179,1.252,end-.373,.053,.276,.051,iron);
    }else{
      for(let k=0;k<5;k++){
        a.box(u,.554+k*.359,end-.347,.44,.032,.402,lead);
        if((k+variant)%2)a.prim(UNIT.cyl6,u,.686+k*.359,end-.347,.189,.222,.177,white);
      }
    }
  }
}

function tenement(ctx:Inside){
  const {a,f,W,D,variant,floor}=ctx;
  const x=W-2.49;
  // Quilt folded over the lower edge, above an empty impression.
  const z=variant%2?2.8:-3;
  f.floor(Print.Quilt,x-.124,.94,z+.162,1.493,1.243,0,1.23);
  f.side(Print.Quilt,x-1.034,.668,z+.162,1.23,.526,-1,.89);
  const end=-D+1;
  casework(ctx,-4.91,0,end,1.01,wood);
  rabbit(ctx,-4.832,.565,end+.192);
  casework(ctx,-6.313,0,end+.211,.889,variant%3?red:blue);
  f.floor(Print.Ticket,-6.36,.505,end+.236,.51,.281,.24);
  // Laundry line or an old privacy curtain across the side bay.
  const v=4.2;
  cord(a,[3.22,3.537,v],[W-.419,3.42,v],.458,iron);
  for(let i=0;i<4;i++){
    const x=4.11+(W-4.9)*i/4,y=3.481-.458*Math.sin((i+1)*.61);
    const h=i%2?.84:1.23;
    const edge=(k:number,t:number):V3=>[x+(k-2)*.159,y-h*t+.055*Math.sin(k+i),v+.092*Math.sin(k*2+i)+t*.152];
    for(let k=0;k<4;k++)f.quad((i+floor)%2?Print.Quilt:Print.Curtain,edge(k,0),edge(k+1,0),edge(k+1,1),edge(k,1),1.14,k/4,0,(k+1)/4,1);
    a.box(x,3.34,v,.045,.26,.048,brass);
  }
}

function blade(ctx:Inside){
  const {a,f,W,variant}=ctx;
  const x=-W+.59,z=-1.673;
  f.side(Print.Duct,x-.155,1.713,z,3.83,3.285,1,1.03);
  a.prim(UNIT.cyl16,x,1.92,z,2.079,.174,2.079,lead,0,0,Math.PI/2);
  a.prim(UNIT.cyl16,x+.11,1.92,z,1.887,.066,1.887,iron,0,0,Math.PI/2);
  for(let i=0;i<8;i++){
    const t=i*Math.PI/4;
    a.box(x+.18,1.92+.467*Math.cos(t),z+.467*Math.sin(t),.114,.81,.291,i%2?steel:lead,t+.366);
  }
  a.prim(UNIT.cyl,x+.227,1.92,z,.42,.18,.42,brass,0,0,Math.PI/2);
  for(let i=-2;i<=2;i++)a.box(x+.362,1.92,z+i*.283,.059,1.89-i*i*.097,.063,coal);
  for(const j of both){
    const u=x+.66+j*.27;
    a.prim(UNIT.cyl,u,3.343,0,.292,11.57,.292,j>0?red:lead,Math.PI/2);
    for(let k=-1;k<=1;k++)a.prim(UNIT.cyl6,u,3.343,k*3.62,.381,.135,.381,brass,Math.PI/2);
  }
  cord(a,[x+.45,3.34,z-2.1],[x+.23,2.311,z-.742],.92,coal,.086);
  const v=z+2.11;
  a.box(x,1.43,v,.39,2.23,1.22,variant%2?red:teal);
  f.side(Print.Hold,x+.21,1.43,v,1.011,1.61,1,1.21);
  for(const j of both)a.prim(UNIT.cyl6,x+.184,2.61,v+j*.31,.231,.184,.231,j>0?alarm:lead);
}

function shattered(ctx:Inside){
  const {a,f,variant,b,rnd}=ctx;
  // Display cabinet with a smashed face. Broken edges sit within the
  // outline of the existing counter on the east side of the divider.
  const x=5.347,z=2.352;
  for(const j of both){
    for(const t of both)a.box(x+.714*t,1.53,z+j*.805,.038,.92,.046,brass);
    a.box(x,1.992,z+j*.805,1.49,.056,.075,lead);
    a.box(x+.714*j,1.992,z,.055,.068,1.61,brass);
    for(let i=0;i<8;i++){
      const v=z-.8+.2*i,h=.12+rnd()*.47;
      const u=x+.71*j;
      const l:V3=[u,1.981,v],r:V3=[u,1.981,v+.201],p:V3=[u+.064,1.969-h,v+.083];
      tri(a,l,r,p,0x6998a6);tri(a,r,l,p,0xa0bfcb);
      if(i%3)tri(a,[u,1.08,v],[u,1.08,v+.19],[u+.06,1.22,v+.13],0x7ea5b3);
    }
  }
  f.floor(Print.Rubble,x-1.143,.069,z,1.71,3.91,-.11,1.33);
  f.floor(Print.Ticket,x,1.1,z,.604,.355,.229);
  const frozen=b.id==='hs-stores'||b.id==='fm-mall'||b.id==='fm-outfit'||variant===3;
  if(frozen){
    // The shopkeeper has reused a dressmaker's form as a coat rack.
    const u=ctx.W-1.38,v=ctx.D-1.69;
    a.prim(UNIT.cyl,u,.168,v,.893,.17,.893,iron);
    a.prim(UNIT.cyl6,u,.817,v,.092,1.61,.092,brass);
    const folds=[[.469,.621],[.65,.58],[1.41,.235],[1.71,.29],[1.951,.434],[2.063,.16]];
    loft(a,folds.map(([y,r])=>ring('y',[u,y,v],r,r*.69,12,{jitter:.11,seed:27})),p=>p.y>1.93?brass:p.y<.57?white:plum,{capEnd:true});
    a.box(u,1.619,v+.239,.137,.691,.081,red,.04,0,.3);
  }else{
    casework(ctx,ctx.W-1.377,0,ctx.D-1.09,1.22,teal);
  }
}

function dispatch(ctx:Inside){
  const {a,f,W,b}=ctx,x=-W+.482,z=-1.69;
  const cash=b.id==='vault'||b.id==='fm-trust';
  a.box(x,1.891,z,.116,2.795,3.661,wood);
  f.side(Print.Departures,x+.075,1.891,z,3.49,2.57,1,1.86);
  a.box(x+.18,3.344,z,.254,.091,3.579,brass);
  a.box(x+.192,3.276,z,.221,.031,3.211,bulb);
  if(!cash)return;
  const u=b.id==='vault'?-10.64:-9.86,v=b.id==='vault'?-4.177:-3.966;
  for(let j=0;j<3;j++){
    const q=u+(j%2?-1:1)*(1.914+(j===2?.585:0)),y=.34+.41*j;
    a.box(q,y,v+.267,.49,.058,.65,lead);
    a.box(q,y+.124,v+.559,.494,.281,.072,iron);
    for(let i=0;i<4;i++)a.box(q,y+.055+i*.031,v+.311,.366,.029,.37,i%2?cloth:white,0,i*.065);
    f.floor(Print.Ticket,q,y+.174,v+.294,.371,.342,.13);
  }
  f.floor(Print.Rubble,u,.072,v+1.7,5.22,2.62);
  for(let i=0;i<16;i++)f.floor(Print.Ticket,u-2+ctx.rnd()*4,.078+i*.0017,v+1+ctx.rnd()*1.44,.43,.33,ctx.rnd()*4);
}

function matinee({a,f}:Inside){
  // A printed travel slide immediately behind the live projection plane.
  // Starting the reel still replaces it with the animated parade.
  f.face(Print.Passage,-9.84,1.95,-6.116,4.81,2.26,1,2.32);
  for(const j of both){
    a.box(-9.84+2.479*j,1.47,-6.009,.088,1.887,.113,alarm);
    for(let i=0;i<3;i++)a.box(-9.84+.55*j,.157,-3.5+1.836*i,.25,.048,.81,bulb);
  }
  f.side(Print.Missing,-12.562,1.94,-1.918,1.633,2.195,1,1.49);
  f.floor(Print.Steps,-9.84,.08,-1.88,1.63,5.228,.083);
}

function lastTrain(ctx:Inside){
  const {a,f,b,variant,W,D}=ctx;
  const x=-W+1.761,v=-D+1.21;
  casework(ctx,x,0,v,1.298,variant%2?blue:plum);
  casework(ctx,x,.719,v,.891,cloth);
  casework(ctx,x+.637,.012,v+1.044,.784,teal);
  f.floor(Print.Ticket,x+.187,1.222,v+.081,.349,.289,.13);
  if(b.kind==='clinic'||b.id==='ward')rabbit(ctx,x-.328,1.215,v+.145);
  if(b.kind==='home')return;
  const u=W-2.48,z=D-.527;
  if(W>10.8){
    a.box(u,1.833,z,2.58,2.364,.091,iron);
    f.face(b.kind==='depot'?Print.Hold:Print.Departures,u,1.833,z-.059,2.437,2.214,-1,1.47);
  }
}

/** Salvage blown up against the stair. The bent sign and disconnected
 * lead are deliberately high enough to leave the passage clear. */
function abandonment(ctx:Inside){
  const {a,f,b,variant,rnd}=ctx;
  const clinic=b.kind==='clinic',hotel=b.id==='hs-hotel';
  const x=-2.696;
  // A torn evacuation notice hangs by one corner beside the staircase.
  const z=clinic?-2.59:-1.71;
  const u=x-.463;
  const p=(v:number,h:number):V3=>[u+.047*h,1.951+h+.163*v,z+v-.163*h];
  const id=clinic?Print.Hospital:hotel?Print.Departures:variant%2?Print.Passage:Print.Missing;
  a.box(u-.063,1.951,z,.092,1.507,1.711,wood,-.163);
  f.side(Print.Rubble,u+.011,1.962,z,1.73,1.57,1,.8);
  f.quad(id,p(.81,.703),p(-.81,.703),p(-.81,-.703),p(.81,-.703),1.61);
  if(!clinic){
    // A chair pitched against a case with a detached seat and bent feet.
    const v=-2.897;
    a.box(x,.343,v,.635,.11,.752,variant%2?teal:plum,.798,.135);
    for(const t of both){
      const q=x+t*.291;
      a.box(q,.365,v-.071,.06,.07,1.025,lead,.788,.135);
      a.box(q,.491,v+.504,.071,.812,.067,wood,.653,.135);
      a.box(q,.27,v-.578,.067,.617,.066,wood,-.83,.135);
    }
    a.box(x,.752,v+.711,.681,.235,.094,wood,.697,.135);
    a.box(x,.394,v-.411,.779,.233,.364,lead,.219,-.32);
    f.floor(Print.Ticket,x,.591,v-.42,.42,.209,.442);
  }
  // One pendant cable has come out of its channel, pulling the strip
  // light off level. Keep the low edge above the central runner.
  cord(a,[-2.89,3.582,2.634],[-.65,2.989,1.989],.673,iron,.045);
  cord(a,[-1.641,3.69,1.862],[.84,3.341,1.822],.483,wood,.027);
  a.box(.131,3.126,1.923,1.684,.161,.241,iron,0,.125,.247);
  a.box(.114,3.024,1.93,1.381,.089,.12,hotel||clinic?alarm:bulb,0,.125,.247);
  a.box(.936,3.521,1.821,.063,.431,.059,lead);
  const edge=hotel?2.159:2.37;
  for(let j=0;j<11;j++){
    const v=.35+rnd()*3.74;
    a.box(edge-rnd()*.62,.079+rnd()*.045,v,.191+rnd()*.36,.065,.134+rnd()*.19,
      j%3?cloth:lead,rnd()*.14,rnd()*2.64,rnd()*.13);
  }
  if(!ctx.floor&&(hotel||b.id==='aid'||b.id==='hs-refuge')){
    const v=hotel?2.547:2.809;
    a.box(2.586,1.538,v,.437,.606,.719,red,.327,0,.056);
    a.box(2.391,1.559,v,.036,.514,.523,white,.327);
    for(const t of both)a.box(2.364,1.553,v,.039,t>0?.31:.11,t>0?.11:.31,clinic?red:brass,.327);
    for(let i=0;i<4;i++)a.prim(UNIT.cyl6,2.4,1.302,v+.49+.114*i,.121,.379,.118,i%2?white:brass,0,0,1.51);
  }
  if(b.kind==='lab'||b.kind==='depot'){
    a.box(2.838,1.719,2.491,.046,2.232,1.708,wood);
    f.side(Print.Hold,2.808,1.719,2.491,1.61,2.14,-1,1.49);
    cord(a,[2.808,3.598,1.349],[2.701,2.213,4.242],1.39,iron,.056);
    a.box(2.72,2.844,2.39,.14,.141,1.923,lead,.132);
  }
}

export function tableaux(ctx:Inside){
  const {b,floor,variant}=ctx;
  if(!floor)lastTrain(ctx);
  if(!floor||variant===3||variant===6)abandonment(ctx);
  if(!floor&&b.id==='cinema')matinee(ctx);
  else if(!floor&&['vault','fm-trust','hs-archive','dispatch','fm-exchange','hs-hotel','hs-law'].includes(b.id))dispatch(ctx);
  else if(b.kind==='clinic'||floor&&variant===4)triage(ctx);
  else if(b.kind==='home'||floor&&variant===1)tenement(ctx);
  else if(b.kind==='shop')shattered(ctx);
  else if(b.kind==='depot'||b.kind==='lab'||b.kind==='relay')blade(ctx);
}
