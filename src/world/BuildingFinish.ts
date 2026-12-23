import { Color } from 'three/webgpu';
import { hash2 } from '../core/math';
import { mix, shade, quad, tri, type V3 } from '../render/creatures/Sculpt';
import { SceneryBatch } from '../render/SceneryBatch';
import type { Frame } from './CampDetails';
import { UNIT, type GeoAcc } from './Geo';
import type { MapDef } from './MapDef';
import { cottage, districtCraft } from './TownCraft';
import { cottageInterior } from './CottageInterior';

type Finish = {
  w:number; d:number; h:number; rh:number; wall:number; roof:number; dw:number; doorH:number;
  home:boolean; metal:boolean; wood:boolean; overhang:number; shop:number; windows:boolean; tailored:boolean;
};
type Point = (u:number,h:number,v:number)=>V3;
const sides=[-1,1], dark=0x422b21, oak=0x75462b, honey=0xbf8853, iron=0x3b4044;
const ember=new Color(1.88,.73,.22), evening=new Color(1.72,.59,.17);
const points=(f:Frame):Point=>(x:number,h:number,z:number)=>{
  const [u,v]=f.w(x,z);
  return [u,f.y0+h,v];
};

const frozen=(map:MapDef)=>map.weather.precip==='snow'||map.season==='Winter';
const thatched=(map:MapDef)=>map.vegetation.treeA==='jungle'||(map.vegetation.treeA==='palm'&&map.weather.precip!=='dust');

/** Keep the fixed prism, rear bay and distant roof in the same palette. */
export function roofColor(map:MapDef,roof:number,metal:boolean,variation:number) {
  if(frozen(map))return 0xd2dfeb;
  if(metal)return mix(roof,0x7c908f,.47);
  const regional=map.vegetation.treeB==='olive'?0xb75433:thatched(map)?0xa67741:
    map.id==='bellgarden'?0x284f59:map.id==='mourning'||map.id==='ravenspike'?0x3d3743:
    map.terrain.coast?0x315969:map.season==='Autumn'?0x67373a:0x374d6a;
  return mix(roof,regional,variation>.41?.79:.49);
}

/** Bounded courses across a gable. The old prism serves as the dark backing.
 * End exactly at the last standing truss, before the destructible rear bay. */
export function tileRoof(a:GeoAcc,p:Point,run:number,h:number,rise:number,front:number,back:number,
  color:number,seed:number,finish:'reed'|'tile'|'snow'|'zinc'='tile') {
  const first=a.vertexCount, reed=finish==='reed', zinc=finish==='zinc', snow=finish==='snow';
  const rows=zinc?1:Math.min(8,Math.ceil(Math.hypot(run,rise)/.65));
  const count=Math.min(11,Math.ceil((back-front)/(zinc?.85:reed?.57:1.04)));
  for(const side of sides) for(let j=0;j<rows;j++) {
    const at=(r:number,z:number,lift:number)=>p(side*run*r,h+rise*(1-r)+lift,z);
    const top=j/rows, bottom=(j+1)/rows, odd=reed?0:j%2;
    for(let i=0;i<count+odd;i++) {
      const t=hash2(i+seed,j,side*31), start=front+(back-front)*Math.max(0,i-odd*.5)/count;
      const end=front+(back-front)*Math.min(count,i+1-odd*.5)/count;
      const seam=reed?.004:snow?.002:.011, l=side>0?start+seam:end-seam, r=side>0?end-seam:start+seam;
      const lift=(reed?.103:snow?.139:zinc?.046:.079)+t*.038;
      const hue=snow?mix(0xacbfd1,0xf6f5ec,.44+t*.55):shade(color,.824+.297*t);
      quad(a,at(top,l,.034),at(top,r,.034),at(bottom,r,lift),at(bottom,l,lift),hue);
      if(snow && (i===0 || i===count+odd-1)) {
        const z=i===0?start+seam:end-seam;
        const upper=at(top,z,.034),lower=at(bottom,z,lift);
        if((i===0)===(side>0)) quad(a,upper,lower,at(bottom,z,0),at(top,z,0),0xacc6d9);
        else quad(a,lower,upper,at(top,z,0),at(bottom,z,0),0xacc6d9);
      }
      if(j===rows-1) quad(a,at(bottom,l,lift),at(bottom,r,lift),at(bottom,r,0),at(bottom,l,0),
        snow?0x91aec5:shade(hue,.64));
      if(reed && j===rows-1) tri(a,at(1,l,lift),at(1,r,lift),at(1,(r+l)*.5,-t*.24),hue);
    }
  }
  if(a instanceof SceneryBatch) a.markCladding(first);
}

