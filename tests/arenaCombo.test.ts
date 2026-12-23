import {it,expect} from 'vitest';
import {Vector3} from 'three/webgpu';
import {ARENA_COMBOS, Fighter, type MeleeWeapon} from '../src/sim/Melee';
import {MeleeRig} from '../src/render/MeleeRig';
import {lowerGrip} from '../src/render/MeleeArt';


it('shows complete combos without snapping at links or separating a hand from the grip',()=>{
  const dt=1/60,point=new Vector3(),wrist=new Vector3();
  for(const weapon of Object.keys(ARENA_COMBOS) as MeleeWeapon[]){
    const f=new Fighter(0,0,weapon),rig=new MeleeRig(f,'scout');
    const prior=rig.weapon.quaternion.clone(),loc=rig.weapon.position.clone();
    let next=0,peak=0,handError=0,lowest=Infinity,spin=0,snap=0;
    for(let n=0;n<300;n++){
      const queue=n===48||f.phase==='release'&&f.progress>=.5&&f.combo===next;
      const attack=queue&&next<3?ARENA_COMBOS[weapon][next++]:undefined;
      f.advance(dt,{attack},[]);
      f.x=f.z=0;
      rig.preview(f,dt,n*dt);
      rig.root.updateMatrixWorld(true);
      if(n>0){
        const angle=prior.angleTo(rig.weapon.quaternion);
        spin=Math.max(spin,angle);
        snap=Math.max(snap,loc.distanceTo(rig.weapon.position));
      }
      peak=Math.max(peak,f.combo);
      prior.copy(rig.weapon.quaternion);
      loc.copy(rig.weapon.position);
      const gap=lowerGrip(weapon);
      for(let i=gap?0:1;i<2;i++){
        point.set(0,i?0:-gap,0).applyMatrix4(rig.weapon.matrixWorld);
        rig.joints.paws[i].mesh.getWorldPosition(wrist);
        handError=Math.max(handError,point.distanceTo(wrist));
      }
      const pos=rig.weapon.geometry.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(rig.weapon.matrixWorld);
        lowest=Math.min(lowest,point.y);
      }
    }
    expect(peak,weapon).toBe(3);
    expect(f.phase,weapon).toBe('idle');
    expect(handError,weapon).toBeLessThan(.003);
    expect(lowest,weapon).toBeGreaterThan(0);
    expect(spin,weapon).toBeLessThan(.48);
    expect(snap,weapon).toBeLessThan(.2);
    rig.dispose();
  }
});

it('absorbs a second interruption from the visible pose',()=>{
  const f=new Fighter(0,0,'axe'),r=new MeleeRig(f);
  f.phase='guard'; f.progress=1;
  r.tick(f,1/60,0);
  f.phase='stagger';
  for(let n=1;n<=10;n++){
    f.progress=n/15;
    r.tick(f,1/60,n/60);
  }
  const before=r.weapon.quaternion.clone();
  f.progress=.02;
  r.tick(f,1/60,11/60);
  expect(r.weapon.quaternion.angleTo(before)).toBeLessThan(.06);
  r.dispose();
});
