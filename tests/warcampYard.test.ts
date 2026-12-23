import {test,expect} from 'vitest';
import {Mesh,Raycaster,Vector3} from 'three/webgpu';
import {world} from './harness';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {nearest} from '../src/warcamp/Guide';
import {site} from '../src/warcamp/Places';
import {adjustDetail} from '../src/render/SceneryBatch';

test('Ash, work surfaces, entry and roof retain the original workshop boundaries',()=>{
  const {terrain,col,builder}=world('warcamp',CAMP_MAP);
  const p=site('workshop'),floor=terrain.heightAt(p.x,p.z);
  const blocked=(x:number,z:number)=>col.resolveCircle({x:p.x+x,z:p.z+z},.39,floor,1.76,.4);
  expect(p.host).toBe('Ash');
  expect(nearest(15.45,-22.65)?.id).toBe('workshop');
  expect(blocked(1.45,-1.65)).toBe(false);
  for(let j=-84;j<18;j++)expect(blocked(0,j*.1),'center '+j).toBe(false);
  for(const s of [-1,1]){
    for(const [x,z] of [[2.21,-4.98],[2.21,-3.76],[2.17,-7.17],[3.3,-1.22],[4.03,-4.5]])expect(blocked(x*s,z)).toBe(true);
  }
  const mesh=builder.scenery.getObjectByName('Ironwild Engineers Yard') as Mesh;
  const geo=mesh.geometry,levels=[geo.userData.skyline,...geo.userData.ranges];
  const bytes=(m:Mesh)=>[m.geometry.index!,...Object.values(m.geometry.attributes)].reduce((n,g)=>n+g.array.byteLength,0);
  console.log('Yard triangles',levels.map(i=>i/3),'bytes',bytes(mesh));
  expect(levels[3]).toBe(geo.index!.count);
  for(const [i,d] of [105,54,31,9].entries()){
    adjustDetail(geo,new Vector3(p.x-d,floor+1.5,p.z),45);
    expect(geo.drawRange.count).toBe(levels[i]);
    for(const side of [-1,1])for(const depth of [1.68,3.54,6.1,8.7]){
      const ray=new Raycaster(new Vector3(p.x+side*3.42,floor+3.785,p.z-depth),new Vector3(side,0,0),0,.84);
      expect(ray.intersectObject(mesh,false).length).toBeGreaterThan(0);
    }
  }
  for(const count of [8,16]){
    const wheel=builder.scenery.getObjectByName('Yard shaft '+count) as Mesh;
    expect(wheel.castShadow).toBe(false);
    console.log('Shaft',count,wheel.geometry.index!.count/3,bytes(wheel));
    expect(wheel.geometry.boundingSphere!.radius).toBeLessThan(1);
  }
},90000);

