import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.88,.81,.84]},
  slate:{...ironwildBrushV1.slate,tint:[.78,.97,1.06]},
  masonry:{...ironwildBrushV1.masonry,tint:[1.02,1.04,1.08]},
  plaster:{...ironwildBrushV1.plaster,tint:[1.06,1.04,.98]},
  brass:{...ironwildBrushV1.brass,tint:[.91,.85,.89]},
};
const finishes:Record<number,IronwildFinish>={
  [finish.timber]:'timber',[finish.planks]:'timber',[finish.end]:'timber',
  [finish.stone]:'masonry',[finish.slate]:'slate',[finish.roof]:'slate',
  [finish.brass]:'brass',[finish.copper]:'brass',[finish.iron]:'iron',
  [finish.steel]:'iron',[finish.cloth]:'canvas',[finish.plaster]:'plaster'
};

export class LodgeHall extends Architecture {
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

  // Retain the existing shingle lip shading and the guild seal's ivory highlights.
  shadeLodge(crestFirst:number,crestEnd:number,shelf:number){
    for(let k=0;k<this.pos.length;k+=3){
      if((k>=3*crestFirst&&k<3*crestEnd)||this.col[k]>1.18)continue;
      const u=this.pos[k],x=Math.abs(u),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const pier=falloff(x-3.12,.84)*falloff(z+.88,.94);
      const brace=falloff(z+.81,.79)*falloff(x-2.47,1.37)*falloff(y-3.69,.57);
      const wall=falloff(x-3.16,.61)*falloff(z+5.29,5.32);
      const desk=falloff(u+2.36,1.06)*falloff(z+3.78,1.86);
      const rack=falloff(u-2.57,1.04)*falloff(z+4.08,2.19);
      const stand=falloff(x-(x<.905?0:1.81),.89)*falloff(z-shelf,.83);
      const board=falloff(u+4.39,1.44)*falloff(z+1.36,.56);
      const contact=pier*(.46*falloff(y-.96,.24)+.39*falloff(y-.09,.33))+
        (.37*stand+.32*desk+.36*rack)*falloff(y-.09,.28)+
        .41*desk*falloff(y-.85,.17)+.33*stand*falloff(y-1.21,.21);
      const cavity=.32*brace+.36*pier*falloff(y-3.87,.36)+
        wall*(.44*falloff(y-3.78,.62)+.29*falloff(y-1.36,.28))+
        .35*falloff(z+.12,.53)*falloff(y-4.63,.29)*falloff(x,3.45)+
        .26*board*falloff(y-1.99,.29);
      const shade=occlusion(brush,cavity,contact,up);
      const light=.39*desk*falloff(y-1.24,1.14)+.32*rack*falloff(y-1.36,1.48)+
        .24*stand*falloff(y-1.18,.87)+.16*board;
      this.col[k]*=shade*(1+light);
      this.col[k+1]*=shade*(1+.83*light);
      this.col[k+2]*=shade*(1+.54*light);
    }
  }
}

export function lodgeWash(mesh:T.Mesh,origin:{x:number;z:number;yaw:number},floor:number){
  // Bake spill from the existing lanterns into the workshop light channel.
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)-origin.x,dz=pos.getZ(i)-origin.z;
    const u=dx*c-dz*s,x=Math.abs(u),z=dx*s+dz*c,y=pos.getY(i)-floor;
    const porch=falloff(x,2.84)*falloff(z+.413,1.73)*falloff(y-3.444,1.82);
    const lamps=falloff(x-2.187,1.91)*falloff(y-3.159,2.61)*
      (falloff(z+1.582,2.18)+falloff(z+5.265,2.32)+falloff(z+8.694,2.08));
    const desk=falloff(u+2.48,1.51)*falloff(z+2.98,1.98)*falloff(y-1.43,1.44);
    bounce.setX(i,bounce.getX(i)+.38*porch+.41*lamps+.36*desk);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Lodge - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
