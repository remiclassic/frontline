import {expect,test} from 'vitest';
import {world} from './harness';
import {nearest} from '../src/warcamp/Guide';
import {site} from '../src/warcamp/Places';
import {CAMP_MAP} from '../src/warcamp/Settlement';


test('Quartermaster preserves the level central aisle, Fern and both counter approaches',()=>{
  const {terrain,col,builder}=world('warcamp',CAMP_MAP);
  const p=site('market'),base=terrain.heightAt(p.x,p.z);
  const at=(u:number,v:number)=>({
    x:p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),
    z:p.z+v*Math.cos(p.yaw)-u*Math.sin(p.yaw)
  });
  const shops=builder.scenery.children.filter(o=>o.name==='Ironwild Quartermaster');
  expect(shops).toHaveLength(1);
  for(let j=-64;j<=18;j++){
    const {x,z}=at(0,j/10);
    expect(Math.max(terrain.heightAt(x,z),col.groundTop(x,z,base,.4))).toBeCloseTo(base,4);
    expect(col.resolveCircle({x,z},.39,base,1.76,.4)).toBe(false);
  }
  expect(col.resolveCircle(at(1.45,-1.65),.39,base,1.76,.4)).toBe(false);
  for(const u of [-2.392,2.392]){
    const {x,z}=at(u,-2.02);
    expect(nearest(x,z)?.id).toBe('market');
    expect(col.resolveCircle(at(u,-2.02),.39,base,1.76,.4)).toBe(false);
    expect(col.resolveCircle(at(u,-3.96),.39,base,1.76,.4)).toBe(true);
  }
},30000);
