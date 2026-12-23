import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.88,.81,.79]},
  slate:{...ironwildBrushV1.slate,tint:[.79,.99,1.13]},
  masonry:{...ironwildBrushV1.masonry,tint:[1.03,1.02,1.06]},
  plaster:{...ironwildBrushV1.plaster,tint:[1.06,1.04,.98]},
  brass:{...ironwildBrushV1.brass,tint:[1.03,.95,.84]},
};
const finishes:Record<number,IronwildFinish>={
  [finish.timber]:'timber',[finish.planks]:'timber',[finish.end]:'timber',
  [finish.stone]:'masonry',[finish.slate]:'slate',[finish.roof]:'slate',
  [finish.brass]:'brass',[finish.copper]:'brass',[finish.iron]:'iron',
  [finish.steel]:'iron',[finish.cloth]:'canvas',[finish.plaster]:'plaster'
};

export class FoundryHall extends Architecture {
  override part(...args:Parameters<Architecture['part']>){
    const start=this.vertexCount,material=finishes[args[10]];
    super.part(...args);
    if(!material)return;
    const paint=args[7];
    if(typeof paint!=='number'&&paint.r>1.2)return;
    if(material==='slate'||material==='timber'&&Math.max(args[4],args[5],args[6])>2)
      dressNormals(this,start,.966);
    finishRange(this,start,material,brush);

  }


  // Keep the original forge bevels, vent glow and roof lip ramp.
  shadeBay(lane:number){
    this.occlude('foundry');
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.2)continue;
      const u=this.pos[k],x=Math.abs(u),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const pier=falloff(x-3.62,1.08)*falloff(Math.abs(z)-3.28,1.17);
      const beam=falloff(x-3.62,.89)*falloff(y-7.78,.44);
      const fascia=falloff(z-4.92,.82)*falloff(y-8.92,.41)*falloff(x,3.44);
      const desk=falloff(u+2.23,1.27)*falloff(z-4,.87);
      const track=Math.abs(u-lane);
      const post=falloff(track-2.79,.54)*falloff(Math.abs(z)-6.219,.64);
      const rim=falloff(Math.hypot(u,z)-2.37,.21)*falloff(y-.21,.17);
      const contact=.32*rim+.36*desk*falloff(y-.91,.17)+
        .35*post*falloff(y-.83,.26)+.34*pier*falloff(y-1.16,.23);
      const cavity=.34*beam+.33*fascia+.28*pier*falloff(y-5.91,.31)+
        .27*falloff(track-2.79,.39)*falloff(y-.55,.21)*falloff(z,8.1);
      const shade=occlusion(brush,cavity,contact,up);
      const light=.39*desk*falloff(y-1.28,.79)+.31*post*falloff(y-2.12,.84)+
        .28*falloff(x,2.63)*falloff(z+2.23,1.41)*falloff(y-1.24,1.36);
      this.col[k]*=shade*(1+light);
      this.col[k+1]*=shade*(1+.68*light);
      this.col[k+2]*=shade*(1+.33*light);
    }
  }
}

export function foundryWash(mesh:T.Mesh,origin:{x:number;z:number},floor:number,trackX:number){
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)-origin.x),z=pos.getZ(i)-origin.z,y=pos.getY(i)-floor;
    const track=Math.abs(pos.getX(i)-trackX);
    const lantern=falloff(track-2.79,1.36)*falloff(Math.abs(z)-6.219,1.51)*falloff(y-2.424,1.89);
    const bay=falloff(x-2.78,1.89)*falloff(z-2.93,2.12)*falloff(y-5.38,2.16);
    const vent=falloff(x,2.83)*falloff(z+2.24,1.92)*falloff(y-1.27,1.54);
    bounce.setX(i,bounce.getX(i)+.35*lantern+.37*bay+.36*vent);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Mech Foundry - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
