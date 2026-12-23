import * as T from 'three/webgpu';
import { GeoAcc } from '../../world/Geo';
import { fin, loft, mix, ring, shade, tri, type V3, transformSince } from '../creatures/Sculpt';
import type { CharacterId } from '../creatures/Fox';
import { wristSeal } from '../creatures/Seal';
import type { UndeadSkin } from '../../core/HollowNight';
import type { Stitch } from '../../core/Stitches';
import { inlay } from '../creatures/stitches/Inlay';
import { grave, graveBracer } from './GraveBracer';

export type Side = 1|-1;
function cut(width:number, paw:number, cuff:number, cloth:number, hide:number, metal:number, fur:number, lining:number, piping=metal){
  return {width,paw,cuff,cloth,hide,metal,fur,lining,piping};
}
export const wardrobe = {
  fox: cut(1,1,43,0xad2332,0x623326,0xdca047,0xe17b36,0xffd8a3),
  badger: cut(1.14,1.075,55,0x621987,0x502b26,0xe79421,0x514549,0xe9ddcf),
  rabbit: cut(.86,.91,32,0xf1e6cc,0x804239,0xd6a866,0xdcad83,0xffedd1,0x982b45),
  otter: cut(.96,.98,42,0x426f97,0x79462c,0xe4a151,0x965639,0xe4ad7b,0x9dcfda),
  stag: cut(1.17,1.08,53,0xc47a23,0x502d20,0xcd824a,0xab6633,0xffda9a,0xffce78),
  owl: cut(.93,.94,33,0x246244,0x513d2c,0xcda056,0x87644e,0xffedc2,0xbccc87),
  squirrel: cut(.88,.9,37,0x158481,0x77412b,0xe58a55,0xcc6226,0xffbe74),
  beaver: cut(1.12,1.04,59,0xbf5023,0x583426,0xd3904a,0x75402d,0xc58b58,0x303644)
};
export type Cut = ReturnType<typeof cut>;
export const closed = {capStart:true,capEnd:true};
export function metres(a:GeoAcc) {return a.build().scale(.001,.001,.001)}
export function stud(a:GeoAcc,x:number,y:number,z:number,r:number,c:number){
  const corners:V3[]=[[x-r,y,z],[x,y,z+r],[x+r,y,z],[x,y,z-r]];
  loft(a,[corners.map(([u,v,w])=>[u,v-3,w]),corners],shade(c,.68),{capStart:true});
  for(let i=0;i<4;i++)tri(a,corners[i],corners[(i+1)%4],[x,y+r*.52,z],i%2?c:shade(c,1.16));
}

