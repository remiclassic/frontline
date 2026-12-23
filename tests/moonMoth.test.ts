import {test,expect,vi} from 'vitest';
import * as T from 'three/webgpu';
import {MoonMoth} from '../src/warcamp/MoonMoth';

test('moth flutters at its socket with mirrored wings and releases shared parts once',()=>{
  const moth=new MoonMoth(),socket=new T.Group();
  socket.add(moth.root);
  const box=new T.Box3().setFromObject(moth.root);
  expect(box.getSize(new T.Vector3()).x).toBeCloseTo(.29,2);
  expect(box.min.y).toBeCloseTo(0,4);
  const [,left,right]=moth.root.children[0].children as T.Mesh[];
  const start=right.rotation.z;
  moth.tick(.06,true,false);
  expect(right.rotation.z).toBeGreaterThan(start+.5);
  expect(left.rotation.z).toBe(-right.rotation.z);
  moth.tick(1,false,false);
  expect(right.rotation.z).toBeGreaterThan(start+.3);
  moth.tick(1,true,true);
  expect(right.rotation.z).toBeLessThan(.37);
  const released=vi.spyOn(left.geometry,'dispose');
  moth.dispose();
  expect(released).toHaveBeenCalledOnce();
  expect(socket.children).toHaveLength(0);
});
