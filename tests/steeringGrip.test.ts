import {it,expect} from 'vitest';
import {Group,MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three/webgpu';
import {Arm} from '../src/render/viewmodel/Arm';
import {Controls,wrapOffset} from '../src/render/viewmodel/Controls';

for(const bar of [false,true])it('wraps both hands around moving '+(bar?'bars':'wheel'),()=>{
  const arms=([-1,1] as const).map(side=>new Arm(side,'fox',new MeshBasicMaterial()));
  const controls=new Controls(),pivot=new Group(),camera=new PerspectiveCamera();
  camera.position.set(1,2,3);
  camera.rotation.set(-.19,.08,-.09);
  pivot.position.set(1,1.7,2.55);
  for(const lock of [-1,0,1]){
    pivot.rotation.set(.15,bar?lock*.27:0,bar?0:lock*.33);
    controls.update(pivot,camera,arms,bar,1);
    for(const arm of arms){
      arm.hand.updateMatrix();
      const centre=new Vector3(-wrapOffset,0,0).applyMatrix4(arm.hand.matrix);
      const rim=new Vector3(arm.side*.18,0,0).applyMatrix4(pivot.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      expect(centre.distanceTo(rim)).toBeLessThan(.0001);
      const finger=[5,6,7,8,9].map(j=>arm.joint(j,new Vector3()));
      expect(Math.max(...finger.map(p=>p.x))).toBeGreaterThan(-wrapOffset);
      expect(Math.min(...finger.map(p=>p.x))).toBeLessThan(-wrapOffset);
      expect(Math.min(...finger.map(p=>p.z))).toBeLessThan(-.03);
      expect(arm.joint(20,new Vector3()).z).toBeGreaterThan(0);
    }
  }
});