/** A street-facing loft. The pitched transom sits over villageHouse's
 * square light. The painted shutters open against the upper truss. */
export function carvedGable(f:Frame,a:GeoAcc,w:number,d:number,h:number,rise:number,paint:number,trim:number) {
  const face=-d/2-.483, eave=w/2+.4, peak=h+rise, p=points(f);
  const post=(x:number,y:number,t:number,width:number,height:number,depth:number,color:number)=>
    f.box(x,y,face-t,width,height,depth,color,false);
  const q=(x:number,y:number,t:number)=>p(x,y,face-t);
  const crown=Math.min(.57,rise-.95);
  const top=h+1.053;
  tri(a,q(-.499,top-.053,.247),q(0,top+crown,.247),q(.499,top-.053,.247),dark);
  tri(a,q(-.363,top,.264),q(0,top+crown*.818,.264),q(.363,top,.264),0xffb958);
  post(0,top-.018,.305,.076,crown,.084,oak);
  post(0,top-.054,.281,1.091,.083,.156,dark);
  post(0,h+.145,.199,1.813,.127,.414,oak);
  for(const s of sides) {
    f.beam(0,top+crown+.012,s*.586,top-.111,face-.33,.121,dark);
    post(s*.687,h+.261,.219,.314,.742,.112,paint);
    for(const v of [.354,.822])post(s*.687,h+v,.286,.321,.076,.062,oak);
    // A returned edge strip and a pegged bracket over the corner post.
    f.beam(0,peak+.063,s*(eave+.193),h-.025,face-.19,.118,trim);
    f.beam(s*(eave-.483),h-.546,s*(eave+.201),h-.031,face-.048,.169,oak);
    post(s*(eave-.327),h-.244,.061,.218,.358,.282,dark);
    post(s*(eave-.327),h-.111,.227,.111,.111,.071,trim);
  }
  post(0,peak-.287,.159,.205,.693,.278,dark);
  post(0,peak+.129,.159,.307,.134,.387,trim);
  f.prism(0,peak+.255,face-.159,.395,.303,.352,paint);
}

/** Six visible faces replace the six faces of the old flush window box.
 * The normal points out of the facade on all four sides of a city block. */
export function cityWindow(f:Frame,a:GeoAcc,side:boolean,sign:number,offset:number,along:number,y:number,h:number,glass:number,trim:number) {
  const world=points(f);
  const p=(u:number,v:number,d:number)=>side
    ?world(sign*(offset+d),y+v,along-sign*u)
    :world(along+sign*u,y+v,sign*(offset+d));
  const rect=(l:number,r:number,b:number,t:number,d:number,c:number)=>
    quad(a,p(l,b,d),p(r,b,d),p(r,t,d),p(l,t,d),c);
  const [x,z]=f.w(side?offset*sign:along,side?along:offset*sign);
  const warm=hash2(Math.round(x),Math.round(z),Math.floor(y))<.156;
  rect(-.728,.728,-.072,h+.082,.021,shade(trim,.523));
  rect(-.597,.597,.061,h-.067,.047,warm?0xffbd6d:mix(glass,0x6b8c9d,.275));
  rect(-.046,.046,.018,h-.024,.079,trim);
  rect(-.628,.628,h*.61,h*.61+.076,.085,trim);
  rect(-.814,.814,-.112,.019,.156,trim);
  quad(a,p(-.814,.019,.156),p(.814,.019,.156),p(.814,.034,0),p(-.814,.034,0),shade(trim,1.14));
}

