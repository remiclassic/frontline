import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.79,.82,.89]},
  slate:{...ironwildBrushV1.slate,tint:[.76,.94,1.12]},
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

export class YardHall extends Architecture {
  override part(...args:Parameters<Architecture['part']>){
    const start=this.vertexCount,material=finishes[args[10]];
    super.part(...args);
    if(!material)return;
    const paint=args[7];
    if(typeof paint!=='number'&&paint.r>1.2)return;
    // Preserve the hard edges of the cast fittings.
    finishRange(this,start,material,brush);
    if(material==='slate'){
      const pos=args[0].getAttribute('position'),dir=args[9]<0?1:-1;
      if(pos.count!==this.vertexCount-start)return;
      for(let j=start;j<this.vertexCount;j++){
        const run=pos.getX(j-start)*dir;
        const gain=.96-.27*falloff(run+.45,.38)+.17*falloff(run-.4,.16);
        for(let k=0;k<3;k++)this.col[3*j+k]*=gain;
      }
    }
  }


  // Layer contact shadows over the original lamp pools in local coordinates.
  shadeYard(){
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.2)continue;
      const x=Math.abs(this.pos[k]),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const face=falloff(z+1.04,.78);
      const post=face*Math.max(falloff(x-2.578,.54),falloff(x-4.041,.56));
      const sill=face*falloff(x-3.31,.91)*falloff(y-1.07,.26);
      const gable=falloff(z+.93,.88)*falloff(y-5.72+.507*x,.46);
      const counter=falloff(x-2.21,.81)*falloff(z+4.37,1.72);
      const bench=falloff(x-2.173,1.45)*falloff(z+7.172,1.21);
      const cabinet=falloff(x-2.43,1.93)*falloff(z+8.63,.81);
      const shelf=Math.max(falloff(y-.425,.16),falloff(y-1.29,.19),
        falloff(y-2.105,.17),falloff(y-2.89,.19));
      const contact=.38*post*falloff(y-.73,.21)+.36*counter*falloff(y-.79,.18)+
        .39*bench*falloff(y-.94,.18)+.34*cabinet*shelf+
        (.29*post+.33*counter+.33*bench)*falloff(y-.08,.24);
      const cavity=.42*gable+.33*sill+.39*post*falloff(y-3.36,.36)+
        .27*falloff(x-4.06,.64)*falloff(y-3.45,.48);
      const shade=occlusion(brush,cavity,contact,up);
      const light=.32*bench*falloff(y-1.41,1.19)+.31*cabinet+.24*counter*falloff(y-1,.94);
      this.col[k]*=shade*(1+light);
      this.col[k+1]*=shade*(1+.86*light);
      this.col[k+2]*=shade*(1+.58*light);
    }
  }
}

export function yardWash(mesh:T.Mesh){
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Engineers Yard - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
