import { expect, it, vi } from 'vitest';
import { BufferAttribute, BufferGeometry, Mesh, MeshBasicNodeMaterial, Raycaster, Scene, Vector3 } from 'three/webgpu';
import { FloatingIsles } from '../src/render/FloatingIsles';
import { buildIsles } from '../src/render/IsleTerrain';
import { MAPS } from '../src/world/maps';
import { BIG_VALLEY } from '../src/world/BigValley';
import { EMBER_PASS, SHATTERPEAKS } from '../src/world/MountainMaps';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { solarArc } from '../src/render/Daylight';

it('keeps the landmark layout repeatable, including after visiting another region', () => {
  const a=buildIsles(MAPS.valley), b=buildIsles(MAPS.frost), c=buildIsles(MAPS.valley);
  const positions=a.earth.getAttribute('position').array;
  const repeat=c.earth.getAttribute('position').array;
  expect(positions.every((v,i)=>v===repeat[i])).toBe(true);
  expect(positions[0]).not.toBe(b.earth.getAttribute('position').array[0]);
  expect(a.falls.attributes.flow.count).toEqual(a.falls.attributes.position.count);
});

it('holds the triangle budget and clears the scaled play area on every outdoor map', () => {
  for(const map of [CAMP_MAP,BIG_VALLEY,EMBER_PASS,SHATTERPEAKS,...Object.values(MAPS)]) {
    const {earth,falls,core}=buildIsles(map);
    const count=earth.attributes.position.count;
    expect(core,map.name).toBeLessThan(count);
    expect(count+falls.attributes.position.count,map.name).toBeLessThan(12000*3);
    for(const mesh of [earth,falls]){
      const {position:p,drift}=mesh.attributes;
      expect(drift.count).toBe(p.count);
      expect(p.array.every(Number.isFinite),map.name).toBe(true);
      let closest=Infinity, farthest=0;
      for(let i=0;i<p.count;i++){
        const x=Math.abs(p.getX(i)), z=Math.abs(p.getZ(i));
        closest=Math.min(closest,Math.max(x,z)-drift.getZ(i));
        farthest=Math.max(farthest,Math.hypot(x+205,p.getY(i),z+205)+drift.getZ(i));
      }
      expect(closest,map.name).toBeGreaterThan(205);
      expect(farthest,map.name).toBeLessThan(2400);
    }
  }
});

it('reuses both draws, retires old geometry and switches detail without vertex uploads', () => {
  const isles=new FloatingIsles(), scene=new Scene();
  isles.setMap(scene,MAPS.valley);
  const [earth,falls]=scene.children as Mesh<BufferGeometry,MeshBasicNodeMaterial>[];
  expect(scene.children).toHaveLength(2);
  expect(earth.castShadow||falls.castShadow||falls.material.depthWrite).toBe(false);
  const old=earth.geometry, retired=vi.spyOn(old,'dispose');
  const eye=new Vector3(57,42,-64);
  isles.update(1,eye,true,false);
  const positions=old.attributes.position as BufferAttribute, version=positions.version;
  const clock=isles['clock'].value;
  expect(clock).toBeGreaterThan(0);
  for(let i=0;i<12;i++)isles.update(1,eye,false,true);
  expect(isles['clock'].value).toBe(clock);
  expect(positions.version).toBe(version);
  expect(old.drawRange.count).toBeLessThan(old.attributes.position.count);
  expect(falls.visible).toBe(false);
  isles.setMap(scene,{...MAPS.frost,size:2000});
  isles.update(1,eye,true,false);
  expect(retired).toHaveBeenCalledTimes(1);
  expect(earth.geometry).not.toBe(old);
  expect(scene.children).toHaveLength(2);
  expect(falls.visible).toBe(true);
  expect(earth.position).toEqual(falls.position);
  expect(earth.position.x).toBeGreaterThan(0);
  expect(earth.position.x).toBeLessThan(eye.x);
});

it('leaves the entire late afternoon sun visible from the Warcamp gate and avenue', () => {
  const scene=new Scene(), isles=new FloatingIsles();
  isles.setMap(scene,CAMP_MAP);
  const sun=new Vector3(...solarArc(17.65,true).dir).normalize();
  for (const eye of [new Vector3(0,3,0),new Vector3(.52,5,30)]) {
    isles.update(0,eye,true,false);
    scene.updateMatrixWorld();
    for(const x of [-.04,0,.04])for(const y of [-.04,0,.04]){
      const direction=sun.clone().add(new Vector3(x,y,-x)).normalize();
      const hit=new Raycaster(eye,direction).intersectObject(scene.children[0]);
      expect(hit.length,JSON.stringify(hit[0]?.point)).toBe(0);
    }
  }
});
