import * as T from 'three/webgpu';
import {attribute,mix,smoothstep,texture,uv,vec2,vec3} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

// Keep the tavern's fired garnet tiles, copper crest and cherry-red cloth.
// These overrides belong to this hall alone.
const brush:BrushSettings={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.698,.969,1.095]},
  slate:{...ironwildBrushV1.slate,tint:[.77,.945,1.11]},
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

export class AcornHall extends Architecture {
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
      for(let j=start;j<this.vertexCount;j++){
        const k=3*j,run=pos.getX(j-start)*dir;
        const gain=.94-.34*falloff(run+.45,.39)+.18*falloff(run-.405,.15);
        this.col[k]*=gain;this.col[k+1]*=gain;this.col[k+2]*=.26+.74*gain;
      }
    }
  }

  // Run after the district's room and eave occlusion, in building space.
  // Apply the additional shade only at actual intersections.
  shadeHall(barX:number,barZ:number,pier:number,stoveX:number,stoveZ:number){
    this.occlude();
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.24)continue;
      const u=this.pos[k],x=Math.abs(u),y=this.pos[k+1],z=this.pos[k+2];
      const up=this.nor[k+1],front=this.nor[k+2];
      const porch=falloff(z-.71,1.81);
      const post=Math.max(falloff(x-pier,.65),falloff(x-4.958,.68));
      const joint=post*porch*(.33*falloff(y-3.69,.49)+.24*falloff(y-1.17,.31));
      const ledge=falloff(x-2.13,1.02)*falloff(z-.14,.63)*falloff(y-4.49,.36);
      const seal=falloff(x,1.87)*falloff(z+.24,.66)*falloff(y-5.82,1.36);
      const rail=falloff(u-barX,2.93)*falloff(z-barZ-.36,.68);
      const back=falloff(u-barX,2.88)*falloff(z-barZ+1.82,1.14);
      const shelf=Math.max(falloff(y-.79,.18),falloff(y-1.48,.18),falloff(y-2.16,.18));
      const hearth=falloff(u-stoveX,1.91)*falloff(z-stoveZ-.94,1.9)*falloff(y-1.05,1.92);
      const seat=falloff(x-2.813,1.63)*falloff(z+(u<0?4.009:3.745),1.91);
      const foot=falloff(y-.062,brush.contact.radius);
      const contact=foot*(.31*seat+.34*rail+.21*porch*post)+rail*.38*falloff(y-1.013,.18)+.27*back*shelf;
      const cavity=joint+.28*ledge+.26*seal+.23*porch*falloff(y-3.36,.64)*Math.max(0,-up);
      const shade=occlusion(brush,cavity,contact,up);
      // Warm spill across the cut panels and the line of crockery.
      const service=rail*(.26+.51*falloff(y-1.18,.46))+
        back*(.66+.22*falloff(y-1.81,1.35));
      const light=service+.28*seat*falloff(y-.879,.74)+.27*hearth;
      const key=.075*Math.max(0,.7*up+.47*front-.47*this.nor[k]);
      this.col[k]*=shade*(1+light+key);
      this.col[k+1]*=shade*(1+light*.89+key);
      this.col[k+2]*=shade*(1+light*.53+key*.79);
    }
  }
}

// Reuse the projected workshop UVs. The timber quadrant already follows
// each cut's long axis, including the raked braces and the bar staves.
export function acornWash(mesh:T.Mesh,origin:{x:number;z:number;yaw:number},floor:number){
  // The existing bounce channel is already in the indexed mesh. Read the
  // world vertices in hall coordinates so adjacent shops get no spill.
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)-origin.x,dz=pos.getZ(i)-origin.z;
    const u=dx*c-dz*s,z=dx*s+dz*c,y=pos.getY(i)-floor;
    const counter=falloff(u+1.228,3.65)*falloff(z+6.88,1.34)*falloff(y-1.25,1.44);
    const shelves=falloff(u+1.228,3.45)*falloff(z+8.87,1.22)*falloff(y-1.68,2.19);
    const lantern=falloff(Math.abs(u)-4.849,1.96)*falloff(z-1.145,1.82)*falloff(y-2.687,2.13);
    const supper=falloff(Math.abs(u)-2.813,1.77)*falloff(z+3.88,2.01)*falloff(y-1.03,1.36);
    bounce.setX(i,bounce.getX(i)+.39*counter+.48*shelves+.34*lantern+.23*supper);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  // Artisan cell 2 is the roof. Leave the red canvas and crest alone.
  const trim=attribute('trimUV','vec2');
  const roof=smoothstep(.497,.51,trim.x).mul(smoothstep(.74,.751,trim.x).oneMinus())
    .mul(smoothstep(.66,.68,trim.y));
  const pigment=mix(vec3(1),vec3(.66,.78,.9),roof);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1)).mul(pigment);
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Copper Acorn · chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
