import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { CampRig } from '../src/warcamp/CampActor';
import { costume } from '../src/warcamp/Costume';
import { routines } from '../src/warcamp/Residents';
import { CLASS_CHARACTER } from '../src/render/creatures/Species';
import { Soldier } from '../src/sim/Soldier';
import { sharedMat } from '../src/world/Geo';

describe('Warcamp resident dress',()=>{
  it('builds small shared decorations for the named residents',()=>{
    const dressed=new Set<string>();
    for(const {person,cls} of routines()){
      const id=CLASS_CHARACTER[cls]??'fox';
      const item=costume(person.role,id);
      if(!item)continue;
      dressed.add(person.name);
      const g=item.geometry;
      expect(g.getAttribute('position').count).toBeLessThan(1500);
      for(const key of ['position','normal','color'])expect(g.getAttribute(key).array.every(Number.isFinite)).toBe(true);
      expect(costume(person.role,id)).toBe(item);
    }
    for(const name of ['Lieutenant Reed','Fern','Cog','Sorrel'])expect(dressed.has(name)).toBe(true);
  });
  it('attaches the cap to the head and keeps the extra light away from the tunic and the preview',()=>{
    class Review extends CampRig {
      get skull(){return this.head;}
      get coat(){return this.spine.children[0] as THREE.Mesh;}
    }
    const s=new Soldier(52,'',0,'leader');
    const guard=new Review(s,null,false);
    const fitting=new Review(s,null,true,true);
    const ears=guard.skull.children.filter(c=>c.position.y>.21);
    expect(ears).toHaveLength(2);
    const base=ears[0].position.clone();
    guard.costume('Welcoming officer');
    guard.setLod(1);
    guard.setLod(0);
    expect(guard.root.getObjectByName('Welcoming officer')?.parent).toBe(guard.skull);
    expect(guard.skull.material).not.toBe(sharedMat);
    expect(guard.coat.material).toBe(sharedMat);
    expect(fitting.skull.material).toBe(sharedMat);
    for(const ear of ears)expect(ear.position.y).toBeGreaterThan(base.y+.04);
    guard.costume('West watch');
    expect(ears[0].position).toEqual(base);
    guard.dispose();
    fitting.dispose();
  });
});
