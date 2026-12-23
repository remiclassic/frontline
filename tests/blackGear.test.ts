import {test,expect} from 'vitest';
import {Group,Mesh} from 'three/webgpu';
import {blackMesh,BlackGear} from '../src/warcamp/BlackGear';
import type {Walker} from '../src/warcamp/Walker';

const ids=['mask','sabre','tags','pauldron','cape'] as const;
test('all five steel and cloth exhibits have finite metre-scale geometry',()=>{
  for(const id of ids){
    const mesh=blackMesh(id);
    mesh.geometry.computeBoundingSphere();
    expect(mesh.geometry.boundingSphere!.radius).toBeGreaterThan(.06);
    expect(mesh.geometry.boundingSphere!.radius).toBeLessThan(.8);
    mesh.geometry.dispose();
  }
});
test('gear rebinds on species change and releases owned geometry',()=>{
  function actor(gearSpecies:string){
    const rightShoulder=new Group(),spine=new Group(),beltSocket=new Group(),headSocket=new Group();
    spine.add(rightShoulder,beltSocket,headSocket);
    return {rightShoulder,spine,beltSocket,headSocket,gearSpecies};
  }
  const w={actor:actor('stag')},gear=new BlackGear(w as unknown as Walker);
  gear.set([...ids,'raven']);
  gear.tick(.1,false);
  const old=w.actor;
  const mask=old.headSocket.children[0];
  const length=mask.scale.z;
  w.actor=actor('owl');gear.tick(.1,true);
  expect(mask.parent).toBe(w.actor.headSocket);
  expect(mask.scale.z).toBeLessThan(length);
  let releases=0;
  w.actor.spine.traverse(m=>{if(m instanceof Mesh)m.geometry.addEventListener('dispose',()=>releases++);});
  gear.dispose();
  expect(releases).toBe(5);
});
