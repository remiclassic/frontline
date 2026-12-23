import {LodgeHall,lodgeWash} from './LodgeFinish';
import {beastHead} from '../render/creatures/Beasts';
import * as THREE from 'three/webgpu';
import { BEASTS, type BeastId } from '../core/Hunts';
import { loft, ring, transformSince, type V3 } from '../render/creatures/Sculpt';
import { type Frame } from '../world/CampDetails';
import { MAT_WOOD } from '../world/Colliders';
import { UNIT, GeoAcc } from '../world/Geo';
import { site } from './Places';
import type { Inscribe, Workshop } from './Settlement';

import {hewn} from './Heroic';
import {pennon} from './IronwildCloth';
import {lodgeArt} from './LodgeArt';
import {fittings} from './LodgeFittings';
import {Architecture,finish} from './IronwildArchitecture';
import {ironwildPalette} from './IronwildKit';
const {heart,brass,iron}=ironwildPalette;
const oak=0x795034, umber=0x412d21, gold=0xffbc4c, cream=0xffedbb, green=0x164436;
const sides=[-1,1];
const exhibits=[
  {id:'thornback',u:-1.81},
  {id:'frostfang',u:0},
  {id:'stonemaw',u:1.81},
] as const;
const shelf=-6.38;

/** The guild seal faces the west lane. The long centre aisle leads from
 * the Warden's post to the three specimen stands at the rear. */
