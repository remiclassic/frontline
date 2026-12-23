import * as T from 'three/webgpu';
import {METAL,CLOTH} from './FoxSculpt';

// Top-left pixel coordinates in the SVG. All charts keep a 16px gutter.
// Bilateral surfaces intentionally share strokes. No runtime world projection.
export type Chart=[tile:number,u:number,v:number];
export function atlasUV(tile:number,u:number,v:number):[number,number]{
  const width=tile===0||tile===4||tile===8?1024:512;
  const unit=(x:number)=>Math.min(1,Math.max(0,x));
  return [(tile%4*512+16+(width-32)*unit(u))/2048,
    1-(Math.floor(tile/4)*512+16+480*unit(v))/2048];
}

// Legacy pieces use shared trim sheets, parameterized once before skinning.
// Independent source triangle corners can select their best projection.
export function mapGarment(g:T.BufferGeometry,part:string,charts?:Map<number,Chart>,reserveGloves=false){
  const place=(tile:number,u:number,v:number)=>atlasUV(tile,u,reserveGloves&&part==='glove'&&tile===12?v*.44:v);
  if(g.hasAttribute('uv'))return;
  const p=g.attributes.position,tag=g.attributes.pilotPaint;
  if(!p.count||!tag)return;
  const a=new Float32Array(p.count*2);
  const box=new T.Box3().setFromBufferAttribute(p as T.BufferAttribute);
  const size=box.getSize(new T.Vector3()).max(new T.Vector3(.001,.001,.001));
  const base=new T.Vector3(),pos=new T.Vector3(),face=new T.Vector3(),edge=new T.Vector3();
  for(let i=0;i<p.count;i++){
    const authored=charts?.get(i);
    if(authored){a.set(place(...authored),i*2);continue;}
    pos.fromBufferAttribute(p,i);
    const x=pos.x,y=pos.y;
    pos.sub(box.min).divide(size);
    const kind=tag.getX(i);
    let tile=kind===METAL?7:kind===CLOTH||part==='cape'?15:part==='boot'?14:part==='body'?13:12;
    if(part==='head'||part==='lid')tile=6;
    let u=pos.x,v=1-pos.y;
    if(part==='body'){
      u=.5+x*1.64;v=.78-y*1.18;
    }
    if(!g.index&&i%3===0&&i+2<p.count){
      base.fromBufferAttribute(p,i);
      face.fromBufferAttribute(p,i+1).sub(base).cross(edge.fromBufferAttribute(p,i+2).sub(base));
    }
    if(!g.index){
      if(Math.abs(face.y)>Math.max(Math.abs(face.z),Math.abs(face.x)))v=pos.z;
      else if(Math.abs(face.x)>Math.abs(face.z))u=pos.z;
    }
    a.set(place(tile,u,v),i*2);
  }
  g.setAttribute('uv',new T.BufferAttribute(a,2));
}

export function mapTail(g:T.BufferGeometry,columns:number,rows:number){
  const a=new Float32Array(g.attributes.position.count*2);
  for(let r=0;r<=rows;r++)for(let i=0;i<columns;i++){
    // Mirror about the spine and belly to keep the wrap edge continuous.
    a.set(atlasUV(4,r/rows,1-Math.abs(2*i/columns-1)),2*(r*columns+i));
  }
  g.setAttribute('uv',new T.BufferAttribute(a,2));
}

export const paintURL=new URL('./FoxPaint.svg',import.meta.url).href;

// Export the bound mesh's actual islands, including the animated parts.
export function uvGuide(meshes:Iterable<T.BufferGeometry>){
  const edges=new Set<string>();
  for(const g of meshes){
    const uv=g.attributes.uv;
    if(!uv)continue;
    const count=Math.min(g.index?.count??uv.count,g.drawRange.count);
    const points=Array.from({length:uv.count},(_,i)=>
      (2048*uv.getX(i)).toFixed(1)+' '+(2048*(1-uv.getY(i))).toFixed(1));
    for(let i=0;i<count;i++){
      const j=i%3===2?i-2:i+1;
      const a=points[g.index?.getX(i)??i],b=points[g.index?.getX(j)??j];
      if(a!==b)edges.add(a<b?'M'+a+'L'+b:'M'+b+'L'+a);
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><path stroke="#128199" stroke-width=".7" fill="none" d="'+[...edges].join('')+'"/></svg>';
}

export function paintMap(checker=false){
  const t=new T.TextureLoader().load(checker?new URL('./FoxGrid.svg',import.meta.url).href:paintURL);
  t.name=checker?'Fox UV grid':'Fox paint · V8.6';
  t.colorSpace=T.SRGBColorSpace;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  t.anisotropy=4;t.generateMipmaps=true;
  return t;
}
