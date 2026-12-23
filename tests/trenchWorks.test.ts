import { expect, test } from 'vitest';
import { Group, Mesh } from 'three/webgpu';
import { findLamps } from '../src/render/LightField';
import { SceneryBatch } from '../src/render/SceneryBatch';
import { ColliderWorld, MAT_SAND } from '../src/world/Colliders';
import { GeoAcc } from '../src/world/Geo';
import { setActiveMap } from '../src/world/Layout';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';
import { trenchWorks } from '../src/world/TrenchWorks';
import { MAPS } from '../src/world/maps';

test.each(['ravenspike', 'briarwood', 'greywatch', 'mourning'])(
  '%s has a continuous walkable path through every trench and working lanterns', id => {
    const map=MAPS[id];
    setActiveMap(map);
    const terrain=new Terrain();
    terrain.generate();
    const h=terrain.heightAt.bind(terrain);
    const col=new ColliderWorld(), nav=new NavGrid(), batch=new SceneryBatch();
    const vista=new GeoAcc();
    trenchWorks({map,h,acc:()=>batch,vista,smoke:()=>{}},col,nav);

    expect(vista.vertexCount).toBe(0);
    expect(batch.vertexCount/3).toBeLessThanOrEqual(id==='ravenspike' ? 45000 : 8000);
    for(const buffer of [batch.pos,batch.nor,batch.col]) expect(buffer.every(Number.isFinite)).toBe(true);
    const group=new Group(), geometry=batch.build();
    group.add(new Mesh(geometry));
    const lamps=findLamps(group);
    geometry.dispose();
    expect(lamps.length).toBeGreaterThanOrEqual(id==='ravenspike' ? 40 : 1);
    expect(nav.blocked.some(Boolean)).toBe(false);
    expect(nav.cost.some(value=>value<1)).toBe(true);

    // Sweep a standing player and two companions over the rendered triangles.
    // Sample both ends of every segment, including blunted points and junctions.
    const contacts: number[][]=[];
    for(const line of map.trenches) for(let i=1;i<line.length;i++) {
      const [x,z]=line[i-1], dx=line[i][0]-x, dz=line[i][1]-z;
      const length=Math.hypot(dx,dz), steps=Math.ceil(length*4);
      for(let j=0;j<=steps;j++) for(const offset of [-.88,0,.88]) {
        const px=x+dx*j/steps+offset*dz/length, pz=z+dz*j/steps-offset*dx/length;
        if(col.resolveCircle({x:px,z:pz},.43,h(px,pz),1.75)) contacts.push([px,pz]);
      }
    }
    expect(contacts).toEqual([]);
    if(id!=='ravenspike') return;
    expect(col.all.some(c=>c.mat===MAT_SAND)).toBe(true);
    for(const [x,z,dx,dz] of [[-48,0,0,1],[48,0,0,1],[0,-100,1,0],[0,100,1,0]]) {
      // The span protects the full interior, leaving open sky beyond each mouth.
      for(let k=-10;k<=10;k++) {
        const px=x+dx*k,pz=z+dz*k, y=h(px,pz);
        const clearance=col.ceiling(px,pz,.4,y+1.75,y+12)-y;
        if(Math.abs(k)<=8) {
          expect(clearance).toBeGreaterThan(2);
          expect(clearance).toBeLessThan(3.5);
        } else expect(clearance).toBeCloseTo(12);
      }
      for(const side of [-1,1]) {
        const px=x+side*dz*1.8, pz=z+side*dx*1.8;
        expect(col.resolveCircle({x:px,z:pz},.4,h(px,pz),1.75)).toBe(true);
      }
    }
  }
);
