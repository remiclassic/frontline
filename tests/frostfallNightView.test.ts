import {expect,it} from 'vitest';
import {Group,InstancedMesh,PerspectiveCamera,Vector3} from 'three/webgpu';
import {FrostNightView} from '../src/render/FrostNightView';
import {LOOK} from '../src/render/Look';

const survey=[
  [39,10,50,-38,15,50],[0,10,-61,0,16,-135],[50,10,-104,49,15,-160],
  [100,10,-219,100,17,-265],[-244,10,64,-240,17,-26],[-244,10,-1,-245,19,-81],
];
it('bounds the visible night lights across all districts and holds a steady pose with motion off',()=>{
  const parent=new Group(),view=new FrostNightView(parent);
  const detail=LOOK.detail.value,night=LOOK.night.value;
  const camera=new PerspectiveCamera(65,16/9,.08,400);
  const batches:InstancedMesh[]=[];
  parent.traverse(o=>{if(o instanceof InstancedMesh)batches.push(o);});
  function frame(t:number,motion=false,blackout=false){
    view.draw(camera,t,motion,blackout);
    return batches.map(o=>o.count);
  }
  function sample(){
    return batches.map(o=>[o.instanceMatrix.array.slice(0,o.count*16),o.instanceColor?.array.slice(0,o.count*3)]);
  }
  try{
    const profile:number[][]=[];
    expect(batches.length).toBeLessThanOrEqual(4);
    for(const [x,y,z,u,v,w] of survey){
      camera.position.set(x,y,z);camera.lookAt(new Vector3(u,v,w));
      LOOK.detail.value=1;LOOK.night.value=1;
      const full=frame(13);
      const original=sample();
      for(const o of batches){
        expect(o.count).toBeLessThan(o.instanceMatrix.count);
        expect(o.instanceMatrix.array.slice(0,o.count*16).every(Number.isFinite)).toBe(true);
      }
      expect(full[0]).toBeGreaterThan(0);
      expect(full[1]).toBeGreaterThan(0);
      expect(frame(87)).toEqual(full);
      expect(sample()).toEqual(original);
      frame(87,true);
      expect(sample()).not.toEqual(original);
      frame(89,true,true);
      LOOK.detail.value=0;
      const low=frame(28);
      expect(low[0]).toBeLessThan(full[0]);
      expect(low[1]).toBe(0);
      profile.push([x,z,...full,...low]);
      LOOK.night.value=0;
      expect(frame(18).every(n=>n===0)).toBe(true);
    }
    LOOK.night.value=1;
    camera.position.set(0,4.6,-70);
    expect(frame(91).every(n=>n===0)).toBe(true);
    console.info('Night survey [x,z, halo, shaft, window, shadow, low tier...]',profile);
  }finally{
    view.dispose();
    LOOK.detail.value=detail;LOOK.night.value=night;
  }
  expect(parent.children).toHaveLength(0);
});
