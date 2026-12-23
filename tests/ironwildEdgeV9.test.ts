import {expect,it} from 'vitest';
import {Quaternion,type Mesh} from 'three/webgpu';
import {Duel} from '../src/dev/IronwildDuel';
import {ShieldReplay} from '../src/dev/IronwildShieldReplay';

function lowest(item:Mesh){
 const a=item.geometry.attributes.position,m=item.matrixWorld.elements;
 let height=Infinity;
 for(let i=0;i<a.count;i++){
  height=Math.min(height,m[1]*a.getX(i)+m[5]*a.getY(i)+m[9]*a.getZ(i)+m[13]);
 }
 return height;
}
for(const shield of ['kite','buckler'])for(const mode of ['rabbit1','rabbit2','rabbit3','otter1','otter2','otter3']){
 it(mode+' with '+shield+' clears the equipment and controls the rabbit wrist through the execution',()=>{
  const d=new Duel(shield,'trainer',135),rep=new ShieldReplay(mode),r=d.hero;
  const last=new Map<Mesh,Quaternion>();
  let depth=0,rotation=0,samples=0,grip=0,soleDepth=0,travel=0;
  const lastGrip=r.weapon.position.clone();
  try{
   for(let i=0;i<92;i++)d.step(1/60);
   for(let i=0;i<380;i++){
    rep.step(d);
    const pair=d.player.execution;
    if(!pair)continue;
    if(samples&&pair.source===d.player)travel=Math.max(travel,lastGrip.distanceTo(r.weapon.getWorldPosition(r.weapon.position.clone())));
    r.weapon.getWorldPosition(lastGrip);
    samples++;
    for(const rig of [d.hero,d.rival])for(const boot of rig.boot)soleDepth=Math.max(soleDepth,-lowest(boot));
    for(const [index,item] of [r.shield,r.weapon].entries()){
     depth=Math.max(depth,-lowest(item));
     if(pair.target===d.player&&pair.frame>=pair.impact)continue;
     const previous=last.get(item);
     if(previous)rotation=Math.max(rotation,previous.angleTo(item.quaternion));
     last.set(item,item.quaternion.clone());
     grip=Math.max(grip,r.paws[index].mesh.getWorldPosition(r.root.position.clone()).distanceTo(item.getWorldPosition(r.root.position.clone())));
    }
   }
   expect(samples).toBeGreaterThan(100);
   expect(depth).toBeLessThan(.005);
   expect(soleDepth).toBeLessThan(.004);
   expect(travel).toBeLessThan(.20);
   expect(rotation).toBeLessThan(.4);
   expect(grip).toBeLessThan(.01);
  }finally{d.dispose()}
 });
}