/** Horizontal joints and offset blocks live only on the fixed gate lintel.
 * The bridge, moving door, flanking winches and seal remain independent. */
export function gatewayFinish(f:Frame,a:GeoAcc,stone:number,cap:number) {
  const p=points(f);
  for(const s of sides) {
    const first=a.vertexCount, q=(u:number,y:number)=>p(s*u,y,s*1.243);
    for(let j=0;j<4;j++) for(let i=0;i<8+j%2;i++) {
      const x=-5.2+1.3*(i-.5*(j%2));
      const l=Math.max(-5.2,x)+.021, r=Math.min(5.2,x+1.3)-.021, y=4.82+.6*j;
      const tone=shade(stone,.805+.209*hash2(i,j,44));
      quad(a,q(l,y),q(r,y),q(r,y+.558),q(l,y+.558),tone);
    }
    // The existing arch faces are the reveal. A second ring of dressed
    // blocks follows their ellipse and dies into the cap above the portal.
    const voussoir=(i:number,r:number,d:number):V3=>{
      const angle=i*Math.PI/14;
      return p(s*(4.27+r)*Math.cos(angle),4.91+(1.74+r)*Math.sin(angle),s*d);
    };
    for(let i=0;i<14;i++){
      const l=i+.017, r=i+.983, reach=i%2?1.497:1.521;
      const bottom=(t:number,d:number)=>voussoir(t,.194,d);
      const top=(t:number,d:number)=>voussoir(t,.584,d);
      const tone=shade(cap,i%2?.856:.97);
      quad(a,bottom(l,reach),top(l,reach),top(r,reach),bottom(r,reach),tone);
      quad(a,bottom(l,1.242),bottom(l,reach),bottom(r,reach),bottom(r,1.242),shade(stone,.7));
      quad(a,top(l,reach),top(l,1.242),top(r,1.242),top(r,reach),tone);
      quad(a,top(l,reach),top(r,reach),voussoir(r,.629,1.428),voussoir(l,.629,1.428),stone);
    }
    if(a instanceof SceneryBatch) a.markCladding(first);
    for(let j=0;j<3;j++){
      f.box(s*(j+1)*1.51,8.346,0,1.027,.145,2.422,cap,false);
      f.box(s*(j+1)*1.51,6.923,-1.276,.42,.35,.34,shade(stone,.87),false);
    }
  }
}

/** Running bond on the permanent tower piers. Skip the centre of the
 * entrance and the full width of the rear breach, all the way to the lintel. */
