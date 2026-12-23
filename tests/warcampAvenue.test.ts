import { expect, test } from 'vitest';
import { Mesh, Raycaster, Vector3 } from 'three/webgpu';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { world } from './harness';

test('street decorations leave the arrival lane and both merchant approaches visually clear',()=>{
  const {builder}=world('warcamp',CAMP_MAP);
  const cloth=builder.scenery.getObjectByName('Gold thread · processional banners') as Mesh;
  const {position,drape}=cloth.geometry.attributes;
  expect(drape.count).toBe(position.count);
  let pinned=0;
  for(let i=0;i<position.count;i++){
    const weight=drape.getX(i);
    if(weight<1e-5)pinned++;
    if(!(weight>=0 && weight<.2))throw Error('Invalid wind weight at '+i);
  }
  expect(pinned).toBeGreaterThan(0);
  // Colliders alone won't catch trim, displays or lamp supports projecting
  // across an otherwise open lane. Check the rendered triangle batches too.
  const props=builder.scenery.children.filter(o=>o instanceof Mesh && o.geometry.userData.ranges);
  expect(props.length).toBeGreaterThan(0);
  // From the gate-side verge the old diagonal buildings cut across
  // the view of both merchants and their overhead signs.
  for(const side of [-1,1])for(const sign of [false,true]){
    const eye=new Vector3(side*9,5.9,24.6);
    // Tailor and Quartermaster no longer share a facade. Lettering is
    // mounted 89 mm out from the centre of each signboard.
    const [x,y]=side<0?[13+.19-.089,4+3.228]:[13+1.154-.089,4+3.109];
    const delta=new Vector3(side*(sign?x:15.23),sign?y:5.55,19).sub(eye);
    const sight=new Raycaster(eye,delta.clone().normalize(),0,delta.length()-(sign?.02:.5));
    expect(sight.intersectObjects(props,false)).toHaveLength(0);
  }
  for(const h of [5.15,5.77])for(const s of [-1,1]) {
    const straight=new Raycaster(new Vector3(s*2.7,h,28),new Vector3(0,0,-1),0,19);
    expect(straight.intersectObjects([...props,cloth],false)).toHaveLength(0);
    const merchant=new Raycaster(new Vector3(0,h,18),new Vector3(13*s,0,1).normalize(),0,13.1);
    expect(merchant.intersectObjects(props,false)).toHaveLength(0);
  }
});
