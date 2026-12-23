import {test,expect} from 'vitest';
import {Mesh,Raycaster,Vector3} from 'three/webgpu';
import {world} from './harness';
import {GeoAcc} from '../src/world/Geo';
import {BEAST_IDS} from '../src/core/Hunts';
import {showSpecimens} from '../src/warcamp/HuntingLodge';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {nearest} from '../src/warcamp/Guide';
import {site} from '../src/warcamp/Places';
import {adjustDetail} from '../src/render/SceneryBatch';

test('Lodge keeps Warden Lark, the contract board, two walking lanes and the three trophy stands accessible',()=>{
  const {terrain,col,builder}=world('warcamp',CAMP_MAP);
  const p=site('lodge'),floor=terrain.heightAt(p.x,p.z);
  const blocked=(x:number,z:number)=>col.resolveCircle({x:p.x-z,z:p.z+x},.39,floor,1.76,.4);
  expect(p.host).toBe('Warden Lark');
  for(const [x,z] of [[1.45,-1.65],[-4.39,-.47],[0,-5.32]]){
    expect(blocked(x,z)).toBe(false);
    expect(nearest(p.x-z,p.z+x)?.id).toBe('lodge');
  }
  for(let i=-54;i<=26;i++)for(const x of [-.81,.81])expect(blocked(x,i/10),x+' / '+i).toBe(false);
  for(const x of [-1.81,0,1.81])expect(blocked(x,-6.38)).toBe(true);
  const mesh=builder.scenery.getObjectByName('Ironwild Lodge') as Mesh;
  const geo=mesh.geometry,levels=[geo.userData.skyline,...geo.userData.ranges];
  console.log('Lodge triangles',levels.map(i=>i/3),'bytes',[geo.index!,...Object.values(geo.attributes)].reduce((n,g)=>n+g.array.byteLength,0));
  for(const [i,max] of [1500,5000,12000,25000].entries())expect(levels[i]/3).toBeLessThanOrEqual(max);
  expect(levels[3]).toBe(geo.index!.count);
  for(const [i,d] of [120,72,37,10].entries()){
    adjustDetail(geo,new Vector3(p.x-d,floor+1.5,p.z),45);
    expect(geo.drawRange.count).toBe(levels[i]);
    if(i===0)for(const side of [-1,1])for(const depth of [1.68,3.54,6.1,8.7]){
      const ray=new Raycaster(new Vector3(p.x+depth,floor+4.086,p.z+side*2.613),new Vector3(0,0,side),0,.84);
      expect(ray.intersectObject(mesh,false).length).toBeGreaterThan(0);
    }
  }
});
test('Only earned specimens appear and duplicate wins never stack',()=>{
  const mesh=new GeoAcc();
  showSpecimens(mesh,4,[]);
  expect(mesh.vertexCount).toBe(0);
  for(const id of BEAST_IDS){
    const a=new GeoAcc(),b=new GeoAcc();
    showSpecimens(a,4,[id]);
    showSpecimens(b,4,[id,id]);
    expect(a.vertexCount).toBeGreaterThan(0);
    expect(b.vertexCount).toBe(a.vertexCount);
  }
  showSpecimens(mesh,4,BEAST_IDS);
  expect(mesh.vertexCount/3).toBeLessThanOrEqual(3000);
});