export function towerFinish(f:Frame,a:GeoAcc,stone:number,cap:number) {
  const p=points(f);
  for(const s of sides) {
    const first=a.vertexCount, q=(x:number,y:number)=>p(s*x,y,s*4.027);
    for(let j=0;j<13;j++) {
      const h=.413+j*.605;
      for(let i=0;i<6+j%2;i++) {
        const x=-3.54+1.18*(i-.5*(j%2));
        const l=Math.max(-3.54,x)+.019, r=Math.min(3.54,x+1.18)-.019;
        if(h<2.65 && l<1.852 && r>-1.852)continue;
        const c=shade(stone,.861+.184*hash2(i,j,s*73));
        quad(a,q(l,h),q(r,h),q(r,h+.567),q(l,h+.567),c);
      }
    }
    // Narrow lancet hoods on all four faces. The ladder runs outside
    // these reveals and the side lights sit above the breakable glass.
    for(const side of sides)for(const end of sides){
      const local=(u:number,y:number,d:number):V3=>side>0
        ?p(s*(u+end*2.4),y,s*d)
        :p(s*d,y,-s*(u+end*2.4));
      const sill=5.512, shoulder=6.983, peak=7.404;
      if(side<0)quad(a,local(-.2,sill,4.053),local(.2,sill,4.053),
        local(.2,shoulder,4.053),local(-.2,shoulder,4.053),0x372d35);
      tri(a,local(-.195,shoulder,4.062),local(.195,shoulder,4.062),local(0,peak-.163,4.062),0x372d35);
      for(const sign of sides){
        const l=sign>0?.203:-.425, r=sign>0?.425:-.203;
        quad(a,local(l,sill,4.101),local(r,sill,4.101),local(r,shoulder,4.101),local(l,shoulder,4.101),shade(cap,.745));
        const edge=(u:number,y:number)=>local(u*sign,y,4.171);
        const crown=edge(0,peak), tip=edge(0,peak-.189);
        const outer=edge(.463,shoulder), inner=edge(.188,shoulder);
        if(sign>0)quad(a,inner,outer,crown,tip,cap);
        else quad(a,outer,inner,tip,crown,cap);
      }
      if(side<0) quad(a,local(-.48,sill-.147,4.16),local(.48,sill-.147,4.16),
        local(.48,sill,4.16),local(-.48,sill,4.16),cap);
    }
    if(a instanceof SceneryBatch) a.markCladding(first);
    for(let i=-2;i<=2;i++) {
      if(s<0 && i===-1)continue;
      f.box(i*1.96,9.994,s*3.94,1.155,.159,.987,cap,false);
    }
    for(let i=-1;i<=1;i++)f.box(s*3.94,9.994,i*1.96,.987,.159,1.155,cap,false);
  }
}

/** Bound reed laps and open vents at both ends. The climbing edge is +X. */
export function hutFinish(f:Frame,a:GeoAcc) {
  const p=points(f);
  tileRoof(a,p,3.5,4.5,2.6,-3.5,3.5,0x9f793f,427,'reed');
  f.box(0,7.066,0,.264,.173,7.72,dark,false);
  for(const s of sides) {
    f.box(0,3.45,s*2.598,5.54,.139,.231,oak,false);
    f.box(0,2.58,s*2.69,5.32,.072,.09,honey,false);
    f.box(0,4.423,s*3.49,7.15,.194,.148,dark,false);
    f.box(0,4.67,s*3.533,1.57,.88,.093,dark,false);
    for(let i=0;i<4;i++) f.box(0,4.736+i*.215,s*3.619,1.67,.126,.154,honey,false);
    for(const end of sides) {
      f.beam(0,7.115,end*3.58,4.472,s*3.527,.173,oak);
      f.beam(end*2.51,3.74,end*1.75,4.48,s*2.505,.119,dark);
      f.box(end*2.486,3.297,s*2.499,.246,.232,.227,honey,false);
    }
  }
}

