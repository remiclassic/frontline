import {expect,it} from 'vitest';
import {Vector3,Quaternion} from 'three/webgpu';
import {Duel} from '../src/dev/IronwildDuel';
import {ShieldReplay} from '../src/dev/IronwildShieldReplay';

for(const mode of ['rabbit1','rabbit2','rabbit3','otter1','otter2','otter3']){
 it(mode+' keeps both sides continuous through the paired clip and exit',()=>{
  const d=new Duel('kite','trainer',135),rep=new ShieldReplay(mode);
  const previous=new Map<object,Quaternion>();
  const down=new Vector3(0,-1,0);
  let samples=0;
  try{
   for(let i=0;i<92;i++)d.step(1/60);
   for(let i=0;i<380;i++){
    rep.step(d);
    if(rep.entry<0||rep.end>=0&&i>rep.end+16)continue;
    samples++;
    for(const r of [d.hero,d.rival])for(const j of [0,1]){
     const joints=[r.armU[j],r.armL[j],r.paws[j].mesh,r.legU[j],r.legL[j],r.boot[j]];
     const label=mode+' tick '+i+' '+r.character+' side '+j;
     joints.forEach((o,k)=>{
      const old=previous.get(o);
      if(old){
       const radians=old.angleTo(o.quaternion);
       if(!(radians<[.54,.4,.55,.45,.48,.68][k]))throw Error(label+' joint '+k+' step '+radians);
       old.copy(o.quaternion);
      }else previous.set(o,o.quaternion.clone());
     });
     for(const [joint,max] of [[1,2.59],[4,2.5],[5,1.22]]){
      const bend=down.angleTo(down.clone().applyQuaternion(joints[joint].quaternion));
      if(!(bend<=max))throw Error(label+' joint '+joint+' bend '+bend);
     }
    }
   }
   expect(samples).toBeGreaterThan(150);
  }finally{d.dispose()}
 });
}
