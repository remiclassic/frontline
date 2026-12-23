import * as THREE from 'three/webgpu';
import { BEASTS, type BeastId } from '../core/Hunts';
import { loft, ring, type V3 } from '../render/creatures/Sculpt';
import { lantern, type Frame } from '../world/CampDetails';
import { MAT_WOOD } from '../world/Colliders';
import { UNIT, type GeoAcc } from '../world/Geo';
import { site } from './Places';
import type { Inscribe, Workshop } from './Settlement';

const oak=0x934d2a, umber=0x49251c, gold=0xffbc4c, cream=0xffedbb, green=0x164436;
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
  const p=site('lodge'),a=w.acc(p.x,p.z);
  const pt=(u:number,y:number,v:number):V3=>{
    const [x,z]=f.w(u,v);
    return [x,f.y0+y,z];
  };
  const disc=(u:number,h:number,v:number,diameter:number,col:number,stretch=1)=>
    a.prim(UNIT.cyl16,...pt(u,h,v),diameter,.13,diameter*stretch,col,Math.PI/2,p.yaw);
  // A board ceiling closes off the hollow roof above the lanterns.
  f.box(0,4.102,-5.19,6.4,.059,8.42,0x73442e,false);
  for(let j=0;j<5;j++)f.box(0,3.931,-1.28-j*1.94,6.28,.179,.182,umber,false);
  f.box(0,4.112,-.276,7.93,.167,.192,umber,false);
  disc(0,5.3,-.19,1.89,umber);
  disc(0,5.3,-.125,1.79,gold);
  disc(0,5.3,-.079,1.62,green);
  disc(0,5.09,-.02,.72,cream,.82);
  for(const s of sides) {
    f.beam(3.99*s,4.115,0,7.315,-.277,.202,umber);
    f.beam(3.704*s,4.184,0,7.123,-.265,.049,gold);
    for(let j=1;j<=3;j++) {
      const x=.742*j;
      f.box(s*x,4.193,-.336,.095,2.893-.8*x,.126,0x3a6b51,false);
    }
    disc(.17*s,5.65,-.02,.24,cream,1.57);
    disc(.46*s,5.46,-.02,.23,cream,1.3);
    // Forked antlers catch the light beyond the circular crest.
    const tine=(x:number,y:number,end:number,h:number,t:number)=>
      f.beam(s*x,y,s*end,h,-.164,t,cream);
    tine(.64,4.93,1.63,5.31,.18);
    tine(1.56,5.26,2.18,5.97,.145);
    tine(2.13,5.92,2.3,6.62,.094);
    tine(1.2,5.15,1.38,5.79,.118);
    tine(1.36,5.74,1.72,6.15,.073);
    tine(1.95,5.74,2.62,5.94,.09);
    f.box(s*2.98,.07,-5.22,.1,1.31,6.97,umber,false);
    for(let j=0;j<5;j++)f.box(s*2.92,.08+j*.25,-5.22,.055,.216,6.97,oak,false);
    f.hang?.(s*2.26,4,-4.89,1.2);
    f.box(s*1.22,.076,-3.68,.05,.014,4.79,gold,false);
    f.box(s*1.08,.076,-3.68,.13,.014,4.79,0x4b8269,false);
  }
  f.box(0,.061,-3.68,2.61,.015,4.85,green,false);

  // A writing desk with wax-sealed orders and a route drawn across the map.
  f.box(-2.36,.064,-3.78,.97,.87,2.4,umber,true,MAT_WOOD);
  f.box(-2.36,.93,-3.78,1.07,.068,2.53,oak,false);
  f.box(-2.28,1,-3.67,.78,.014,1.34,cream,false);
  for(let j=0;j<8;j++){
    const u=-2.26+.17*Math.sin(j*.76),v=-4.16+.14*j;
    f.cyl(u,1.015,v,j===7?.065:.033,.018,j===7?0xc62926:0x9c6134,false);
  }
  for(const s of sides) {
    const v=-2.82+.097*s;
    a.prim(UNIT.cyl,...pt(-2.32,1.07,v),.123,.73,.123,cream,0,p.yaw,Math.PI/2);
    a.prim(UNIT.cyl,...pt(-2.32,1.07,v),.129,.129,.129,0xab2a23,0,p.yaw,Math.PI/2);
  }
  lantern(f,-2.39,1,-4.69,1.12);
  for(const {u,id} of exhibits){
    f.box(u,.07,shelf,1.21,1.07,.91,umber,true,MAT_WOOD);
    f.box(u,1.14,shelf,1.33,.095,1.03,oak,false);
    f.box(u,1.23,shelf,1.34,.042,1.04,gold,false);
    f.cyl(u,1.27,shelf,.454,.076,green,false);
    sign(f,BEASTS[id].name,u,.76,shelf+.51,.99);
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
    if(id==='thornback'){
      for(const side of sides){
        const arc=(t:number,h:number,r:number)=>ring('y',at(side*t,h),r,r,8);
        loft(a,[arc(.14,.06,.133),arc(.31,.26,.13),arc(.39,.58,.083),arc(.32,.82,.037)],
          (_,n)=>n.y>0?cream:0xe0b980,{capEnd:at(side*.206,1.016)});
        a.prim(UNIT.cyl,...at(side*.235,.18),.322,.118,.322,umber,0,yaw,-.58*side);
      }
    } else if(id==='frostfang'){
      for(let j=-2;j<=2;j++){
        const h=1.06-.264*Math.abs(j),r=j?.115:.19;
        const cut=(t:number,width:number)=>ring('y',at(j*(.09+.102*t),.085+h*t,j%2?.112:0),width,width,6);
        loft(a,[cut(0,r*.76),cut(.68,r),cut(.985,.012)],(_,n)=>n.y>.28?0xc6f9ff:j%2?0x4794da:0x44cbef,{capEnd:true});
      }
    } else {
      a.prim(UNIT.ico,...at(0,.38),1.014,.8,.791,0x655653);
      for(const side of sides)a.prim(UNIT.ico,...at(.28*side,.48),.46,.81,.526,0x94806a,0,yaw,-side*.47);
      a.prim(UNIT.ico,...at(0,.726,.096),.55,.946,.49,new THREE.Color(2.4,.82,.084),0,yaw,.2);
      a.prim(UNIT.ico,...at(.11,.392,.316),.251,.421,.266,0xffb62c,0,yaw,-.33);
    }
  }
}
