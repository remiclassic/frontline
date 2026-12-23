import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.84,.79,.83]},
  slate:{...ironwildBrushV1.slate,tint:[.8,.94,1.12]},
  masonry:{...ironwildBrushV1.masonry,tint:[1.07,1.03,1.01]},
  plaster:{...ironwildBrushV1.plaster,tint:[1.09,1.155,1.05]},
  brass:{...ironwildBrushV1.brass,tint:[.91,.85,.89]},
};
const finishes:Record<number,IronwildFinish>={
  [finish.timber]:'timber',[finish.planks]:'timber',[finish.end]:'timber',
  [finish.stone]:'masonry',[finish.slate]:'slate',[finish.roof]:'slate',
  [finish.brass]:'brass',[finish.copper]:'brass',[finish.iron]:'iron',
  [finish.steel]:'iron',[finish.cloth]:'canvas',[finish.plaster]:'plaster'
};

export class ForgeHall extends Architecture {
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



  shadeForge(){
    this.occlude();
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.24)continue;
      const u=this.pos[k],x=Math.abs(u),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const pier=Math.max(falloff(x-2.7,.73),falloff(x-4.86,.75))*falloff(z+.74,1.91);
      const bay=falloff(x-1.77,1.08)*falloff(z-.49,.87);
      const roof=falloff(y-6.58+.75*x,.58)*falloff(z-.37,.9);
      const counter=falloff(x-2.85,1.53)*falloff(z+3.44,1.12);
      const hearth=falloff(u+3.28,1.98)*falloff(z+6.79,1.68);
      const arch=falloff(Math.hypot(u+3.28,(y-1.627)*1.24)-.86,.33);
      const contact=pier*(.45*falloff(y-.81,.28)+.39*falloff(y-.08,.33))+
        counter*(.44*falloff(y-1.34,.22)+.33*falloff(y-.42,.29))+
        hearth*(.48*falloff(y-.44,.3)+.36*falloff(y-2.47,.28));
      const cavity=.45*roof+.36*bay*falloff(y-4.96,.39)+.38*pier*falloff(y-3.27,.41)+
        .35*falloff(z+.4,1.42)*falloff(y-3.23,.49)*Math.max(0,-up);
      const shade=occlusion(brush,cavity,contact,up);
      const heat=hearth*(.55*falloff(y-1.87,1.89)+.87*arch);
      const light=.32*counter*falloff(y-1.54,.97);
      this.col[k]*=shade*(1+heat+light);
      this.col[k+1]*=shade*(1+.42*heat+.86*light);
      this.col[k+2]*=shade*(1+.08*heat+.64*light);
    }
  }
}

export function forgeWash(mesh:T.Mesh,origin:{x:number;z:number;yaw:number},floor:number){
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)-origin.x,dz=pos.getZ(i)-origin.z;
    const u=dx*c-dz*s,z=dx*s+dz*c,y=pos.getY(i)-floor;
    const porch=falloff(u-(u<0?-2.18:2.7),1.76)*falloff(z-.44,1.85)*falloff(y-2.48,1.93);
    const fire=falloff(u+3.28,2.38)*falloff(z+6.53,2.47)*falloff(y-1.78,2.09);
    bounce.setX(i,bounce.getX(i)+.44*porch+.59*fire);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Burr - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