/** Dressed corners and a well windlass. The low walls remain entirely dynamic. */
export function squareFinish(bell:Frame,well:Frame,a:GeoAcc,weather:MapDef['weather']['precip']) {
  const snow=weather==='snow', arid=weather==='dust';
  const stone=arid?0xcd9e65:snow?0x959aa5:0xb69d80;
  const p=points(well);
  tileRoof(a,p,1.6,2.5,.86,-1.292,1.292,arid?0xb45933:0x3d536d,122,snow?'snow':'tile');
  well.box(0,3.39,0,.158,.126,2.767,snow?0xe2edf1:dark,false);
  for(let j=0;j<12;j++){
    const yaw=j*Math.PI/6, x=1.326*Math.sin(yaw),z=1.326*Math.cos(yaw);
    well.box(x,.803,z,.646,.183,.423,shade(stone,.81+hash2(j,11,17)*.31),false,undefined,yaw);
  }
  well.cyl(0,.834,0,1.173,.054,0x26363e,false);
  a.prim(UNIT.cyl,...p(0,1.956,0),.176,2.849,.176,oak,0,0,Math.PI/2);
  a.prim(UNIT.cyl,...p(.327,1.956,0),.268,.389,.268,honey,0,0,Math.PI/2);
  well.cyl(.327,1.292,.109,.035,.683,honey,false);
  well.cyl(.327,.989,.109,.212,.338,oak,false);
  well.cyl(.327,1.253,.109,.226,.059,iron,false);
  for(const s of sides){
    well.beam(0,3.396,s*1.617,2.507,-1.34,.123,dark);
    well.beam(s*1.119,2.06,s*.68,2.481,0,.128,dark);
    bell.box(0,.208,s*1.83,3.789,.393,.281,stone,false);
    bell.box(s*1.83,.208,0,.281,.393,3.789,stone,false);
    bell.box(0,1.316,s*1.813,.764,1.734,.107,dark,false);
    bell.box(0,1.431,s*1.892,.482,1.436,.061,s>0?evening:0x453c36,false);
    bell.box(0,1.178,s*1.867,.926,.188,.327,stone,false);
    bell.box(0,2.291,s*1.945,.575,.117,.11,oak,false);
    for(const e of sides){
      for(let j=0;j<7;j++) {
        const c=shade(stone,.821+hash2(j,e,s)*.293);
        bell.box(s*1.672,.596+j*.437,e*1.68,j%2?.471:.707,.413,j%2?.707:.471,c,false);
      }
      bell.beam(e*1.66,9.549,e*1.097,10.485,s*1.879,.157,oak);
      bell.box(e*.637,8.291,s*1.894,.081,1.841,.106,oak,false);
      bell.box(s*1.894,8.291,e*.637,.106,1.841,.081,oak,false);
    }
  }
}

