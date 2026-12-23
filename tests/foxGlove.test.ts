import {expect,it} from 'vitest';
import {foxGlove} from '../src/dev/FoxGlove';
import {Paw} from '../src/render/creatures/Paw';
import {Mesh,Vector3} from 'three/webgpu';

it.each([-1,1])('welds all five fingers and the thumb web on side %i',side=>{
  for(const level of [2,4]){
    const g=foxGlove(side,0x41251d,level),p=g.attributes.position;
    const triangles=g.index!,edges=new Set<number>();
    const points=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i));
    let volume=0,minArea=Infinity;
    for(let i=0;i<triangles.count;i+=3){
      const a=triangles.getX(i),b=triangles.getX(i+1),c=triangles.getX(i+2);
      edges.add(a*p.count+b);edges.add(b*p.count+c);edges.add(c*p.count+a);
      const n=points[b].clone().sub(points[a]).cross(points[c].clone().sub(points[a]));
      volume+=points[a].dot(n)/6;minArea=Math.min(minArea,n.length());
    }
    expect(volume).toBeGreaterThan(0);
    expect(minArea).toBeGreaterThan(1e-10);
    expect(edges.size).toBe(triangles.count);
    expect([...edges].every(id=>edges.has(id%p.count*p.count+Math.floor(id/p.count)))).toBe(true);
    expect(p.count-edges.size/2+triangles.count/3).toBe(2);
    const paw=new Paw(side,new Mesh(),.295,.058,0x41251d,true);
    paw.mesh.geometry=g;
    // Keep the thumb pivot in the palm, close to the index knuckle.
    const thumb=paw.fingers[4].position;
    expect(thumb.z-paw.fingers[0].position.z).toBeLessThan(.032);
    expect(thumb.x*side).toBeLessThan(0);
    const bones=paw.mesh.skeleton.bones;
    expect(Math.max(...g.attributes.skinIndex.array)).toBe(bones.length-1);
    const w=g.attributes.skinWeight;
    expect(points.every((_,i)=>Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-6)).toBe(true);
    for(const grip of [0,.5,1]){
      paw.grasp(grip);paw.mesh.updateMatrixWorld(true);
      expect(points.every((v,i)=>paw.mesh.applyBoneTransform(i,v.clone()).length()<.16)).toBe(true);
    }
    paw.dispose();g.dispose();
  }
});
