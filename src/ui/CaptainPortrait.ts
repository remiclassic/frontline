import { Color, Matrix4, Vector3, type BufferGeometry } from 'three/webgpu';
import { appearanceOf, faceWidth, type Appearance } from '../core/Captain';
import { characterKit } from '../render/creatures/Species';
import { mat4 } from '../render/creatures/Fox';

// Rasterize the small, flat-shaded bust once per look. No second GPU
// context, frame readback or player-identifying data in the cache key.
const cache=new Map<string,string>();
export function captainPortrait(c:Appearance){
  const p=appearanceOf(c),key=JSON.stringify(p);
  const hit=cache.get(key);
  if(hit)return hit;
  const canvas=document.createElement('canvas'),n=192;
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  if(!ctx)return '';
  const kit=characterKit(p.species,0,'nwc',false,null,p);
  const pixels=ctx.createImageData(n,n),depth=new Float32Array(n*n).fill(Infinity);
  const view=mat4(0,0,0,.065,-.26,0);
  const head=view.clone().scale(new Vector3(faceWidth(p),1,1));
  const pieces:[BufferGeometry,Matrix4][]=[[kit.head,head]];
  kit.ears.forEach((ear,i)=>{
    const [x,y,z]=kit.earPos,[rx,ry,rz]=kit.earRest,s=i?-1:1;
    const tilt=p.ears==='flared'?s*.38:p.ears==='tilted'&&!i?(p.species==='rabbit'?1.22:.6):0;
    const m=mat4(x*s,y,z,rx-.12,(ry+.12)*s,(rz-.2)*s-tilt);
    const scale=new Vector3(...kit.earScale);
    scale.y*=p.ears==='long'?1.2:p.ears==='short'?.74:1;
    pieces.push([ear,head.clone().multiply(m.scale(scale))]);
  });
  let top=.32,width=.22;
  const point=new Vector3();
  for(const [g,m] of pieces){
    const pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(m);
      top=Math.max(top,point.y);
      width=Math.max(width,Math.abs(point.x));
    }
  }
  const scale=n*.94/Math.max(2*width,top+.085);
  const body=view.clone().multiply(mat4(0,-kit.headY/kit.headScale,0,0,0,0,1/kit.headScale));
  pieces.push([kit.torso,body]);
  const [a,b,d]=[new Vector3(),new Vector3(),new Vector3()];
  const light=new Vector3(-.45,.75,-.75).normalize(),normal=new Vector3(),color=new Color();
  for(const [g,m] of pieces){
    const {position,normal:norm,color:col}=g.attributes;
    function project(v:Vector3,i:number){
      v.fromBufferAttribute(position,i).applyMatrix4(m);
      v.x=n*.5+v.x*scale;
      v.y=n*.04+(top-v.y)*scale;
    }
    for(let i=0;i<position.count;i+=3){
      project(a,i);project(b,i+1);project(d,i+2);
      const area=(b.y-d.y)*(a.x-d.x)+(d.x-b.x)*(a.y-d.y);
      if(Math.abs(area)<.0001)continue;
      const dark=.56+.86*Math.max(0,normal.fromBufferAttribute(norm,i).transformDirection(m).dot(light));
      const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,d.x))),x1=Math.min(n-1,Math.max(a.x,b.x,d.x));
      const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,d.y))),y1=Math.min(n-1,Math.max(a.y,b.y,d.y));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((b.y-d.y)*(x-d.x)+(d.x-b.x)*(y-d.y))/area;
        const v=((d.y-a.y)*(x-d.x)+(a.x-d.x)*(y-d.y))/area,w=1-u-v;
        if(Math.min(u,v,w)<-1e-6)continue;
        const z=u*a.z+v*b.z+w*d.z,k=y*n+x;
        if(z>=depth[k])continue;
        depth[k]=z;
        const mix=(j:number)=>u*col.array[i*3+j]+v*col.array[i*3+3+j]+w*col.array[i*3+6+j];
        color.setRGB(mix(0),mix(1),mix(2)).multiplyScalar(dark).convertLinearToSRGB();
        pixels.data[4*k]=color.r*255;pixels.data[4*k+1]=color.g*255;
        pixels.data[4*k+2]=color.b*255;pixels.data[4*k+3]=255;
      }
    }
  }
  ctx.putImageData(pixels,0,0);
  const url=canvas.toDataURL();
  if(cache.size>=12)cache.delete(cache.keys().next().value!);
  cache.set(key,url);
  return url;
}
