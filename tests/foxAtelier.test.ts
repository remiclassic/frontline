import {describe,expect,it} from 'vitest';
import * as T from 'three/webgpu';
import {heroGeometry} from '../src/dev/FoxHero';
import {ruff} from '../src/dev/FoxAtelier';
import {FoxBrush} from '../src/dev/FoxBrush';
import {tailJoint} from '../src/render/creatures/Tails';

describe('Ink V8.2',()=>{
  it.each([1,2,3,4])('produces finite tapered fur and a joint-driven tail at level %i',level=>{
    const vertices:T.Vector3[]=[];
    ruff(level,[new T.Vector3(1,.3,.1),new T.Vector3(1,.8,.6),new T.Vector3(.8,.6,.4)],(p,n,c)=>{
      if(![...p.toArray(),...c.toArray(),n.length()].every(Number.isFinite))throw Error('invalid lock');
      vertices.push(p);
    });
    expect(vertices.length%3).toBe(0);
    const tri=new T.Triangle();
    for(let i=0;i<vertices.length;i+=3)if(tri.set(vertices[i],vertices[i+1],vertices[i+2]).getArea()<1e-13)throw Error('collapsed lock');
    const a=new T.Group(),b=new T.Group();
    a.position.set(...tailJoint('fox',0));b.position.set(...tailJoint('fox',1));
    const tail=new FoxBrush(level,undefined,undefined,true);
    for(const yaw of [-.9,0,.9]){
      a.rotation.y=yaw;b.rotation.x=yaw*.75;
      const g=tail.pose(a,b);
      for(const attr of Object.values(g.attributes))expect(attr.array.every(Number.isFinite)).toBe(true);
      const w=g.attributes.brushWeights;
      for(let i=0;i<w.count;i++)if(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)-1)>1e-6)throw Error('unnormalized weights');
    }
  });
  it('reshapes glove sections without changing any authored weights or curl distances',()=>{
    const g=new T.BufferGeometry(),p=[0,0,0,.02,0,0,.01,.025,0];
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(p.map(()=>.2),3));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute([1,2,0,0,1,2,0,0,1,2,0,0],4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute([.6,.4,0,0,.6,.4,0,0,.6,.4,0,0],4));
    g.computeVertexNormals();
    const sculpt=heroGeometry(g,'glove',2,true,true,true);
    expect(sculpt.attributes.position.getX(1)).toBeGreaterThan(.02);
    for(const key of ['skinIndex','skinWeight'])expect(sculpt.attributes[key].array).toEqual(g.attributes[key].array);
    expect(g.attributes.position.array).toEqual(new Float32Array(p));
    for(let i=0;i<3;i++)expect(sculpt.attributes.position.getZ(i)).toBe(0);
  });
});
