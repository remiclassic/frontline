import { expect, test } from 'vitest';
import { Career } from '../src/core/Career';
import { freshFrontier } from '../src/core/FrontierLedger';
import { newHunter } from '../src/core/Hunts';
import { materials } from '../src/core/Recipes';
import { GeoAcc } from '../src/world/Geo';
import { DYES, FURNITURE, furniture, furnitureLock, furnitureMesh, stampFurniture } from '../src/warcamp/housing/Furniture';
import { projectFurniture } from '../src/warcamp/housing/FurnitureIcon';

test('every furnishing has one stable id, a usable shape and either a guild recipe or an award',()=>{
  expect(FURNITURE.length).toBeGreaterThanOrEqual(50);
  expect(new Set(FURNITURE.map(f=>f.id)).size).toBe(FURNITURE.length);
  expect(()=>furniture('toString')).toThrow(RangeError);
  for(const f of FURNITURE){
    expect(furniture(f.id)).toBe(f);
    expect(f.name.length).toBeGreaterThan(3);
    expect(f.story).toBeTruthy();
    expect(f.w*f.h*f.d).toBeGreaterThan(0);
    if(f.top!==undefined){
      expect(f.surface).toBe('floor');
      expect(f.top).toBe(f.h);
    }
    if(f.award){
      expect(f.price).toBe(0);
      expect(f.cost).toEqual({});
    }else{
      expect(f.price).toBeGreaterThan(0);
      expect(Object.keys(f.cost).length).toBeGreaterThan(0);
      for(const [k,n] of Object.entries(f.cost)){
        expect(materials[k],k).toBeDefined();
        expect(Number.isSafeInteger(n)&&n>0).toBe(true);
      }
    }
  }
});

test('physical displays honour real career, Beast Hunt and Wild Frontiers records',()=>{
  const h=newHunter(),c=new Career({getItem:()=>null}).data;
  const locked=(id:string)=>furnitureLock(furniture(id),h,c);
  for(const f of FURNITURE)expect(!!locked(f.id)).toBe(!!f.award);
  h.records.thornback.wins++;
  expect(locked('thornback')).toBe('');
  expect(locked('frostfang')).toBeTruthy();
  h.frontier=freshFrontier();
  h.frontier.studies.tidebreaker={kills:0,encounters:1,regions:['coast']};
  expect(locked('tidebreaker')).toBeTruthy();
  h.frontier.studies.tidebreaker.kills++;
  expect(locked('tidebreaker')).toBe('');
  h.frontier.studies.frostfang={kills:1,encounters:1,regions:['mountains']};
  expect(locked('frostfang')).toBe('');
  c.totals.matches=10;
  c.medals.lifesaver=1;
  c.totals.campaignWins=1;
  expect(locked('medals')).toBe('');
  expect(locked('cup')).toBe('');
  expect(locked('castle')).toBe('');
  expect(locked('pennant')).toBeTruthy();
  c.achievements.standard=Date.now();
  expect(locked('pennant')).toBe('');
});

test('art fits its collision footprint, sits on the floor, and batches into a single yawed room',()=>{
  const batch=new GeoAcc();
  let triangles=0;
  for(const f of FURNITURE){
    const mesh=furnitureMesh(f.id);
    const {geometry:g}=mesh,bounds=g.boundingBox!;
    const count=g.attributes.position.count;
    expect(count,f.id).toBeGreaterThan(0);
    expect(count/3,f.id).toBeLessThanOrEqual(1800);
    expect(g.attributes.color.count).toBe(count);
    expect(g.attributes.normal.count).toBe(count);
    for(const name of ['position','color','normal'])expect(g.attributes[name].array.every(Number.isFinite),f.id).toBe(true);
    expect(bounds.min.y,f.id).toBeCloseTo(0,5);
    expect(bounds.max.y,f.id).toBeCloseTo(f.h,4);
    expect(bounds.max.x,f.id).toBeLessThanOrEqual(f.w/2+.00001);
    expect(bounds.min.x,f.id).toBeCloseTo(-bounds.max.x,5);
    expect(bounds.max.z,f.id).toBeLessThanOrEqual(f.d/2+.00001);
    expect(bounds.min.z,f.id).toBeCloseTo(-bounds.max.z,5);
    const at=batch.vertexCount;
    stampFurniture(batch,f.id,4,3.6,-3,Math.PI/2,1);
    expect(batch.vertexCount-at).toBe(count);
    const p=g.attributes.position;
    expect(batch.pos[3*at]).toBeCloseTo(4+p.getZ(0),5);
    expect(batch.pos[3*at+1]).toBeCloseTo(3.6+p.getY(0),5);
    expect(batch.pos[3*at+2]).toBeCloseTo(-3-p.getX(0),5);
    expect(g.attributes.color.array.some((n,i)=>Math.abs(n-batch.col[at*3+i])>.02),f.id).toBe(true);
    triangles+=count/3;
    g.dispose();mesh.material.dispose();
  }
  expect(triangles/FURNITURE.length).toBeLessThan(700);
  expect(batch.vertexCount).toBe(triangles*3);
});

test('a switch or tieback visibly alters a model without exceeding its footprint',()=>{
  for(const f of FURNITURE.filter(f=>f.action==='light'||f.action==='curtains')){
    const lit=new GeoAcc(),off=new GeoAcc();
    stampFurniture(lit,f.id,0,0,0,0,0,true);
    stampFurniture(off,f.id,0,0,0,0,0,false);
    expect(lit.pos.length!==off.pos.length||lit.pos.some((n,i)=>n!==off.pos[i])||
      lit.col.some((n,i)=>n!==off.col[i]),f.id).toBe(true);
    expect(off.pos.every((n,i)=>i%3===0?Math.abs(n)<=f.w/2+.001:i%3===1?n>=-.001&&n<=f.h+.001:Math.abs(n)<=f.d/2+.001),f.id).toBe(true);
  }
});

test('orthographic previews show the actual models, with individual silhouettes and colours',()=>{
  const checks=new Set<number>();
  for(const f of FURNITURE){
    const pixels=projectFurniture(f,DYES[0].color);
    const coverage=pixels.reduce((n,v,i)=>n+Number(i%4===3&&v>0),0);
    expect(coverage,f.id).toBeGreaterThan(850);
    checks.add(pixels.reduce((n,v)=>Math.imul(n^v,16777619),2166136261));
  }
  expect(checks.size).toBe(FURNITURE.length);
});
