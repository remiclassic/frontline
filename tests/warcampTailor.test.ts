import {expect,test} from 'vitest';
import {world} from './harness';
import {site} from '../src/warcamp/Places';
import {CAMP_MAP} from '../src/warcamp/Settlement';
import {tableAt,tableSpot} from '../src/warcamp/CraftTables';

test('the Tailor threshold, stockroom aisle and Needle stay clear of the display cases',()=>{
  const {terrain,col,builder}=world('warcamp',CAMP_MAP);
  const p=site('tailor'),base=terrain.heightAt(p.x,p.z);
  const at=(u:number,v:number)=>({
    x:p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),
    z:p.z+v*Math.cos(p.yaw)-u*Math.sin(p.yaw)
  });
  const shops=builder.scenery.children.filter(o=>o.name==='Ironwild Tailor');
  expect(shops).toHaveLength(1);
  for(const u of [-1,0,1]){
    for(const [v,h] of [[-.921,.105],[-1.391,.21],[-1.626,.21],[-3.16,.21],[-5.5,.21]]){
      const {x,z}=at(u,v);
      expect(col.groundTop(x,z,base,.4)-base).toBeCloseTo(h,4);
    }
    for(let j=-62;j<=18;j++)expect(col.resolveCircle(at(u,j/10),.39,base,1.76,.4)).toBe(false);
  }
  expect(col.resolveCircle(at(1.45,-1.65),.39,base,1.76,.4)).toBe(false);
  const spot=tableSpot('tailor');
  expect(tableAt(spot.x,spot.z,spot.yaw)).toBe('tailor');
  expect(tableAt(p.x,p.z,p.yaw)).toBeUndefined();
},30000);
