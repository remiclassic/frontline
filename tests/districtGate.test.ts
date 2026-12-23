import { expect, test } from 'vitest';
import { SceneryBatch } from '../src/render/SceneryBatch';
import { polyDist } from '../src/core/math';
import { GeoAcc } from '../src/world/Geo';
import { MAPS } from '../src/world/maps';
import { districtGate } from '../src/world/DistrictGate';
import { citadelDistricts } from '../src/world/CitadelDistricts';
import type { DistrictSite } from '../src/world/District';

// Empty lots exercise every possible support, independent of the normal
// supply props and houses that suppress a few in a real match.
test.each(['valley','oakheart','sunspire','capital','emberfall','frostwatch',
  'sunstone','twinfang','ravenspike','greywatch','mourning'])(
  '%s keeps the skyline outside the battlefield and the roads clear',id=>{
    const a=new SceneryBatch(), sky=new GeoAcc(), map=MAPS[id];
    let clearance=Infinity, footings=0;
    const site:DistrictSite={
      map,h:()=>7,clear:()=>true,shells:[],acc:()=>a,path(){},reserve(){},plant(){},
      solid(x,y,z,w,h,d,yaw){
        expect(Math.min(w,h,d)).toBeGreaterThan(0);
        if(y>=10)return;
        footings++;
        const c=Math.cos(yaw),s=Math.sin(yaw);
        for(let i=-10;i<=10;i++)for(const sign of [-1,1]){
          for(const [u,v] of [[i*w/20,sign*d/2],[sign*w/2,i*d/20]]){
            clearance=Math.min(clearance,polyDist(map.roads,x+c*u+s*v,z-s*u+c*v));
          }
        }
      },
    };
    districtGate(site,sky,site.solid);
    citadelDistricts(site,sky);
    expect(footings).toBeGreaterThan(0);
    expect(clearance).toBeGreaterThan(id==='valley'?2.5:3.7);
    for(const b of [a,sky]){
      expect(b.nor.length).toBe(b.pos.length);
      expect(b.col.length).toBe(b.pos.length);
      for(const attr of [b.pos,b.nor,b.col])expect(attr.every(Number.isFinite)).toBe(true);
    }
    expect(a.vertexCount/3).toBeLessThan(21000);
    expect(sky.vertexCount/3).toBeLessThan(4000);
    const g=a.build();
    expect(g.userData.ranges[0]).toBeLessThan(a.vertexCount);
    g.dispose();
    let nearest=Infinity;
    for(let i=0;i<sky.pos.length;i+=3){
      nearest=Math.min(nearest,Math.max(Math.abs(sky.pos[i]),Math.abs(sky.pos[i+2])));
    }
    expect(nearest).toBeGreaterThan((map.size??600)*.5);
  });
