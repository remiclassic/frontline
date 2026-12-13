import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { characterKit } from '../render/creatures/Species';
import { loft, ring, type V3 } from '../render/creatures/Sculpt';
import { FIGURE } from '../render/creatures/Figure';
import type { CampModel } from './CampActor';
import { lionHead } from './RowanHead';
import { rowanUniform } from './RowanUniform';

// The long tail clears the right boot, opposite the red shoulder cape.
// The root inherits the rig's idle sway. Carry the rings around the upturned tip.
function sculptTail(a:GeoAcc,level:0|1|2) {
  const z=level===2?.113:0; // The distant body includes the hip socket.
  const path=new T.CatmullRomCurve3([
    [0,0,0],[.127,-.095,.101],[.237,-.345,.135],[.315,-.613,.171],
    [.456,-.694,.21],[.541,-.648,.22],[.559,-.498,.19]
  ].map(p=>new T.Vector3(...p)));
  const count=[18,10,8][level], sides=[8,5,4][level];
  const frames=path.computeFrenetFrames(count,false);
  const section=(i:number,r:number)=>{
    const c=path.getPointAt(i/count);
    c.z+=z;
    return Array.from({length:sides},(_,j):V3=>{
      const theta=2*Math.PI*j/sides;
      return c.clone().addScaledVector(frames.normals[i],Math.cos(theta)*r)
        .addScaledVector(frames.binormals[i],Math.sin(theta)*r).toArray();
    });
  };
  const root=Math.round(count*.78);
  loft(a,Array.from({length:root+1},(_,i)=>section(i,.033-.011*i/root)),
    (_,n)=>n.y<-.4?0xa45624:0xd78a37,{capStart:true});
  loft(a,[section(root,.022),section(count-1,.059),section(count,.041)],
    (_,n)=>n.x>.3?0x9f491e:0x612814,{capEnd:[.529,-.428,.165+z]});
}

const models:ReturnType<CampModel['kit']>[]=[];
function kit(level:0|1) {
  if(models[level])return models[level];
  const a=new GeoAcc();
  sculptTail(a,level);
  const tail=a.build();
  tail.name='Rowan · tufted tail';
  // Reuse the Crown's red shoulder drape and its spring-driven cloth panels.
  return models[level]={
    ...characterKit('fox',level),...rowanUniform(level),...lionHead(level),
    width:1,capePos:[-.145,.52,.158],tail:[tail],tailLen:[],tailBias:[-.95,0,0],
  };
}

// Small, four-draw silhouette seen from the plaza. Keep the distinctive
// mane and gold shoulders even when individual facial features disappear.
function silhouette(){
  const a=new GeoAcc(), arms=new GeoAcc(), legs=new GeoAcc(), f=FIGURE.stag;
  const y=f.torso*.55;
  loft(a,[ring('y',[0,-.09,0],.225,.16,6),ring('y',[0,.095,0],.212,.154,6),
    ring('y',[0,.455,0],.307,.181,6),ring('y',[0,.565,0],.218,.14,6)],
    p=>p.y>.49?0xe9a641:p.y<.08?0x4c281d:0x272b44,{capStart:true});
  a.box(0,.336,-.172,.49,.081,.037,0xb42128,0,0,-.53);
  a.prim(UNIT.ico,0,.365,-.197,.098,.126,.046,0xfac754);
  a.box(-.172,.069,.217,.356,1.05,.049,0xa51e23,-.14);
  loft(a,[ring('y',[0,y-.11,0],.108,.178,9),ring('y',[0,y+.108,0],.304,.261,9),
    ring('y',[0,y+.294,0],.274,.224,9),ring('y',[0,y+.393,0],.163,.149,9)],
    (p,n)=>n.y>.16?0x963d1d:0x642c18,{capStart:true,capEnd:[-.084,y+.449,.087]});
  a.prim(UNIT.ico,0,y+.202,-.157,.383,.33,.275,0xd6813b);
  a.prim(UNIT.ico,0,y+.102,-.242,.225,.18,.186,0xffdaad);
  a.prim(UNIT.ico,0,y+.169,-.318,.108,.062,.072,0x271415);
  sculptTail(a,2);
  for(const sign of [-1,1]){
    a.prim(UNIT.ico,sign*.19,y+.347,-.129,.126,.132,.081,0xdb8939);
    a.box(sign*.085,y+.239,-.26,.083,.034,.04,0x361d13,0,-sign*.45,sign*.2);
    const x=sign*f.shoulder;
    arms.prim(UNIT.cyl6,x,-.194,0,.193,.476,.198,0x28293d);
    arms.prim(UNIT.cyl6,x,-.061,0,.312,.214,.324,0x282d48);
    arms.prim(UNIT.cyl6,x,.048,0,.291,.063,.318,0xe7a74b);
    arms.prim(UNIT.cyl6,x,-.456,-.056,.168,.276,.166,0x53291f,.43);
    arms.prim(UNIT.cyl6,x,-.395,-.026,.173,.053,.176,0xe6a144,.43);
  }
  legs.prim(UNIT.cyl6,0,-.419,0,.205,.85,.202,0x392537);
  legs.box(0,-.843,-.047,.191,.18,.3,0x45251a);
  const torso=a.build();
  torso.name='Rowan · distant lion';
  return {torso,leg:legs.build(),sleeves:arms.build()};
}
let distant:ReturnType<typeof silhouette>|undefined;

// Share the tall Support skeleton only. None of the playable stags' meshes
// or the player's saved appearance are modified by this resident.
export const rowan:CampModel={species:'lion',frame:'stag',kit,distant:()=>distant??=silhouette()};
