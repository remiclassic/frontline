import { expect, it, onTestFinished, vi } from 'vitest';
import { type EventDispatcher, PerspectiveCamera, Scene, SkinnedMesh } from 'three/webgpu';
import type { ClassId } from '../src/config';
import { captureActors } from '../src/core/ActorSnapshot';
import { BattleFilm } from '../src/core/BattleFilm';
import { DEFAULT_LOOK } from '../src/core/Career';
import { FieldCelebrant } from '../src/render/FieldCelebrant';
import { EntityViews } from '../src/render/Views';
import { startCelebration, stopCelebration } from '../src/sim/FieldCelebration';
import { CelebrationFlourish } from '../src/warcamp/CelebrationFlourish';
import { cleanup, match, world } from './harness';

function setup(cls:ClassId='leader'){
  const w=world('valley'),m=match(w,{teamSize:4},{cls}),p=m.player;
  m.deployPlayer('hq');
  m.time=7;
  p.showBody=true;
  const camera=new PerspectiveCamera(55,1.5,.1,500);
  camera.position.copy(p.pos);
  camera.position.y+=1;
  camera.position.z+=3;
  const scene=new Scene(),views=new EntityViews(scene,m,[],{...DEFAULT_LOOK,helmet:'graveking'});
  onTestFinished(()=>{views.dispose();cleanup(w,m);});
  return {m,p,views,camera};
}

it('releases unbatched meshes when a class change replaces a visible character',()=>{
  const {p,views,camera}=setup();
  views.update(1/60,camera);
  const retired=views.actor(p)!.root;
  const pending=new Set<number>();
  retired.traverse(o=>{
    if(!(o instanceof SkinnedMesh)&&!o.userData.dynamicCloth)return;
    pending.add(o.id);
    const events=o as unknown as EventDispatcher<{dispose:object}>;
    events.addEventListener('dispose',()=>pending.delete(o.id));
  });
  expect(pending.size).toBeGreaterThan(0);
  p.cls='medic';
  views.update(1/60,camera);
  expect(views.actor(p)!.root).not.toBe(retired);
  expect(retired.parent).toBeNull();
  expect(pending.size).toBe(0);
});

it('borrows the soldier transform and outfit, plays field effects and returns the original rig intact',()=>{
  const {m,p,views,camera}=setup();
  views.update(1/60,camera);
  const v=views.actor(p)!,prior=v.rig!,count=views.batch?.count;
  expect(startCelebration(p,m.time,'fox-flourish')).toBe(true);
  m.time+=2.52;
  const snapshot=captureActors([p],[]);
  views.update(1/60,camera);
  const rig=v.rig as FieldCelebrant;
  expect(rig).toBeInstanceOf(FieldCelebrant);
  expect(rig.aura).toBeDefined();
  expect(rig.root.children.some(c=>c instanceof CelebrationFlourish&&c.visible)).toBe(true);
  expect(rig.joints.item.visible).toBe(false);
  expect(v.root.position).toEqual(p.pos);
  expect(v.body.visible||prior.root.visible).toBe(false);
  expect(captureActors([p],[])).toEqual(snapshot);
  const disposed=vi.spyOn(rig,'dispose');
  p.crouch=true;
  views.update(1/60,camera);
  expect(disposed).toHaveBeenCalledOnce();
  expect(rig.root.parent).toBeNull();
  expect(v.rig).toBe(prior);
  expect(prior.root.visible).toBe(true);
  expect(views.batch?.count).toBe(count);
});

it('keeps rival performers articulated beyond normal rig range for all four classic poses',()=>{
  const {m,p,views,camera}=setup();
  const bot=m.soldiers.find(s=>s.team!==p.team)!;
  if(!bot.spawnCount)m.spawn(bot,'hq');
  if(bot.vehicle)m.exitVehicle(bot);
  bot.pos.copy(p.pos);
  bot.pos.z-=m.scale.rigRange+10;
  const v=views.actor(bot)!;
  for(const id of ['wave','cheer','salute','bow']){
    expect(startCelebration(bot,m.time,id)).toBe(true);
    m.time+=.9;
    views.update(1/60,camera);
    expect(v.rig).toBeInstanceOf(FieldCelebrant);
    expect(v.root.visible&&v.rig!.root.visible&&!v.body.visible).toBe(true);
    const {spine,hands}=v.rig!.joints;
    if(id==='bow')expect(spine.rotation.x).toBeLessThan(-.35);
    else expect(hands[1].y).toBeGreaterThan(.49);
    m.time=bot.celebrationUntil;
    views.update(1/60,camera);
    expect(v.rig).toBeNull();
    expect(v.body.visible).toBe(true);
  }
});

it('seeks directly to an airborne replay beat with no phantom foot shadows, independent of live time',()=>{
  const {m,p,views,camera}=setup('medic');
  for(const s of m.soldiers)if(s!==p)s.spawnCount=0;
  expect(startCelebration(p,m.time,'rabbit-heart')).toBe(true);
  const film=new BattleFilm(m);
  m.time+=4;
  stopCelebration(p);
  film.record();
  p.showBody=false;
  views.update(0,camera,film.sample(film.start+.97),true);
  const v=views.actor(p)!,rig=v.rig as FieldCelebrant;
  expect(rig).toBeInstanceOf(FieldCelebrant);
  expect(rig.contacts.every(c=>!c.planted)).toBe(true);
  expect(views['soles'].mesh.count).toBe(0);
  views.update(0,camera,film.sample(film.start+2.73),true);
  expect(rig.contacts.every(c=>c.planted)).toBe(true);
  expect(views['soles'].mesh.count).toBe(2);
  views.update(0,camera,film.sample(film.end),true);
  expect(rig.root.parent).toBeNull();
  expect(p.celebration).toBe('');
  expect(p.showBody).toBe(false);
});

it('holds the reduced-motion finish, suppresses confetti and releases the performance on a class change',()=>{
  const {m,p,views,camera}=setup('scout');
  views.reducedMotion=true;
  expect(startCelebration(p,m.time,'squirrel-spring')).toBe(true);
  views.update(.016,camera);
  const rig=views.actor(p)!.rig as FieldCelebrant;
  const held=rig.joints.armL[1].quaternion.clone();
  m.time+=2.6;
  views.update(.016,camera);
  expect(rig.joints.armL[1].quaternion.equals(held)).toBe(true);
  expect(rig.root.children.some(c=>c instanceof CelebrationFlourish&&c.visible)).toBe(false);
  p.cls='medic';
  views.update(.016,camera);
  expect(rig.root.parent).toBeNull();
  expect(views.actor(p)!.rig).not.toBeInstanceOf(FieldCelebrant);
});
