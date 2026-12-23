import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.78,.82,.91]},
  slate:{...ironwildBrushV1.slate,tint:[.82,.95,1.09]},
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

export class MotorHall extends Architecture {
  override part(...args:Parameters<Architecture['part']>){
    const start=this.vertexCount,material=finishes[args[10]];
    super.part(...args);
    if(!material)return;
    const paint=args[7];
    if(typeof paint!=='number'&&paint.r>1.2)return;
    // Keep the original hard edges and indexed seams used by garageRanges.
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

  shadeGarage(){
    this.occlude('garage');
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.2)continue;
      const u=this.pos[k],x=Math.abs(u),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const post=Math.max(falloff(x-2.96,.68),falloff(x-6.73,.95))*falloff(z-4.96,.96);
      const brace=falloff(x-3.77,1.36)*falloff(z-4.96,.69)*falloff(y-4.86,.56);
      const gable=falloff(z-5.09,.8)*falloff(y-7.48+.315*x,.59);
      const bench=falloff(u+4.27,1.99)*falloff(z+3.73,1.18);
      const crates=falloff(u-4.22,1.79)*falloff(z+3.67,1.17);
      const gears=falloff(u-5.04,1.67)*falloff(z-4.18,.97);
      const contact=post*(.38*falloff(y-.95,.22)+.29*falloff(y-.12,.27))+
        (.35*bench+.32*crates+.28*gears)*falloff(y-.12,.24)+
        .34*bench*falloff(y-1.04,.19)+.29*gears*falloff(y-.32,.17);
      const cavity=.39*gable+.33*brace+.38*post*falloff(y-4.69,.38)+
        .26*falloff(z+4.62,.71)*falloff(y-4.97,.54);
      const shade=occlusion(brush,cavity,contact,up);
      const light=.36*bench*falloff(y-1.59,1.48)+.24*crates+.31*gears*falloff(y-1.22,1.29);
      this.col[k]*=shade*(1+light);
      this.col[k+1]*=shade*(1+.83*light);
      this.col[k+2]*=shade*(1+.54*light);
    }
  }
}

export function garageWash(mesh:T.Mesh,floor:number){
  // The garage faces south with a half-turn from its modelling coordinates.
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(38-pos.getX(i)),z=13-pos.getZ(i),y=pos.getY(i)-floor;
    const porch=falloff(x-4.59,2.21)*falloff(z-4.92,2.05)*falloff(y-4.03,2.57);
    const tools=falloff(x-4.45,2.17)*falloff(z+4.03,2.09)*falloff(y-2.83,2.39);
    bounce.setX(i,bounce.getX(i)+.33*porch+.37*tools);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Motor Pool - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
