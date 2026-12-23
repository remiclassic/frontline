import { expect, it, onTestFinished } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { Preview } from '../src/dev/ViewmodelPreview';
import { presentation } from '../src/render/viewmodel/Poses';

function setup() {
  const d=new Preview(), {player:p,model:vm,pc}=d;
  d.select('fox','rifle','idle');
  onTestFinished(()=>vm.dispose());
  function frame(dt=1/60) {
    d.match.time+=dt;
    vm.update(dt,pc,d.match);
    vm.root.updateMatrixWorld(true);
  }
  function crawl(forward:number,side=0) {
    p.prone=true;
    for(let i=0;i<80;i++){
      p.gait.step(p,1/60,side/48,-forward/48,0);
      frame();
    }
  }
  return {d,p,pc,vm,frame,crawl};
}

it('transfers weight between elbows on the distance clock and reverses the pull when backing up',()=>{
  const {p,vm,frame,crawl}=setup();
  const sample=(phase:number)=>{
    p.walkPhase=phase;
    frame(0);
    return {
      x:vm.mount.position.x,z:vm.mount.position.z,
      left:vm.arms[0].elbow.z,right:vm.arms[1].elbow.z,
    };
  };
  crawl(1);
  const left=sample(0),right=sample(Math.PI);
  expect(left.left).toBeLessThan(right.left-.035);
  expect(right.right).toBeLessThan(left.right-.035);
  const pull=()=>sample(Math.PI/4).z-sample(3*Math.PI/4).z;
  expect(pull()).toBeGreaterThan(.03);
  crawl(-1);
  expect(pull()).toBeLessThan(-.03);
  crawl(0,1);
  expect(sample(Math.PI/4).x).toBeLessThan(sample(3*Math.PI/4).x-.02);
  // Pushing against a solid yields no gait distance or continuing strokes.
  crawl(0);
  expect(sample(0).left).toBeCloseTo(sample(Math.PI).left,6);
});

it('keeps the grip and centred sight through crawl, high wall peeks, recoil and a reload',()=>{
  const {p,d,pc,vm,frame,crawl}=setup();
  const model=vm.models.rifle,pose=presentation('rifle');
  crawl(1);
  for(const side of [0,-1,1]){
    if(side){
      p.prone=false;
      p.wallBrace=1;
      p.wallSide=side;
      pc.lean=-side;
      d.distance=.23;
      d.camera.rotation.set(1.29,.42,-pc.lean*.15,'YXZ');
    }
    const camera=d.camera.quaternion.clone();
    pc.ads=0;
    frame(1);
    if(side){
      expect(vm.motion.obstruction).toBeGreaterThan(.99);
      expect(vm.mount.rotation.x).toBeGreaterThan(0);
      expect(vm.arms[side>0?1:0].shoulder.x*side).toBeLessThan(.26);
    }
    pc.ads=1;
    vm.motion.kick=.05;
    vm.motion.flash=.045;
    for(let i=0;i<30;i++){
      p.gait.step(p,1/60,0,p.prone?-1/48:0,0);
      frame();
      const sight=model.sight.clone().applyMatrix4(vm.mount.matrix);
      expect(Math.hypot(sight.x,sight.y)).toBeLessThan(1e-7);
      for(const arm of vm.arms){
        const socket=arm.side>0?pose.right:pose.left!;
        const point=new Vector3(...socket.at).applyMatrix4(vm.mount.matrix);
        expect(arm.hand.position.distanceTo(point)).toBeLessThan(1e-6);
      }
    }
    expect(d.camera.quaternion.equals(camera)).toBe(true);
    pc.ads=0;
    p.reloadT=p.slot.def.reload*.55;
    frame();
    const edge=model.magEdge.clone().applyMatrix4(model.mag!.matrixWorld);
    expect(vm.arms[0].hand.position.distanceTo(edge)).toBeLessThan(1e-6);
    p.reloadT=0;
  }
});

it('keeps the prone hold still with reduced motion and clears it on perspective changes',()=>{
  const {p,d,vm,frame,crawl}=setup();
  d.options.data.reducedMotion=true;
  crawl(1);
  const before=vm.mount.matrix.clone(),arm=vm.arms[0].elbow.clone();
  p.walkPhase+=Math.PI;
  frame(0);
  expect(vm.mount.matrix.equals(before)).toBe(true);
  expect(vm.arms[0].elbow.equals(arm)).toBe(true);
  p.showBody=true;
  frame();
  expect(vm.motion.support.prone).toBe(0);
});

it('scrubs both combat studies through free fire and aimed fire without leaking a wall pose',()=>{
  const {p,d,pc,vm}=setup();
  for(const clip of ['wall-aim','crawl-fire'] as const){
    d.select('badger','rifle',clip);
    d.seek(.27);
    d.tick(.05); // A long preview frame still shows the new shot.
    expect(pc.ads).toBe(0);
    expect(vm.motion.flash).toBeGreaterThan(0);
    d.seek(.57);
    expect(vm.motion.flash).toBeGreaterThan(0);
    expect(vm.aimDotVisible).toBe(true);
    if(clip==='wall-aim'){
      expect(p.wallBrace).toBe(1);
      expect(pc.lean).toBe(-1);
      expect(d.camera.getWorldDirection(new Vector3()).y).toBeGreaterThan(.9);
    }else{
      expect(p.prone&&p.speed>0).toBe(true);
      expect(p.wallBrace).toBe(0);
      expect(pc.lean).toBe(0);
      expect(d.camera.rotation.x).toBe(0);
    }
    const pose=vm.mount.matrix.clone();
    d.seek(.96);
    d.seek(.57);
    expect(vm.mount.matrix.equals(pose)).toBe(true);
  }
});
