import { expect, it, vi } from 'vitest';
import { Color, Vector3, type BufferGeometry } from 'three/webgpu';
import { DEFAULT_LOOK } from '../src/core/Career';
import { undeadLook } from '../src/core/HollowNight';
import { Preview } from '../src/dev/ViewmodelPreview';
import { CLASS_CHARACTER } from '../src/render/creatures/Species';
import { paw } from '../src/render/viewmodel/Paws';

const sovereign=undeadLook(DEFAULT_LOOK,'graveking');

function painted(geometry:BufferGeometry,hex:number){
  const a=geometry.attributes.color,c=new Color();
  for(let i=0;i<a.count;i++)if(c.fromBufferAttribute(a,i).getHex()===hex)return true;
  return false;
}

it('fits gilded fingers, bone spurs and ember seals to both arms of every class',()=>{
  const vm=new Preview().model;
  for(const id of Object.values(CLASS_CHARACTER)){
    vm.setCharacter(id,DEFAULT_LOOK);
    const normal=vm.arms.map(a=>a.pose);
    vm.setCharacter(id,sovereign);
    vm.arms.forEach(({pose,forearm,rune},i)=>{
      expect(pose.joints).toEqual(normal[i].joints);
      expect(pose.restWrist).toEqual(normal[i].restWrist);
      expect(painted(pose.geometry,0xe4ad57)).toBe(true);
      expect(painted(pose.geometry,0xff561b)).toBe(true);
      expect(painted(forearm.geometry,0xf6e5bf)).toBe(true);
      expect(rune?.parent).toBe(forearm);
      expect(painted(rune!.geometry,0xff561b)).toBe(true);
      for(const g of [pose.geometry,forearm.geometry,rune!.geometry]){
        for(const attr of Object.values(g.attributes))expect(attr.array.every(Number.isFinite)).toBe(true);
      }
    });
  }
  vm.dispose();
});

it('preserves release, reach and swim targets plus the pistol clearance and spin poses',()=>{
  const wrap=paw('fox','wrap',undefined,undefined,'graveking');
  for(const grip of ['small','cup','barrel','carry','pinch','brace'] as const){
    const {geometry}=paw('fox',grip,undefined,wrap,'graveking');
    for(const attr of ['position','normal'] as const){
      const shapes=geometry.morphAttributes[attr]!;
      expect(shapes).toHaveLength(grip==='small'?8:6);
      for(const shape of shapes){
        expect(shape.count).toBe(geometry.attributes.position.count);
        expect(shape.array.every(Number.isFinite)).toBe(true);
      }
    }
    geometry.dispose();
  }
  wrap.geometry.dispose();
});

it('animates without a match tick, respects live accessibility changes and releases the seal on swap',()=>{
  const preview=new Preview(),vm=preview.model;
  vm.setCharacter('fox',sovereign);
  const rune=vm.arms[0].rune!;
  const geometry=vi.spyOn(rune.geometry,'dispose'),material=vi.spyOn(rune.material,'dispose');
  const clock=vi.spyOn(performance,'now');
  function sample(ms:number){
    clock.mockReturnValue(ms);
    // As in camp, the render hook runs independently of the battle simulation.
    (rune.onBeforeRender as ()=>void)();
    return rune.material.color.clone();
  }
  try{
    expect(sample(600)).not.toEqual(sample(2100));
    preview.options.data.reducedMotion=true;
    expect(sample(600)).toEqual(sample(2100));
    preview.options.data.reducedMotion=false;
    Object.assign(preview.options.data,{motionIntensity:0});
    expect(sample(600)).toEqual(sample(2100));
  }finally{clock.mockRestore();}
  vm.setCharacter('fox',undeadLook(DEFAULT_LOOK,'dawnwoken'));
  expect(vm.arms.every(a=>!a.rune)).toBe(true);
  expect(geometry).toHaveBeenCalledOnce();
  expect(material).toHaveBeenCalledOnce();
  vm.setCharacter('fox',DEFAULT_LOOK);
  expect(vm.arms.every(a=>!a.rune)).toBe(true);
  vm.dispose();
});

it('keeps the seal in view at rest and clear of the sight while aiming',()=>{
  const preview=new Preview(),vm=preview.model;
  vm.setCharacter('fox',sovereign);
  const points=()=>{
    const vertices:Vector3[]=[];
    for(const {rune} of vm.arms){
      const p=rune!.geometry.attributes.position;
      for(let i=0;i<p.count;i++)vertices.push(new Vector3().fromBufferAttribute(p,i)
        .applyMatrix4(rune!.matrixWorld).project(vm.layer.camera));
    }
    return vertices;
  };
  preview.select('fox','rifle','idle');preview.seek(.5);
  expect(points().some(v=>Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1)).toBe(true);
  preview.select('fox','rifle','aim');preview.seek(.5);
  expect(points().every(v=>Math.hypot(v.x,v.y)>.15)).toBe(true);
  vm.dispose();
});
