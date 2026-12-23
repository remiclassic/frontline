import { expect, it } from 'vitest';
import { Quaternion, Raycaster, Vector3 } from 'three/webgpu';
import { Preview } from '../src/dev/ViewmodelPreview';
import { MovementActions } from '../src/sim/MovementActions';
import { presentation } from '../src/render/viewmodel/Poses';

// Exercise both the close two-paw hold and the longest support reach. Check
// the rendered joints, including the mirrored paw and scaled sleeve ends.
it('keeps sleeves continuous and keeps the wrist open through sprint, landing and evasive turns',()=>{
  const d=new Preview(), p=d.player, vm=d.model, dt=1/60;
  const v=new Vector3(), palm=new Vector3(), lower=new Vector3();
  let worstFlex=0, maxRoll=0, jointGap=0, stretch=0, leastOutside=Infinity;
  for(const species of ['rabbit','stag','fox'] as const)for(const item of ['medkit','optic','lmg'] as const){
    d.select(species,item,'idle');
    const pose=presentation(item), actions=new MovementActions();
    const q={stepX:0,stepZ:0,velX:0,velZ:0};
    const last=vm.arms.map(()=>({upper:new Quaternion(),lower:new Quaternion(),length:0}));
    for(let i=0;i<226;i++){
      const t=Math.max(0,i-61)*dt, y=Math.max(0,5.5*t-8.5*t*t);
      p.airborne=y>0;
      p.sprinting=i>=12&&i<130&&!p.airborne;
      d.pc.onGround=!p.airborne;
      d.pc.landDip=i===100?.16:d.pc.landDip*Math.exp(-9*dt);
      actions.begin(dt,d.pc.onGround,false);
      if(i===125||i===188)actions.start(0,i===125?1:-1,i===125?0:-1);
      q.stepX=0;q.stepZ=i<12||i>=130?0:-(p.sprinting?7.7:4.5)*dt;
      actions.blend(q,p.gait,0,dt);
      p.gait.step(p,dt,q.stepX,q.stepZ,y-p.pos.y);
      p.pos.y=y;
      p.speed=p.gait.speed;
      d.pc.bob=p.walkPhase;
      vm.update(dt,d.pc,d.match);
      vm.root.updateMatrixWorld(true);
      vm.arms.forEach((arm,j)=>{
        const {elbow,wrist,shoulder,forearm,upper,hand}=arm, prev=last[j];
        const socket=arm.side>0?pose.right:pose.left!;
        jointGap=Math.max(jointGap,
          v.set(...socket.at).applyMatrix4(vm.mount.matrix).distanceTo(hand.position),
          v.copy(arm.pose.wrist).applyMatrix4(hand.matrixWorld).distanceTo(forearm.position),
          v.set(0,0,.375).applyMatrix4(forearm.matrixWorld).distanceTo(upper.position),
          v.set(0,0,.345).applyMatrix4(upper.matrixWorld).distanceTo(shoulder));
        palm.subVectors(wrist,hand.position);
        lower.subVectors(elbow,wrist);
        worstFlex=Math.max(worstFlex,palm.angleTo(lower));
        leastOutside=Math.min(leastOutside,elbow.x*arm.side);
        if(i===0)prev.length=lower.length();
        else maxRoll=Math.max(maxRoll,prev.upper.angleTo(upper.quaternion),prev.lower.angleTo(forearm.quaternion));
        stretch=Math.max(stretch,Math.abs(lower.length()-prev.length),Math.abs(elbow.distanceTo(shoulder)-prev.length));
        prev.upper.copy(upper.quaternion);
        prev.lower.copy(forearm.quaternion);
      });
    }
  }
  vm.dispose();
  expect(worstFlex*180/Math.PI).toBeLessThan(70);
  expect(maxRoll*180/Math.PI).toBeLessThan(20);
  expect(jointGap).toBeLessThan(1e-6);
  expect(stretch).toBeLessThan(1e-6);
  expect(leastOutside).toBeGreaterThan(.09);
});

it('keeps the support fingers outside the cuff in a tucked hold',()=>{
  const d=new Preview(),vm=d.model,ray=new Raycaster();
  for(const species of ['rabbit','stag'] as const)for(const item of ['medkit','optic'] as const){
    d.select(species,item,'sprint');
    d.seek(.4);
    const arm=vm.arms[0];
    const points=arm.pose.joints.map(joint=>joint.clone().applyMatrix4(arm.hand.matrixWorld));
    for(let i=0;i<points.length-1;i++){
      if(i%5===4)continue;
      for(const [from,to] of [[points[i],points[i+1]],[points[i+1],points[i]]]){
        ray.set(from,to.clone().sub(from).normalize());
        ray.far=from.distanceTo(to);
        expect(ray.intersectObject(arm.forearm,false)).toHaveLength(0);
      }
    }
  }
  vm.dispose();
});
