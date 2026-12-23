import {DataTexture,LinearFilter,RedFormat} from 'three/webgpu';
import type {BufferGeometry} from 'three/webgpu';
import type {Collider} from '../world/Colliders';

// Sample the local skyline once per vertex when building a field. Only
// substantial permanent walls cast this diffuse shade. A thin bridge, door
// or travelling lift must never leave a dark imprint on the ground below it.
export function atlasShelter(span:number,solids:readonly Collider[]){
  const scale=Math.min(.8,896/span),n=Math.ceil(span*scale)+14,half=n>>1;
  const height=new Float32Array(n*n).fill(-1000);
  for(const c of solids){
    if(c.y1-c.y0<2.4||c.trunk||c.r<.9)continue;
    const x0=Math.max(0,Math.ceil(c.bx0*scale)+half),z0=Math.max(0,Math.ceil(c.bz0*scale)+half);
    const x1=Math.min(n-1,Math.floor(c.bx1*scale)+half),z1=Math.min(n-1,Math.floor(c.bz1*scale)+half);
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const x=(i-half)/scale-c.x,z=(j-half)/scale-c.z;
      if(c.kind ? x*x+z*z>c.r*c.r :
        Math.abs(x*c.c-z*c.s)>c.hx||Math.abs(x*c.s+z*c.c)>c.hz)continue;
      height[j*n+i]=Math.max(height[j*n+i],c.y1);
    }
  }
  const cover=(d:number)=>d<=0?0:d/(d+4);
  const paint=(geo:BufferGeometry)=>{
    const p=geo.attributes.position.array,c=geo.attributes.color.array,v=geo.attributes.normal.array;
    for(let i=0;i<p.length;i+=3){
      if(c[i]>1||c[i+1]>1||c[i+2]>1)continue;
      const x=Math.round(p[i]*scale+v[i]*.72)+half,z=Math.round(p[i+2]*scale+v[i+2]*.72)+half;
      if(x<5||z<5||x>=n-5||z>=n-5)continue;
      const y=p[i+1]+.54,k=x+n*z;
      const close=cover(height[k-2]-y)+cover(height[k+2]-y)+cover(height[k-2*n]-y)+cover(height[k+2*n]-y);
      const far=cover(height[k-4*n-4]-y)+cover(height[k-4*n+4]-y)+cover(height[k+4*n-4]-y)+cover(height[k+4*n+4]-y);
      const shade=close*.106+far*.058;
      c[i]*=1-shade;c[i+1]*=1-shade*.88;c[i+2]*=1-shade*.65;
    }
  };
  function skyline(){
    const pixels=new Uint8Array(n*n);
    for(let i=0;i<height.length;i++)pixels[i]=Math.max(0,Math.min(255,height[i]*2));
    const texture=new DataTexture(pixels,n,n,RedFormat);
    texture.magFilter=texture.minFilter=LinearFilter;
    texture.unpackAlignment=1;
    texture.needsUpdate=true;
    return {texture,scale:scale/n,origin:(half+.5)/n};
  }
  return {paint,skyline};
}
