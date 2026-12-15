import { expect, test, onTestFinished } from 'vitest';
import { Mesh, PerspectiveCamera, Scene } from 'three/webgpu';
import { cleanup, match, seed, world } from './harness';
import { acquire, applyAction, roll } from '../src/loot/Economy';
import { scoreOf } from '../src/loot/Catalog';
import { equipLoot } from '../src/loot/Effects';
import { newProfile, validProfile } from '../src/loot/Store';
import { activatePower, updatePowers, veiled, type PowerId } from '../src/sim/Powers';
import { PowerView } from '../src/render/PowerView';

function run(first:PowerId,second:PowerId,competitive=false){
  const w=world('valley');
  seed(72);
  const m=match(w,{teamSize:8,vehicles:true});
  onTestFinished(()=>cleanup(w,m));
  const p=newProfile('pilot');
  for(const id of [first,second]){
    const i=roll(p,'Laboratory',id,{kind:'skill',slot:id===first?'skill1':'skill2',baseId:id,rarity:3});
    i.upgrade=5;i.score=scoreOf(i);
    acquire(p,i);applyAction(p,{type:'equip',id:i.id});
  }
  expect(validProfile(p)).toBe(true);
  equipLoot(m,p,competitive);
  expect(m.deployPlayer('hq')).toBe(true);
  m.time=10;
  return m;
}

test('a moving medic field heals at the new location and a ward repairs one nearby vehicle',()=>{
  const m=run('mending','bramble'),p=m.player;
  p.hp=30;
  expect(activatePower(m,'mending')).toBe(true);
  const v=m.vehicles.find(v=>v.team===p.team&&!v.convoy)!;
  p.pos.x+=11;
  v.hp=v.spec.hp-50;v.pos.copy(p.pos);
  expect(activatePower(m,'bramble')).toBe(true);
  updatePowers(m,.5);
  expect(m.powers.mending!.pos.equals(p.pos)).toBe(true);
  expect(v.hp).toBeCloseTo(v.spec.hp-34);
  expect(p.hp).toBeGreaterThan(30);
  const pos=m.powers.mending!.pos.clone();
  p.spawnCount++;p.pos.z+=10;
  updatePowers(m,.5);
  expect(m.powers.mending!.pos.equals(pos)).toBe(true);
});
test('a beacon watches its origin while a survey drone moves with the player',()=>{
  const m=run('echo','roots'),p=m.player,foe=m.teams[1][0];
  expect(activatePower(m,'echo')).toBe(true);
  expect(activatePower(m,'roots')).toBe(true);
  m.spawn(foe,'hq');
  foe.pos.copy(p.pos);p.pos.x+=56;
  m.time+=1.1;updatePowers(m,.1);
  expect(m.powers.roots!.targets!.some(t=>t.entity===foe)).toBe(true);
  expect(m.powers.echo!.targets!.some(t=>t.entity===foe)).toBe(false);
  foe.pos.copy(p.pos);m.time+=1.1;updatePowers(m,.1);
  expect(m.powers.echo!.targets!.some(t=>t.entity===foe)).toBe(true);
  const scene=new Scene(),cam=new PerspectiveCamera(),view=new PowerView(scene);
  cam.position.copy(p.pos).addScalar(5);
  view.update(m,cam,1,false,false);
  expect(scene.children.length).toBe(2);
  const mesh=scene.children[0] as Mesh,withDevices=mesh.geometry.drawRange.count;
  expect(mesh.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
  m.powers.roots!.device=m.powers.echo!.device=false;
  view.update(m,cam,1,false,false);
  expect(withDevices).toBeGreaterThan(mesh.geometry.drawRange.count);
  view.dispose();expect(scene.children.length).toBe(0);
});
test.each([false,true])('courier and cloak support squadmates only under PvE rules (normalized %s)',competitive=>{
  const m=run('spring','veil',competitive),p=m.player;
  const ally=m.squad.find(s=>s!==p)!;
  ally.state='alive';ally.pos.copy(p.pos);ally.slot.reserve=0;
  expect(activatePower(m,'spring')).toBe(true);
  expect(ally.slot.reserve>0).toBe(!competitive);
  expect(activatePower(m,'veil')).toBe(true);
  expect(veiled(m,ally,900)).toBe(!competitive);
  ally.lastShotT=m.time;
  expect(veiled(m,ally,900)).toBe(false);
});
