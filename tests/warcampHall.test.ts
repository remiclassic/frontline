import {expect,test} from 'vitest';
import {Mesh,Vector3} from 'three/webgpu';
import {adjustDetail} from '../src/render/SceneryBatch';
import {site} from '../src/warcamp/Places';
import {nearest} from '../src/warcamp/Guide';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {world} from './harness';

test('Hall preserves Elm, the six display sites and a clear approach to the monument',()=>{
  const {terrain,col,builder}=world('warcamp',CAMP_MAP);
  const p=site('hall'),base=terrain.heightAt(p.x,p.z);
  const at=(u:number,v:number)=>({x:p.x-v,z:p.z+u});
  const blocked=(u:number,v:number)=>col.resolveCircle(at(u,v),.39,base,1.76,.4);
  expect(p.host).toBe('Archivist Elm');
  expect(nearest(p.x+1.65,p.z+1.45)?.id).toBe('hall');
  expect(blocked(1.45,-1.65)).toBe(false);
  for(let j=-74;j<=30;j++)for(const u of [-1,0,1])expect(blocked(u,j*.1),u+' / '+j).toBe(false);
  for(const s of [-1,1]){
    for(const z of [-3.28,-5.351,-7.422]){
      expect(blocked(s*3.311,z)).toBe(true);
      expect(blocked(s*2.17,z)).toBe(false);
    }
    expect(blocked(s*4.8,-5.29)).toBe(true);
  }
  expect(blocked(0,-8.61)).toBe(true);
  const lodge=site('lodge');
  expect(col.resolveCircle({x:lodge.x,z:lodge.z},.39,terrain.heightAt(lodge.x,lodge.z),1.76,.4)).toBe(false);
  const halls=builder.scenery.children.filter(m=>m.name==='Ironwild Hall');
  expect(halls).toHaveLength(1);
  const geo=(halls[0] as Mesh).geometry;
  const [far,street,near]=geo.userData.ranges;
  expect(far).toBeGreaterThan(0);
  expect(far).toBeLessThan(street);
  expect(street).toBeLessThan(near);
  expect(near).toBe(geo.index!.count);
  for(const [d,count] of [[2,near],[15,street],[50,far]]){
    adjustDetail(geo,new Vector3(p.x-d,base+1.7,p.z),40,true);
    expect(geo.drawRange.count).toBe(count);
  }
});
