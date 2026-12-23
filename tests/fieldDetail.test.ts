import { expect, test } from 'vitest';
import { InstancedMesh, RedFormat, RepeatWrapping, Scene } from 'three/webgpu';
import { canopyMask } from '../src/render/CanopyMask';
import { DynProps } from '../src/render/DynProps';
import { ColliderWorld, MAT_METAL } from '../src/world/Colliders';
import { DynamicWorld } from '../src/world/Dynamic';
import { fieldMargins } from '../src/world/FieldMargins';
import { UNIT } from '../src/world/Geo';
import { fieldAt, roadDist, setActiveMap, trenchDist } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { groundFinish } from '../src/world/Roads';

test('ground response follows the active climate across map and season changes',()=>{
  for(const map of Object.values(MAPS)){
    const finish=groundFinish(map);
    expect(finish.every(v=>v>=0 && v<=1),map.name).toBe(true);
    if(map.weather.precip!=='rain')expect(finish[0]).toBe(0);
  }
  expect(groundFinish(MAPS.dreadmarsh)[0]).toBeGreaterThan(groundFinish(MAPS.valley)[0]);
  expect(groundFinish(MAPS.dust)[1]).toBe(1);
  expect(groundFinish({...MAPS.valley,season:'Winter'})[2]).toBe(1);
  expect(groundFinish(MAPS.iron)[3]).toBe(1);
});

test('roadside groups stay on exposed shoulders, preserve clearances and can be regenerated',()=>{
  for(const id of ['valley','iron','dust','frost','dreadmarsh']){
    setActiveMap(MAPS[id]);
    function sample(){
      const points:string[]=[];
      let safe=true;
      fieldMargins((x,z)=>z<0?-.5:4, (x,z)=>Math.abs(x)<10, (type,x,y,z,s,sy,angle,r,g,b)=>{
        safe &&= Math.abs(x)>=10 && z>=0 && roadDist(x,z)>2.5 && fieldAt(x,z)<0 && trenchDist(x,z)>=3.6;
        safe &&= [x,y,z,s,sy,angle,r,g,b].every(Number.isFinite) && s>0 && sy>0;
        points.push([type,x,y,z,s,sy,angle,r,g,b].join(','));
      });
      expect(safe,id).toBe(true);
      return points;
    }
    const points=sample();
    expect(points.length,id).toBeGreaterThan(0);
    expect(points.length).toBeLessThan(40000);
    expect(points).toEqual(sample());
    if(id==='frost')expect(points.some(p=>p.startsWith('flower,'))).toBe(false);
  }
});

test('wood and stone share one breakable batch without modifying the unit box',()=>{
  setActiveMap(MAPS.valley);
  const col=new ColliderWorld(), dyn=new DynamicWorld(), scene=new Scene();
  const wall=dyn.section(col,'wall',3,1,3,0,3,2,.5,0x777777);
  const crate=dyn.section(col,'crate',6,1,6,0,1,1,1,0xb77939);
  const metal=dyn.section(col,'wall',9,1,9,0,2,2,.5,0x828588,MAT_METAL);
  const view=new DynProps(scene,dyn);
  try {
    const mesh=scene.getObjectByName('Breakable sections') as InstancedMesh;
    const size=mesh.geometry.getAttribute('sectionSize');
    expect(size.count).toBe(mesh.instanceMatrix.count);
    expect(UNIT.box.getAttribute('sectionSize')).toBeUndefined();
    expect(size.getX(wall.id*4)).toBe(3);
    expect(size.getW(wall.id*4)).toBe(1);
    expect(size.getW(crate.id*4)).toBe(-1);
    expect(size.getW(metal.id*4)).toBe(0);
  } finally {view.dispose();}
});

test('leaf openings filter into the distance without a colour texture',()=>{
  const a=canopyMask(), b=canopyMask();
  expect(a.format).toBe(RedFormat);
  expect(a.wrapS).toBe(RepeatWrapping);
  expect(a.wrapT).toBe(RepeatWrapping);
  expect(a.generateMipmaps).toBe(true);
  const bytes=a.image.data as Uint8Array;
  expect(bytes.length).toBe(a.image.width*a.image.height);
  expect(bytes.every((v,i)=>v===(b.image.data as Uint8Array)[i])).toBe(true);
  a.dispose();b.dispose();
});
