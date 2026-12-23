import { expect,it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { Preview } from '../src/dev/ViewmodelPreview';

it('moves the grip with the turn and keeps the firing bore on the centre ray',()=>{
  const d=new Preview(),vm=d.model;
  for(const item of ['rifle','pistol']){
    d.select('badger',item,'idle');
    for(const sign of [1,-1]){
      d.pc.swayX=sign*.032;
      d.pc.swayY=sign*.012;
      for(let i=0;i<30;i++)d.tick(1/60);
      d.match.ev.emit('playerFire',d.player.slot.def);
      d.tick(1/60);
      const mount=vm.mount;
      const tip=vm.modelFor(item).muzzle.clone().applyMatrix4(mount.matrix);
      const axis=new Vector3(0,0,-1).applyQuaternion(mount.quaternion);
      const distance=-tip.x/axis.x;
      expect(distance).toBeGreaterThan(0);
      expect(tip.y+axis.y*distance).toBeCloseTo(0,5);
      const centre=item==='rifle'?.142:.09;
      expect((mount.position.x-centre)*sign).toBeGreaterThan(.04);
    }
  }
  vm.dispose();
});
