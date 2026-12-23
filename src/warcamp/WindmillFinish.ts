import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.89,.81,.83]},
  brass:{...ironwildBrushV1.brass,tint:[1.08,.98,.86]},
  plaster:{...ironwildBrushV1.plaster,tint:[1.04,.98,.88]},
};
const surfaces:Record<number,IronwildFinish>={
  [finish.timber]:'timber',[finish.planks]:'timber',[finish.end]:'timber',
  [finish.stone]:'masonry',[finish.brass]:'brass',[finish.iron]:'iron',
  [finish.steel]:'iron',[finish.cloth]:'canvas',[finish.plaster]:'plaster'
};

export class MillFrame extends Architecture {
  override part(...args:Parameters<Architecture['part']>){
    const first=this.vertexCount,surface=surfaces[args[10]];
    super.part(...args);
    if(surface)finishRange(this,first,surface,brush);
  }
}

// Work in blade space so the shading follows the cloth as the axle turns.
export function shadeFlax(a:Architecture,first:number){
  finishRange(a,first,'canvas',brush);
  for(let i=first*3;i<a.pos.length;i+=3){
    const u=(a.pos[i]-1.56)/5.14;
    const hem=Math.abs(a.pos[i+1])/(.24+1.18*u+.1*Math.sin(Math.PI*u));
    const edge=falloff(hem-1,.49),fold=falloff(a.pos[i+2]-.08,.11);
    const gain=1.06-.34*edge-.14*fold-.22*falloff(u,.32);
    a.col[i]*=gain;a.col[i+1]*=gain;a.col[i+2]*=gain*(1+.15*edge);
  }
}

// Shade each curved course before the front eaves are compressed around the axle.
export function shadeTile(a:Architecture,first:number,r:number,inner:number){
  for(let i=first*3;i<a.pos.length;i+=3){
    const run=(Math.hypot(a.pos[i],a.pos[i+2])-inner-.1)/(r-inner);
    const gain=.69+.52*Math.min(1,Math.max(0,run))+.12*Math.max(0,a.nor[i+1]);
    a.col[i]*=gain*1.09;a.col[i+1]*=gain*.96;a.col[i+2]*=gain*.94;
  }
}

export function shadeMill(a:Architecture){
  for(let i=0;i<a.pos.length;i+=3){
    if(a.col[i]>=1.18)continue;
    const x=a.pos[i],y=a.pos[i+1],z=a.pos[i+2],up=a.nor[i+1];
    const face=falloff(z-3,.81);
    const jamb=falloff(Math.abs(x)-.94,.34)*face;
    const arch=falloff(Math.hypot(x,Math.max(0,y-1.65))-.99,.34)*face;
    const store=falloff(x+4.28,1.81)*falloff(z-.35,2.02);
    const cart=falloff(x-4.52,1.58)*falloff(z-1.48,1.17);
    const ledge=Math.max(falloff(y-3.75,.62),falloff(y-6.06,.51),falloff(y-7.64,.61));
    const sill=Math.max(falloff(y-4.52,.29),falloff(y-6.66,.24));
    const cavity=.42*ledge+.29*sill+.31*arch+.33*store*falloff(y-2.26,.65);
    const contact=.32*jamb*falloff(y-.88,.31)+.38*cart*falloff(y-.58,.22)+
      .34*store*falloff(y-.72,.18)+.29*falloff(y-.13,.26);
    const shade=occlusion(brush,cavity,contact,up);
    const lamp=falloff(Math.hypot(x-1.36,y-1.94,z-2.81),1.65);
    const bounce=.22*store+.17*cart+.13*face*falloff(y-1.4,1.72);
    a.col[i]*=shade*(1+bounce+.58*lamp);
    a.col[i+1]*=shade*(1+.78*bounce+.29*lamp);
    a.col[i+2]*=shade*(1+.51*bounce+.08*lamp);
  }
}

export function millWash(mesh:T.Mesh,rotor:T.Mesh){
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Windmill - chestnut wash';
  mesh.material=rotor.material=mat;
  let remaining=2;
  for(const {geometry} of [mesh,rotor]){
    const release=()=>{
      geometry.removeEventListener('dispose',release);
      if(!--remaining){wash.dispose();mat.dispose()}
    };
    geometry.addEventListener('dispose',release);
  }
}
