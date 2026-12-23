import * as T from 'three/webgpu';
import { pivot, type PistolSpin } from './PistolSpin';

// Two tapered glints follow the outer edge of a fast spin. The arc is
// sampled analytically, so seeking a clip never connects unrelated frames.
const steps=18;
export class SpinGlint extends T.Mesh<T.BufferGeometry,T.MeshBasicMaterial> {
  private readonly points=new T.BufferAttribute(new Float32Array((steps+1)*12),3);
  constructor(){
    super(new T.BufferGeometry(),new T.MeshBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    }));
    this.frustumCulled=false;
    this.visible=false;
    this.position.copy(pivot);
    const colors:number[]=[],indices:number[]=[];
    for(let i=0;i<=steps;i++){
      const a=.55*(1-i/steps)**1.4;
      for(const k of [0,1,.85,.3])colors.push(1,1,1,k*a);
      if(i)for(const j of [4*i-4,4*i-2])indices.push(j,j+1,j+4,j+1,j+5,j+4);
    }
    this.geometry.setAttribute('position',this.points);
    this.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    this.geometry.setIndex(indices);
  }
  sample(spin:PistolSpin){
    const speed=Math.abs(spin.speed);
    this.visible=speed>1&&spin.spread>.96;
    if(!this.visible)return;
    this.material.color.setHex(spin.tint);
    this.material.opacity=T.MathUtils.smoothstep(speed,1,4);
    const sweep=Math.sign(spin.speed)*Math.min(1.49,speed*.24);
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      const angle=spin.angle+.46-sweep*(t+.035);
      const y=Math.sin(angle),z=-Math.cos(angle),width=1-t;
      const edge=.141+.003*t;
      this.points.setXYZ(i*4,0,y*(edge-.012*width),z*(edge-.012*width));
      this.points.setXYZ(i*4+1,0,y*edge,z*edge);
      this.points.setXYZ(i*4+2,0,y*(edge+.004),z*(edge+.004));
      this.points.setXYZ(i*4+3,0,y*(edge+.004+.002*width),z*(edge+.004+.002*width));
    }
    this.points.needsUpdate=true;
  }
}
