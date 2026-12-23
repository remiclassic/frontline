import * as T from 'three/webgpu';
import { attribute, mix, texture, vertexColor } from 'three/tsl';
import type { Paint } from '../core/Lacquer';
import { patternPixels, pigments, printBlock, tileSize } from './LacquerArt';
import { equipmentMaterial } from './viewmodel/Surfaces';
import type { Model } from './viewmodel/Equipment';

/** Apply the print in model space, projecting each flat face along its
 * dominant normal. Positions, light animations and silhouettes stay intact.
 * Batched actors sample the same design in their existing colour stream. */
function surface(g:T.BufferGeometry,paint:Paint,studio:boolean){
  const {position:p,normal:n,color:c}=g.attributes;
  if(!g.boundingBox)g.computeBoundingBox();
  const size=g.boundingBox!.getSize(new T.Vector3());
  const vertical=size.y>size.z;
  const period=Math.min(.122,Math.max(.057,Math.max(size.y,size.z)*.112));
  const palette=pigments(paint).map(hex=>new T.Color(hex)),ink=printBlock(paint);
  const uv=studio?new Float32Array(p.count*3):null;
  const tile=(f:number)=>Math.floor((f-Math.floor(f))*tileSize);
  for(let j=0;j<p.count;j+=3){
    const x=Math.abs(n.getX(j)),y=Math.abs(n.getY(j)),z=Math.abs(n.getZ(j));
    const side=x>=y&&x>=z;
    let u=0,v=0;
    for(let i=j;i<j+3;i++){
      const a=vertical&&y<=Math.max(x,z)?p.getY(i):z<=Math.max(x,y)?p.getZ(i):p.getX(i);
      const b=side?(vertical?p.getZ(i):p.getY(i)):vertical&&y<z?p.getX(i):y>=z?p.getX(i):p.getY(i);
      const s=.5+a/period,t=.5-b/period;
      u+=s;v+=t;
      if(uv){uv[3*i]=s;uv[3*i+1]=t;}
    }
    const channel=ink[tile(v/3)*tileSize+tile(u/3)];
    for(let i=j;i<j+3;i++){
      const r=c.getX(i),green=c.getY(i),b=c.getZ(i),light=Math.max(r,green,b);
      // Preserve luminous story art, deep recesses and hand-painted highlights.
      if(light>1.03)continue;
      const gilt=r>green*1.32&&green>b*1.45&&r>.42;
      const dye=palette[gilt?1:studio?0:channel];
      const gain=light<.018?.4:light<.058?.72:1;
      if(uv)uv[3*i+2]=gilt?0:gain*.95;
      c.setXYZ(i,dye.r*gain,dye.g*gain,dye.b*gain);
    }
  }
  c.needsUpdate=true;
  if(uv)g.setAttribute('lacquer',new T.BufferAttribute(uv,3));
}

/** Field pieces can be shared by every member of a squad. Copy only when
 * a paint is selected, keeping any previous wardrobe's colours untouched. */
const copies=new WeakMap<T.BufferGeometry,WeakMap<Paint,T.BufferGeometry>>();
export function paintedProp(source:T.BufferGeometry,paint?:Paint){
  if(!paint)return source;
  let variants=copies.get(source);
  if(!variants)copies.set(source,variants=new WeakMap());
  let g=variants.get(paint);
  if(!g){
    g=source.clone();
    surface(g,paint,false);
    variants.set(paint,g);
  }
  return g;
}

/** The studio owns its meshes. Restore their exact vertex colours when
 * changing wardrobes without touching charms or separate loot ornaments. */
export class LacquerSurface{
  constructor(private readonly shimmer?:Parameters<typeof equipmentMaterial>[0]){}
  private applied=new Map<Model,{key:string;remove:()=>void}>();
  show(model:Model,paint?:Paint){
    const previous=this.applied.get(model);
    const key=paint&&[paint.id,paint.motif,...paint.colors].join('.');
    if(previous?.key===key)return;
    previous?.remove();
    this.applied.delete(model);
    if(!paint||!key)return;
    const data=new Uint8Array(patternPixels(paint).buffer);
    const tile=new T.DataTexture(data,tileSize,tileSize);
    tile.colorSpace=T.SRGBColorSpace;
    tile.wrapS=tile.wrapT=T.RepeatWrapping;
    tile.magFilter=T.LinearFilter;
    tile.minFilter=T.LinearMipmapLinearFilter;
    tile.generateMipmaps=true;tile.anisotropy=4;tile.needsUpdate=true;
    const material=equipmentMaterial(this.shimmer),uv=attribute('lacquer','vec3');
    // The mix already reads the vertex colour. Three's default second
    // multiplication would tint the pale embroidery with the ground dye.
    material.vertexColors=false;
    material.colorNode=mix(vertexColor().xyz,texture(tile,uv.xy).rgb,uv.z);
    const restore=[model.mesh,...model.mag?[model.mag]:[]].map(m=>{
      const g=m.geometry,original=m.material,c=g.attributes.color,base=c.array.slice();
      surface(g,paint,true);
      m.material=material;
      return ()=>{
        m.material=original;
        c.array.set(base);c.needsUpdate=true;
        g.deleteAttribute('lacquer');
      };
    });
    this.applied.set(model,{key,remove(){
      for(const clear of restore)clear();
      material.dispose();tile.dispose();
    }});
  }
  dispose(){
    for(const entry of this.applied.values())entry.remove();
    this.applied.clear();
  }
}
