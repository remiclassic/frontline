import { expect, test } from 'vitest';
import { world } from './harness';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { site } from '../src/warcamp/Places';

test('Barracks stairs meet the floor and leave the aisle and Hazel accessible',()=>{
  const {terrain,col,builder}=world('warcamp',CAMP_MAP);
  const p=site('barracks'),base=terrain.heightAt(p.x,p.z);
  const at=(u:number,v:number)=>({
    x:p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),
    z:p.z+v*Math.cos(p.yaw)-u*Math.sin(p.yaw)
  });
  expect(builder.scenery.children.filter(o=>o.name==='Ironwild Barracks')).toHaveLength(1);
  for(const u of [-1,0,1]){
    for(const [v,rise] of [[-.04,.105],[-.46,.21],[-.88,.315],[-1.09,.315],[-4,.315]]){
      const {x,z}=at(u,v);
      expect(col.groundTop(x,z,base,.4)-base).toBeCloseTo(rise,4);
    }
    for(let i=-73;i<=20;i++){
      const point=at(u,i/10);
      expect(col.resolveCircle(point,.39,base,1.76,.4)).toBe(false);
    }
  }
  expect(col.resolveCircle(at(1.45,-1.65),.39,base,1.76,.4)).toBe(false);
},30000);