export function huntingLodge(w:Workshop,f:Frame,sign:Inscribe) {
  const p=site('lodge');
  const solid=(x:number,z:number,l:number,d:number,h:number,y=0)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,p.yaw,f.y0+y,f.y0+h,MAT_WOOD);
  w.paths.push([...f.w(0,-5.29),4.54,3.46]);
  solid(0,-9.29,6.33,.26,4.14);
  solid(0,-5.29,7.86,9.856,7.29,4.13);
  for(const s of sides){
    solid(3.15*s,-5.29,.27,8,4.14);
    solid(3.11*s,-.988,.651,.686,4.14);
  }
  solid(-2.36,-3.78,.97,2.4,.934,.064);
  solid(2.57,-4.077,.874,3.164,.688);
  solid(-4.39,-1.36,2.064,.309,2.126);
  solid(-4.139,-2.959,1.364,1.762,.893);
  for(const {u} of exhibits)solid(u,shelf,1.21,.91,1.14,.07);
  if(!GeoAcc.geometryEnabled)return;
  const a=w.miniature?w.acc(p.x,p.z):new LodgeHall(),start=a.vertexCount;
  const art=lodgeArt(a),{shell,roof,seal,pennant,turn,bar,b,stone,line,pin,lamp,tier}=art;
  const props=fittings(art);
  shell();
  // Specimens and labels live in other batches. Their support must persist
  // even when the detail bands for the furniture are out of range.
  for(const {u} of exhibits)bar(u,.705,shelf,1.057,1.289,.816,umber);
  tier(start,0);
  const skyline=a.vertexCount-start;
  let n=a.vertexCount;
  const crestFirst=n;
  seal();
  const crestEnd=a.vertexCount;
  turn(n,0,.025,.34);
  for(const s of sides){
    const post=a.vertexCount;
    b(s*3.121,2.19,-.883,.714,4.194,.813,oak,0,hewn(1,s+3));
    for(let k=post*3;k<a.pos.length;k+=3){
      const h=a.pos[k+1]/4.28;
      a.pos[k]+=(a.pos[k]-s*3.121)*(.173-.237*h)+s*.035*Math.sin(h*5);
      a.pos[k+2]+=.05*Math.sin(h*3.6);
    }
    // A split granite foot with a ragged bedding edge and a level bearing face.
    const foot=(y:number,w:number,d:number,shift:number)=>ring('y',[s*(3.18+shift),y,-.879],w,d,9,
      {rot:.23,jitter:.083,seed:16+s,lift:i=>y<0||y>.9?0:.083*Math.sin(i*3+s)});
    loft(a,[foot(-.06,.661,.613,.04),foot(.215,.744,.684,.02),foot(.59,.687,.645,-.03),foot(.794,.607,.571,-.015),foot(.963,.493,.462,-.052)],
      (p,n)=>p.y<.23?0x66624c:n.y>.41?0xb9a590:n.z>.43?0x948778:0x756f68,{capEnd:true});
    b(s*3.121,1.028,-.886,.819,.217,.94,brass,0,hewn(1,3,true,true));
    b(s*3.121,3.816,-.886,.827,.345,.947,brass,0,hewn(1,4,true,true));
    for(const y of [1.028,3.816])pin(s*3.121,y,-.382,.157);
    // Raked braces spring from the column shoulders and flatten at the header.
    for(const [x,y,u,v] of [[3.09,2.563,2.678,3.219],[2.678,3.219,2.103,3.684],[2.103,3.684,1.438,3.896]]){
      b(s*(x+u)/2,(y+v)/2,-.805,Math.hypot(x-u,v-y)+.147,.434,.528,oak,-s*Math.atan2(v-y,x-u),hewn(0,Math.floor(x*7)));
    }
    line(2.448*s,4.213,.144*s,6.253,-.327,.222,oak);
    line(2.916*s,4.053,0,6.653,-.306,.194,heart);
    bar(s*3.153,3.987,-5.168,.445,.458,8.857,heart);
    bar(s*3.153,.47,-5.168,.416,.638,8.773,heart);
    for(let j=0;j<5;j++)bar(s*3.153,2.079,-1.337-j*1.99,.499,4.143,.252,heart);
  }
  b(0,4.233,-.065,5.286,1.087,.574,heart,0,hewn(0,5));
  bar(0,5.756,-.128,.331,2.032,.309,oak);
  tier(n,0);
  sign(f,p.name,0,4.212,.239,4.397);
  roof();
  n=a.vertexCount;
  for(const s of sides){
    // Outriggers tie each swept eave into the outer face of its pier.
    for(const z of [-.935,-5.293,-9.11]){
      b(s*3.767,3.381,z,1.598,.334,.395,oak,s*.764,hewn(0,2,false,true));
      bar(s*3.932,3.856,z,1.437,.197,.366,umber);
    }
    bar(s*4.238,3.83,-5.185,.289,.283,9.738,umber);
    line(s*1.18,3.891,s*2.014,4.976,-.198,.178,oak);
  }
  for(const s of sides){
    b(0,4.224+s*.507,.244,5.061,.18,.342,oak,0,hewn(0,s+2));
    b(s*2.417,4.224,.238,.269,1.066,.307,brass,0,hewn(1,1,true,true));
    for(const y of [3.877,4.576])pin(s*2.417,y,.437,.175);
    pennant(s*3.122);
    for(let j=0;j<4;j++){
      const z=-2.306-j*1.992;
      b(s*3.319,2.26,z,.08,1.49,1.22,new THREE.Color(1.32,.649,.163));
      stone(s*3.169,.39,z,.879,.864,2.035,j+s);
    }
    for(const y of [1.187,3.25])bar(3.069*s,y,-5.227,.503,.218,8.016,oak);
    for(const z of [-1.617,-4.857,-8.76]){
      line(s*3.104,3.846,0,6.597,z,.239,heart);
      line(s*3.096,2.83,s*2.014,4.058,z,.189,oak);
    }
    for(const x of [.134,1.031,1.824,2.604])bar(x*s,2.512,-9.476,.18,4.951-x*.491,.194,heart);
    bar(s*3.115,2.139,-9.298,.419,4.269,.455,oak);
    for(const z of [-1.582,-5.265,-8.694]){
      if(s===1)bar(0,4.025,z,6.296,.231,.284,heart);
      bar(s*2.187,3.716,z,.059,.697,.061,iron);
      lamp(s*2.187,3.159,z,.826);
    }
  }
  lamp(0,3.444,-.413,.821);
  for(const x of [-2.187,2.187])f.hang?.(x,4,-4.89,1.2);
  for(const z of [-1.582,-5.265,-8.694])bar(0,4.17,z,6.46,.159,.407,oak);
  for(let j=0;j<21;j++)bar(0,.03,-.923-j*.408,6.292,.061,.406,j%2?oak:0x98603d,0,finish.planks);
  bar(0,.068,-3.396,2.65,.024,5.43,0x152723);
  for(const s of sides){
    bar(s*.599,.079,-3.396,1.201,.024,5.39,0x226245,0,finish.cloth);
    bar(s*1.239,.079,-3.396,.128,.024,5.39,0x173e31,0,finish.cloth);
  }
  for(const s of sides){
    for(const x of [1.177,1.266])bar(s*x,.096,-3.396,x>1.2?.046:.022,.009,5.379,gold);
    for(const z of [-.783,-5.863])bar(s*.592,.098,z,1.196,.008,.033,gold);
    for(let j=0;j<3;j++)stone(s*(.48+j*.946),-.046,-.482,.948,.171,.436,j);
    // Keep the central rear-wall slot free for the player's Frontier crest.
    bar(s*2.527,2.125,-9.088,.254,4.211,.224,heart);
    line(s*2.473,3.341,s*1.729,4.178,-9.061,.167,oak);
  }
  props.board(-4.39,-1.36);
  tier(n,1);
  n=a.vertexCount;
  for(const {u,id} of exhibits){
    b(u,.634,shelf,1.18,1.093,.929,umber,0,hewn(1,Math.round(u*4)));
    bar(u,.642,shelf+.463,1.054,.863,.049,green);
    for(const y of [.193,1.141]){
      b(u,y,shelf,1.254,.181,1.019,oak,0,hewn(0,4,false,true));
      bar(u,y+.086,shelf,1.259,.038,1.026,brass);
      for(const s of sides)pin(u+s*.558,y,shelf+.544);
    }
    for(const s of sides)bar(u+s*.568,.653,shelf+.448,.086,.778,.129,brass);
    // Narrow the visual top of each plinth below the individually lit mount.
    for(const s of sides)line(u+s*.476,.412,u+s*.345,.963,shelf+.481,.053,oak);
    b(u,1.281,shelf,1.038,.111,.832,green,0,UNIT.cyl);
    b(u,1.324,shelf,.91,.029,.759,new THREE.Color(1.21,.587,.122),0,UNIT.cyl);
    sign(f,BEASTS[id].name,u,.76,shelf+.51,.89);
  }
  for(const z of [-1.389,-4.959]){
    for(const s of sides){
      b(.147*s,.105,z,.087,.013,.261,gold,0,UNIT.ico,0,finish.brass);
      b(.069*s,.105,z-.131,.084,.013,.173,gold,0,UNIT.ico,0,finish.brass);
    }
    b(0,.105,z+.101,.267,.014,.223,gold,0,UNIT.ico,0,finish.brass);
  }

  bar(0,5.719,-8.541,3.023,.186,.212,heart);
  bar(0,6.077,-8.533,.218,1.127,.219,oak);
  // Recess the guild banner behind the optional, player-selected roundel.
  const banner=a.vertexCount;
  pennon(a,art.kit,0,3.949,0,1.556);
  transformSince(a,banner,new THREE.Matrix4().makeScale(1,1,.174).setPosition(0,0,-9.131));
  for(const s of sides){
    // Carved screens leave the rear centre clear for the chosen Frontier crest.
    bar(s*2.179,2.636,-9.061,1.012,2.991,.127,green,0,finish.planks);
    for(const y of [1.21,4.106])bar(s*2.179,y,-8.943,1.093,.143,.172,oak);
    for(const u of [1.624,2.721])bar(s*u,2.636,-8.928,.104,3.069,.177,oak);
    for(const t of sides)line(s*2.174,2.237,s*2.174+t*.312,2.939,-8.927,.066,brass);
  }
  for(const s of sides){
    line(0,6.445,s*2.795,4.113,-8.987,.226,heart);
    for(let j=0;j<2;j++)bar(s*(.871+j*.819),2.031,-9.133,.138,4.123,.069,umber);
    bar(s*1.402,1.119,-9.119,2.789,.153,.132,heart);
  }
  props.expedition();
  props.desk();props.rack();props.woods();
  for(const s of sides)for(let j=0;j<4;j++){
    const z=-2.306-j*1.992;
    for(const k of sides){
      bar(s*3.389,2.26,z+k*.67,.321,1.858,.155,heart);
      b(s*3.424,2.26+k*.822,z,.456,.174,1.699,oak,0,hewn(2,j,false,true));
    }
    bar(s*3.405,2.26,z,.105,1.54,.067,heart);
    bar(s*3.405,2.437,z,.132,.081,1.27,heart);
    b(s*2.993,2.219,z,.069,1.271,.968,new THREE.Color(1.21,.531,.108));
    for(const y of [1.54,2.216,2.893])bar(s*2.928,y,z,.101,.092,1.093,heart);
    for(const u of [-.508,0,.508])bar(s*2.928,2.218,z+u,.097,1.392,.079,heart);
  }
  tier(n,2);
  if(a instanceof Architecture){
    a.occlude(true);
    // Fixed pools of reflected lantern light and contact shadows in local space.
    for(let i=0;i<a.pos.length;i+=3){
      const x=a.pos[i],y=a.pos[i+1],z=a.pos[i+2];
      const pool=(u:number,h:number,v:number)=>Math.max(0,1-((x-u)**2+(y-h)**2+(z-v)**2)*.47)**2;
      const glow=.43*pool(1.55,1.41,-1.6)+.55*pool(-2.48,1.43,-2.98)+.62*pool(-5.43,1.7,-1.08)
        +.208*pool(Math.round(x/1.81)*1.81,1.46,shelf+.36)+.25*pool(0,3.51,-.129);
      const k=(.62+.38*Math.min(1,Math.max(0,y)*3))*(a.nor[i+1]<-.4?.69:1);
      const r=a.col[i],g=a.col[i+1],blue=a.col[i+2];
      // Reflected ivory stays legible in the eaves' shade. Leave brass and enamel alone.
      if(i>=crestFirst*3&&i<crestEnd*3&&blue>.086&&r>blue&&g>blue){
        const bounce=.126+.116*Math.max(0,a.nor[i+1]);
        a.col[i]=r*1.26+bounce;
        a.col[i+1]=g*1.09+bounce*.712;
        a.col[i+2]=blue*.87+bounce*.376;
        continue;
      }
      const wood=r>g*1.48 && g>blue*1.24 && r<.82;
      a.col[i]=r*k*(wood?.81:1)+glow*.262+.006;
      a.col[i+1]=g*k+glow*.154+.007;
      a.col[i+2]=blue*k+glow*.062+.01;
    }
  }
  if(a instanceof LodgeHall)a.shadeLodge(crestFirst,crestEnd,shelf);
  turn(start,p.x,f.y0,p.z,p.yaw);
  if(a instanceof Architecture){
    const mesh=a.mesh(),g=mesh.geometry;
    lodgeWash(mesh,p,f.y0);
    mesh.name='Ironwild Lodge';
    // The shadow pass uses the structural prefix of this same index buffer.
    let visibleCount=0;
    mesh.onBeforeShadow=()=>{
      visibleCount=g.drawRange.count;
      g.setDrawRange(0,Math.min(visibleCount,g.userData.ranges[0]));
    };
    mesh.onAfterShadow=()=>g.setDrawRange(0,visibleCount);
    g.userData.skyline=skyline;
    g.userData.detailScale=.55;
    g.userData.lowDetailScale=.41;
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(g);
    const [x,z]=f.w(-2.294,-7.33);
    w.world.smokers.push({x,y:f.y0+7.784,z,kind:'chimney'});
  }
}
/** Built into Homecoming's shared mesh on a first win. Empty pedestals
 * belong to the static settlement and never change the walkable floor. */
