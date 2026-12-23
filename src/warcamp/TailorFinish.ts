import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.78,.8,.87]},
  slate:{...ironwildBrushV1.slate,tint:[.86,.92,1.04]},
  masonry:{...ironwildBrushV1.masonry,tint:[1.12,1.055,.895]},
  plaster:{...ironwildBrushV1.plaster,tint:[1.06,1.04,.98]},
  brass:{...ironwildBrushV1.brass,tint:[.91,.85,.89]},
};
const finishes:Record<number,IronwildFinish>={
  [finish.timber]:'timber',[finish.planks]:'timber',[finish.end]:'timber',
  [finish.stone]:'masonry',[finish.slate]:'slate',[finish.roof]:'slate',
  [finish.brass]:'brass',[finish.copper]:'brass',[finish.iron]:'iron',
  [finish.steel]:'iron',[finish.cloth]:'canvas',[finish.plaster]:'plaster'
};

export class TailorHall extends Architecture {
  override part(...args:Parameters<Architecture['part']>){
    const start=this.vertexCount,material=finishes[args[10]];
    super.part(...args);
    if(!material)return;
    const paint=args[7];
    if(typeof paint!=='number'&&paint.r>1.24)return;
    if(material==='slate'||material==='timber'&&Math.max(args[4],args[5],args[6])>2)
      dressNormals(this,start,.966);
    finishRange(this,start,material,brush);
    if(material==='slate'){
      // A cool recessed root and glancing light along each downhill lip.
      const pos=args[0].getAttribute('position'),dir=args[9]<0?1:-1;
      if(pos.count!==this.vertexCount-start)return;
      for(let j=start;j<this.vertexCount;j++){
        const k=3*j,run=pos.getX(j-start)*dir;
        const gain=.94-.34*falloff(run+.45,.39)+.18*falloff(run-.405,.15);
        this.col[k]*=gain;this.col[k+1]*=gain;this.col[k+2]*=.26+.74*gain;
      }
    }
  }



  // Work in shop coordinates before the whole batch rotates onto the street.
  shadeShop(){
    this.occlude('atelier');
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.24)continue;
      const u=this.pos[k],x=Math.abs(u),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const pier=Math.max(falloff(x-1.91,.53)*falloff(z+2.27,.59),
        falloff(x-4.82,.56)*falloff(z+1.97,.62));
      const bay=falloff(u+2.092,2.27)*falloff(z+2.32,1.14);
      const shutter=falloff(u-2.011,1.73)*falloff(z+2.99,.62);
      const eaves=falloff(y-8.82+.646*x,.49)*falloff(z+2.52,.81);
      const canopy=falloff(x-3.349,1.93)*falloff(z+2.34,1.57);
      const bolts=falloff(u+3.47,1.78)*falloff(z+1.73,.96);
      const table=falloff(x-3.145,1.55)*falloff(z+5.91,1.19);
      const rail=falloff(x-3.26,1.52)*falloff(z+6.79,.53);
      const contact=pier*(.38*falloff(y-.78,.22)+.46*falloff(y-.07,.31))+
        bolts*.37*falloff(y-1.066,.16)+table*.4*falloff(y-1.09,.2)+
        rail*(.39*falloff(y-2.79,.2)+.31*falloff(y-1.51,.17));
      const cavity=.46*eaves+.38*pier*falloff(y-3.43,.39)+
        bay*(.42*falloff(y-4.32,.32)+.36*falloff(y-6.31,.34))+
        shutter*.35*falloff(y-5.95,.37)+canopy*.42*falloff(y-3.41,.52)+
        .32*falloff(z+6.91,.48)*falloff(x-1.08,.29)*falloff(y-1.72,1.91);
      const shade=occlusion(brush,cavity,contact,up);
      const light=.28*bolts*falloff(y-1.53,.88)+.39*table*falloff(y-1.37,.99)+.24*rail;
      this.col[k]*=shade*(1+light);
      this.col[k+1]*=shade*(1+.91*light);
      this.col[k+2]*=shade*(1+.78*light);
    }
  }
}

export function tailorWash(mesh:T.Mesh,origin:{x:number;z:number;yaw:number},floor:number){
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)-origin.x,dz=pos.getZ(i)-origin.z;
    const x=Math.abs(dx*c-dz*s),z=dx*s+dz*c,y=pos.getY(i)-floor;
    const porch=falloff(x-1.829,1.94)*falloff(z+.814,1.97)*falloff(y-2.446,1.83);
    const cutting=falloff(x-1.372,2.82)*falloff(z+5.317,2.41)*falloff(y-2.46,2.37);
    const passage=falloff(x,1.68)*falloff(z+4.611,2.18)*falloff(y-2.66,2.46);
    bounce.setX(i,bounce.getX(i)+.46*porch+.49*cutting+.21*passage);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Needle - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