/** Additive, collision-free details. No gameplay random draws or per-building materials. */
export function buildingFinish(f:Frame & {yaw:number},a:GeoAcc,map:MapDef,b:Finish) {
  const {w,d,h,rh,wall,roof,dw,doorH,home,metal,wood,overhang,shop,windows,tailored}=b;
  if(w<4 || d<3.6 || h<2.5) return;
  const hw=w/2, hd=d/2, z=-hd, p=points(f), [x0,z0]=f.w(0,0);
  const seed=Math.round(x0*31+z0*13), salt=hash2(seed,17,143);
  const snow=frozen(map), arid=map.weather.precip==='dust', tropical=thatched(map);
  const box=(x:number,y:number,v:number,w:number,h:number,d:number,c:number|Color)=>f.box(x,y,v,w,h,d,c,false);
  const cloth=arid?(salt>.5?0x236064:0xb05332):snow?0x3a5263:salt>.63?0x80372b:0x345755;
  if(dw<=2.2 && h>doorH+.37 && !metal && (home||w>=5&&d>=4.5)){
    // Wide civic buildings have a ceiling under the upper storeys.
    const clearHeight=!windows&&h>4.4?3.08:h;
    cottageInterior(a,f,w,d,clearHeight,dw,doorH,overhang,map.id==='alpine'?0x9f3831:map.id==='ashwick'?0x254d74:cloth,Math.abs(seed),map.id);
  } else if((metal||dw>2.2)&&w>dw+1.85&&!(map.id==='capital'&&doorH===5)){
    // Service entrances get ribbed kick plates, a load-line band and
    // enamel wall lights. Keep the full swing of the original doors.
    const end=hw-.35, start=dw*.5+.17, width=end-start;
    const enamel=map.id==='ashwick'||map.id==='mourning'?0x335675:metal?0x7b3830:cloth;
    for(const s of sides) {
      const u=s*(start+end)*.5;
      box(u,.079,z+.373,width,.86,.055,0x4f4948);
      box(u,.936,z+.389,width,.096,.087,enamel);
      box(u,1.039,z+.396,width,.031,.069,honey);
      const n=Math.ceil(width/.832);
      for(let j=0;j<n;j++)box(s*(start+width*(j+.5)/n),.146,z+.418,width/n-.03,.723,.049,metal?0x747878:0x986548);
      const h1=Math.min(h-.65,2.327);
      box(u,h1-.08,z+.4,.415,.603,.122,iron);
      box(u,h1,z+.48,.284,.433,.127,evening);
      box(u,h1+.424,z+.48,.464,.088,.24,iron);
      for(const d of sides)box(s*(end-.05),.071,d*(hd-.479),.176,Math.min(h,3)-.069,.232,iron);
      box(s*(end-.056),.123,-overhang/2,.14,.66,d-.719-overhang,0x565457);
      box(s*(end-.056),.802,-overhang/2,.138,.065,d-.719-overhang,honey);
    }
    box(0,doorH+.096,z+.429,dw+.395,.147,.153,iron);
  }
  if(rh>.8) {
    tileRoof(a,p,hw+.4,h,rh,z-.395,hd+.389-overhang,roof,seed,snow?'snow':metal?'zinc':tropical?'reed':'tile');
    if(snow) box(0,h+rh+.063,-overhang*.5,.37,.148,d+.98-overhang,0xe6f3fb);
    for(const s of sides) {
      f.beam(0,h+rh+.119,s*(hw+.43),h+.119,z-.56,.114,snow?0xe2e7ed:metal?iron:honey);
      if(snow || tropical) {
        const tone=snow?0xd7e8ec:0xc49754;
        for(let j=0;j<7;j++) {
          const v=z+.095+(d-overhang)*j/7, height=.116+hash2(j,s,seed)*.38;
          const apex=p(s*(hw+.394),h-height,v+.08), l=p(s*(hw+.394),h+.049,v),r=p(s*(hw+.394),h+.049,v+.18);
          tri(a,l,r,apex,tone); tri(a,r,l,apex,tone,.81);
        }
      }
    }
  }
  if(tailored && !wood) return;
  if(home && rh>.8){
    cottage(a,f,map,w,d,h,rh,roof,snow,seed);
    if(rh>2 && !tropical && !metal){
      const paint=snow?0x355271:map.season==='Autumn'?0x8b3520:map.terrain.coast?0x286465:cloth;
      carvedGable(f,a,w,d,h,rh,paint,snow?0xd2e7f5:honey);
    }
  }
  if(!tailored)districtCraft(a,f,map,w,d,h,rh,wall,dw,windows,metal,seed);
  if(metal) {
    // A lit clerestory between bolted end posts, with paired rain hoods
    // on the freight entrance. Keep the machinery portal fully open.
    const width=(w-dw)/2;
    if(width<1.74) return;
    const stripe=salt<.5?0x96513d:0x266064;
    for(const s of sides) {
      const x=s*(dw*.5+width*.5);
      box(x,.47,z-.08,width-.26,.66,.14,stripe);
      box(x,h-.47,z-.093,width,.271,.181,iron);
      box(s*(hw-.18),.41,z-.079,.27,h-.41,.32,iron);
      box(s*(dw*.5+.28),.31,z-.097,.24,doorH-.13,.233,stripe);
      if(h>3.69) {
        const count=Math.min(6,Math.max(1,Math.floor((width-.66)/.91)));
        const span=width-.94, step=span/count;
        box(x,h-2.18,z-.126,span+.18,1.37,.179,iron);
        for(let j=0;j<count;j++) box(x+(j-(count-1)*.5)*step,h-2.09,z-.229,
          step-.097,1.132,.059,hash2(seed,j,s)<.31?evening:0x49606a);
        box(x,h-2.26,z-.175,span+.28,.141,.417,0x697476);
      }
    }
    if(h>doorH+.48) {
      box(0,doorH+.211,z-.53,dw+.96,.163,1.22,iron);
      box(0,doorH+.13,z-1.115,dw+.94,.133,.097,0xd99836);
    }
    return;
  }
  if(rh<=.8 && arid && h<6.5) {
    // Rendered adobe, projecting cedar beam ends and a turquoise or ochre
    // frieze. Narrow screens sit in the wall panel on either side of the door.
    const height=h+.37;
    box(0,height,z-.234,w+.87,.183,.341,shade(wall,1.17));
    box(0,h-.336,z-.103,w+.02,.277,.148,cloth);
    for(let j=-3;j<=3;j++){
      const x=hw*.264*j;
      box(x,h-.288,z-.26,.19,.224,.66,oak);
      box(x,h-.207,z-.612,.094,.084,.049,honey);
    }
    if(!windows && h>4.4) return;
    for(const s of sides) {
      const x=s*(hw+dw/2)*.5;
      if(hw-dw/2<1.69) continue;
      box(x,.81,z-.068,1.19,1.28,.135,shade(cloth,.49));
      box(x,.92,z-.15,.94,1.06,.064,s<0?evening:0x58382c);
      for(let i=-2;i<=2;i++) box(x+i*.197,.917,z-.216,.065,1.12,.077,cloth);
      box(x,.731,z-.149,1.34,.16,.384,shade(wall,1.19));
      box(x,2.034,z-.172,1.4,.178,.411,honey);
      const peak=p(x,2.53,z-.153);
      tri(a,p(x-.61,2.12,z-.153),peak,p(x+.61,2.12,z-.153),cloth);
    }
    if(shop || salt>.45) {
      for(let i=-4;i<=4;i++) {
        const x=i*.483, color=i%2?0xf3cf9e:cloth;
        a.box(...p(x,doorH+.35,z-.97),.484,.071,2.044,color,-.153,f.yaw);
        box(x,doorH+.04,z-1.973,.484,.15,.082,color);
      }
    }
    return;
  }
  if(!home && h>4.4 && !wood) {
    // Long urban blocks use a few wide features, avoiding another draw
    // or a stack of tiny boxes on every floor of every distant building.
    const accent=shade(wall,.65);
    for(const s of sides) {
      box(s*(hw-.33),.51,z-.095,.51,h-.43,.286,accent);
      box(0,h-.343,s*(hd+.13),w+.47,.294,.41,shade(wall,1.14));
    }
    if(h>doorH+.47) {
      box(0,doorH+.198,z-.433,dw+1.33,.141,1.18,cloth);
      box(0,doorH+.16,z-.993,dw+1.34,.184,.122,honey);
    }
    return;
  }
  if(!windows || hw-dw/2<1.51) return;
  for(const s of sides) {
    const x=s*(hw+dw*.5)*.508, width=Math.min(1.416,hw-dw*.5-.74);
    box(x,.928,z-.086,width,1.212,.148,dark);
    box(x,1.022,z-.175,width-.21,.974,.048,hash2(seed,s,717)>.46?ember:0x384452);
    box(x,1.027,z-.217,.078,1.024,.082,oak);
    box(x,1.623,z-.208,width-.118,.077,.089,oak);
    box(x,.862,z-.193,width+.253,.136,.377,oak);
    box(x,2.093,z-.134,width+.296,.151,.31,snow?0xc9dce4:honey);
    if(rh>1.03) {
      f.beam(s*(hw+.393),h+.017,0,h+rh,z-.662,.112,dark);
      box(s*hw*.67,h,z-.542,.109,rh*.31,.112,oak);
    }
    if(wood && h>4.74) {
      box(x,3.63,z-.074,1.14,1.33,.16,dark);
      box(x,3.79,z-.176,.93,1.06,.062,evening);
      box(x,3.78,z-.239,.097,1.082,.071,oak);
      for(let j=0;j<5;j++) box(x+(j-2)*.42,3.26,z-1.711,.083,.621,.134,oak);
    }
  }
}
