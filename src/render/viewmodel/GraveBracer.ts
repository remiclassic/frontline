import * as T from 'three/webgpu';
import type { GeoAcc } from '../../world/Geo';
import { loft, ring, transformSince, type V3 } from '../creatures/Sculpt';
import type { Side } from './Tailoring';

export const grave={
  iron:0x191724, leather:0x312632, crimson:0x9e2035, bronze:0x925028,
  gold:0xe4ad57, light:0xffe8a3, bone:0xf6e5bf, fire:0xff561b
};

/** A twelve-sided vambrace. The glowing inlays share the plate's local frame
 * and wrist fit so they stay embedded as the elbow bends. */
export function graveBracer(a:GeoAcc,fire:GeoAcc,hem:number,hand:Side){
  const {iron,leather,crimson,bronze,gold,light,bone}=grave;
  const circle=(z:number,r:number)=>ring('z',[0,0,z],r,r,12,{rot:Math.PI/12});
  function rim(z:number,r:number){
    loft(a,[circle(z-4,r-5),circle(z-2,r),circle(z+2,r),circle(z+4,r-5)],
      (_,n)=>n.z>.3?bronze:n.z<-.3?light:gold);
  }
  loft(a,[circle(-21,27),circle(-6,38),circle(3,42),circle(26,43),circle(39,53),
    circle(hem,53),circle(hem+7,48)],(p,n)=>p.z<1?leather:p.z<26?crimson:
      p.z<39?bronze:n.y>.65?0x282332:iron,{capStart:true,capEnd:true});
  rim(2,45);rim(26,47);rim(39,56);rim(hem,57);

  // The central seal is a split golden eye. Narrow faults spread into
  // the neighbouring facets, ending under the gold rims at either end.
  const engraved=a.vertexCount,mid=(39+hem)/2,span=(hem-39)/2;
  const eye=(y:number,w:number,h:number)=>ring('y',[0,y,mid],w,span*h,4);
  loft(a,[eye(49,17,.93),eye(55,14,.88)],gold);
  loft(a,[eye(55,14,.88),eye(57,11,.72)],bronze,{capEnd:true});
  loft(fire,[eye(57.2,10,.67),eye(59,6,.48)],grave.fire,{capEnd:true});
  loft(fire,[eye(59.2,3.4,.42),eye(60,1.8,.25)],light,{capEnd:true});
  for(const side of [-1,1]){
    const start=a.vertexCount,hot=fire.vertexCount;
    const fissure=(x:number,h:number,w:number):V3[]=>[
      [x-w,51.6,mid+span*h],[x+w,51.6,mid+span*h]
    ];
    loft(fire,[fissure(-4,-.94,.3),fissure(6,-.23,2),fissure(-3,-.04,2.7),
      fissure(3,.36,1.5),fissure(-7,.94,.3)],grave.fire,{open:true});
    loft(fire,[fissure(-2,-.08,2),fissure(-13,.22,.1)],0xffab32,{open:true});
    const facet=new T.Matrix4().makeRotationZ(side*Math.PI/6);
    transformSince(fire,hot,facet);
    // Swept, gold-capped bone spurs sit well outside the palm and fingers.
    for(const k of [-1,1]){
      const z=mid+k*span*.45;
      const base=(y:number,d:number,r:number)=>ring('y',[0,y,z+d],r,r*.93,6);
      loft(a,[base(48,0,12),base(55,0,11),base(57,0,9)],gold,{capEnd:true});
      loft(a,[base(57,0,8),base(62,2,6),base(65,5,4)],bone);
      loft(a,[base(65,5,4),base(67,8,3)],(_,n)=>n.x>.35?light:gold,
        {capEnd:[0,k>0?74:71,k>0?z+21:z+16]});
    }
    transformSince(a,start,facet.makeRotationZ(side*Math.PI/3));
  }
  // The supporting arm reaches forward while the dominant elbow tucks in.
  // Seat the eye one and two facets inward respectively, facing the player.
  const inward=new T.Matrix4().makeRotationZ(hand<0?-Math.PI/6:Math.PI/3);
  transformSince(a,engraved,inward);
  transformSince(fire,0,inward);
}

export class GraveRune extends T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>{
  constructor(geometry:T.BufferGeometry){
    super(geometry,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}));
    this.name='Grave Sovereign ember seal';
    this.frustumCulled=false;
  }
  pulse(time:number,intensity:number){
    const heat=intensity*(.34*Math.sin(time*2.2)+.06*Math.sin(time*5.5));
    this.material.color.setRGB(1+heat*.28,1+heat,1+heat*.62);
  }
  dispose(){
    this.geometry.dispose();
    this.material.dispose();
  }
}
