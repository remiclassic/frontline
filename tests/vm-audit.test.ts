import { expect, it } from 'vitest';
import * as T from 'three/webgpu';
import { Preview } from '../src/dev/ViewmodelPreview';
import { items } from '../src/render/viewmodel/Poses';
import { wardrobe } from '../src/render/viewmodel/Tailoring';
import type { CharacterId } from '../src/render/creatures/Fox';

// Sample each phalanx in both directions. This finds a finger centreline
// crossing a face, independently of the viewing angle or hidden surfaces.
// A little overlap of the soft pad itself is expected at a contact.
it('keeps closed finger centrelines outside the held item',()=>{
  const demo=new Preview(),vm=demo.model,ray=new T.Raycaster();
  const errors:string[]=[];
  for(const species of Object.keys(wardrobe) as CharacterId[])for(const item of items){
    demo.select(species,item,'idle');
    demo.seek(.4);
    const mesh=vm.models[vm.cur].mesh;
    for(const arm of vm.arms){
      if(!arm.group.visible)continue;
      const points=arm.pose.joints.map(p=>p.clone().applyMatrix4(arm.hand.matrixWorld));
      for(let i=0;i<points.length-1;i++){
        if(i%5===4)continue;
        for(const [a,b] of [[points[i],points[i+1]],[points[i+1],points[i]]]){
          ray.set(a,b.clone().sub(a).normalize());
          ray.far=a.distanceTo(b);
          if(ray.intersectObject(mesh,true).length){
            errors.push([species,item,arm.side,i].join(' '));
          }
        }
      }
    }
  }
  vm.dispose();
  expect(errors).toEqual([]);
});
