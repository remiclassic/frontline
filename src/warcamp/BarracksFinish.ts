import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.82,.8,.86]},
  slate:{...ironwildBrushV1.slate,tint:[.8,.94,1.09]},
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

export class BarracksHall extends Architecture {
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




  // Applied after the original room shading, while coordinates are still local.
  shadeQuarters(){
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.24)continue;
      const x=Math.abs(this.pos[k]),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const pier=Math.max(falloff(x-2.585,.54),falloff(x-4.81,.57))*falloff(z+.79,.87);
      const sill=falloff(x-1.76,1.05)*falloff(z+.08,.61)*falloff(y-4.29,.27);
      const bay=falloff(x-3.69,1.36)*falloff(z+.82,.66);
      const beds=falloff(x-3.39,1.79)*Math.max(falloff(z+3.12,1.14),falloff(z+5.56,1.14));
      const rail=Math.max(falloff(y-.69,.18),falloff(y-1.86,.22));
      const desk=falloff(x,1.71)*falloff(z+8.37,1.03);
      const lockers=falloff(x-1.92,.91)*falloff(z+8.81,.69);
      const contact=pier*(.41*falloff(y-1.05,.24)+.36*falloff(y-.06,.27))+
        .39*beds*rail+.38*desk*falloff(y-1.035,.2)+
        (.31*lockers+.29*beds+.24*desk)*falloff(y-.337,.19);
      const cavity=.39*sill+.37*pier*falloff(y-3.84,.42)+
        bay*(.34*falloff(y-3.18,.34)+.27*falloff(y-1.14,.26))+
        .34*falloff(z+.49,.65)*falloff(y-3.58,.33)*Math.max(0,-up);
      const shade=occlusion(brush,cavity,contact,up)*(1-.14*beds*falloff(x-4.11,.89));
      // Keep pale bedding below bloom while lifting the aisle-facing rails.
      const light=.25*beds*falloff(x-2.48,1.41)*falloff(y-1.65,1.75)+.41*desk*falloff(y-1.77,1.73)+.25*lockers;
      this.col[k]*=shade*(1+light);
      this.col[k+1]*=shade*(1+.88*light);
      this.col[k+2]*=shade*(1+.62*light);
    }
  }
}

export function barracksWash(mesh:T.Mesh,origin:{x:number;z:number;yaw:number},floor:number){
  // The two pairs of aisle lamps and the porch lanterns share the existing bounce channel.
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)-origin.x,dz=pos.getZ(i)-origin.z;
    const x=Math.abs(dx*c-dz*s),z=dx*s+dz*c,y=pos.getY(i)-floor;
    const porch=falloff(x-2.235,1.95)*falloff(z+.342,1.89)*falloff(y-2.255,1.98);
    const lamps=falloff(x-1.692,2.74)*falloff(y-2.792,2.68)*
      (falloff(z+4.388,2.44)+falloff(z+6.73,2.61));
    bounce.setX(i,bounce.getX(i)+.52*porch+.49*lamps);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Barracks - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
