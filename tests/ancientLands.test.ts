import { expect, it } from 'vitest';
import { Mesh, Raycaster, Vector3 } from 'three/webgpu';
import { ancientLands } from '../src/world/AncientLands';
import { MAPS } from '../src/world/maps';
import { BIG_VALLEY } from '../src/world/BigValley';
import { EMBER_PASS, SHATTERPEAKS } from '../src/world/MountainMaps';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { solarArc } from '../src/render/Daylight';

it('keeps every skyline beyond the scaled map, within budget and visible over the rim', () => {
  for (const map of [CAMP_MAP,BIG_VALLEY,EMBER_PASS,SHATTERPEAKS,...Object.values(MAPS)]){
    const geo=ancientLands(map);
    const {position:p,normal,color}=geo.attributes;
    expect(geo.index).toBeNull();
    expect(p.count/3,map.id).toBeLessThan(10000);
    for(const attr of [p,normal,color]){
      expect(attr.count,map.id).toBe(p.count);
      expect(attr.array.every(Number.isFinite),map.id).toBe(true);
    }
    expect(color.array.some(x=>x>1.6),map.id).toBe(true);
    let closest=Infinity, peak=0;
    for(let i=0;i<p.count;i++){
      closest=Math.min(closest,Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i))));
      peak=Math.max(peak,p.getY(i));
    }
    expect(closest,map.id).toBeGreaterThan(205);
    expect(peak,map.id).toBeGreaterThan(135);
    geo.dispose();
  }
});

it('preserves the Warcamp sunset from the gate and avenue', () => {
  const skyline=new Mesh(ancientLands(CAMP_MAP));
  const sun=new Vector3(...solarArc(17.65,true).dir).normalize();
  for(const eye of [new Vector3(0,3,0),new Vector3(.52,5,30)]){
    for(const x of [-.04,0,.04])for(const y of [-.04,0,.04]){
      const dir=sun.clone().add(new Vector3(x,y,-x)).normalize();
      expect(new Raycaster(eye,dir).intersectObject(skyline)).toHaveLength(0);
    }
  }
  skyline.geometry.dispose();
});
