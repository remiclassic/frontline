import { describe,expect,it } from 'vitest';
import * as T from 'three/webgpu';
import { WEAPONS } from '../src/config';
import { arsenal, arsenalItem } from '../src/core/Arsenal';
import { Preview,clips } from '../src/dev/ViewmodelPreview';
import { items,presentation } from '../src/render/viewmodel/Poses';
import { wardrobe } from '../src/render/viewmodel/Tailoring';
import type { CharacterId } from '../src/render/creatures/Fox';

const cast=Object.keys(wardrobe) as CharacterId[];
describe('first-person equipment',()=>{
  it('covers the playable library, dressing and all eight sleeves',()=>{
    const profiles=Object.keys(WEAPONS).map(id=>arsenalItem(id)?.base??id);
    expect([...items].sort()).toEqual([...new Set([...profiles,'bandage'])].sort());
    expect(new Set(cast.map(id=>wardrobe[id].cloth)).size).toBe(8);
  });
  it('displays each arsenal entry, sharing only the intended pose and material',()=>{
    const preview=new Preview(), vm=preview.model;
    expect(Object.keys(vm.models)).toHaveLength(items.length);
    for(const item of arsenal){
      preview.player.slots[0].def=WEAPONS[item.id];
      preview.tick(1/60);
      const model=vm.modelFor(item.id);
      expect(vm.cur).toBe(item.id);
      expect(model.mesh.visible).toBe(true);
      expect(model.base).toBe(item.base);
      expect(model.melee).toBe(item.family==='melee');
      expect(model.mesh.matrixWorld.elements.every(Number.isFinite)).toBe(true);
      model.mesh.geometry.computeBoundingBox();
      const bounds=model.mesh.geometry.boundingBox!;
      expect(bounds.isEmpty()).toBe(false);
      expect(bounds.min.toArray().concat(bounds.max.toArray()).every(Number.isFinite)).toBe(true);
      expect(vm.modelFor(item.id)).toBe(model);
    }
    expect(new Set(arsenal.map(a=>vm.modelFor(a.id).mesh)).size).toBe(arsenal.length);
    vm.dispose();
  });
  it('anchors all fingers, wrists and hands for every combination and screen format',()=>{
    const d=new Preview(),vm=d.model;
    const v=new T.Vector3();
    for(const species of cast)for(const item of items){
      d.select(species,item,'idle');d.seek(.13);
      expect(vm.cur).toBe(item);
      const pose=presentation(item);
      for(const aspect of [16/9,21/9,844/390,4/3]){
        d.camera.aspect=aspect;d.tick(1/60);
        expect(vm.layer.camera.aspect).toBe(aspect);
        for(const arm of vm.arms){
          const socket=arm.side===1?pose.right:pose.left;
          expect(arm.group.visible).toBe(!!socket);
          if(!socket)continue;
          expect(arm.pose.joints).toHaveLength(25);
          expect(arm.pose.geometry.morphAttributes.position[0].count).toBe(arm.pose.geometry.attributes.position.count);
          expect(v.copy(arm.pose.wrist).applyMatrix4(arm.hand.matrixWorld).distanceTo(arm.forearm.position)).toBeLessThan(1e-6);
          expect(v.set(...socket.at).applyMatrix4(vm.mount.matrix).distanceTo(arm.hand.position)).toBeLessThan(1e-6);
          v.copy(arm.hand.position).project(vm.layer.camera);
          expect(Math.max(Math.abs(v.x),Math.abs(v.y))).toBeLessThan(1);
        }
      }
    }
    vm.dispose();
  });
  it('keeps the rig finite through all preview states and follows moving contacts',()=>{
    const d=new Preview(),vm=d.model;
    for(const species of cast)for(const item of items)for(const clip of clips){
      d.select(species,item,clip);
      for(let i=0;i<40;i++){
        d.tick(d.duration/40);
        for(const a of vm.arms){
          if(!a.group.visible)continue;
          if(!a.hand.matrixWorld.elements.every(Number.isFinite)||!a.forearm.matrixWorld.elements.every(Number.isFinite))
            throw new Error([item,clip,i].join(' '));
        }
        const model=vm.models[vm.cur];
        if(clip==='reload'&&model.mag&&vm.motion.magHand===1){
          const point=model.magEdge.clone().applyMatrix4(model.mag.matrixWorld);
          expect(point.distanceTo(vm.arms[0].hand.position)).toBeLessThan(1e-6);
        }
      }
    }
    vm.dispose();
  });
  it('aligns sights across world FOV changes and suppresses duplicate bodies',()=>{
    const d=new Preview(),vm=d.model,v=new T.Vector3();
    for(const item of items){
      if(WEAPONS[item]?.kind!=='gun')continue;
      d.select('stag',item,'aim');d.seek(.5);
      const m=vm.models[item];
      expect(v.copy(m.sight).applyMatrix4(vm.mount.matrix).y).toBeCloseTo(0,7);
      for(const fov of [60,78,105]){
        d.camera.fov=fov;d.camera.updateProjectionMatrix();
        d.camera.rotation.set(-.26,1.57,0);d.camera.position.set(10,5,30);d.camera.updateMatrixWorld(true);
        expect(vm.muzzleWorld(v)).toBe(true);
        v.project(d.camera);
        const projected=m.muzzle.clone().applyMatrix4(vm.mount.matrix).project(vm.layer.camera);
        expect(v.x).toBeCloseTo(projected.x,5);expect(v.y).toBeCloseTo(projected.y,5);
      }
    }
    d.player.showBody=true;d.tick(.01);expect(vm.root.visible).toBe(false);
    d.player.showBody=false;d.pc.scoped=true;d.tick(.01);expect(vm.root.visible).toBe(false);
    expect(vm.muzzleWorld(v)).toBe(false);
    vm.dispose();
  });
  it('hands off to a centred sight only when aligned and keeps it there during kick',()=>{
    const d=new Preview(),vm=d.model;
    for(const item of items){
      if(WEAPONS[item]?.kind!=='gun')continue;
      const m=vm.models[item];
      d.select('badger',item,'idle');
      expect(vm.aimDotVisible).toBe(false);
      const tip=m.muzzle.clone().applyMatrix4(vm.mount.matrix).project(vm.layer.camera);
      const back=m.muzzle.clone().setZ(0).applyMatrix4(vm.mount.matrix).project(vm.layer.camera);
      expect(tip.x).toBeGreaterThan(0);expect(tip.x).toBeLessThan(back.x);
      expect(tip.y).toBeLessThan(0);expect(tip.y).toBeGreaterThan(back.y);
      for(const ads of [.5,.8,.92,1]){
        d.pc.ads=ads;d.pc.lean=.7;d.pc.swayX=.04;
        vm.motion.kick=.05;
        vm.update(1/60,d.pc,d.match);
        expect(vm.aimDotVisible).toBe(m.dot&&ads>.9);
        if(ads>.9){
          const centre=m.sight.clone().applyMatrix4(vm.mount.matrix).project(vm.layer.camera);
          expect(Math.hypot(centre.x,centre.y)).toBeLessThan(1e-7);
        }
      }
      d.pc.lean=d.pc.swayX=0;
    }
    vm.dispose();
  });
  it('honours reduced motion and responds to nearby cover without moving the world camera',()=>{
    const d=new Preview();d.options.data.reducedMotion=true;
    d.select('fox','carbine','walk');
    const rest=d.model.mount.matrix.clone();
    d.tick(.4);expect(d.model.mount.matrix.equals(rest)).toBe(true);
    d.clip='wall';d.tick(.4);
    expect(d.model.mount.position.y).toBeLessThan(rest.elements[13]);
    expect(d.camera.position.lengthSq()).toBe(0);
    d.model.dispose();
  });
});
