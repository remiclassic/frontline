import { expect, test } from 'vitest';
import { world } from './harness';
import { MAPS } from '../src/world/maps';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { PLACES } from '../src/warcamp/Places';

const camp=()=>world('warcamp',CAMP_MAP);

test('the headquarters stays separate from battles and leaves both practice areas clear',()=>{
  const {terrain,builder,col}=camp();
  expect(MAPS.warcamp).toBeUndefined();
  expect(builder.vehicleSpawns).toHaveLength(0);
  expect(builder.pendants.some(l=>l.fire && !l.x && !l.z)).toBe(true);
  expect(col.resolveCircle({x:-42,z:-33.7},.35,4,1.76,.4)).toBe(true);
  for(const [x0,x1,z0,z1] of [[-50,-34,-33,-10],[47,82,-34,31]]){
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
      if(terrain.heightAt(x,z)!==4 || col.resolveCircle({x,z},.35,4,1.76,.4)) {
        throw Error('Blocked or uneven practice floor at '+x+', '+z);
      }
    }
  }
});

test('arrival, vendor positions and travel anchors have clearance and a walking route',()=>{
  const {terrain,col}=camp();
  const open=(x:number,z:number)=>!col.resolveCircle({x,z},.39,terrain.heightAt(x,z),1.76,.4);
  const key=(x:number,z:number)=>x+100*z;
  const reached=new Set<number>(),queue=[[0,27]];
  for(const [x,z] of queue){
    const id=key(x,z);
    if(reached.has(id)||Math.abs(x)>46||Math.abs(z)>33||!open(x,z)) continue;
    reached.add(id);
    for(const [dx,dz] of [[0,-1],[0,1],[-1,0],[1,0]]) {
      if(!reached.has(key(x+dx,z+dz))&&open(x+dx*.5,z+dz*.5)) queue.push([x+dx,z+dz]);
    }
  }
  for(const p of PLACES){
    expect(reached.has(key(p.x,p.z)),p.name).toBe(true);
    if(p.id==='fire')continue;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    expect(open(p.x-s*1.65+c*1.45,p.z-c*1.65-s*1.45),p.host).toBe(true);
  }
});

test('the timber deck links both banks without a jump, including the far shore',()=>{
  const {col,terrain}=camp();
  const z=-40;
  let y=terrain.heightAt(96,z);
  expect(terrain.heightAt(116,z)).toBeLessThan(0);
  for(let x=96;x<=137;x+=.25){
    const ground=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,y));
    expect(Math.abs(ground-y)).toBeLessThan(.4);
    expect(ground).toBeGreaterThan(1.6);
    expect(col.resolveCircle({x,z},.39,y,1.76,.4)).toBe(false);
    y=ground;
  }
});
