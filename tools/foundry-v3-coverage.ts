import {it} from 'vitest';
import * as T from 'three/webgpu';
import {writeFileSync} from 'node:fs';
import {world} from '../tests/harness';
import {CAMP_MAP} from '../src/warcamp/Settlement';

// Front-facing triangle samples before depth rejection. No game renderer
// instrumentation, no dependence on GPU vendor counters.
it('rasterizes the static foundry batch at the review camera',()=>{
 const {builder,terrain}=world('warcamp',CAMP_MAP);
 const mesh=builder.scenery.getObjectByName('Ironwild Foundry') as T.Mesh;
 const g=mesh.geometry,p=g.attributes.position,index=g.index!;
 const w=1152,h=648,counts=new Uint16Array(w*h);
 const cam=new T.PerspectiveCamera(45,w/h,7,200);
 const floor=terrain.heightAt(36.2,-24.5);
 cam.position.set(39.5,floor+7,-3.5);cam.lookAt(39.5,floor+4.65,-24.5);cam.updateMatrixWorld();
 const xy=Array.from({length:p.count},(_,i)=>{
   const v=new T.Vector3().fromBufferAttribute(p,i).project(cam);
   return [(1+v.x)*w*.5,(1+v.y)*h*.5];
 });
 const cross=([a,b]:number[],[c,d]:number[],x:number,y:number)=>(c-a)*(y-b)-(d-b)*(x-a);
 for(let j=0;j<index.count;j+=3){
   const a=xy[index.getX(j)],b=xy[index.getX(j+1)],c=xy[index.getX(j+2)];
   if(cross(a,b,c[0],c[1])<=0)continue;
   const lo=(k:number)=>Math.max(0,Math.floor(Math.min(a[k],b[k],c[k])));
   const hi=(k:number)=>Math.min(k?h:w,Math.ceil(Math.max(a[k],b[k],c[k])));
   const x1=hi(0),y1=hi(1);
   for(let y=lo(1);y<y1;y++)for(let x=lo(0);x<x1;x++){
     const u=x+.5,v=y+.5;
     if(cross(a,b,u,v)>=0&&cross(b,c,u,v)>=0&&cross(c,a,u,v)>=0)counts[y*w+x]++;
   }
 }
 const pixels=counts.filter(x=>x>0).length,fragments=counts.reduce((a,b)=>a+b,0);
 writeFileSync('docs/warcamp/foundry/v3/'+(process.env.FOUNDRY_PASS||'v3')+'-coverage.json',
  JSON.stringify({triangles:index.count/3,pixels,fragments,ratio:fragments/pixels},null,2));
},30000);
