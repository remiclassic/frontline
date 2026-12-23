import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.72,.79,.91]},
  slate:{...ironwildBrushV1.slate,tint:[.8,.94,1.12]},
  masonry:{...ironwildBrushV1.masonry,tint:[1.12,1.055,.895]},
  plaster:{...ironwildBrushV1.plaster,tint:[1.09,1.155,1.05]},
  brass:{...ironwildBrushV1.brass,tint:[.91,.85,.89]},
};
const finishes:Record<number,IronwildFinish>={
  [finish.timber]:'timber',[finish.planks]:'timber',[finish.end]:'timber',
  [finish.stone]:'masonry',[finish.slate]:'slate',[finish.roof]:'slate',
  [finish.brass]:'brass',[finish.copper]:'brass',[finish.iron]:'iron',
  [finish.steel]:'iron',[finish.cloth]:'canvas',[finish.plaster]:'plaster'
};

export class QuartermasterHall extends Architecture {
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


  shadeShop(stall:number){
    this.occlude('atelier');
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.24)continue;
      const x=Math.abs(this.pos[k]),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const pier=Math.max(falloff(x-2.199,.59)*falloff(z+2.596,.83),
        falloff(x-4.839,.66)*falloff(z+3.276,.85));
      const casework=falloff(x-2.452,2.16)*falloff(z+6.33,1.13);
      const counter=falloff(x-2.392,1.98)*falloff(z-stall,1.04);
      const shelving=Math.max(...[.79,1.75,2.72].map(h=>falloff(y-h,.19)));
      const foot=falloff(y-.06,brush.contact.radius);
      const contact=foot*(.42*pier+.37*counter+.27*casework)+.38*casework*shelving+
        .43*counter*falloff(y-.91,.18);
      const wall=falloff(z+3.12,.64);
      const cavity=pier*(.36*falloff(y-3.37,.54)+.28*falloff(y-.67,.22))+
        wall*(.46*falloff(y-6.19,.64)+.32*falloff(y-4.1,.47))+
        .34*falloff(z+2.39,1.22)*falloff(y-3.63,.56)*Math.max(0,-up)+
        .29*falloff(z+6.88,.53)*falloff(x-1.03,.39)*falloff(y-1.41,1.96);
      const shade=occlusion(brush,cavity,contact,up);
      const light=.53*casework+.36*counter*falloff(y-1.07,.87);
      this.col[k]*=shade*(1+light);
      this.col[k+1]*=shade*(1+.83*light);
      this.col[k+2]*=shade*(1+.49*light);
    }
  }
}

export function quartermasterWash(mesh:T.Mesh,origin:{x:number;z:number;yaw:number},floor:number,stall:number){
  // Bake the paired lantern pools into the existing light channel.
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)-origin.x,dz=pos.getZ(i)-origin.z;
    const x=Math.abs(dx*c-dz*s),z=dx*s+dz*c,y=pos.getY(i)-floor;
    const porch=falloff(x-2.243,1.74)*falloff(z+1.946,1.84)*falloff(y-2.272,2.18);
    const stock=falloff(x-1.289,2.78)*falloff(z+5.365,2.46)*falloff(y-2.32,2.37);
    const trade=falloff(x-3.797,2.17)*falloff(z-stall,1.73)*falloff(y-1.56,1.84);
    bounce.setX(i,bounce.getX(i)+.46*porch+.63*stock+.47*trade);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Quartermaster - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
