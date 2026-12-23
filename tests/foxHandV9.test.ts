import {expect,it} from 'vitest';
import {Mesh,Triangle,Vector3} from 'three/webgpu';
import {handV9,poseV9} from '../src/dev/HandV9';
import {Paw} from '../src/render/creatures/Paw';

it.each([-1,1])('V9 palm and thumb form a continuous skinned shell on side %i',side=>{
  const g=handV9(side,0x623827),n=g.attributes.position.count;
  const index=g.index!,edges=new Set<number>();
  for(let k=0;k<index.count;k++){
    const a=index.getX(k),b=index.getX(k%3===2?k-2:k+1);
    edges.add(a*n+b);
  }
  expect(edges.size).toBe(index.count);
  expect(n-edges.size/2+index.count/3).toBe(2);
  expect([...edges].every(id=>edges.has(id%n*n+Math.floor(id/n)))).toBe(true);
  const w=g.attributes.skinWeight,b=g.attributes.skinIndex;
  let shared=0;
  for(let i=0;i<n;i++){
    const sum=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);
    if(Math.abs(sum-1)>1e-6)throw Error('Unnormalized weights');
    if(b.getX(i)===0&&b.getY(i)===13&&w.getY(i)>.1)shared++;
  }
  expect(shared).toBeGreaterThan(12);
  const paw=new Paw(side,new Mesh(),.295,.058,0x623827,true),m=paw.mesh;
  m.geometry=g;
  for(const grip of ['wrap','small','cup','barrel','carry','pinch','brace'] as const){
    for(const release of [0,.5,1]){
      const arm=new Mesh();
      paw.solve(arm,arm,arm,{grip,at:[0,0,0],angles:[0,0,0]},release,0,true);
      poseV9(m,side);
      const points=Array.from({length:n},(_,i)=>m.applyBoneTransform(i,new Vector3().fromBufferAttribute(g.attributes.position,i)));
      expect(points.every(p=>p.length()<.16)).toBe(true);
      let max=0,min=Infinity;
      for(const edge of edges){
        const d=points[Math.floor(edge/n)].distanceTo(points[edge%n]);
        max=Math.max(max,d);min=Math.min(min,d);
      }
      expect(max).toBeLessThan(.04);expect(min).toBeGreaterThan(1e-7);
    }
  }
  paw.dispose();g.dispose();
});

it.each([-1,1])('leaves space for a 24 mm grip fixture on side %i',side=>{
  // Fixture axes are measured in the hand frame. They are independent
  // of the equipment sockets and cover the entire length of the grip.
  const arm=new Mesh();
  for(const [grip,x,z,dx,dz] of [['wrap',-26,-16,.12,-.48],['barrel',-32,-24,.24,-.12],['ladder',-32,-24,.36,-.12]] as const){
    const paw=new Paw(side,arm,.295,.058,0x623827,true),m=paw.mesh;
    const g=handV9(side,0x623827);
    m.geometry=g;
    paw.solve(arm,arm,arm,grip==='ladder'?undefined:{grip,at:[0,0,0],angles:[0,0,0]},0,0,true);
    if(grip==='ladder')paw.place(arm.quaternion,1,.58,1.355,.98,0);
    poseV9(m,side);
    const axis=new Vector3(side*dx,1,dz).normalize(),origin=new Vector3(side*x,0,z);
    const projected=Array.from({length:g.attributes.position.count},(_,i)=>{
      const p=m.applyBoneTransform(i,new Vector3().fromBufferAttribute(g.attributes.position,i));
      return p.multiplyScalar(1000).sub(origin).projectOnPlane(axis);
    });
    const triangle=new Triangle(),zero=new Vector3(),out=new Vector3();
    let clearance=Infinity;
    const index=g.index!;
    for(let i=0;i<index.count;i+=3){
      triangle.set(projected[index.getX(i)],projected[index.getX(i+1)],projected[index.getX(i+2)]);
      clearance=Math.min(clearance,triangle.closestPointToPoint(zero,out).length());
    }
    expect(clearance,grip).toBeGreaterThanOrEqual(12);
    expect(clearance,grip).toBeLessThan(14);
    paw.dispose();g.dispose();
  }
});

