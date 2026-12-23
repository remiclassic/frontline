import {acornStation,acornStations} from '../src/warcamp/SocialStations';
import {expect,test} from 'vitest';
import {Mesh,InstancedMesh,Vector3} from 'three/webgpu';
import {adjustDetail} from '../src/render/SceneryBatch';
import {world} from './harness';
import {nearest} from '../src/warcamp/Guide';
import {site} from '../src/warcamp/Places';
import {CAMP_MAP} from '../src/warcamp/Settlement';


test('Copper Acorn keeps the tavern route, bar, fireplaces and benches aligned',()=>{
  const {terrain,col,builder}=world('warcamp',CAMP_MAP);
  const p=site('tavern'),base=terrain.heightAt(p.x,p.z);
  const at=(u:number,v:number)=>({
    x:p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),
    z:p.z+v*Math.cos(p.yaw)-u*Math.sin(p.yaw)
  });
  const shops=builder.scenery.children.filter(o=>o.name==='Ironwild Acorn');
  expect(shops).toHaveLength(1);
  const geo=(shops[0] as Mesh).geometry;
  const [far,street,near]=geo.userData.ranges;
  const battens=shops[0].getObjectByName('Acorn verge battens') as InstancedMesh;
  expect(battens.isInstancedMesh).toBe(true);
  expect(battens.count).toBe(32);
  expect(battens.castShadow).toBe(false);
  // Include all newly instanced edge strips in the V3 street comparison.
  const stripIndices=battens.count*battens.geometry.index!.count;
  expect((far+stripIndices)/3).toBeLessThanOrEqual(31844);
  expect(far).toBeGreaterThan(0);
  expect(far).toBeLessThan(street);
  expect(street).toBeLessThan(near);
  expect(near).toBe(geo.index!.count);
  for(const [distance,count] of [[80,far],[11,street],[1,near]]){
    adjustDetail(geo,new Vector3(p.x-distance,base+1.7,p.z),40);
    expect(geo.drawRange.count).toBe(count);
  }
  const eye=new Vector3(p.x-12,base+3,p.z);
  adjustDetail(geo,eye,52,true);
  expect(geo.drawRange.count).toBe(far);
  adjustDetail(geo,eye,78);
  expect(geo.drawRange.count).toBe(street);
  const bottles=shops[0].getObjectByName('Acorn cellar bottles') as InstancedMesh;
  expect(bottles.isInstancedMesh).toBe(true);
  expect(bottles.count).toBeGreaterThan(12);
  for(let j=-61;j<=41;j++){
    const {x,z}=at(0,j/10);
    expect(Math.max(terrain.heightAt(x,z),col.groundTop(x,z,base,.4))).toBeCloseTo(base,4);
    expect(col.resolveCircle({x,z},.39,base,1.76,.4)).toBe(false);
  }
  expect(col.resolveCircle(at(1.45,-1.65),.39,base,1.76,.4)).toBe(false);
  const blocked=(u:number,v:number)=>col.resolveCircle(at(u,v),.39,base,1.76,.4);
  for(const [u,v] of [[-2.813,-4.009],[2.813,-3.745]]){
    expect(blocked(u,v)).toBe(true);
    expect(blocked(u,v+1.83)).toBe(false);
    expect(blocked(u,v-1.83)).toBe(false);
  }
  for(let i=-93;i<=33;i++)expect(blocked(-5.5,i/10),String(i)).toBe(false);
  for(let i=-29;i<=29;i++)expect(blocked(i/10,.91)).toBe(false);
  expect(acornStation(17,9)).toBeUndefined();
  expect(blocked(4.54,-1.43)).toBe(true);
  for(const station of acornStations){
    // Walk from the runner toward the prompt with a normal player radius.
    const target=station.view==='poker'||station.view==='blackjack'?-1.18:
      station.view==='dice'?1.18:station.view==='brawl'?-.66:station.x;
    for(let i=0;i<=10;i++)expect(blocked(target*i/10,station.z),station.view).toBe(false);
    const {x,z}=at(target,station.z);
    expect(acornStation(x,z)?.view).toBe(station.view);
  }
  expect(blocked(4.4,3.04)).toBe(true);
  expect(blocked(6.47,4.26)).toBe(true);
  for(const u of [-.91,0,.91]){
    const {x,z}=at(u,-6.09);
    expect(nearest(x,z)?.id).toBe('tavern');
    expect(col.resolveCircle({x,z},.39,base,1.76,.4)).toBe(false);
  }
  expect(col.resolveCircle(at(0,-7.14),.39,base,1.76,.4)).toBe(true);
  expect(col.resolveCircle(at(3.087,-6.957),.39,base,1.76,.4)).toBe(true);
},30000);
