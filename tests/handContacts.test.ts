import {expect, it} from 'vitest';
import {Mesh, Vector3} from 'three/webgpu';
import {MotionStudy} from '../src/dev/MotionStudy';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import {CampRig} from '../src/warcamp/CampActor';

it('alternates open hands and curled fingers over stationary ladder rungs',()=>{
  for(const cast of ['fox','owl','stag'] as const){
    const scene=new MotionStudy(cast,'ladder','none','rifle'), s=scene.soldier;
    const rig=new CharacterRig(s,null), p=new Vector3(), normal=new Vector3();
    const open=[0,0],closed=[0,0];
    let maxError=0;
    for(let frame=0;frame<195;frame++){
      scene.step(1/60);
      rig.root.position.copy(s.pos);
      rig.update(s,scene.frame);
      rig.root.updateMatrixWorld(true);
      if(frame<45)continue;
      rig.joints.paws.forEach((paw,i)=>{
        const curl=Math.abs(paw.fingers[1].children[0].rotation.y);
        if(curl<.18)open[i]++;
        if(curl<1.36)return;
        paw.mesh.getWorldPosition(p);
        const row=Math.round((p.y-.036)/.34);
        maxError=Math.max(maxError,Math.abs(p.y-.036-row*.34),Math.abs(p.z+.313));
        normal.set(i?-1:1,0,0).transformDirection(paw.mesh.matrixWorld);
        expect(normal.y,cast).toBeLessThan(-.97);
        closed[i]++;
      });
    }
    expect(Math.min(...closed),cast).toBeGreaterThan(28);
    expect(Math.min(...open),cast).toBeGreaterThan(10);
    expect(maxError,cast).toBeLessThan(.035);
    rig.disposeCape();
  }
});

it('turns the palms with the held prop and changes the fingertips for paper, a gear and a crate',()=>{
  const scene=new MotionStudy('fox','idle','none','rifle'),s=scene.soldier;
  const rig=new CampRig(s,null,false), prop=new Mesh();
  rig.hold(prop);
  const palm=new Vector3(), toward=new Vector3(), up=new Vector3(), edge=new Vector3();
  for(const action of ['study','tinker','carry'] as const){
    for(let n=0;n<72;n++){
      scene.step(1/60);
      const f=scene.frame;
      rig.update(s,f);
      rig.relax(s,f.t,f.dt,0,action,false,false,f.ground);
      rig.root.updateMatrixWorld(true);
      if(n<58)continue;
      rig.joints.paws.forEach((paw,i)=>{
        const side=i?1:-1;
        toward.set(-side,0,0).transformDirection(prop.matrixWorld);
        palm.set(-side,0,0).transformDirection(paw.mesh.matrixWorld);
        expect(palm.dot(toward),action).toBeGreaterThan(.998);
        const angle=action==='study'?-.59:0;
        edge.set(0,Math.cos(angle),Math.sin(angle)).transformDirection(prop.matrixWorld);
        up.set(0,1,0).transformDirection(paw.mesh.matrixWorld);
        expect(up.dot(edge),action).toBeGreaterThan(.998);
        const tip=Math.abs(paw.fingers[1].children[0].rotation.y);
        if(action==='carry')expect(tip).toBeLessThan(.18);
        if(action==='study')expect(tip).toBeCloseTo(.53,2);
        if(action==='tinker')expect(tip).toBeGreaterThan(1.2);
      });
    }
  }
  rig.dispose();
});
