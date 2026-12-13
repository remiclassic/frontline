import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { BEAST_IDS, BEASTS, concludeHunt, forge, newHunter } from '../src/core/Hunts';
import { firstCamp } from '../src/core/Hearth';
import { campMap, hud, lodgePanel, nearest } from '../src/warcamp/Guide';
import { Homecoming } from '../src/warcamp/Homecoming';
import { site } from '../src/warcamp/Places';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import type { Game } from '../src/Game';
import { world } from './harness';

test('hunts are reachable from camp, on foot, by marker and via the camp map',()=>{
  for(const touch of [true,false])expect(hud(touch)).toContain('data-camp="hunts:contracts"');
  const p=site('lodge'), map=campMap(0,27,0,p.id);
  for(const action of ['pin:lodge','go:lodge','track:lodge']) expect(map).toContain('data-camp="'+action+'"');
  const {col,terrain}=world('warcamp',CAMP_MAP);
  // From the east lane, walk under the sign to the empty display stands.
  for(let x=p.x-3;x<=p.x+5.5;x+=.125){
    expect(nearest(x,p.z)).toBe(p);
    expect(col.resolveCircle({x,z:p.z},.39,terrain.heightAt(x,p.z),1.76,.4)).toBe(false);
  }
  expect(col.resolveCircle({x:p.x+6.38,z:p.z},.39,terrain.heightAt(p.x,p.z),1.76,.4)).toBe(true);
  const before=lodgePanel(newHunter(),false);
  for(const action of ['go:lodge','hunts:contracts','hunts:forge','hunts:bestiary'])expect(before).toContain('data-camp="'+action+'"');
  expect(before).toContain('0 / 3');
  const h=concludeHunt(newHunter(),'thornback',true,91,[0,0,0]).next;
  const earned=lodgePanel(forge(h,'thornback')!,true);
  expect(earned).toContain('1 / 3');
  expect(earned).toContain(BEASTS.thornback.trophy);
  expect(earned).toContain(BEASTS.thornback.set);
  expect(earned).toContain('data-camp="track:armory"');
  expect(earned).not.toContain('data-camp="go:lodge"');
});

test('each earned specimen adds one display to the same shared celebration mesh',()=>{
  const scene=new THREE.Scene();
  const exhibit=new Homecoming({gr:{scene},terrain:{heightAt:()=>4}} as unknown as Game);
  const d=firstCamp();
  exhibit.sync(d);
  expect(scene.children).toHaveLength(0);
  let vertices=0;
  const p=site('lodge');
  for(let n=1;n<=BEAST_IDS.length;n++){
    const won=BEAST_IDS.slice(0,n);
    exhibit.sync(d,won);
    expect(scene.children).toHaveLength(1);
    const mesh=scene.children[0] as THREE.Mesh;
    const pos=mesh.geometry.getAttribute('position');
    expect(pos.count).toBeGreaterThan(vertices);
    vertices=pos.count;
    const b=mesh.geometry.boundingBox!;
    expect(b.min.y).toBeCloseTo(5.344);
    expect(b.min.x).toBeGreaterThan(p.x+5.8);
    expect(b.max.x).toBeLessThan(p.x+7);
    expect(b.max.z).toBeLessThan(p.z+2.6);
    expect(b.min.z).toBeGreaterThan(p.z-2.6);
    exhibit.sync(d,won);
    expect(scene.children[0]).toBe(mesh);
  }
  exhibit.dispose();
  expect(scene.children).toHaveLength(0);
});
