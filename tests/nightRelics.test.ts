import {expect,test} from 'vitest';
import {Box3,Mesh,Vector3,type BufferAttribute} from 'three/webgpu';
import { NightRelics } from '../src/render/NightRelics';
import type { Terrain } from '../src/world/Terrain';

const terrain={heightAt:(x:number,z:number)=>x*.1-z*.22} as Terrain;

test('the boundary follows the street and the bell fills its arc without refitting the terrain',()=>{
  const relics=new NightRelics(),pos=new Vector3(5,1.6,-5);
  const target={kind:'bell' as const,pos,radius:4.5,progress:0};
  const mesh=(name:string)=>relics.root.getObjectByName(name) as Mesh;
  const rim=mesh('Ritual boundary'),arc=mesh('Bell charge');
  expect(relics.root.visible).toBe(false);
  relics.update(terrain,1,true,target);
  expect(arc.geometry.drawRange.count).toBe(0);
  const p=rim.geometry.attributes.position as BufferAttribute;
  for(let i=0;i<p.count;i+=7){
    const v=rim.localToWorld(new Vector3().fromBufferAttribute(p,i));
    expect(v.y).toBeCloseTo(terrain.heightAt(v.x,v.z)+.12);
    expect(Math.hypot(v.x-pos.x,v.z-pos.z)).toBeCloseTo(i<p.count/2?4.5-.074:4.5);
  }
  const version=p.version;
  target.progress=.5;
  relics.update(terrain,4,true,target);
  expect(arc.geometry.drawRange.count).toBe(arc.geometry.index!.count/2);
  expect(p.version).toBe(version);
  expect(mesh('Spectral bell').rotation.z).toBe(0);
  relics.update(terrain,4,false,target);
  expect(mesh('Spectral bell').rotation.z).not.toBe(0);
});

test('the crown tracks a moving thief above the skull and leaves no other marker visible',()=>{
  const relics=new NightRelics(),pos=new Vector3();
  const target={kind:'thief' as const,pos,radius:0,progress:0};
  relics.update(terrain,0,false,{...target,kind:'lantern',radius:2.4});
  expect(relics.root.getObjectByName('Lost lantern')!.visible).toBe(true);
  relics.update(terrain,0,false,target);
  pos.set(7,1.14,-2);
  relics.update(terrain,1,false,target);
  const visible=relics.root.children.filter(o=>o.visible);
  expect(visible.map(o=>o.name)).toEqual(['Bell Thief crown']);
  expect(relics.root.position.equals(pos)).toBe(true);
  relics.root.updateMatrixWorld();
  expect(new Box3().setFromObject(visible[0]).min.y).toBeGreaterThan(pos.y+2.1);
  relics.update(terrain,2,false);
  expect(relics.root.visible).toBe(false);
});
