import {describe,it,expect} from 'vitest';
import * as T from 'three/webgpu';
import {FoxBrush} from '../src/dev/FoxBrush';
import {heroGeometry,Speech} from '../src/dev/FoxHero';
import {tailJoint} from '../src/render/creatures/Tails';

describe('V8.1 experimental fox',()=>{
  it.each([1,2,3,4])('keeps a single closed brush across both bends at G%i',level=>{
    const brush=new FoxBrush(level),a=new T.Object3D(),b=new T.Object3D();
    a.position.set(...tailJoint('fox',0));b.position.set(...tailJoint('fox',1));
    const mesh=brush.pose(a,b),index=mesh.index!.array,edges=new Map<string,number>();
    const w=mesh.attributes.brushWeights;
    for(let i=0;i<index.length;i++){
      const u=index[i],v=index[i%3===2?i-2:i+1];
      const id=[Math.min(u,v),Math.max(u,v)].join('/');
      edges.set(id,(edges.get(id)??0)+1);
    }
    expect([...edges.values()].every(count=>count===2)).toBe(true);
    expect(w.count-edges.size+index.length/3).toBe(2);
    for(let i=0;i<w.count;i++)expect(w.getX(i)+w.getY(i)+w.getZ(i)).toBeCloseTo(1);
    const before=mesh.attributes.position.array.slice();
    a.rotation.y=.76;b.rotation.x=-.52;brush.pose(a,b);
    expect(mesh.attributes.position.array[0]).toBe(before[0]);
    expect(mesh.attributes.position.array.at(-1)).not.toBe(before.at(-1));
    for(const attr of Object.values(mesh.attributes))expect(attr.array.every(Number.isFinite)).toBe(true);
  });
  it.each([0,1,2,3,4])('transfers relative jaw movement without drawing padding at G%i',level=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([0,.1,0,.08,.1,0,0,.15,0,0,0,0],3));
    g.setAttribute('color',new T.Float32BufferAttribute(Array(9).fill(.4),3));
    g.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));
    g.morphTargetsRelative=true;
    g.morphAttributes.position=[new T.Float32BufferAttribute([0,-.02,0,0,-.02,0,0,-.02,0,0,0,0],3)];
    g.setDrawRange(0,3);
    const rest=heroGeometry(g,'head',level,true,true),jaw=new Speech(rest);
    const posed=jaw.update(.5);
    const count=Math.min(posed.attributes.position.count,posed.drawRange.count);
    expect(count).toBe(posed.attributes.normal.count);
    for(let i=0;i<count;i++)expect(posed.attributes.position.getY(i)).toBeCloseTo(rest.attributes.position.getY(i)-.01);
    expect(jaw.update(0).attributes.position.array).toEqual(rest.attributes.position.array);
    expect(g.attributes.position.count).toBe(4);
  });
});
