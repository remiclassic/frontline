import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { characterKit } from '../render/creatures/Species';
import { loft, ring, type V3 } from '../render/creatures/Sculpt';
import { FIGURE } from '../render/creatures/Figure';
import type { CampModel } from './CampActor';
import type { TailProfile } from '../render/creatures/TailClearance';
import { lionHead } from './RowanHead';
import { rowanUniform } from './RowanUniform';

// The long tail clears the right boot, opposite the red shoulder cape.
// The plaza silhouette keeps the whole curve. Both closer meshes share
// sockets at 30% and 60% of its length, with the tuft on the last bone.
const fan=1.15;
function sculptTail(a:GeoAcc,level:0|1|2) {
  const z=level===2?.113:0; // The distant body includes the hip socket.
  const path=new T.CatmullRomCurve3([
    [0,0,0],[.127,-.095,.101],[.237,-.345,.135],[.315,-.613,.171],
    [.456,-.694,.21],[.541,-.648,.22],[.559,-.498,.19]
  ].map(p=>new T.Vector3(...p)));
  // Long tails are built pointing back. The rig turns the resting curve
  // out to its original side and brings it in behind Rowan as he runs.
  const align=new T.Matrix4().makeRotationY(level===2?0:-fan);
  const count=[20,10,8][level], sides=[8,5,4][level];
  const frames=path.computeFrenetFrames(count,false);
  const section=(i:number,r:number,overlap=0)=>{
    const c=path.getPointAt(i/count).addScaledVector(frames.tangents[i],overlap);
    c.z+=z;
    return Array.from({length:sides},(_,j):V3=>{
      const theta=2*Math.PI*j/sides;
      return c.clone().addScaledVector(frames.normals[i],Math.cos(theta)*r)
        .addScaledVector(frames.binormals[i],Math.sin(theta)*r).toArray();
    });
  };
  const root=Math.round(count*.78);
  const cuts=level===2?[0,root]:[0,count*.3,count*.6,root];
  const parts=[a],tailJoints:T.Vector3[]=[];
  for(let k=0;k<cuts.length-1;k++){
    const first=cuts[k],last=cuts[k+1];
    if(k){
      parts.push(new GeoAcc());
      tailJoints.push(path.getPointAt(first/count).sub(path.getPointAt(cuts[k-1]/count)).applyMatrix4(align));
    }
    const rows:V3[][]=[];
    for(let i=first;i<=last;i++){
      const overlap=i===first&&k?-.007:i===last&&i!==root?.007:0;
      rows.push(section(i,.033-.011*i/root,overlap));
    }
    loft(parts[k],rows,(_,n)=>n.y<-.4?0xa45624:0xd78a37,{capStart:k===0});
  }
  loft(parts.at(-1)!,[section(root,.022),section(count-1,.059),section(count,.041)],
    (_,n)=>n.x>.3?0x9f491e:0x612814,{capEnd:[.529,-.428,.165+z]});
  if(level===2)return;
  const tailProfile:TailProfile=[];
  const tail=parts.map((part,i)=>{
    const p=path.getPointAt(cuts[i]/count);
    const profile:TailProfile[number]=[];
    for(let j=cuts[i];j<=cuts[i+1];j+=2){
      const c=path.getPointAt(j/count).sub(p).applyMatrix4(align);
      profile.push([c.x,c.y,c.z,.033-.011*j/root]);
    }
    if(i===parts.length-1){
      const c=path.getPointAt(1).sub(p).applyMatrix4(align);
      profile.push([c.x,c.y,c.z,.078]);
    }
    tailProfile.push(profile);
    const mesh=part.build().translate(-p.x,-p.y,-p.z).applyMatrix4(align);
    mesh.name='Rowan · tufted tail';
    return mesh;
  });
  return {tail,tailJoints,tailProfile,tailLen:tailJoints.map(j=>j.length())};
}

const models:ReturnType<CampModel['kit']>[]=[];
function kit(level:0|1) {
  if(models[level])return models[level];
  // Reuse the Crown's red shoulder drape and its spring-driven cloth panels.
  return models[level]={
    ...characterKit('fox',level),...rowanUniform(level),...lionHead(level),
    width:1,capePos:[-.145,.52,.158],...sculptTail(new GeoAcc(),level)!,tailBias:[0,fan,0],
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