export function showSpecimens(a:GeoAcc,floor:number,wins:readonly BeastId[]) {
  const {x,z,yaw}=site('lodge'),c=Math.cos(yaw),s=Math.sin(yaw);
  for(const {id,u} of exhibits){
    if(!wins.includes(id))continue;
    const at=(dx:number,y:number,dz=0):V3=>[
      x+(u+dx)*c+(shelf+dz)*s, floor+1.344+y, z-(u+dx)*s+(shelf+dz)*c,
    ];
    a.prim(UNIT.cyl,...at(0,.045),.842,.09,.842,gold);
    a.prim(UNIT.cyl,...at(0,.093),.733,.049,.733,umber);
    for(const side of sides){
      a.prim(UNIT.ico,...at(.297*side,.162,.123),.093,.226,.121,gold,0,yaw,-side*.237);
    }
    if(id==='thornback'){
      a.prim(UNIT.ico,...at(0,.546),.809,.741,.632,0x98572b,0,yaw);
      // The Ironbark crown sweeps back over the sockets. Short muzzle teeth
      // frame the paired tusks instead of competing with the main silhouette.
      const plate=(h:number,r:number,d:number)=>ring('y',at(0,h,d),r,r*.76,8);
      loft(a,[plate(.268,.164,.266),plate(.37,.244,.288),plate(.511,.208,.232),plate(.616,.172,.166)],
        (_,n)=>n.y>.31?cream:0xc99559,{capStart:true,capEnd:true});
      for(const s of sides){
        const tooth=(h:number,r:number,d:number)=>ring('y',at(.139*s,h,d),r,r,6);
        loft(a,[tooth(.335,.051,.393),tooth(.222,.037,.411),tooth(.163,.006,.378)],cream,{capEnd:true});
        for(let j=0;j<3;j++)a.prim(UNIT.ico,...at(.228*s,.782,.14-.166*j),.149,.414-.048*j,.194,
          j%2?0xb67131:0x744328,-.4,yaw,-s*.416);
      }
      for(let j=0;j<3;j++){
        a.prim(UNIT.ico,...at(0,.781-j*.051,.231-j*.216),.463,.371,.286,0x9e5f2e,.338,yaw);
        for(const s of sides)a.prim(UNIT.ico,...at(.293*s,.633-j*.068,.18-j*.187),.397,.392,.299,j%2?0x754226:0xb37338,.14,yaw,s*.537);
      }
      for(const s of sides){
        a.prim(UNIT.ico,...at(.189*s,.561,.306),.162,.114,.127,0x371d22,0,yaw,.29*s);
        a.prim(UNIT.ico,...at(.088*s,.369,.456),.068,.103,.057,0x573329,0,yaw);
      }
      for(const side of sides){
        const arc=(t:number,h:number,r:number)=>ring('y',at(side*t,h),r,r,8);
        loft(a,[arc(.252,.388,.133),arc(.467,.431,.129),arc(.596,.614,.085),arc(.59,.826,.037)],
          (_,n)=>n.y>0?cream:0xe0b980,{capEnd:at(side*.501,.993)});
        a.prim(UNIT.cyl,...at(side*.235,.189),.322,.118,.322,umber,0,yaw,-.58*side);
      }
    } else if(id==='frostfang'){
      a.prim(UNIT.ico,...at(0,.627),1.123,.349,.514,0xc9ecff,0,yaw);
      a.prim(UNIT.cyl,...at(0,.308,-.144),.112,.417,.117,brass,0,yaw);
      for(let j=-3;j<=3;j++){
        const k=Math.abs(j);
        a.prim(UNIT.ico,...at(.136*j,.699-.02*k,.187),.19,.169,.162,k%2?0xb5ebff:0xf0fbff,0,yaw,-.172*j);
      }
      for(const side of sides){
        const fang=(t:number,h:number,r:number,v:number)=>ring('y',at(side*t,h,v),r,r,7);
        loft(a,[fang(.336,.708,.15,.052),fang(.434,.531,.126,.117),fang(.431,.287,.081,.165),fang(.332,.176,.034,.204)],
          (_,n)=>n.z>.34?0x64c9ec:0xd9faff,{capEnd:at(.218*side,.117,.236)});
        for(let j=0;j<3;j++)a.prim(UNIT.ico,...at(side*(.067+.123*j),.572,.196),.133,.279,.161,0x8aceee,0,yaw,.155*side);
      }
      for(let j=-2;j<=2;j++){
        const h=.642-.152*Math.abs(j),r=j?.111:.154;
        const cut=(t:number,width:number)=>ring('y',at(j*(.09+.102*t),.531+h*t,j%2?.021:-.061),width,width,6);
        loft(a,[cut(0,r*.76),cut(.68,r),cut(.985,.012)],(_,n)=>n.y>.28?0xc6f9ff:j%2?0x4794da:0x44cbef,{capEnd:true});
      }
    } else {
      // Mount the encounter's basalt jaw and teeth, facing out along local +Z.
      const first=a.vertexCount;
      beastHead(a,id);
      for(let i=first*3;i<a.col.length;i+=3){
        a.col[i]+=.067;
        a.col[i+1]+=.049;
        a.col[i+2]+=.033;
      }
      for(const side of sides){
        a.prim(UNIT.ico,side*.79,.235,-1.389,.56,.18,.12,0x371e14,0,-side*.43,side*.45);
        a.prim(UNIT.ico,side*.72,.219,-1.451,.24,.124,.084,0xffbd48);
        a.prim(UNIT.ico,side*.72,1.366,-.32,.61,1.29,.53,0xcb852c,0,0,-side*.46);
      }
      const mount=new THREE.Matrix4().makeRotationY(yaw+Math.PI);
      transformSince(a,first,mount.scale(new THREE.Vector3(.321,.342,.317)).setPosition(...at(0,.474)));
    }
  }
}
