import { expect, it, onTestFinished } from 'vitest';
import { Quaternion, Raycaster, Vector3 } from 'three/webgpu';
import { arsenal } from '../src/core/Arsenal';
import { Preview } from '../src/dev/ViewmodelPreview';
import { presentation } from '../src/render/viewmodel/Poses';

function studio(){
  const d=new Preview();
  onTestFinished(()=>d.model.dispose());
  return d;
}

// Probe the actual blended digit paths, in both directions, including the
// animated submesh. This does not claim clearance of every glove vertex.
function crossings(d:Preview,errors:string[],moving=false){
  const vm=d.model, mesh=vm.models[vm.cur].mesh;
  const a=new Vector3(),b=new Vector3(),ray=new Raycaster();
  for(const arm of vm.arms){
    if(!arm.group.visible||(moving&&arm.side>0))continue;
    for(let i=1;i<25;i++){
      if(!(i%5))continue;
      arm.joint(i-1,a).applyMatrix4(arm.hand.matrixWorld);
      arm.joint(i,b).applyMatrix4(arm.hand.matrixWorld);
      ray.far=a.distanceTo(b);
      ray.ray.origin.copy(a);
      ray.ray.direction.subVectors(b,a).normalize();
      const hit=ray.intersectObject(mesh,true).length;
      ray.ray.origin.copy(b);
      ray.ray.direction.negate();
      if(hit||ray.intersectObject(mesh,true).length){
        errors.push([arm.id,vm.cur,arm.side,i,(d.time/d.duration).toFixed(3)].join(' '));
      }
    }
  }
}

it('clears the additional heraldry on all arsenal designs with the smallest and largest paws',()=>{
  const d=studio(),errors:string[]=[];
  for(const character of ['stag','squirrel'] as const)for(const item of arsenal){
    d.select(character,item.id,'idle');
    crossings(d,errors);
  }
  expect(errors).toEqual([]);
});

it('tracks the rotating contact through the transfer, including the wide case',()=>{
  const d=studio(),vm=d.model,errors:string[]=[];
  const q=new Quaternion(),point=new Vector3();
  for(const id of ['rifle','lmg','pistol','blackthorn','stormwing','nightglider','oxcart','starfall','thunderbark']){
    for(const empty of [true,false]){
      d.select(empty?'squirrel':'stag',id,empty?'reload-empty':'reload-moving');
      const mag=vm.models[id].mag!;
      let held=0;
      for(let i=1;i<=40;i++){
        d.tick(d.duration/40);
        const hand=vm.arms[0].hand;
        if(vm.motion.magHand===1){
          held++;
          point.copy(vm.models[id].magEdge).applyMatrix4(mag.matrixWorld);
          expect(hand.position.distanceTo(point)).toBeLessThan(1e-6);
          q.multiplyQuaternions(vm.mount.quaternion,mag.quaternion);
          expect(hand.quaternion.angleTo(q)).toBeLessThan(1e-6);
        }
        if(i<=10||i===17||i>=29)crossings(d,errors,true);
      }
      expect(held).toBeGreaterThan(18);
      expect(mag.position.distanceTo(vm.models[id].magPos)).toBeLessThan(1e-6);
      expect(mag.rotation.toArray().slice(0,3).every(n=>!n)).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});

it('changes wrist and fingers continuously as the support hand reaches an interaction',()=>{
  const d=studio(),vm=d.model;
  d.select('rabbit','rifle','idle');
  const arm=vm.arms[0],mesh=arm.hand.geometry;
  const last=arm.pose.wrist.clone(), tip=arm.joint(4,new Vector3()),p=new Vector3();
  let maxStep=0,maxTip=0;
  for(let i=0;i<80;i++){
    const t=i/80;
    arm.solve(vm.mount,presentation('rifle').left!,new Vector3(),t,t,new Vector3(-.2,-.1,-.6));
    expect(arm.hand.geometry).toBe(mesh);
    maxStep=Math.max(maxStep,last.distanceTo(arm.pose.wrist));
    maxTip=Math.max(maxTip,tip.distanceTo(arm.joint(4,p)));
    last.copy(arm.pose.wrist);tip.copy(p);
  }
  expect(maxStep).toBeLessThan(.001);
  expect(maxTip).toBeLessThan(.006);
});

it('samples equivalent authored holds at 20, 30, 60 and 120 Hz and cancels them on use',()=>{
  const d=studio(),vm=d.model;
  for(const id of ['sabre','rifle','stormwing']){
    const hold=(hz:number)=>{
      d.select('otter',id,'inspect');
      for(let i=0;i<hz*1.5;i++)d.tick(1/hz);
      return vm.mount.matrix.clone();
    };
    const reference=hold(60);
    for(const hz of [20,30,120]){
      const pose=hold(hz);
      pose.elements.forEach((value,i)=>expect(value).toBeCloseTo(reference.elements[i],6));
    }
    d.pc.using=true;
    vm.update(1/60,d.pc,d.match);
    expect(vm.motion.inspect).toBe(0);
    expect(vm.mount.position.distanceTo(new Vector3().setFromMatrixPosition(reference))).toBeLessThan(.03);
    for(let i=0;i<24;i++)vm.update(1/60,d.pc,d.match);
    const usePose=vm.mount.quaternion.clone();
    d.select('otter',id,'use');
    d.seek((1.5+25/60)/d.duration);
    expect(usePose.angleTo(vm.mount.quaternion)).toBeLessThan(.002);
  }
});
