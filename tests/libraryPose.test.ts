import { expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three/webgpu';
import { MotionStudy } from '../src/dev/MotionStudy';
import { LibraryPose, motionClips } from '../src/render/creatures/LibraryPose';
import { CampRig } from '../src/warcamp/CampActor';
import { CharacterRig } from '../src/render/creatures/CharacterRig';

it.each(['field','camp'])('keeps the authored forward crouch on the %s fox through a full stride',mode=>{
  const study=new MotionStudy('fox','crouch walk',mode==='camp'?'unarmed':'none','rifle');
  const s=study.soldier, rig=mode==='camp'?new CampRig(s,null,false):new CharacterRig(s,null,'nwc',false,'fox');
  const source=new LibraryPose(), chest=new Quaternion(), head=new Quaternion();
  try{
    for(let n=0;n<180;n++){
      study.step(1/60);
      const f=study.frame;
      rig.update(s,f);
      if(rig instanceof CampRig)rig.relax(s,f.t,f.dt,f.move,'idle',false,false,f.ground);
      if(n<60)continue;
      expect(s.gait.rate).toBeCloseTo(.5,3);
      source.read('Crouch_Fwd_Loop',s.walkPhase/Math.PI+1,1/60);
      const j=rig.joints;
      chest.multiplyQuaternions(j.hips.quaternion,j.spine.quaternion);
      head.multiplyQuaternions(chest,j.head.quaternion);
      expect(chest.angleTo(source.chest)).toBeLessThan(.09);
      expect(head.angleTo(source.headRotation)).toBeLessThan(.15);
      expect(j.hips.position.z).toBeCloseTo(source.pelvis.z*1.06,2);
      for(let i=0;i<2;i++){
        const thigh=new Quaternion().multiplyQuaternions(j.hips.quaternion,j.legU[i].quaternion);
        const direction=new Vector3(0,-1,0).applyQuaternion(thigh);
        expect(direction.angleTo(source.sides[i].knee)).toBeLessThan(.02);
        if(mode==='camp'){
          direction.set(0,-1,0).applyQuaternion(j.armU[i].quaternion);
          expect(direction.angleTo(source.sides[i].upper)).toBeLessThan(.04);
        }
      }
    }
  }finally{if(rig instanceof CampRig)rig.dispose();else rig.disposeCape();}
});

it('retargets all 85 clips with finite, normalized rotations on both sides',()=>{
  const study=new MotionStudy('fox','idle','unarmed','rifle');
  const rig=new CampRig(study.soldier,null,false);
  try{
    expect(motionClips).toHaveLength(85);
    study.step(1/30);
    rig.update(study.soldier,study.frame);
    const j=rig.joints;
    for(const clip of motionClips){
      for(let i=0;i<160;i++){
        rig.playMotion(clip,i/30,1/30);
        for(const pair of [j.armU,j.armL,j.legU,j.legL,rig.boot])for(const bone of pair)
          if(Math.abs(bone.quaternion.lengthSq()-1)>1e-5||!Number.isFinite(bone.quaternion.w))
            throw new Error(clip+' frame '+i);
        for(const paw of j.paws)if(!(Math.abs(paw.mesh.quaternion.lengthSq()-1)<1e-5))
          throw new Error(clip+' wrist '+i);
      }
    }
  }finally{rig.dispose();}
});

it('keeps fingers along the solved forearm and the index edge forward on both sides',()=>{
  const pose=new LibraryPose(),q=new Quaternion(),v=new Vector3();
  pose.read('A_TPose',0,1);
  for(const side of pose.sides)expect(v.set(0,1,0).applyQuaternion(side.palm).z).toBeLessThan(-.95);
  for(const key of ['Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Idle_Loop'] as const){
    for(let i=0;i<76;i++){
      pose.read(key,i/30,1);
      for(const side of pose.sides){
        q.setFromAxisAngle(v.set(1,0,0),i*.05);
        const wrist=side.wrist(new Quaternion(),q);
        const forearm=new Vector3(0,-1,0).applyQuaternion(q);
        expect(v.set(0,0,-1).applyQuaternion(wrist).dot(forearm),key).toBeGreaterThan(.9);
      }
    }
  }
});
