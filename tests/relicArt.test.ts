import {it,expect} from 'vitest';
import * as T from 'three/webgpu';
import {relicMesh,RelicGear} from '../src/warcamp/RelicArt';
import type {Walker} from '../src/warcamp/Walker';

it('builds four distinct, finite, hangable salvage meshes',()=>{
  for(const id of ['kettle','fang','anchor','casing'] as const){
    const g=relicMesh(id).geometry;
    g.computeBoundingBox();
    expect(g.boundingBox!.min.y).toBeLessThan(-.14);
    expect(g.boundingBox!.max.y).toBeLessThan(.01);
    for(const key of ['position','normal','color'])expect(g.attributes[key].array.every(Number.isFinite)).toBe(true);
    g.dispose();
  }
});

it('keeps the belt and shoulder sockets independent and releases each owned piece once',()=>{
  function actor(){
    const torso=new T.Group(),leftShoulder=new T.Group(),rightShoulder=new T.Group(),beltSocket=new T.Group();
    torso.add(leftShoulder,rightShoulder);
    return {torso,leftShoulder,rightShoulder,beltSocket};
  }
  const w={actor:actor()},gear=new RelicGear(w as unknown as Walker);
  gear.set(['anchor','kettle','fang','casing']);
  gear.tick(.1,false);
  const old=w.actor;
  expect(old.torso.children).toHaveLength(4);
  expect(old.beltSocket.children).toHaveLength(2);
  let released=0;
  for(const o of [...old.torso.children,...old.beltSocket.children]){
    if(o instanceof T.Mesh)o.geometry.addEventListener('dispose',()=>released++);
  }
  w.actor=actor();
  gear.tick(.1,true);
  expect(old.torso.children).toHaveLength(2);
  expect(old.beltSocket.children).toHaveLength(0);
  gear.set(['anchor','kettle']);
  expect(released).toBe(2);
  gear.dispose();
  expect(released).toBe(4);
});
