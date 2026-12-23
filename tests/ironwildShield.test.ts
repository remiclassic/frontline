import {it,expect} from 'vitest';
import {Vector3} from 'three/webgpu';
import {ShieldStudy} from '../src/dev/IronwildShield';

for(const shield of ['kite','buckler']){
 it('keeps all three contacts while the rabbit raises and arrests the finisher with '+shield,()=>{
  const a=new ShieldStudy(false,shield),b=new ShieldStudy(true,shield);
  const last=b.rig.shield.position.clone(),q=b.rig.weapon.quaternion.clone();
  const tip=new Vector3(),peaks=[0,0];
  let clearance=Infinity,turn=0,board=0;
  for(let n=0;n<194;n++){
   a.step();b.step();
   if(a.foe.hp!==b.foe.hp||a.f.stamina!==b.f.stamina||a.f.z!==b.f.z||a.f.phase!==b.f.phase)throw Error('Divergence at '+n);
   if(n>96){
    for(const [i,r] of [a.rig,b.rig].entries()){
     tip.set(.158,.962,0).applyMatrix4(r.weapon.matrixWorld);
     peaks[i]=Math.max(peaks[i],tip.y);
    }
    clearance=Math.min(clearance,tip.y);
   }
   if(n>0){
    board=Math.max(board,last.distanceTo(b.rig.shield.position));
    turn=Math.max(turn,q.angleTo(b.rig.weapon.quaternion));
   }
   last.copy(b.rig.shield.position);q.copy(b.rig.weapon.quaternion);
  }
  expect(b.hits).toEqual([[48,77],[82,54],[116,31]]);
  expect(peaks[1]-peaks[0]).toBeGreaterThan(.35);
  expect(clearance).toBeGreaterThan(.05);
  expect(board).toBeLessThan(.13);
  expect(turn).toBeLessThan(.48);
  a.dispose();b.dispose();
 });
}
