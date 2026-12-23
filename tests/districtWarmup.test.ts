import { expect, test } from 'vitest';
import { Scene, type Mesh } from 'three/webgpu';
import { EntityViews } from '../src/render/Views';
import { cleanup, match, world } from './harness';

test('the deployment pass can draw the close cloth and skin once without revealing an actor', () => {
  const w=world('valley'), m=match(w,{},{training:true});
  const scene=new Scene(), views=new EntityViews(scene,m,[]);
  try {
    views.prepareCloseActor();
    const actor=views.actor(m.player)!, root=actor.rig!.root;
    expect(root.visible).toBe(false);
    expect(actor.root.visible).toBe(false);
    const cloth=root.getObjectByName('Flowing train') as Mesh;
    expect(cloth.geometry.getAttribute('position').count).toBeGreaterThan(0);
    expect(root.getObjectByName('Left wrist')?.type).toBe('SkinnedMesh');
    views.prepareCloseActor();
    expect(views.actor(m.player)?.rig?.root).toBe(root);
    const jaw=scene.getObjectByName('Celebration shader warm-up') as Mesh;
    expect(jaw.visible).toBe(false);
    expect(jaw.morphTargetInfluences).toHaveLength(1);
    expect(m.soldiers.filter(s=>views.actor(s)?.rig)).toHaveLength(1);
  } finally {
    views.dispose();
    cleanup(w,m);
  }
});
