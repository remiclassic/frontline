import {it,expect} from 'vitest';
import {gzipSync,gunzipSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
import {world} from './harness';
import {CAMP_MAP} from '../src/warcamp/Settlement';

it('the expedition survey keeps the mill lane and rotated gatehouse footprint',()=>{
 const path='server/live/expeditionSurvey.json.gz';
 const {terrain,col}=world('warcamp',CAMP_MAP);
 const colliders=col.all.map(b=>[b.x,b.z,b.hx,b.hz,b.y0,b.y1,b.c,b.s,b.kind?b.r:0]);
 if(process.env.BAKE_EXPEDITION==='1'){
   const heights=Array.from({length:314},(_,i)=>Array.from({length:291},(_,j)=>
     Math.round(terrain.heightAt(j-145,i-168)*100)/100));
   writeFileSync(path,gzipSync(JSON.stringify({heights,colliders,origin:168})));
 }
 const data=JSON.parse(gunzipSync(readFileSync(path)).toString());
 const gate=(a:number[])=>Math.abs(a[0]-22.29)<.001||a[0]===-55.4;
 expect(data.colliders.filter(gate)).toEqual(colliders.filter(gate));
 expect(data.colliders.filter(gate).length).toBeGreaterThanOrEqual(23);
 expect(data.heights[168+27][145]).toBe(4);
});
