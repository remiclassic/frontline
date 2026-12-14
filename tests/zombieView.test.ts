import { expect, test } from 'vitest';
import { Box3, Group, Mesh, Scene, Vector3 } from 'three/webgpu';
import { ActorBatch } from '../src/render/ActorBatch';
import { ZombieView } from '../src/render/ZombieView';
import { Soldier, type ZombieKind } from '../src/sim/Soldier';
import type { SovereignFight, SovereignCast } from '../src/sim/SovereignFight';
import { GraveAura } from '../src/render/creatures/GraveAura';

function actor(kind:ZombieKind) {
  const s=new Soldier(7,'Hollow',1,'rifleman');
  s.zombie=kind;
  s.state='alive';
  s.spawnCount=1;
  const view=new ZombieView(s);
  view.update(1/60,0,0);
  const part=(name:string)=>view.root.getObjectByName(name) as Mesh;
  const point=(name:string)=>part(name).getWorldPosition(new Vector3());
  return {s,view,part,point};
}

test('all four species have planted paws, readable windups and a skull aligned to the standing target',()=>{
  for(const kind of ['husk','runner','howler','brute'] as const){
    const {s,view,part,point}=actor(kind);
    const box=new Box3().setFromObject(view.root,true);
    expect(box.min.y).toBeCloseTo(0,2);
    expect(point('Skull').distanceTo(new Vector3(0,1.66,0))).toBeLessThan(.2);
    const old=part('Arm').rotation.x;
    s.windup=.15;
    view.update(.1,.1,0);
    expect(part('Arm').rotation.x-old).toBeGreaterThan(1);
    s.windup=0;
    s.zombieStrike=.38;
    view.update(.15,.25,0);
    const tip=part('Claw').localToWorld(new Vector3(0,-.53,-.07));
    expect(tip.z).toBeLessThan(-.5);
    s.state='dead';
    s.deadT=.65;
    view.update(.65,.9,0);
    expect(point('Skull').y).toBeLessThan(.35);
    expect(part('Embers').visible).toBe(false);
    s.deadT=4;
    view.update(3.35,4.25,0);
    expect(view.root.visible).toBe(false);
    view.dispose();
  }
});

test('a pooled horde slot changes species in the same batch and signals howls visually',()=>{
  const {s,view,part}=actor('husk');
  const root=new Group(), scene=new Scene();
  root.add(view.root);
  scene.add(root);
  const batch=new ActorBatch(scene,root);
  try {
    batch.adopt(root);
    batch.sync();
    const skull=part('Skull').geometry, slots=batch.count;
    expect(batch.shown).toBe(slots);
    expect(slots).toBeGreaterThan(0);
    s.zombie='howler';
    s.spawnCount++;
    s.howling=1;
    view.update(1/60,1,0);
    batch.sync();
    expect(part('Skull').geometry).not.toBe(skull);
    expect(part('Jaw').rotation.x).toBeLessThan(-.9);
    expect(batch.count).toBe(slots);
    expect(batch.shown).toBe(slots);
    s.zombie='husk';
    s.spawnCount++;
    s.howling=0;
    view.update(1/60,2,0);
    batch.sync();
    expect(part('Skull').geometry).toBe(skull);
    expect(batch.shown).toBe(slots);
  } finally {batch.dispose();view.dispose();}
});

test('the Sovereign mounts once, telegraphs spells, then collapses and releases his effects',()=>{
  const {s,view,point,part}=actor('brute');
  const root=new Group(),scene=new Scene();
  root.add(view.root);
  scene.add(root);
  const batch=new ActorBatch(scene,root);
  const boss={actor:s,enraged:false,exposed:0} as SovereignFight;
  try{
    batch.adopt(root);
    const original=batch.count;
    const model=view.update(.016,0,0,false,boss)!;
    expect(model.name).toBe('Grave Sovereign');
    batch.adopt(model);
    batch.sync();
    expect(batch.shown).toBe(batch.count-original);
    expect(batch.shown).toBeGreaterThan(10);
    const eye=part('Sovereign skull').localToWorld(new Vector3(.079,.191,-.088));
    expect(eye.y).toBeCloseTo(2.62,1);
    const heart=part('Sovereign mantle').localToWorld(new Vector3(0,.316,-.24));
    expect(heart.y).toBeCloseTo(1.95,1);
    const aura=model.getObjectByName('Grave Sovereign · eclipse') as GraveAura;
    const resting=point('Left wrist');
    const cast=(kind:SovereignCast['kind'])=>{
      boss.cast={kind,duration:2,remaining:.5} as SovereignCast;
      expect(view.update(.45,.5,0,false,boss)).toBeUndefined();
      return point('Left wrist');
    };
    const high=cast('cinder'),wide=cast('crown'),pull=cast('summon');
    expect(high.y).toBeGreaterThan(resting.y+1);
    expect(Math.abs(wide.x)).toBeGreaterThan(Math.abs(high.x)+.2);
    expect(pull.distanceTo(wide)).toBeGreaterThan(.3);
    boss.enraged=true;
    view.update(.1,.6,0,false,boss,true);
    expect(aura.motes.visible).toBe(false);
    expect(aura.children.filter(c=>c.visible)).toHaveLength(2);
    boss.cast=undefined;boss.exposed=2;
    view.update(.3,.9,0,false,boss);
    expect(part('Sovereign skull').rotation.x).toBeLessThan(-.3);
    s.state='dead';s.deadT=.95;
    view.update(.016,1.85,0,false,boss);
    expect(point('Sovereign skull').y).toBeLessThan(.55);
    expect(aura.visible).toBe(false);
    s.deadT=4;
    view.update(.016,5,0,false,boss);
    batch.sync();
    expect(batch.shown).toBe(0);
    s.state='alive';s.spawnCount++;s.zombie='runner';
    view.update(.016,6,0);
    batch.sync();
    expect(model.visible).toBe(false);
    expect(batch.shown).toBe(original);
    let released=false;
    aura.halo.material.addEventListener('dispose',()=>{released=true;});
    view.dispose();
    expect(released).toBe(true);
  }finally{batch.dispose();}
});
