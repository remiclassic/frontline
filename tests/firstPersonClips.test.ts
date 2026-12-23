import { expect, it, onTestFinished } from 'vitest';
import { Box3, Matrix4, Quaternion, Ray, Vector3, type BufferGeometry, type Mesh } from 'three/webgpu';
import { arsenal } from '../src/core/Arsenal';
import { Preview } from '../src/dev/ViewmodelPreview';
import { presentation } from '../src/render/viewmodel/Poses';
import { pivot } from '../src/render/viewmodel/PistolSpin';
import { inspections } from '../src/render/viewmodel/Inspection';

function studio(){
  const d=new Preview();
  onTestFinished(()=>d.model.dispose());
  return d;
}

// Keep batches of nearby triangles in mesh space. The gloves move through
// that space even during a spin, so the bounds only need to be built once.
function batches(g:BufferGeometry){
  const p=g.attributes.position,idx=g.index,n=idx?.count??p.count;
  const vertex=(v:Vector3,i:number)=>v.fromBufferAttribute(p,idx?idx.getX(i):i);
  const chunks=[],a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3();
  for(let i=0;i<n;i+=24){
    const box=new Box3(),end=Math.min(i+24,n);
    for(let j=i;j<end;j++)box.expandByPoint(vertex(a,j));
    chunks.push({box,i,end});
  }
  return (ray:Ray,bounds:Box3,length:number)=>{
    for(const chunk of chunks){
      if(!bounds.intersectsBox(chunk.box))continue;
      for(let j=chunk.i;j<chunk.end;j+=3){
        if(ray.intersectTriangle(vertex(a,j),vertex(b,j+1),vertex(c,j+2),false,hit)
          &&hit.distanceTo(ray.origin)<=length)return true;
      }
    }
    return false;
  };
}
const cached=new WeakMap<BufferGeometry,ReturnType<typeof batches>>();

