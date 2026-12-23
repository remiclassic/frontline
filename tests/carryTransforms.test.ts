import { expect, it } from 'vitest';
import { Group, Mesh, Object3D, Vector3 } from 'three/webgpu';
import { CarriedWeapons, carryPose } from '../src/render/CarriedWeapons';
import { FIGURE } from '../src/render/creatures/Figure';
import { leaderCarbine, type CharacterId } from '../src/render/creatures/Fox';
import { InteractionPose } from '../src/render/InteractionPose';

it('lines up the moving model with its fitted vertices on every character, including a deep pack',()=>{
  const pose=new InteractionPose(),rifle=leaderCarbine(),target=new Object3D();
  const a=new Vector3(),b=new Vector3();
  for(const character of Object.keys(FIGURE) as CharacterId[])for(const depth of [.18,.38]){
    const spine=new Group(),hips=new Group();
    const carrier=new CarriedWeapons(spine,hips,character,depth,pose,rifle);
    for(const kit of [['rifle','silverclaw','sabre','emberwake'],['stormwing','pistol','timber','shatterbell']]){
      carrier.show(kit[0],kit[1],kit[2],kit[3]);
      for(const [slot,id] of kit.entries()){
        const source=pose.carriedModel(id,rifle)!;
        const joint=carryPose(slot,id,source,character,depth,target);
        expect(joint).toBe(slot===1?'hips':'spine');
        const part=(joint==='hips'?hips:spine).getObjectByName('Stowed · '+id) as Mesh;
        target.updateMatrix();
        part.updateMatrix();
        const loose=source.getAttribute('position'),fitted=part.geometry.getAttribute('position');
        // The leather is appended after the original model in the static batch.
        expect(fitted.count).toBeGreaterThan(loose.count);
        let error=0;
        for(let i=0;i<loose.count;i++){
          a.fromBufferAttribute(loose,i).applyMatrix4(target.matrix);
          b.fromBufferAttribute(fitted,i).applyMatrix4(part.matrix);
          error=Math.max(error,a.distanceTo(b));
        }
        expect(error,character+' '+id).toBeLessThan(1e-6);
      }
    }
  }
});

it('keeps the original upright orientations and alternates between back and belt without drift',()=>{
  const pose=new InteractionPose(),rifle=leaderCarbine(),target=new Object3D();
  for(const [slot,id] of [[0,'rifle'],[1,'pistol'],[2,'sabre'],[2,'timber'],[3,'emberwake']] as const){
    const source=pose.carriedModel(id,rifle)!;
    carryPose(slot,id,source,'fox',.19,target);
    const axis=slot===2?new Vector3(0,1,0):new Vector3(0,0,-1);
    const direction=id==='sabre'||id==='pistol'?-1:1;
    expect(axis.applyQuaternion(target.quaternion).y*direction,id).toBeGreaterThan(.8);
    expect(Math.sign(target.position.x)).toBe(slot<2?1:-1);
  }
});
