import { BufferAttribute, BufferGeometry, Mesh } from 'three/webgpu';
import { damp } from '../../core/math';

interface Cut {coat:BufferGeometry; belt?:BufferGeometry; back?:BufferGeometry}
const cuts=new WeakMap<BufferGeometry,Cut>();

// The tailor records triangle ranges before paint and faction overrides.
// Split the finished, non-indexed cut only once. Mid-distance actors keep
// the original single piece. Custom outfits can omit either or both loads.
function cut(g:BufferGeometry):Cut{
  const cached=cuts.get(g);
  if(cached)return cached;
  const seam=g.userData.seams;
  const count=g.attributes.position.count;
  if(!seam||seam.belt===count||g.index)return {coat:g};
  function section(start:number,end:number,y=0,z=0){
    const part=new BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes)){
      const size=attr.itemSize;
      const data=attr.array.slice(start*size,end*size);
      part.setAttribute(name,new BufferAttribute(data,size,attr.normalized));
    }
    if(y||z)part.translate(0,-y,-z);
    part.computeBoundingSphere();
    return part;
  }
  const parts={
    coat:section(0,seam.belt),
    belt:seam.back>seam.belt?section(seam.belt,seam.back,.061,-.12):undefined,
    back:count>seam.back?section(seam.back,count,.47,.138):undefined
  };
  cuts.set(g,parts);
  return parts;
}

export class LoadJoints{
  private readonly parts:Cut;
  readonly belt?:Mesh;
  readonly back?:Mesh;
  private rise=0;
  private bank=0;
  constructor(private coat:Mesh,suspended:boolean){
    this.parts=suspended?cut(coat.geometry):{coat:coat.geometry};
    const mount=(name:string,geometry:BufferGeometry,y:number,z:number)=>{
      const mesh=new Mesh(geometry,coat.material);
      mesh.name=name;mesh.castShadow=true;
      mesh.position.set(0,y,z);
      coat.add(mesh);
      return mesh;
    };
    coat.geometry=this.parts.coat;
    if(this.parts.belt)this.belt=mount('Belt gear',this.parts.belt,.061,-.12);
    if(this.parts.back)this.back=mount('Pack',this.parts.back,.47,.138);
  }
  detail(level:0|1,torso:BufferGeometry){
    this.coat.geometry=level?torso:this.parts.coat;
    if(this.back)this.back.visible=!level;
    if(this.belt)this.belt.visible=!level;
    if(level)this.rise=this.bank=0;
  }
  pose(dt:number,load:number,turn:number,accel:number,side:number,free:number,heavy:boolean){
    if(!this.back&&!this.belt)return;
    // Start from the spring-filtered coat response. The pack follows a
    // longer arc from the shoulders. Belt tools answer the hip first.
    this.rise=damp(this.rise,load+accel*.24,heavy?12:17,dt);
    this.bank=damp(this.bank,turn-side*.12,heavy?10:15,dt);
    const back=this.back, belt=this.belt;
    if(back){
      back.position.y=.47+.014*this.rise*free;
      back.rotation.set(-.094*this.rise*free,.11*this.bank*free,.15*this.bank*free);
    }
    if(belt){
      belt.position.y=.061+.006*load*free;
      belt.rotation.set((.059*load-.023*this.rise)*free,-.085*turn*free,-.056*this.bank*free);
    }
  }
}
