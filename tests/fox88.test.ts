import * as T from 'three/webgpu';
import {describe,expect,it} from 'vitest';
import {foxEar} from '../src/dev/FoxEar';
import {portrait} from '../src/dev/FoxPortrait';
import {FoxBrush} from '../src/dev/FoxBrush';
import {tailJoint} from '../src/render/creatures/Tails';

describe('Ink 8.8 anatomy',()=>{
  it.each([1,2,3])('E%i is a closed outward shell at every level',profile=>{
    for(const level of [1,2,3,4])for(const side of [-1,1]){
      const g=foxEar(level,side,profile),pos=g.attributes.position;
      const ids=g.index!,edges=new Map<string,number>();
      const points=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));
      let volume=0,area=Infinity;
      for(let i=0;i<ids.count;i+=3){
        const a=ids.getX(i),b=ids.getX(i+1),c=ids.getX(i+2);
        for(const [j,k] of [[a,b],[b,c],[c,a]]){
          const key=j+'-'+k;edges.set(key,(edges.get(key)??0)+1);
        }
        const normal=points[b].clone().sub(points[a]).cross(points[c].clone().sub(points[a]));
        area=Math.min(area,normal.length());
        volume+=points[a].dot(normal)/6;
      }
      // Detect folded or pierced cartilage at each horizontal cross section.
      const columns=[0,14,20,26,32][level];
      const signed=(a:T.Vector3,b:T.Vector3,c:T.Vector3)=>
        (b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
      for(let start=1;start<pos.count-1;start+=columns){
        const p=(i:number)=>points[start+i%columns];
        for(let i=0;i<columns;i++)for(let j=i+2;j<columns;j++){
          const a=p(i),b=p(i+1),c=p(j),d=p(j+1);
          if(signed(a,b,c)*signed(a,b,d)<0&&signed(c,d,a)*signed(c,d,b)<0)
            throw Error('Shell crossing at level '+level+' and height '+a.y);
        }
      }
      expect(area).toBeGreaterThan(1e-10);
      expect(volume).toBeGreaterThan(.00035);
      expect([...edges.entries()].every(([key,n])=>n===1&&edges.has(key.split('-').reverse().join('-')))).toBe(true);
      expect(points.length-edges.size/2+ids.count/3).toBe(2);
      expect(g.attributes.uv.array.every(x=>x>0&&x<1)).toBe(true);
      expect(g.attributes.normal.array.every(Number.isFinite)).toBe(true);
      expect(ids.count/3).toBeLessThanOrEqual(1152);
    }
  });
  it.each([4,5,6])('retains jaw data and a continuous three-joint brush for treatment %i',t=>{
    const g=portrait('head',4,true,1,true,2,true,t);
    expect(g.attributes.jawDelta.count).toBe(g.attributes.position.count);
    const brush=new FoxBrush(4,undefined,undefined,true,true,true,2,true,true);
    const a=new T.Object3D(),b=new T.Object3D();
    a.position.set(...tailJoint('fox',0));b.position.set(...tailJoint('fox',1));
    const pos=brush.pose(a,b).attributes.position;
    const rest=pos.array.slice();
    a.rotation.x=.45;b.rotation.y=.23;
    brush.pose(a,b);
    expect(pos.array.every(Number.isFinite)).toBe(true);
    expect(pos.array.some((x,i)=>Math.abs(x-rest[i])>.02)).toBe(true);
    expect(pos.getX(0)).toBe(rest[0]);
  });
});

