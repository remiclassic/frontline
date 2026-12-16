import { Color } from 'three/webgpu';
import { hash2 } from '../core/math';
import { quad, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { SceneryBatch } from '../render/SceneryBatch';
import { UNIT, type GeoAcc } from './Geo';
import type { Frame } from './CampDetails';
import type { MapDef } from './MapDef';

type Plot=Pick<Frame,'y0'|'w'> & {yaw:number};
const sides=[-1,1], turn=Math.PI*2;
const oak=0x774025, dark=0x482a24, gold=0xecad4e, cream=0xffdeb2, slate=0x263847;
const glass=new Color(1.82,.76,.24), lamp=new Color(1.63,.61,.145);

/** Outside elevation. Local u runs to the right when looking at the wall.
 * Depth is positive towards the street. All parts stay in the owning batch. */
function facade(a:GeoAcc,f:Plot,angle:number,offset:number) {
  const c=Math.cos(angle), s=Math.sin(angle), yaw=f.yaw+angle;
  const p=(u:number,v:number,t:number):V3=>{
    const [x,z]=f.w(u*c+(offset+t)*s,(offset+t)*c-u*s);
    return [x,v+f.y0,z];
  };
  const box=(u:number,v:number,t:number,w:number,h:number,d:number,color:number|Color,rx=0,rz=0)=>
    a.box(...p(u,v,t),w,h,d,color,rx,yaw,rz);
  const panel=(u:number,v:number,t:number,w:number,h:number,color:number)=>{
    const x=w/2,y=h/2;
    quad(a,p(u-x,v-y,t),p(u+x,v-y,t),p(u+x,v+y,t),p(u-x,v+y,t),color);
  };
  return {p,box,panel,yaw};
}
type Facade=ReturnType<typeof facade>;

/** The opening behind the sill is a real destructible pane. Everything in
 * the trough sits below it, even on the lowest storey. */
function flowerBox(a:GeoAcc,face:Facade,y:number,salt:number) {
  const {box,p}=face;
  box(0,y-.18,.28,2.36,.26,.43,oak);
  box(0,y-.055,.28,2.48,.083,.51,dark);
  for(const side of sides)box(side*.89,y-.206,.28,.091,.25,.48,slate);
  const flowers=salt<.38?[0xffac28,0xffeee3]:salt<.72?[0xd83e47,0xf48983]:[0xbd6be8,0xffcbd5];
  const start=a.vertexCount;
  for(let j=0;j<11;j++) {
    const x=(j-5)*.205, drop=.073+.289*hash2(j,3,27);
    const l=p(x-.21,y-.04,.41),r=p(x+.21,y-.04,.41);
    const tip=p(x+.015,y+.108,.53), end=p(x+.074,y-drop,.66);
    const color=j%2?0x619135:0x3a6c35;
    tri(a,l,end,tip,color);tri(a,tip,end,r,color,.81);
    tri(a,r,l,tip,0x88a644);
    // A folded four-petal rosette drapes over the lip.
    const cy=y+.08-drop*.69, center=p(x,cy,.671);
    for(let i=0;i<4;i++){
      const t=i*turn/4+j*1.28;
      const petal=(u:number,v:number,d:number)=>p(x+u*Math.cos(t)-v*Math.sin(t),cy+u*Math.sin(t)+v*Math.cos(t),d);
      quad(a,center,petal(.089,-.061,.643),petal(.119,0,.685),petal(.081,.065,.66),flowers[j%2]);
    }
  }
  if(a instanceof SceneryBatch)a.markCladding(start);
}

/** Set the cheek into the frontmost roof course, between the eave and
 * the nearest possible flue, well clear of the detachable back bay. */
function dormer(a:GeoAcc,face:Facade,x:number,base:number,roof:number,snow:boolean) {
  const {p,box,yaw}=face;
  box(x,base+.36,-1.226,1.16,.98,2.11,oak);
  a.prim(UNIT.prism,...p(x,base+1.121,-1.166),1.51,.59,2.46,snow?0xe6f0f6:roof,0,yaw);
  box(x,base+.807,-.014,1.52,.129,.173,dark);
  box(x,base+.427,-.15,.833,.654,.071,glass);
  box(x,base+.39,-.089,.075,.796,.102,dark);
  box(x,base+.49,-.084,.977,.078,.101,dark);
  box(x,base+.039,-.106,1.31,.128,.341,snow?0xcddfea:dark);
  for(const side of sides)box(x+side*.37,base+1.115,.106,1.017,.121,.111,
    dark,0,-side*.654);
  // A lighter cut edge below each rake and a pair of visible end-grain plugs.
  const start=a.vertexCount;
  for(const side of sides){
    const l=side<0?-.767:0,r=side<0?0:.767;
    const edge=(u:number,t:number)=>p(x+u,base+1.414-Math.abs(u)*.781+t,.165);
    quad(a,edge(l,-.031),edge(r,-.031),edge(r,.031),edge(l,.031),snow?0xd5e6ff:0xcf995b);
    face.panel(x+side*.638,base+.868,.082,.096,.093,gold);
  }
  if(a instanceof SceneryBatch)a.markCladding(start);
}

/** Pierced boards on mountain chalets, open crossed slats on the coast.
 * All cutouts are in the removable detail band above the real glass. */
function balcony(a:GeoAcc,face:Facade,paint:number,coast:boolean) {
  const first=a.vertexCount;
  for(let j=0;j<6;j++){
    const x=(j-2.5)*.571, panel=(u:number,y:number)=>face.p(x+u,2.841+y,.959);
    for(const s of sides) {
      if(coast) {
        const l=s>0?0:.417, r=.417-l;
        quad(a,panel(-.212,l),panel(.212,r),panel(.212,r+.068),panel(-.212,l+.068),gold);
      } else {
        const l=s>0?.073:-.19, r=s>0?.19:-.073;
        quad(a,panel(l,0),panel(r,0),panel(r,.442),panel(l,.442),paint);
        if(s>0)tri(a,panel(-.076,.443),panel(0,.235),panel(.076,.443),paint);
        else tri(a,panel(-.078,0),panel(.078,0),panel(0,.116),paint);
      }
    }
  }
  if(a instanceof SceneryBatch)a.markCladding(first);
}

/** Different local trades share the same timber bays. Bracketed balconies
 * on tall homes, a winter wood rack or a striped sun hood on lower ones. */
export function cottage(a:GeoAcc,f:Plot,map:MapDef,w:number,d:number,h:number,rise:number,roof:number,snow:boolean,seed:number) {
  const coast=!!map.terrain.coast, autumn=map.season==='Autumn';
  const cloth=coast?0x216567:snow?0x385487:autumn?0xb74a22:hash2(seed,3,45)<.46?0x932831:0x336653;
  for(const side of sides) {
    const face=facade(a,f,side*Math.PI/2,w/2);
    const {box,p,yaw}=face, salt=hash2(seed,side,819);
    const upper=h>4.03;
    // Carved rafter tails and a chamfered corbel on each corner.
    for(const end of sides) {
      const x=end*(d/2-.251);
      box(x,h-.183,.221,.229,.244,.79,oak);
      box(x,h-.4,.248,.165,.692,.141,dark,.72);
      box(x,h-.184,.626,.121,.125,.034,gold);
    }
    if(upper) {
      box(0,2.764,.467,3.62,.196,1.04,oak);
      box(0,3.323,.943,3.72,.116,.166,snow?0xf5f6fc:dark);
      for(let j=-3;j<=3;j++)box(j*.571,3.062,.935,.102,.527,.113,j%3?oak:dark);
      for(const s of sides) {
        box(s*1.695,3.323,.498,.126,.116,1.034,dark);
        box(s*1.567,2.414,.453,.137,.945,.144,oak,.942);
      }
      if(snow||coast||autumn||salt>.58)balcony(a,face,cloth,coast);
    }
    if(!snow && !coast) flowerBox(a,face,.858,salt);
    if(!upper && (coast||snow||salt>.45)) {
      for(let j=-2;j<=2;j++) {
        const color=snow?0xe2edf3:j%2?cream:cloth;
        box(j*.534,2.364,.48,.534,.093,1.13,color,.237);
        box(j*.534,2.178,1.018,.536,.125,.096,snow?dark:color);
      }
      for(const s of sides)box(s*1.241,2.036,.469,.11,.129,.992,oak,-.399);
    }
    const u=side*(d/2-.597);
    if(snow) {
      box(u,.187,.377,1.017,.184,.755,dark);
      for(const s of sides)box(u+s*.428,.413,.48,.103,1.07,.14,oak);
      for(let i=0;i<6;i++){
        const j=i<3?i-1:i<5?i-3.5:0, y=i<3?.393:i<5?.614:.829;
        a.prim(UNIT.cyl6,...p(u+j*.265,y,.42),.27,.72,.27,dark,Math.PI/2,yaw);
        const end=(k:number)=>p(u+j*.265+Math.cos(k*turn/6)*.107,y+Math.sin(k*turn/6)*.107,.787);
        for(let k=0;k<6;k++)tri(a,p(u+j*.265,y,.787),end(k),end(k+1),i%2?0xc2854d:0xd3a169);
      }
      box(u,.939,.411,1.105,.109,.811,oak);
      a.prim(UNIT.ico,...p(u,1.021,.435),1.467,.282,1.042,0xeaf5fc,0,yaw);
    }
    // A visible pool of warm light at the end of the eave, outboard
    // of the shutter and off the head of the front door.
    if(side<0 || salt>.47) {
      const y=upper?3.422:h-.173, v=y-(upper?.689:.368);
      box(u,y,.428,.127,.119,1.019,dark);
      box(u,y-.173,.331,.124,.128,.704,oak,-.465);
      if(upper)box(u,y-.198,.821,.052,.397,.052,slate);
      box(u,v,.821,.26,.326,.26,lamp);
      for(const s of sides) {
        box(u,v+s*.183,.821,.337,.059,.337,dark);
        for(const t of sides)box(u+s*.131,v,.821+t*.131,.039,.327,.039,dark);
      }
      a.prim(UNIT.cone4,...p(u,v+.271,.821),.578,.156,.578,cloth,0,yaw+Math.PI/4);
      if(coast && upper) {
        // A pair of signal floats hung from the timber gallery.
        for(const s of sides){
          box(s*1.5,2.56,.963,.045,.314,.044,oak);
          a.prim(UNIT.ico,...p(s*1.5,2.372,.963),.252,.376,.246,s<0?0xc74725:cloth);
          box(s*1.5,2.355,.963,.209,.064,.198,cream);
        }
      }
    }
    if(rise>=2.06 && d>=5.6 && !coast && salt>.29)
      dormer(a,face,side*(d/2-.388),h+rise*.57/(w/2+.4)+.094,roof,snow);
  }
}

const millTowns=['iron','reactor','blackhammer','titans-reach'];
export function millTown(map:MapDef) {
  return millTowns.includes(map.id);
}

/** Street tramway between the two service junctions of Iron District.
 * Replace each sharp turn in its east-west avenue with a short parabola.
 * A tie and both rails follow the ground independently, without colliders. */
export function foundryRails(road:number[][],height:(x:number,z:number)=>number,batch:(x:number,z:number)=>GeoAcc) {
  const zAt=(x:number)=>{
    for(let i=1;i<road.length-1;i++) {
      const [u,v]=road[i], [l,b]=road[i-1],[r,t]=road[i+1];
      const left=(v-b)/(u-l),right=(t-v)/(r-u),du=x-u;
      const radius=Math.min(11,(r-u)/3,(u-l)/3);
      if(du<=-radius)return v+du*left;
      if(du<=radius)return v+du*left+(right-left)*(du+radius)**2/(4*radius);
    }
    return road.at(-1)![1];
  };
  const from=road[2][0], end=road[road.length-3][0];
  for(let x=from;x<end;x++) {
    const a=batch(x+.5,zAt(x+.5));
    const point=(dx:number,w:number,dy:number):V3=>{
      const u=x+dx, v=zAt(u)+w;
      return [u,height(u,v)+dy,v];
    };
    const strip=(l:number,r:number,b:number,t:number,y:number,col:number)=>
      quad(a,point(l,b,y),point(l,t,y),point(r,t,y),point(r,b,y),col);
    strip(.371,.629,-1.356,1.356,.023,x%3?0x664738:0x735440);
    for(const side of sides){
      const z=side*.921;
      strip(0,1,z-.144,z+.144,.037,0x393038);
      strip(.338,.662,z-.216,z+.216,.044,0x593c2a);
      strip(0,x%9===0?.982:1,z-.073,z+.073,.061,0xb8aca0);
    }
  }
}

/** A service bay on an uninterrupted stretch of factory wall. Roofless
 * foundries use the length and height left standing on each elevation. */
export function foundryWall(a:GeoAcc,f:Plot,angle:number,offset:number,x:number,width:number,height:number,broken=false) {
  if(width<2.55||height<1.39)return;
  const {box,p,panel,yaw}=facade(a,f,angle,offset);
  const span=width-.35, iron=0x35404a, copper=0xb96c43;
  const [wx,,wz]=p(x,0,0), salt=hash2(Math.round(wx),Math.round(wz),94);
  const vent=broken||height<5.91, pipe=broken?Math.min(3.78,height-.39):height-.706;
  // Rolled pipe, collars and upturned return. All runs stop on a single
  // wall rather than spanning the door, central pane or breach.
  const upright=x+(salt>.49?1:-1)*(span*.5-.451);
  if(span>3.32) {
    a.prim(UNIT.cyl6,...p(x,pipe,.249),.365,span,.365,iron,0,yaw,Math.PI/2);
    a.prim(UNIT.cyl6,...p(upright,(pipe+.154)/2,.284),.353,pipe-.061,.353,0x4c5051,0,yaw);
    for(const s of sides) {
      a.prim(UNIT.cyl6,...p(x+s*(span*.5-.41),pipe,.249),.468,.195,.468,copper,0,yaw,Math.PI/2);
      box(x+s*(span*.5-.41),pipe-.291,.083,.202,.791,.259,iron);
    }
    box(upright,pipe-.52,.284,.46,.137,.425,copper);
  }
  if(!vent)return;
  if(broken && height>4.85) {
    // The exposed upper storey keeps its rim beam and incomplete framing.
    // The girders wrap around both faces of the .35 m masonry.
    box(x,height-.189,-.165,span+.263,.318,.648,iron);
    const run=height-pipe-.15;
    for(const sign of sides) {
      const u=x+sign*(span/2-.279);
      box(u,pipe+run/2,-.159,.258,run+.174,.679,iron);
      box(u,height-.504,.216,.412,.145,.169,copper);
      if(run>1.76 && span>3.94)
        box(u-sign*.683,height-.85,-.163,.217,1.949,.602,iron,0,-sign*.814);
    }
    if(run>2.21){
      const n=Math.max(1,Math.floor((span-.479)/2.31));
      const step=(span-1.134)/n, v=pipe+run*.517;
      for(let i=0;i<n;i++){
        const u=x+(i-(n-1)*.5)*step;
        box(u,v,-.151,step-.235,1.517,.431,slate);
        panel(u,v,.094,step-.443,1.256,salt>.58 && i%2?0xd8914c:0x565861);
        panel(u,v,.125,.104,1.357,iron);
        panel(u,v+.195,.141,step-.298,.101,iron);
      }
    }
  }
  const start=a.vertexCount;
  const n=Math.max(1,Math.floor((span-.91)/2.89));
  const step=(span-1.81)/n, top=pipe-.355;
  for(let i=0;i<n && step>.71 && top>1.15;i++){
    const u=x+(i-(n-1)/2)*step, w=step*.84, h=Math.min(2.3,top-.5), v=top-h/2;
    panel(u,v,.073,w,h,iron);
    panel(u,v,.092,w-.18,h-.213,0x1e2832);
    if(broken && i%2===0) {
      // Braced sheet-iron shutters with an enamel stripe.
      panel(u,v,.116,w-.29,h-.288,salt>.5?0x784137:0x3b5963);
      panel(u,v+h*.207,.141,w-.14,h*.088,copper);
      for(const s of sides) {
        const l=u-s*(w*.5-.1), r=u+s*(w*.5-.1), low=v-h*.5+.082, high=v+h*.5-.08;
        const b=s>0?low:high,t=s>0?high:low;
        quad(a,p(Math.min(l,r),b-.072,.162),p(Math.max(l,r),t-.072,.162),p(Math.max(l,r),t+.072,.162),p(Math.min(l,r),b+.072,.162),iron);
      }
    } else {
      panel(u,v,.112,w-.264,h-.31,salt>.56?0xe88841:0x465764);
      for(let j=1;j<4;j++)panel(u,top-h*j/4,.134,w-.131,.074,iron);
      panel(u,v,.14,.095,h,iron);
    }
    panel(u,top-.068,.154,w+.132,.138,0x6e757b);
    panel(u,top-h+.045,.15,w+.126,.141,0x574844);
  }
  if(a instanceof SceneryBatch)a.markCladding(start);
}

/** Banded exhaust flues for the intact factory roofs. */
function vents(a:GeoAcc,f:Plot,w:number,d:number,h:number,seed:number) {
  const salt=hash2(seed,9,401);
  if(salt<.29 || w<7 || d<6)return;
  const {p,box}=facade(a,f,0,d/2-1.24);
  const x=1.681-w/2, n=salt>.778?2:1;
  box(x,h+.514,0,n*1.36,1.054,1.277,0x5f4a40);
  for(let i=0;i<n;i++) {
    const u=x+(i-(n-1)*.5)*1.195, top=h+2.815+salt*3.751-i*.944;
    a.prim(UNIT.cyl,...p(u,(h+top)/2,0),.901,top-h,.901,0x454852);
    for(const y of [h+1.12,top-.791,top-.134])
      a.prim(UNIT.cyl,...p(u,y,0),1.036,.214,1.036,0xb1734e);
    a.prim(UNIT.cyl,...p(u,top+.003,0),.725,.019,.725,0x1b1c23);
  }
}

/** A raised roof monitor vents the long furnace bays. The base follows
 * the roof pitch and the whole assembly sits forward of the rear break. */
function roofMonitor(a:GeoAcc,f:Plot,w:number,d:number,h:number,rise:number,seed:number) {
  if(w<8 || d<8 || h<4.4)return;
  const {box,p}=facade(a,f,0,0);
  const length=d*.56, centre=-d*.122, top=h+rise+.726;
  const base=h+rise*(1-1.03/(w*.5+.4))-.046;
  box(0,(top+base)*.5,centre,2.06,top-base,length,slate);
  a.prim(UNIT.prism,...p(0,top+.235,centre),2.621,.512,length+.48,0x556274,0,f.yaw);
  box(0,top+.021,centre,2.689,.129,length+.564,0x794735);
  const first=a.vertexCount;
  const count=Math.min(9,Math.floor(length/1.154)), step=length/count;
  for(const side of sides){
    const face=facade(a,f,side*Math.PI/2,1.039);
    for(let i=0;i<count;i++) {
      const u=(i+.5)*step-length*.5-side*centre;
      const color=hash2(i,side,seed)>.41?0xffa345:0x608797;
      face.panel(u,top-.478,.024,step-.147,.637,color);
      face.panel(u,top-.469,.041,step-.059,.079,slate);
    }
    face.panel(-side*centre,top-.879,.079,length,.119,0xad6842);
  }
  if(a instanceof SceneryBatch)a.markCladding(first);
}

/** Wind catchers with a deep opening and an ochre masonry base. */
function windTower(a:GeoAcc,f:Plot & Pick<Frame,'box'>,w:number,d:number,h:number,seed:number,wall:number) {
  const salt=hash2(seed,5,134), x=(salt>.55?1:-1)*(w/2-.715), z=-d/2+.699;
  const y=h+1.122, top=h+2.761;
  f.box(x,h,z,1.274,top-h,1.274,wall,false);
  f.box(x,y-.272,z,1.434,.251,1.434,0xa35a38,false);
  f.box(x,top,z,1.654,.236,1.654,shade(wall,1.15),false);
  for(let k=0;k<4;k++) {
    const angle=k*turn/4, c=Math.cos(angle),s=Math.sin(angle);
    const {panel,box}=facade(a,f,angle,z*c+x*s+.64);
    const u=x*c-z*s;
    panel(u,y+.774,.032,.921,1.241,0x482c21);
    box(u,y+.77,.065,.134,1.299,.16,wall);
    box(u,y+1.489,.073,1.263,.151,.152,0x235556);
    for(const t of sides) {
      box(u+t*.593,y+1.765,.021,.243,.437,.282,wall);
      box(u+t*.593,y+1.961,.021,.28,.078,.336,0xad6131);
    }
    panel(u,y+.131,.166,1.147,.149,0xc17e3d);
    for(let j=0;j<3;j++)panel(u,y+.706+.197*j,.096,.971,.069,0xb5723a);
  }
  for(const side of sides) {
    const {box}=facade(a,f,side*Math.PI/2,w/2);
    box(0,h+.413,.245,d+.659,.151,.309,0xe5b97e);
    box(0,h-.345,.123,d-.177,.215,.122,0xa75b32);
    for(let i=-2;i<=2;i++)box(i*d*.2,h-.221,.259,.178,.205,.671,oak);
  }
}

/** The large civic blocks use pilasters and a copper parapet. Keep the
 * centre of the facade available for the existing ceremonial porticos. */
function civic(a:GeoAcc,f:Plot,w:number,d:number,h:number,paint:number,stone:number) {
  for(let k=0;k<4;k++){
    const len=k%2?d:w, offset=(k%2?w:d)/2;
    const {box,panel}=facade(a,f,k*turn/4,offset);
    box(0,h-.363,.197,len+.854,.299,.684,paint);
    box(0,h-.527,.432,len+.941,.113,.191,gold);
    for(const s of sides){
      const x=s*(len/2-.486);
      box(x,h/2,.176,.549,h-.26,.415,stone);
      box(x,.514,.241,.894,.794,.561,stone);
      box(x,h-.869,.297,.823,.367,.687,stone);
      panel(x,h/2,.421,.153,h-2.561,paint);
    }
    if(len>11.5)for(let i=-3;i<=3;i++)box(i*len*.125,h-.113,.324,.231,.17,.352,stone);
  }
}

/** A raised end wall gives the canal houses a second roofline. Only the
 * street parapet changes, leaving the broad flat roof behind it exposed. */
function canalGable(a:GeoAcc,f:Plot,d:number,h:number,stone:number,paint:number,gothic:boolean) {
  const {p,box,panel,yaw}=facade(a,f,Math.PI,d/2);
  if(gothic){
    a.prim(UNIT.prism,...p(0,h+1.478,-.735),5.027,3.398,2.172,stone,0,yaw);
    for(const s of sides) {
      box(s*1.279,h+1.544,.387,4.449,.23,.552,slate,0,-s*.933);
      box(s*2.436,h+.358,.213,.434,1.427,.603,paint);
      a.prim(UNIT.cone4,...p(s*2.436,h+1.734,.213),.871,1.574,.871,slate,0,yaw+.785);
    }
  } else {
    for(let i=0;i<4;i++){
      const width=5.426-i*1.218, y=h+.143+i*.677;
      box(0,y,-.293,width,.764,1.204,stone);
      box(0,y+.319,-.316,width+.242,.168,1.439,paint);
    }
  }
  // A deep dormer with a pointed pair of windows and a common sill.
  box(0,h+1.069,.407,1.718,1.611,.317,paint);
  box(0,h+.384,.535,1.953,.19,.53,stone);
  for(const s of sides){
    const x=s*.392;
    panel(x,h+1.011,.608,.52,.953,gothic?0xffae5d:0x273b52);
    tri(a,p(x-.26,h+1.486,.608),p(x+.26,h+1.486,.608),p(x,h+1.772,.608),gothic?0xf89b51:0x273b52);
    panel(x,h+1.227,.634,.528,.087,paint);
  }
}

export function districtCraft(a:GeoAcc,f:Plot & Pick<Frame,'box'>,map:MapDef,w:number,d:number,h:number,rise:number,
  wall:number,door:number,windows:boolean,metal:boolean,seed:number) {
  if(metal||millTown(map)) {
    if(metal)roofMonitor(a,f,w,d,h,rise,seed);
    for(const s of sides){
      // Vertical wall ends hold pipes even on an elevation with real glass.
      if(windows) {
        for(const e of sides)foundryWall(a,f,s*Math.PI/2,w/2,e*(d/4+.461),d/2-.954,h);
      } else foundryWall(a,f,s*Math.PI/2,w/2,0,d,h);
      if(!metal)foundryWall(a,f,Math.PI,d/2,s*(w+door)/4,(w-door)/2,h);
    }
    if(!metal && rise<=.8)vents(a,f,w,d,h,seed);
  } else if(map.weather.precip==='dust' && rise<=.8 && w>4.8 && d>=4.5) {
    if(hash2(seed,8,504)>.33)windTower(a,f,w,d,h,seed,wall);
  } else if(h>6.5 && rise<=.8 && w>=9.5 && d>=9.5) {
    const paint=map.id==='mourning'?0x4f2b38:map.id==='ashwick'?0x2b4a73:0x1a5856;
    civic(a,f,w,d,h,paint,shade(wall,1.194));
    if((map.id==='ashwick'||map.id==='mourning') && hash2(seed,39,912)>.39)
      canalGable(a,f,d,h,wall,paint,map.id==='mourning');
  }
}

/** The belfry belongs to the permanent village square. Its lantern or
 * regional dome is supplied separately by the skyline batch. */
export function bellCraft(a:GeoAcc,f:Plot & Pick<Frame,'box'|'cyl'>,map:MapDef) {
  const snow=map.weather.precip==='snow', desert=map.weather.precip==='dust', port=!!map.terrain.coast;
  const paint=desert?0x2b6665:snow?0x345073:port?0x24686b:0x913725;
  const stone=desert?0xd49b60:snow?0xb9c7df:0xb99062;
  // Four projecting corbels support a narrow watch gallery. Golden
  // quarter marks and a dial on each street side are visible in silhouette.
  for(let k=0;k<4;k++){
    const {p,box,panel}=facade(a,f,k*turn/4,1.8);
    box(0,7.644,.33,4.876,.239,.77,dark);
    box(0,7.776,.64,4.967,.112,.172,stone);
    box(0,8.502,.623,4.967,.114,.187,snow?0xe0f0fa:gold);
    for(let i=-3;i<=3;i++)box(i*.614,8.109,.63,.078,.696,.087,dark);
    for(const s of sides) {
      box(s*1.484,7.096,.317,.232,1.152,.236,oak,.634);
      box(s*1.606,9.366,.121,.196,2.103,.287,paint);
      box(s*1.591,10.287,.221,.295,.156,.413,gold);
      box(s*1.35,5.72,.043,.164,3.827,.182,stone);
      box(s*1.169,1.842,.119,.16,2.929,.206,stone);
    }
    box(0,10.798,.313,4.987,.16,.796,paint);
    box(0,10.665,.679,5.067,.116,.139,snow?0xf6f8ff:gold);
    if(map.id==='valley'){
      // Hooded belfry above the open watch gallery. Mount the uprights
      // outside the white tower shaft so the return is legible in profile.
      box(0,9.434,.24,2.824,1.764,.466,0x382730);
      for(const t of [-1,0,1]) {
        const u=t*.863;
        box(u,9.342,.481,.683,1.36,.048,glass);
        box(u,9.282,.536,.062,1.286,.074,oak);
        for(const s of sides)box(u+s*.197,10.072,.514,.547,.119,.153,stone,0,-s*.64);
      }
      for(const s of sides){
        box(s*1.66,9.578,.379,.277,2.044,.299,oak);
        for(const h of [8.816,10.306])box(s*1.66,h,.432,.365,.154,.352,gold);
        box(s*1.629,7.253,.488,.276,.619,.455,stone);
        for(let j=0;j<5;j++)box(s*1.63,4.226+j*.665,.123,j%2?.383:.511,.628,.311,j%2?0xc49875:0xddb790);
      }
      box(0,3.804,.263,4.04,.113,.55,gold);
    }
    if(k%2===0) {
      // Paired arched belfry windows, visible from both side lanes.
      for(const s of sides){
        box(s*.641,9.499,.078,.58,1.269,.084,glass);
        panel(s*.641,9.48,.136,.086,1.39,dark);
        panel(s*.641,9.7,.142,.69,.081,dark);
      }
      continue;
    }
    const y=5.816;
    box(0,y,.227,2.36,2.36,.193,paint,0,Math.PI/4);
    const circle=(angle:number,r:number,d:number)=>p(Math.cos(angle)*r,y+Math.sin(angle)*r,d);
    for(let i=0;i<24;i++) {
      const t=i*turn/24,r=t+turn/24;
      quad(a,circle(t,1.115,.387),circle(t,1.308,.33),circle(r,1.308,.33),circle(r,1.115,.387),i%2?gold:0xca8541);
      tri(a,p(0,y,.382),circle(t,1.12,.382),circle(r,1.12,.382),desert?0x285660:snow?0xf4f8f8:0xffd487);
      if(i%2)continue;
      const inner=i%6?.857:.716;
      quad(a,circle(t-.046,inner,.41),circle(t-.041,1.042,.41),circle(t+.041,1.042,.41),circle(t+.046,inner,.41),desert?cream:dark);
    }
    if(desert) {
      for(let j=0;j<8;j++)tri(a,circle(j*.785-.24,.26,.43),circle(j*.785,.76,.43),circle(j*.785+.24,.26,.43),gold);
    } else {
      box(-.227,y+.167,.439,.796,.119,.063,slate,0,-.66);
      box(.319,y+.227,.439,.974,.097,.056,slate,0,.633);
    }
    box(0,y,.46,.253,.253,.121,gold,0,Math.PI/4);
    // Keep the old painted window as a hooded opening below the clock.
    box(0,1.74,.029,.911,2.111,.133,dark);
    box(0,1.784,.101,.538,1.728,.066,glass);
    box(0,1.745,.168,.092,1.711,.082,dark);
    box(0,.823,.123,1.198,.217,.401,stone);
    box(0,2.818,.191,1.281,.169,.462,paint);
  }
  for(const s of sides)for(const t of sides){
    f.box(s*2.403,7.755,t*2.403,.204,.924,.204,paint,false);
    f.cyl(s*2.403,8.636,t*2.403,.157,.156,gold,false);
  }
}