// Probe the actual blended digit paths against both sides of the shell
// and moving magazine. This does not claim clearance of every glove vertex.
function crossings(d:Preview,errors:string[],moving=false){
  const vm=d.model,{mesh,mag}=vm.models[vm.cur];
  const b=new Vector3(),ray=new Ray(),local=new Matrix4(),bounds=new Box3();
  for(const part of [mesh,mag])if(part)probe(part);
  function probe(part:Mesh){
    let intersects=cached.get(part.geometry);
    if(!intersects)cached.set(part.geometry,intersects=batches(part.geometry));
    for(const arm of vm.arms){
      if(!arm.group.visible||(moving&&arm.side>0))continue;
      local.copy(part.matrixWorld).invert().multiply(arm.hand.matrixWorld);
      for(let i=1;i<25;i++){
        if(!(i%5))continue;
        arm.joint(i-1,ray.origin).applyMatrix4(local);
        arm.joint(i,b).applyMatrix4(local);
        bounds.makeEmpty().expandByPoint(ray.origin).expandByPoint(b);
        ray.direction.subVectors(b,ray.origin).normalize();
        if(intersects(ray,bounds,ray.origin.distanceTo(b))){
          errors.push([arm.id,vm.cur,arm.side,i,(d.time/d.duration).toFixed(3)].join(' '));
        }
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

it('keeps both paws clear across the inspection roll and settles back on the support grip',()=>{
  const d=studio(), errors:string[]=[];
  for(const id of ['rifle','lmg','pistol','pdw','smr','dmr','carbine','oxcart','stormwing','thunderbark','starfall']){
    for(const character of ['stag','squirrel'] as const){
      d.select(character,id,'inspect');
      let sweep=0;
      for(let i=0;i<40;i++){
        d.tick(d.duration/40);
        sweep=Math.max(sweep,Math.abs(d.model.motion.support.sweep??0));
        crossings(d,errors);
      }
      expect(sweep).toBeGreaterThan(.03);
      expect(d.model.motion.support.turn).toBeCloseTo(0,5);
    }
  }
  expect(errors).toEqual([]);
});

it('gives every long gun a distinct physical performance and clears the moving grips',()=>{
  const d=studio(),vm=d.model,errors:string[]=[],tracks=new Set<string>();
  for(const [id,score] of Object.entries(inspections)){
    const curve:number[]=[];
    for(const character of ['stag','squirrel'] as const){
      d.select(character,id,'inspect');
      for(let i=0;i<96;i++){
        d.tick(d.duration/96);
        if(i>24&&i<72){
          expect(vm.motion.flourish.score).toBe(score);
          curve.push(...vm.mount.matrix.elements.map(x=>Math.round(x*100)));
        }
        // The gripping hand stays on its socket after the first sample.
        crossings(d,errors,i>0);
      }
      expect(vm.motion.flourish.weight).toBe(0);
    }
    tracks.add(curve.join(','));
  }
  expect(tracks.size).toBe(82);
  expect(errors.slice(0,40)).toEqual([]);
},60000);

it('clears inspection ornaments on fire and suppresses them for reduced motion',()=>{
  const d=studio(),vm=d.model;
  d.select('fox','starfall','inspect');
  const crest=vm.mount.getObjectByName('Inspection crest')!;
  d.seek(.51);
  expect(crest.visible).toBe(true);
  d.match.ev.emit('playerFire',d.player.slot.def);
  d.clip='idle';d.tick(.016);
  expect(crest.visible).toBe(false);
  d.options.data.reducedMotion=true;
  d.select('fox','rifle','inspect');d.seek(.51);
  expect(vm.motion.flourish.weight).toBe(0);
  expect(crest.visible).toBe(false);
});

it('unrolls the pistol fingertips without folding a pad back through its knuckle',()=>{
  const d=studio(),vm=d.model,point=new Vector3(),tip=new Vector3(),offset=new Vector3();
  d.select('fox','pistol','idle');
  const arm=vm.arms[1],socket=presentation('pistol').right;
  for(let i=0;i<=100;i++){
    vm.motion.support.spin=i/100;
    arm.solve(vm.mount,socket,offset,0,0,point,.27,vm.motion.support);
    for(let j=0;j<5;j++){
      arm.joint(j*5+3,point);
      arm.joint(j*5+4,tip);
      expect(tip.distanceTo(point)).toBeGreaterThan(.012);
    }
  }
});

it('keeps the supporting elbow to the left through early and late pistol catches',()=>{
  const d=studio(),vm=d.model;
  for(const item of arsenal.filter(a=>a.family==='pistol')){
    d.select('fox',item.id,'inspect');
    for(let i=0;i<120;i++){
      d.tick(d.duration/120);
      expect(vm.arms[0].elbow.x,item.id).toBeLessThan(-.08);
    }
  }
});

it('rotates each sidearm on the index joint, keeps the other digits clear and catches the grip',()=>{
  const d=studio(), vm=d.model, errors:string[]=[], curves=new Set<string>();
  const index=new Vector3(), centre=new Vector3();
  const guns=arsenal.filter(a=>a.family==='pistol');
  for(const {id} of guns){
    for(const character of ['stag','squirrel'] as const){
      d.select(character,id,'inspect');
      const track:number[]=[];
      let spinning=0;
      for(let i=0;i<120;i++){
        d.tick(d.duration/120);
        const spin=vm.motion.spin,arm=vm.arms[1],item=vm.models[id].mesh;
        track.push(Math.round(spin.angle*100));
        if(spin.angle){
          spinning++;
          arm.joint(3,index).applyMatrix4(arm.hand.matrixWorld);
          centre.copy(pivot).applyMatrix4(item.matrixWorld);
          expect(index.distanceTo(centre),id).toBeLessThan(1e-6);
        }
        crossings(d,errors);
      }
      expect(spinning).toBeGreaterThan(20);
      expect(vm.models[id].mesh.position.length()).toBe(0);
      expect(vm.motion.spin.spread).toBe(0);
      curves.add(track.join(','));
    }
  }
  expect(curves.size).toBe(guns.length);
  expect(errors.slice(0,30)).toEqual([]);
});

it('keeps full turns out of reduced motion, cancels on fire and resets on a switch',()=>{
  const d=studio(),vm=d.model;
  d.options.data.reducedMotion=true;
  d.select('fox','silverclaw','inspect');d.seek(.4);
  expect(vm.motion.spin.angle).toBe(0);
  d.options.data.reducedMotion=false;
  d.seek(.4);
  expect(Math.abs(vm.motion.spin.angle)).toBeGreaterThan(1);
  d.match.ev.emit('playerFire',d.player.slot.def);
  d.clip='idle';d.tick(.016);
  expect(vm.motion.spin.spread).toBe(0);
  expect(vm.models.silverclaw.mesh.quaternion.w).toBe(1);
  d.select('fox','bluejay','inspect');d.seek(.4);
  d.select('fox','rifle','reload');d.tick(.016);
  expect(vm.motion.spin.angle).toBe(0);
});

it('skins each detailed glove to five joint chains and articulates the distal joints during release',()=>{
  const d=studio(),vm=d.model;
  d.select('fox','rifle','inspect');d.seek(.17);
  for(const {hand} of vm.arms){
    expect(hand.skeleton.bones).toHaveLength(16);
    const {skinIndex,skinWeight}=hand.geometry.attributes;
    const influenced=new Set<number>();
    let error=0;
    for(let i=0;i<skinWeight.count;i++){
      error=Math.max(error,Math.abs(1-skinWeight.getX(i)-skinWeight.getY(i)));
      if(skinWeight.getX(i))influenced.add(skinIndex.getX(i));
    }
    expect(error).toBeLessThan(1e-6);
    expect(influenced.size).toBe(16);
  }
  const bones=vm.arms[0].hand.skeleton.bones;
  expect(bones[3].quaternion.angleTo(bones[12].quaternion)).toBeGreaterThan(.01);
  const tip=bones[3].quaternion.clone();
  d.seek(.99);
  expect(tip.angleTo(bones[3].quaternion)).toBeGreaterThan(.01);
});
