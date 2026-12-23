import { Box3, Triangle, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { GeoAcc } from '../src/world/Geo';
import { MAPS } from '../src/world/maps';
import { wildWonders } from '../src/world/WildWonders';

/** The art above the two arch designs and the owl shrine has no collider.
 * Check triangle interiors as well as corners so a wide beam or a banner
 * across a traversable passage cannot slip through this check. */
test.each([
  { id:'hollowlands', x:-45, z:-121, dx:3.95, dz:9, height:8 },
  { id:'emberfall', x:-45, z:0, dx:9, dz:3.95, height:8 },
  { id:'emberfall', x:45, z:0, dx:9, dz:3.95, height:8 },
  { id:'jungle', x:-70, z:-130, dx:2, dz:11, height:9.1 },
])('$id at $x keeps its route clear under the landmark', ({id,x,z,dx,dz,height})=>{
  const vista=new GeoAcc(),detail=new GeoAcc();
  wildWonders({map:MAPS[id],h:()=>0,acc:()=>detail,vista,smoke:()=>{}});
  const free=new Box3(new Vector3(x-dx,0,z-dz),new Vector3(x+dx,height,z+dz));
  const t=new Triangle();
  for(const {pos} of [vista,detail]){
    expect(pos.length).toBeGreaterThan(0);
    for(let i=0;i<pos.length;i+=9){
      t.a.fromArray(pos,i);
      t.b.fromArray(pos,i+3);
      t.c.fromArray(pos,i+6);
      if(free.intersectsTriangle(t))throw new Error('Passage intersects '+JSON.stringify(t));
    }
  }
});
