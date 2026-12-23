import { expect, test } from 'vitest';
import { BoxGeometry, Frustum, Group, MeshBasicMaterial, OrthographicCamera, Vector3 } from 'three/webgpu';
import { CoverField } from '../src/render/CoverField';
import { adjustDetail, DistrictMesh, SceneryBatch } from '../src/render/SceneryBatch';
import { VegLod } from '../src/render/VegLod';
import { avenueSurfaceAt, paving } from '../src/warcamp/AvenueGround';
import type { Workshop } from '../src/warcamp/Settlement';
import { GeoAcc } from '../src/world/Geo';

test('the avenue has continuous masonry, walkable bevels and the original pools',()=>{
  const land=new GeoAcc(), scenery=new Group();
  paving({frame:()=>({y0:4}),acc:()=>land,world:{scenery}} as unknown as Workshop);
  let stone=0, count=0;
  for(let z=-5;z<=31;z+=.087)for(let x=-2.51;x<2.51;x+=.093){
    const hit=avenueSurfaceAt(x,z);
    if(hit?.kind==='stone'){
      stone++;
      expect(hit.y).toBeGreaterThan(4);
      expect(hit.y).toBeLessThan(4.05);
    }
    count++;
  }
  expect(stone/count).toBeGreaterThan(.69);
  expect(avenueSurfaceAt(.84,26.25)?.kind).toBe('wet');
  expect(land.vertexCount/3).toBeLessThan(35000);
  expect(scenery.children.length).toBe(1);
});

test('a compact bed retains only a local ring of meadow cells and uses thin geometry',()=>{
  const veg=new VegLod(), cam=new Vector3(), data:number[]=[];
  for(let i=0;i<80;i++)data.push((i%8)*.43,0,(i%10)*.32,1,1,0,1,1,1);
  let sampled=0;
  const field=new CoverField('sedge',[new BoxGeometry(),new BoxGeometry()],new MeshBasicMaterial(),
    data,50,()=>{sampled++});
  veg.cover.push(field);
  const ranges={near:20,mid:60,grassKeep:.22,grassNear:13};
  veg.setRanges({...ranges,sparse:true},true);
  veg.update(1,cam,true);
  const [near,thin]=field.meshes;
  expect(near.count).toBe(0);
  expect(thin.count).toBeGreaterThan(0);
  expect(thin.count).toBeLessThan(40);
  expect(sampled).toBe(4);
  veg.setRanges(ranges,true);
  veg.update(1,cam);
  expect(near.count).toBeGreaterThan(0);
  expect(sampled).toBeGreaterThan(4);
  veg.setRanges({...ranges,sparse:true},true);
  veg.update(1,cam);
  expect(near.count).toBe(0);
  veg.update(1,cam.set(110,0,0));
  expect(thin.count).toBe(0);
});

test('thin flowers retain their density and full-detail mode restores the petals',()=>{
  const data:number[]=[];
  for(let i=0;i<48;i++)data.push(i/12,0,-20,1,1,0,1,1,1);
  const field=new CoverField('daisies',[new BoxGeometry(),new BoxGeometry()],new MeshBasicMaterial(),data,50);
  field.detailScale=.55;
  const ranges={near:40,mid:120,grassKeep:.5,grassNear:28};
  field.update(new Vector3(),ranges,true);
  expect(field.meshes.map(m=>m.count)).toEqual([0,48]);
  field.update(new Vector3(),{...ranges,near:Infinity},true);
  expect(field.meshes.map(m=>m.count)).toEqual([48,0]);
  field.update(new Vector3(0,0,-16),ranges,true);
  expect(field.meshes.map(m=>m.count)).toEqual([48,0]);
});

test('a long street is culled independently in the player and sun frusta',()=>{
  const mesh=new DistrictMesh(new BoxGeometry(36,1,1),new MeshBasicMaterial());
  mesh.position.set(0,12,-20);
  mesh.updateMatrixWorld();
  const view=(radius:number)=>new Frustum().setFromProjectionMatrix(
    new OrthographicCamera(-radius,radius,radius,-radius,.1,50).projectionMatrix);
  const player=view(5), sun=view(30);
  expect(player.intersectsObject(mesh)).toBe(true); // sphere overlaps the view
  expect(mesh.intersectsFrustum(player)).toBe(false);
  expect(mesh.intersectsFrustum(sun)).toBe(true);
  expect(mesh.visible).toBe(true);
  mesh.position.y=5.4;
  mesh.updateMatrixWorld();
  expect(mesh.intersectsFrustum(player)).toBe(true);
});

test('ornaments do not flicker when the camera bobs at a district boundary',()=>{
  const a=new SceneryBatch();
  a.box(0,0,0,2,2,2,0xffffff);
  for(let i=0;i<20;i++)a.box(0,0,0,.05,.05,1.22,0x545454);
  const g=a.build(), eye=new Vector3();
  const count=(distance:number)=>{
    adjustDetail(g,eye.set(1+distance,0,0),100);
    return g.drawRange.count;
  };
  expect(count(99)).toBe(a.vertexCount);
  expect(count(102)).toBe(a.vertexCount);
  expect(count(106)).toBe(36);
  expect(count(102)).toBe(36);
  expect(count(98)).toBe(a.vertexCount);
});
