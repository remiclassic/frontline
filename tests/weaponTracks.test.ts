import { expect, it, onTestFinished } from 'vitest';
import { Object3D } from 'three/webgpu';
import { WEAPONS } from '../src/config';
import { arsenalItem } from '../src/core/Arsenal';
import { Preview } from '../src/dev/ViewmodelPreview';
import { carryAccent } from '../src/render/viewmodel/Handling';
import { styleFor } from '../src/render/viewmodel/Clips';
import { moves } from '../src/render/viewmodel/WeaponMoves';

const guns=Object.keys(WEAPONS).filter(id=>WEAPONS[id].kind==='gun'&&arsenalItem(id)?.family!=='melee');

it('covers the full catalogue and both cache items with ordered, closed clips',()=>{
  expect(Object.keys(moves).sort()).toEqual([...guns].sort());
  for(const id of guns){
    for(const action of ['inspect','reload'] as const){
      const keys=styleFor(id)[action];
      expect(keys[0].time).toBe(0);
      expect(keys.at(-1)!.time).toBe(1);
      expect(keys.every((key,i)=>!i||key.time>keys[i-1].time),id).toBe(true);
      expect(keys.at(-1)!.offset.length()).toBe(0);
      expect(keys.at(-1)!.rotation.w).toBe(1);
    }
  }
});

// Compare normalized action phases, excluding artwork, item names, duration,
// idle offsets and other properties that can disguise a duplicated animation.
for(const action of ['inspect','reload'] as const){
  it('gives each gun distinct '+action+' motion in both perspectives',()=>{
    const d=new Preview(), vm=d.model;
    onTestFinished(()=>vm.dispose());
    const sampled=new Map<string,string>();
    const signatures=new Map<string,string>();
    for(const id of guns){
      const keys=styleFor(id)[action];
      const signature=JSON.stringify(keys.map(k=>[k.offset,k.rotation]));
      expect(signatures.get(signature),id).toBeUndefined();
      signatures.set(signature,id);
      d.select('fox',id,action);
      const first:number[]=[], third:number[]=[];
      let contacts=0;
      for(let i=1;i<=32;i++){
        d.tick(d.duration/32);
        const phase=i/32, gear=new Object3D();
        const reload=action==='reload';
        carryAccent(gear,d.player,reload?0:1,phase,reload?1:0,phase);
        gear.updateMatrix();
        third.push(...gear.matrix.elements);
        first.push(...vm.mount.matrix.elements,...vm.arms[0].hand.position.toArray());
        if(reload&&vm.motion.magHand===1){
          const model=vm.models[id];
          const edge=model.magEdge.clone().applyMatrix4(model.mag!.matrixWorld);
          expect(edge.distanceTo(vm.arms[0].hand.position),id).toBeLessThan(1e-6);
          contacts++;
        }
      }
      if(action==='reload')expect(contacts,id).toBeGreaterThan(14);
      for(const path of [first,third]){
        expect(path.every(Number.isFinite),id).toBe(true);
        const key=path.map(x=>Math.round(x*100)).join(',');
        expect(sampled.get(key),id).toBeUndefined();
        sampled.set(key,id);
      }
    }
  });
}
