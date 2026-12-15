import * as T from 'three/webgpu';
import { clamp, lerp, smoothstep } from '../../core/math';
import { tailSections } from './Tails';

export type TailProfile = [x:number,y:number,z:number,radius:number][][];
const brush:TailProfile=[0,1,2].map(part=>tailSections('fox',part).map(([y,z,r])=>[0,y,z,r]));
const toCloth=new T.Matrix4(), local=new T.Matrix4();

/** Sweep the posed cross-sections in the fabric's frame. Project along
 * a diagonal so the train rides up and back together, letting the tail
 * extend beyond the hem without stretching the cloth out to its tip. */
export class TailClearance {
  private readonly points:T.Vector3[][];
  private readonly tuft:number;
  readonly up=.64;
  readonly back=Math.sqrt(1-this.up*this.up);
  constructor(private readonly tail:T.Object3D,private readonly profile:TailProfile=brush){
    this.points=profile.map(part=>part.map(()=>new T.Vector3()));
    const end=profile.at(-1)!, radius=end.at(-1)![3];
    this.tuft=end.length>1&&radius>2*end.at(-2)![3]?radius:0;
  }

  update(cloth:T.Object3D){
    cloth.updateWorldMatrix(true,false);
    toCloth.copy(cloth.matrixWorld).invert();
    this.tail.updateWorldMatrix(true,true);
    let joint=this.tail;
    for(let part=0;part<this.profile.length;part++){
      local.multiplyMatrices(toCloth,joint.matrixWorld);
      const stations=this.profile[part];
      for(let i=0;i<stations.length;i++){
        const [x,y,z]=stations[i],p=this.points[part][i].set(x,y,z).applyMatrix4(local);
        p.set(p.x,p.y*this.back-p.z*this.up,p.z*this.back+p.y*this.up);
      }
      joint=joint.children[0];
    }
  }

  lift(x:number,y:number,z:number,halfWidth=0){
    const across=y*this.back-z*this.up, depth=z*this.back+y*this.up;
    let push=0;
    for(let part=0;part<this.points.length;part++){
      const section=this.points[part], profile=this.profile[part];
      for(let i=1;i<section.length;i++){
        const a=section[i-1], b=section[i], dx=b.x-a.x, dy=b.y-a.y;
        // A rigid span shares one displacement across its entire width.
        const span=dx*dx+dy*dy;
        const t=halfWidth&&Math.abs(dy)>.001?clamp((across-a.y)/dy,0,1):
          span>1e-6?clamp(((x-a.x)*dx+(across-a.y)*dy)/span,0,1):Number(b.z>a.z);
        const px=Math.max(0,Math.abs(x-a.x-dx*t)-halfWidth), py=across-a.y-dy*t, distanceSq=px*px+py*py;
        // Even a narrow tail can enter between two widely spaced cloth rows.
        const radius=lerp(profile[i-1][3],profile[i][3],t);
        const reach=Math.max(.24,radius+.15);
        if(distanceSq>=reach*reach)continue;
        const surface=lerp(a.z,b.z,t)+radius*(1-.67*distanceSq/(reach*reach))+.052;
        const falloff=1-smoothstep(radius*.93,reach,Math.sqrt(distanceSq));
        push=Math.max(push,(surface-depth)*falloff);
      }
    }
    // The tuft can hook back toward the fabric. Cover the rounded end as
    // well as the nearest point along the projected centre line.
    if(this.tuft){
      const tip=this.points.at(-1)!.at(-1)!;
      const dx=Math.max(0,Math.abs(x-tip.x)-halfWidth);
      const distance=Math.sqrt(dx*dx+(across-tip.y)**2);
      const reach=halfWidth?.38:.30;
      push=Math.max(push,(tip.z+this.tuft+.068-depth)*(1-smoothstep(.13,reach,distance)));
    }
    return push;
  }
}
