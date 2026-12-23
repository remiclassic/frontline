import {expect,test} from 'vitest';
import {Mesh,BoxGeometry,PerspectiveCamera,OrthographicCamera} from 'three/webgpu';
import {AcornPipeline} from '../src/warcamp/AcornPipeline';

test('only excludes non-casters from the directional shadow camera',()=>{
  const eye=new PerspectiveCamera(),sun=new OrthographicCamera(-5,5,5,-5,.1,100);
  const pipeline=new AcornPipeline(eye,4,sun);
  const mesh=new Mesh(new BoxGeometry());
  mesh.position.z=-3;
  mesh.updateMatrixWorld();
  pipeline.begin(eye,null);
  expect(pipeline.isCulled(mesh,eye)).toBe(false);
  pipeline.begin(sun,null);
  expect(pipeline.isCulled(mesh,sun)).toBe(true);
  mesh.castShadow=true;
  expect(pipeline.isCulled(mesh,sun)).toBe(false);
});

test('only rejects distant geometry behind the sealed hall from the walking camera',()=>{
  const eye=new PerspectiveCamera(75,16/9,.07,2600);
  const pipeline=new AcornPipeline(eye,4);
  const mesh=new Mesh(new BoxGeometry(1,1,1));
  const check=(x:number,z:number,camera=eye)=>{
    mesh.position.set(x,5.6,z);
    mesh.updateMatrixWorld();
    camera.updateMatrixWorld();
    pipeline.begin(camera,null);
    return pipeline.isCulled(mesh,camera);
  };
  eye.position.set(19,5.6,9);
  eye.lookAt(50,5.6,9);
  const projection=eye.projectionMatrix.clone();
  expect(check(50,9)).toBe(true);
  expect(check(26.3,9)).toBe(false);
  expect(eye.projectionMatrix.equals(projection)).toBe(true);
  expect(eye.far).toBe(2600);
  expect(check(50,9,eye.clone())).toBe(false);
  const sun=new OrthographicCamera(-5,5,5,-5,.1,100);
  sun.position.copy(eye.position);
  sun.lookAt(50,5.6,9);
  sun.updateMatrixWorld();
  pipeline.begin(sun,null);
  expect(pipeline.isCulled(mesh,sun)).toBe(false);
  eye.lookAt(0,5.6,9);
  expect(check(-30,9)).toBe(false);
  eye.lookAt(25,5.6,40);
  expect(check(25,40)).toBe(false);
  eye.lookAt(50,5.6,9);
  eye.position.x=16;
  expect(check(50,9)).toBe(false);
  eye.position.set(20,14,9);
  eye.lookAt(50,5.6,9);
  expect(check(50,9)).toBe(false);
  pipeline.dispose();
  mesh.geometry.dispose();
});
