import {it,expect} from 'vitest';
import {Quaternion,Vector3} from 'three/webgpu';
import {ARENA_COMBOS, Fighter, type MeleeWeapon} from '../src/sim/Melee';
import {MeleeRig} from '../src/render/MeleeRig';
import {lowerGrip} from '../src/render/MeleeArt';
import {CLASS_CHARACTER} from '../src/sim/CreatureMovement';

it('keeps melee wrists aligned through every species combo',()=>{
 const dt=1/60,axis=new Vector3(),y=new Vector3(),point=new Vector3(),wrist=new Vector3(),q=new Quaternion();
 for(const cls of Object.keys(CLASS_CHARACTER) as (keyof typeof CLASS_CHARACTER)[]){
  let peak=0,slip=0,error=0;
  for(const weapon of Object.keys(ARENA_COMBOS) as MeleeWeapon[]){
   const f=new Fighter(0,0,weapon),rig=new MeleeRig(f,cls);
   const prior=[new Quaternion(),new Quaternion()];
   let next=0;
   for(let n=0;n<260;n++){
    const queue=n===48||f.phase==='release'&&f.progress>=.5&&f.combo===next;
    const attack=queue&&next<3?ARENA_COMBOS[weapon][next++]:undefined;
    f.advance(dt,{attack},[]);
    f.x=f.z=0;
    rig.preview(f,dt,n*dt);
    rig.root.updateMatrixWorld(true);
    axis.set(0,1,0).transformDirection(rig.weapon.matrixWorld);
    const gap=lowerGrip(weapon);
    for(let i=gap?0:1;i<2;i++){
     const hand=rig.joints.paws[i].mesh;
     hand.getWorldQuaternion(q);
     y.set(0,1,0).applyQuaternion(q);
     error=Math.max(error,y.angleTo(axis));
     point.set(0,i?0:-gap,0).applyMatrix4(rig.weapon.matrixWorld);
     slip=Math.max(slip,point.distanceTo(hand.getWorldPosition(wrist)));
     const spin=n?prior[i].angleTo(q):0;
     peak=Math.max(peak,spin);
     prior[i].copy(q);
    }
   }
   rig.dispose();
  }
  expect(peak,CLASS_CHARACTER[cls]).toBeLessThan(.61);
  expect(slip).toBeLessThan(.01);
  expect(error).toBeLessThan(.001);
 }
},60000);

import {Duel} from '../src/dev/IronwildDuel';
import {ShieldReplay} from '../src/dev/IronwildShieldReplay';

it('distributes the final rabbit cut across the stroke',()=>{
 const d=new Duel('kite','trainer',135),review=new ShieldReplay('combo');
 for(let i=0;i<92;i++)d.step(1/60);
 const hilt=new Vector3(),last=d.hero.weapon.getWorldPosition(new Vector3());
 let peak=0,low=Infinity;
 for(let i=0;i<160;i++){
  review.step(d);
  d.hero.weapon.getWorldPosition(hilt);
  if(d.player.combo===3)peak=Math.max(peak,hilt.distanceTo(last));
  if(d.player.combo===3&&d.player.phase==='recover'&&d.player.progress<.27){
   low=Math.min(low,d.hero.support[1].world.y);
  }
  last.copy(hilt);
 }
 expect(low).toBeLessThan(.005);
 expect(peak).toBeGreaterThan(.1);
 expect(peak).toBeLessThan(.22);
 d.dispose();
});
