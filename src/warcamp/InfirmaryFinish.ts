import * as T from 'three/webgpu';
import {mix,smoothstep,texture,uv,vec2} from 'three/tsl';
import {Architecture,finish} from './IronwildArchitecture';
import {chestnutWashV1,falloff,finishRange,ironwildBrushV1,occlusion,type BrushSettings,type IronwildFinish} from './IronwildBrushV1';

import {medicalPalette} from './IronwildMedical';

const brush:BrushSettings={
  ...ironwildBrushV1,
  canvas:{...ironwildBrushV1.canvas,tint:[1.015,.97,.9]},
  brass:{...ironwildBrushV1.brass,tint:[1.05,.96,.86]},
};
const {gold,brass,iron}=medicalPalette;
export class Pavilion extends Architecture {
  override part(...args:Parameters<Architecture['part']>){
    const start=this.vertexCount,c=args[7],style=args[10];
    super.part(...args);
    const surface:IronwildFinish|undefined=c===gold||c===brass||style===finish.brass?'brass':
      c===iron||style===finish.iron?'iron':style===finish.timber||style===finish.end||style===finish.planks?'timber':
      style===finish.cloth?'canvas':undefined;
    if(surface)finishRange(this,start,surface,brush);
  }

  fabric(start:number){
    finishRange(this,start,'canvas',brush);
    for(let i=start*3;i<this.pos.length;i+=3){
      const x=Math.abs(this.pos[i]),y=this.pos[i+1],z=this.pos[i+2];
      // Pool colour beside the stitched ribs and along the green roof binding.
      const roof=falloff(y-4.21+.583*x,.36);
      const rib=falloff(z-Math.round(z/1.95)*1.95,.57);
      const fold=Math.abs(this.nor[i])*falloff(z-3.8,.8)*falloff(y-1.3,1.6);
      const gain=1-roof*(.22*rib+.17*falloff(x-2.62,.32))-.23*fold;
      this.col[i]*=gain;this.col[i+1]*=gain;this.col[i+2]*=gain;
    }
  }

  shade(i:number,x:number,y:number,z:number){
    const front=falloff(z-4,.86);
    const cases=front*falloff(Math.abs(x)-2.13,.87);
    const rack=falloff(x+1.79,.71)*falloff(z+1.85,2.12);
    const shelf=Math.max(falloff(y-.797,.17),falloff(y-1.307,.17),falloff(y-1.817,.17));
    const desk=falloff(x,1.53)*falloff(z+2.88,.87);
    const cot=falloff(x-1.74,.67)*falloff(z+1.24,2);
    const contact=.37*rack*shelf+.38*desk*falloff(y-.92,.18)+.32*cot*falloff(y-.48,.18)+
      .4*cases*falloff(y-.565,.15)+.39*(rack+cot+desk+cases)*falloff(y-.08,.22);
    const cavity=front*(.36*falloff(y-2.65,.4)*falloff(x,2.21)+.24*falloff(Math.abs(x)-1.1,.32))+
      .29*falloff(Math.abs(x)-2.16,.54)*falloff(y-2.42,.47);
    const shade=occlusion(brush,cavity,contact,this.nor[i+1]);
    const glow=.28*cases*falloff(y-1,.89)+.27*desk*falloff(y-1.41,1.14)+.22*rack+.14*cot;
    this.col[i]*=shade*(1+glow);
    this.col[i+1]*=shade*(1+.83*glow);
    this.col[i+2]*=shade*(1+.58*glow);
  }
}

export function pavilionWash(mesh:T.Mesh){
  if(typeof document==='undefined')return;
  const shared=mesh.material as T.MeshStandardNodeMaterial;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode as T.Node<'vec3'>).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode as T.Node<'float'>,brush.timber.roughness,wood.mul(.68));
  mat.name='Infirmary - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
