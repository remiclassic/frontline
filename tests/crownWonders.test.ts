import { expect, test } from 'vitest';
import { crownWonders } from '../src/world/CrownWonders';
import { GeoAcc } from '../src/world/Geo';
import { heightFn, setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';

test.each(['oakheart', 'kingsfall', 'frostwatch', 'sunstone', 'capital', 'iron', 'ashwick', 'blackhammer'])(
  '%s has a complete skyline and street details within the geometry budget', id => {
    const map = MAPS[id], vista = new GeoAcc(), detail = new GeoAcc();
    setActiveMap(map);
    crownWonders({ map, h: heightFn, vista, acc: () => detail, smoke: (x,y,z) => {
      expect(y).toBeGreaterThan(heightFn(x,z));
    } });
    const triangles = (vista.vertexCount + detail.vertexCount)/3;
    expect(triangles).toBeLessThanOrEqual(15000);
    for (const mesh of [vista,detail]) {
      expect(mesh.vertexCount).toBeGreaterThan(0);
      expect(mesh.pos.length).toEqual(mesh.nor.length);
      expect(mesh.pos.length).toEqual(mesh.col.length);
      for (const data of [mesh.pos,mesh.nor,mesh.col]) expect(data.every(Number.isFinite)).toBe(true);
    }
  },
);
