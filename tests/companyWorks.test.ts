import { expect, it, vi } from 'vitest';
import { Mesh, Scene } from 'three/webgpu';
import type { Game } from '../src/Game';
import { firstCamp, projects } from '../src/core/Hearth';
import { companyWork } from '../src/warcamp/CompanyWorks';
import { Homecoming } from '../src/warcamp/Homecoming';
import { site } from '../src/warcamp/Places';
import { GeoAcc } from '../src/world/Geo';
import type { Terrain } from '../src/world/Terrain';

const terrain={heightAt:()=>4} as Terrain;

it.each(projects)('%s grows above its first improvement and keeps the approach clear',id=>{
  const a=new GeoAcc(),b=new GeoAcc(),p=site(id);
  companyWork(a,id,0,terrain);
  expect(a.vertexCount).toBe(0);
  companyWork(a,id,1,terrain);
  companyWork(b,id,2,terrain);
  const height=(batch:GeoAcc)=>{
    expect(batch.pos.every(Number.isFinite)).toBe(true);
    expect(batch.nor.length).toBe(batch.pos.length);
    expect(batch.col.length).toBe(batch.pos.length);
    let top=0;
    for(let i=0;i<batch.pos.length;i+=3){
      const x=batch.pos[i]-p.x,y=batch.pos[i+1]-4,z=batch.pos[i+2]-p.z;
      top=Math.max(y,top);
      if(y>=2.2)continue;
      // Exclude both the aisle at each shop and the hearth walk-up point.
      const distance=id==='fire'?Math.hypot(x,z):Math.abs(x*Math.cos(p.yaw)-z*Math.sin(p.yaw));
      if(distance<(id==='fire'?.9:2.2))throw new Error('Blocked path at '+[x,y,z]);
    }
    return top;
  };
  expect(height(b)).toBeGreaterThan(height(a)+.9);
});

it('batches projects, victory garlands and trophies and releases the prior tier on rebuild',()=>{
  const scene=new Scene(),display=new Homecoming({gr:{scene},terrain} as unknown as Game);
  const camp=firstCamp();
  for(const id of projects)camp.levels[id]=1;
  camp.wins=1;
  display.sync(camp);
  const first=scene.children[0] as Mesh;
  const dispose=vi.spyOn(first.geometry,'dispose');
  display.sync(camp);
  expect(scene.children[0]).toBe(first);
  expect(dispose).not.toHaveBeenCalled();
  for(const id of projects)camp.levels[id]=2;
  display.sync(camp);
  expect(dispose).toHaveBeenCalledOnce();
  expect(scene.children).toHaveLength(1);
  expect(scene.children[0]).not.toBe(first);
  display.sync(firstCamp());
  expect(scene.children).toHaveLength(0);
});
