import * as THREE from 'three/webgpu';

// Collapse the shared edge of neighbouring triangles without welding across
// normal, colour or light seams. The original triangle order is the LOD order.
export function indexFaces(g:THREE.BufferGeometry){
  const attrs=Object.values(g.attributes) as THREE.BufferAttribute[];
  const count=attrs[0].count,ids=new Uint32Array(count);
  let used=0;
  for(let i=0;i<count;i++){
    let found=-1;
    search:for(let j=i-1;j>=Math.max(0,i-5);j--){
      const id=ids[j];
      for(const a of attrs){
        const n=a.itemSize;
        for(let k=0;k<n;k++)if(a.array[i*n+k]!==a.array[id*n+k])continue search;
      }
      found=id;break;
    }
    if(found>=0){ids[i]=found;continue;}
    ids[i]=used;
    for(const a of attrs){
      const n=a.itemSize;
      for(let k=0;k<n;k++)a.array[used*n+k]=a.array[i*n+k];
    }
    used++;
  }
  for(const [name,a] of Object.entries(g.attributes))
    g.setAttribute(name,new THREE.BufferAttribute(a.array.slice(0,used*a.itemSize),a.itemSize,a.normalized));
  g.setIndex(new THREE.BufferAttribute(used<65536?new Uint16Array(ids):ids,1));
}
