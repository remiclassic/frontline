import { expect, test } from 'vitest';
import { world } from './harness';
import { palaceAvenue } from '../src/world/PalaceAvenue';
import { GeoAcc } from '../src/world/Geo';
import { MAPS } from '../src/world/maps';

test('the river arch and both basins frame a clear approach to Assembly Square',()=>{
  const {col,terrain,nav}=world('capital');
  for(let i=0;i<150;i++)for(const x of [88,90,92]) {
    const z=8-i*.5,p={x,z};
    col.resolveCharacter(p,.41,terrain.heightAt(x,z),1.82);
    expect(p).toEqual({x,z});
  }
  expect(nav.walkingRoute(90,8,90,-60).slice(-2)).toEqual([90,-60]);
  for(const side of [-1,1]){
    for(const [d,z] of [[10,-54],[7.72,-25],[10.2,-.62],[18.92,-18],[20.4,-39]]) {
      const x=90+side*d;
      expect(col.resolveCircle({x,z},.41,terrain.heightAt(x,z),1.82)).toBe(true);
    }
    const x=90+side*16;
    expect(nav.walkingRoute(90,-60,x,-59).slice(-2)).toEqual([x,-59]);
    // The final few metres to both ministry doors remain clear.
    for(let j=0;j<=8;j++) {
      const u=x+side*j*.28;
      expect(col.resolveCircle({x:u,z:-58},.41,terrain.heightAt(u,-58),1.82)).toBe(false);
    }
  }
});

test('the full formal gardens fit the street budget before lot exclusions',()=>{
  const a=new GeoAcc();
  let cypress=0;
  palaceAvenue({h:()=>7,acc:()=>a,map:MAPS.capital,clear:()=>true,solid(){},
    plant(type){if(type==='cypress')cypress++;},path(){},reserve(){},shells:[]});
  expect(cypress).toBeGreaterThanOrEqual(14);
  expect(a.vertexCount/3).toBeLessThan(10600);
});

