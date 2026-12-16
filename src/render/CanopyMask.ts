import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping } from 'three/webgpu';
import { clamp, mulberry32, TAU } from '../core/math';

/** A single channel of coverage for the gaps between leaf clusters.
 * The foliage colours and normal directions come from the mesh. */
export function canopyMask() {
  const n=256, random=mulberry32(26833), data=new Uint8Array(n*n);
  const pack=(v:number)=>Math.round(clamp(v,0,1)*255);
  function leaf(x:number,y:number,angle:number,r:number,w:number,value:number) {
    const c=Math.cos(angle),s=Math.sin(angle), l=Math.ceil(r);
    for(let j=-l;j<=l;j++)for(let i=-l;i<=l;i++) {
      const t=(c*i+s*j)/r, d=(c*j-s*i)/w;
      const width=1-Math.abs(t)*(.63+.37*Math.abs(t));
      if(Math.abs(d)>width)continue;
      const k=((Math.round(y)+j)&255)*n+((Math.round(x)+i)&255);
      data[k]=pack(value*(.8+.18*t));
    }
  }
  for(let i=0;i<142;i++){
    const x=random()*n, y=random()*n, a=TAU*random(), r=5.9+random()*5.7;
    const tone=.36+random()*.32;
    for(let j=0;j<7;j++) {
      const theta=a+(j===6?0:(j%2?1:-1)*(.64+.51*random()));
      const reach=r*(.46*j-1.6);
      leaf(x+Math.cos(a)*reach+Math.cos(theta)*r*.64,
        y+Math.sin(a)*reach+Math.sin(theta)*r*.64,
        theta,r*(.76+.33*random()),r*(.29+.17*random()),tone+.033*(j-2));
    }
  }
  const tile=new DataTexture(data,n,n,RedFormat);
  tile.wrapS=tile.wrapT=RepeatWrapping;
  tile.magFilter=LinearFilter;
  tile.minFilter=LinearMipmapLinearFilter;
  tile.generateMipmaps=true;
  tile.needsUpdate=true;
  return tile;
}