// Cloth profiles run along +Z from the wrist. The displaced cross-sections
// fold across the grain, with a bound seam sewn along the actual surface.
export function sleeve(id:CharacterId,s:Side,upper=false,dye?:number[],leather?:number,undead?:UndeadSkin,fire?:GeoAcc,stitch?:Stitch,coat?:number,trim?:number){
  const a=new GeoAcc(), base=wardrobe[id];
  const w=undead||!trim?base:{...base,fur:coat??base.fur,piping:trim};
  const {width,metal,cloth,fur,lining,piping}=undead==='graveking'?
    {...w,cloth:grave.iron,piping:grave.crimson}:undead?
    {...w,metal:0x6b8a8d,cloth:0x214354,fur:0x79938f,lining:0xd8dbbf,piping:0x73e5d5}:
    stitch?{...w,cloth:stitch.colors[0],metal:stitch.colors[2],piping:stitch.colors[2]}:w;
  const heavy=width>1.08, hide=leather??(dye?mix(w.hide,dye[1],.45):w.hide);
  const hem=67+w.cuff;
  const profile=upper ? [[-39,58,4],[-10,70,2],[38,78,7],[136,89,3],[219,85,3],[263,96,8],[346,101,1],[391,87,2]]
    : [[hem-11,46,0],[hem+12,52,2],[hem+38,55,6],[hem+87,65,11],[hem+117,70,13],[hem+136,65,13],[hem+145,71,11],[297,79,16],[320,72,14],[332,80,12],[372,76,5],[406,54,0]];
  const rings=profile.map(([z,r,fold],i)=>ring('z',[s*r*.038,-r*.045,z],r,r*.93,12,{
    rot:s*.055*Math.sin(i*1.5),jitter:.062,seed:i+2,
    lift:(_,angle)=>fold*Math.cos(angle*2+i*.68)+fold*.42*Math.sin(angle*3)
  }));
  loft(a,rings,(_,n)=>n.z>.43?shade(cloth,.72):n.z<-.37?shade(cloth,1.065):cloth,closed);
  const seam=(idx:number,thickness:number,c:number)=>{
    const points=rings.map((r,i)=>{
      const p=r[(12+idx+(i>2&&i<5?s:0))%12];
      const lift=c===piping?3.5:0;
      return ring('z',[p[0]*1.012,p[1]*1.012+lift,p[2]],thickness,thickness*.68,6);
    });
    loft(a,points,c,closed);
  };
  seam(0,5,shade(cloth,.52));seam(0,3.6,piping);
  if(id==='otter'||id==='beaver'||id==='rabbit')seam(s,2.2,piping);
  if(upper)return metres(a).scale(width,width,1);
  if(undead==='graveking'){
    graveBracer(a,fire??new GeoAcc(),hem,s);
    return fitCuff(a,id,s);
  }

  const circle=(z:number,r:number)=>ring('z',[0,0,z],r,r*.94,12);
  function band(z:number,end:number,r:number,c:number,b=2){
    loft(a,[circle(z,r-b),circle(z+b,r),circle(end-b,r),circle(end,r-b)],(_,n)=>Math.abs(n.z)>.3?shade(c,n.z>0?.73:1.14):c,closed);
  }
  // The gloved heel sits inside the rolled leather edge even at full wrist flexion.
  loft(a,[circle(-21,27),circle(-7,37),circle(27,39),circle(65,41),circle(80,46)],
    (p,n)=>p.z>35?fur:n.y>.4?hide:shade(hide,.75),closed);
  band(-3,32,41,shade(hide,.64),3);band(2,26,43,hide);
  band(1,6,44,undead?piping:shade(hide,1.15),1);band(23,28,44,undead?piping:shade(hide,1.12),1);
  band(30,37,41,heavy?metal:shade(hide,.66));
  a.box(0,41,14,20,4,22,shade(hide,.65));stud(a,0,45,14,6,metal);
  const wing=id==='owl', tufts=wing?11:heavy?14:9;
  for(let i=0;i<tufts;i++){
    const angle=i*Math.PI*2/tufts;
    const point=(d:number,r:number,z:number):V3=>[Math.sin(angle+d)*r,Math.cos(angle+d)*r*.94,z];
    const tip=point(.17,wing?59:46+(i%3),wing?3+8*(i%3):34+6*(i%3));
    fin(a,point(-.34,43,69),point(.32,43,68),tip,7,wing||i%4===0?lining:fur);
    if(wing||id==='badger')fin(a,point(-.16,46,59),point(.15,46,60),tip,3,fur);
  }
  band(60,hem+6,52,shade(hide,.62),4);
  band(65,hem,54,metal,4);
  band(64,72,56,undead?piping:shade(metal,1.17));band(hem-6,hem+2,56,undead?piping:shade(metal,1.12));
  const mid=(67+hem)/2;
  if(stitch&&!undead){
    const [,night,trim,gem]=stitch.colors;
    band(72,hem-4,55,night,1);
    const count=stitch.id==='34'?7:stitch.style[2]==='braid'?3:2;
    for(let j=0;j<count;j++){
      const z=hem+12+j*(count===7?6:11);
      band(z,z+(count===7?3:5),55+j*2,trim,.9);
    }
    // These are raised in the same vertex-colour mesh as the leather.
    // An inward-facing second seal stays visible when the wrist turns.
    for(const t of [0,s*1.35]){
      const from=a.vertexCount;
      const r=Math.min(25,w.cuff*.476);
      const edge=(y:number,k:number)=>ring('y',[0,y,mid],r*k,r*k,14);
      loft(a,[edge(48,.94),edge(56,1),edge(58,.842)],p=>Math.abs(p.x)<r*.28?gem:trim);
      loft(a,[edge(58,.851),edge(59,.838)],night,{capEnd:true});
      inlay(a,stitch,(u,v,h)=>[u*r*.85,59+r*h,mid+v*r*.85],true);
      if(stitch.id==='S03'){
        // A pair of silver hands turns the concentric rings into a watch.
        a.box(0,62,mid-r*.26,1.5,1,r*.57,gem);
        a.box(r*.17,62,mid+r*.125,r*.462,1,1.7,gem,0,-.59);
      }
      transformSince(a,from,new T.Matrix4().makeRotationZ(t));
    }
    return fitCuff(a,id,s);
  }
  if(id==='rabbit'||id==='beaver'||id==='otter')band(75,hem-8,55,id==='rabbit'?piping:hide);
  for(const k of [-1,0,1]){
    const from=a.vertexCount;
    if(undead){
      const r=k?8:Math.min(16,w.cuff*.39);
      stud(a,0,54,mid,r,0x132434);
      stud(a,0,56,mid,r*.73,0x7affd8);
    }else if(!k && (id==='rabbit'||id==='fox'||id==='otter'||id==='squirrel'||id==='beaver')){
      // The same raised enamel pins used on the full-length bracers.
      wristSeal(a,id,53,mid,Math.min(23,w.cuff*.47),shade(cloth,.51));
    }else stud(a,0,53,mid,k?5:heavy?13:9,shade(metal,1.13));
    const m=new T.Matrix4().makeRotationZ(k*Math.PI/3);
    // Rotate the badge around the band.
    transformSince(a,from,m);
  }
  if(heavy||id==='otter'){
    band(hem+4,hem+22,56,dye?.[0]??hide,3);
    band(hem+8,hem+12,57,shade(hide,1.18),1);
  }
  return fitCuff(a,id,s);
}
export function fitCuff(a:GeoAcc,id:CharacterId,s:Side){
  const {width,cuff}=wardrobe[id],hem=67+cuff;
  // The dominant cuff is foreshortened. Pull it toward the hand and
  // distribute the remaining length over the sleeve, keeping the elbow fixed.
  if(s>0)for(let i=2;i<a.pos.length;i+=3){
    const z=a.pos[i];
    a.pos[i]=z<=0?z:z<hem?z*.76:z-hem*.24*Math.max(0,(375-z)/(375-hem));
  }
  return metres(a).scale(width,width,1);
}
