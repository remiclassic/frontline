import {expect,it} from 'vitest';
import {MeleeRig} from '../src/render/MeleeRig';
import {Fighter} from '../src/sim/Melee';

function perform(enabled:boolean,reduced=false){
  const f=new Fighter(0,0,'sabre','kite'),target=new Fighter(1,1,'longsword');
  const rig=new MeleeRig(f,'medic');
  rig['pose'].ironwild=enabled;
  target.reset(0,-1.52,Math.PI);
  const trace=[],poses=[],hits=[];
  let next=0,snap=0,spin=0;
  const previous=rig.weapon.position.clone(),turn=rig.weapon.quaternion.clone();
  for(let n=0;n<210;n++){
    const queue=n===24||f.phase==='release'&&f.progress>=.5&&f.combo===next;
    const attack=queue&&next<3;
    if(attack)next++;
    f.advance(1/60,{attack:attack?'slash':undefined},[]);
    target.advance(1/60,{},[]);
    const hp=target.hp;
    f.contacts([f,target],[]);
    if(hp!==target.hp)hits.push([n,target.hp]);
    rig.tick(f,1/60,n/60,false,reduced);
    trace.push([f.x,f.z,f.phase,f.progress,f.stamina,target.hp]);
    poses.push(rig.weapon.position.toArray());
    if(n){
      snap=Math.max(snap,previous.distanceTo(rig.weapon.position));
      spin=Math.max(spin,turn.angleTo(rig.weapon.quaternion));
    }
    previous.copy(rig.weapon.position);
    turn.copy(rig.weapon.quaternion);
  }
  rig.dispose();
  return {trace,poses,hits,snap,spin};
}

it('retimes the body without changing contact, displacement or stamina',()=>{
  const before=perform(false),after=perform(true);
  expect(after.trace).toEqual(before.trace);
  expect(after.hits).toHaveLength(3);
  expect(after.poses).not.toEqual(before.poses);
  expect(after.snap).toBeLessThan(.2);
  expect(after.spin).toBeLessThan(.48);
});
it('preserves reduced motion',()=>{
  expect(perform(true,true)).toEqual(perform(false,true));
});

