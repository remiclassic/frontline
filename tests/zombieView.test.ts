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

test('the four original species have planted paws, readable windups and a skull aligned to the standing target',()=>{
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

test('Skitter, Blight and Goliath hold their distinct silhouettes in one pooled horde slot',()=>{
  const {s,view,point,part}=actor('husk');
  const root=new Group(),scene=new Scene();
  root.add(view.root);scene.add(root);
  const batch=new ActorBatch(scene,root);
  try {
    batch.adopt(root);
    const count=batch.count;
    for(const [kind,eye,height] of [['skitter',.81,1],['blight',1.77,2.11],['colossus',2.54,3.35],['husk',1.62,1.94]] as const){
      s.spawnCount++;s.zombie=kind;s.state='alive';s.speed=0;s.windup=s.zombieStrike=0;
      view.update(.1,.48,0);
      batch.sync();
      expect(batch.shown).toBe(count);
      expect(batch.count).toBe(count);
      const box=new Box3().setFromObject(view.root,true);
      expect(box.min.y).toBeCloseTo(0,2);
      expect(Math.abs(box.max.y-height)).toBeLessThan(.06);
      expect(s.eye).toBe(eye);
      expect(point('Skull').distanceTo(new Vector3(0,s.eye,0))).toBeLessThan(.18);
      const idle=point('Claw');
      s.windup=.1;view.update(.1,.58,0);
      expect(point('Claw').distanceTo(idle)).toBeGreaterThan(.12);
      s.windup=0;s.zombieStrike=.38;view.update(.1,.68,0);
      expect(part('Claw').localToWorld(new Vector3(0,-.47,-.08)).z).toBeLessThan(-.37);
      s.state='dead';s.deadT=1;view.update(.1,1.68,0);
      expect(part('Embers').visible).toBe(false);
    }
  }finally{batch.dispose();view.dispose();}
});

test('Blight opens its throat to spit and Goliath brings both raised fists down on impact',()=>{
  const blight=actor('blight'), giant=actor('colossus');
  try {
    blight.s.howling=.25;
    blight.view.update(.1,.5,0);
    expect(blight.part('Jaw').rotation.x).toBeLessThan(-.9);
    expect(blight.part('Jaw').scale.y).toBeGreaterThan(1.45);
    blight.s.howling=0;
    blight.view.update(.1,.6,0);
    expect(blight.part('Jaw').scale.y).toBe(1);
    const fists=giant.view.root.getObjectsByProperty('name','Claw');
    expect(fists).toHaveLength(2);
    const tip=(index:number)=>fists[index].localToWorld(new Vector3(0,-.49,-.08));
    giant.s.howling=.35;
    giant.view.update(.1,.5,0);
    expect(tip(0).y).toBeGreaterThan(3);
    expect(tip(1).y).toBeGreaterThan(3);
    expect(tip(0).x).toBeLessThan(tip(1).x-.8);
    giant.s.howling=0;giant.s.zombieStrike=.38;
    giant.view.update(.1,.85,0);
    expect(tip(0).y).toBeLessThan(.35);
    expect(tip(1).y).toBeLessThan(.35);
  }finally{blight.view.dispose();giant.view.dispose();}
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
