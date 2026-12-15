import { expect, it, onTestFinished } from 'vitest';
import { Mesh, Scene } from 'three/webgpu';
import { CLASS_IDS, WEAPONS, type ClassId } from '../src/config';
import { arsenal } from '../src/core/Arsenal';
import { ActorBatch } from '../src/render/ActorBatch';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { Soldier } from '../src/sim/Soldier';

function setup(cls:ClassId='leader'){
  const s=new Soldier(1,'',0,cls);
  s.state='alive';
  const rig=new CharacterRig(s,null);
  onTestFinished(()=>rig.disposeCape());
  let t=0;
  function frame(enabled=true,batch?:ActorBatch){
    rig.update(s,{t:t+=1/60,dt:1/60,ground:()=>0,move:0,prone:0,crouch:0,lie:0,kick:0,reviving:false});
    rig.fieldLoadout(s,enabled,batch);
    batch?.sync();
    const items:string[]=[];
    rig.root.traverseVisible(o=>{if(o.userData.weapon)items.push(o.userData.weapon);});
    return items.sort();
  }
  return {s,rig,frame};
}

it('hands a slot over once during a switch and keeps the held model with the option off',()=>{
  const {s,rig,frame}=setup();
  s.kit='standard.warden.silverclaw.stormwing.sabre';
  s.equip();
  expect(frame()).toEqual(['sabre','silverclaw']);
  const held=rig.joints.item, first=held.geometry;
  rig.interaction.layers.switchItem();
  s.cur=s.slots.length-1;
  expect(frame()).toEqual(['sabre','silverclaw']);
  expect(held.geometry).toBe(first);
  for(let i=0;i<10;i++)frame();
  expect(frame()).toEqual(['silverclaw','warden']);
  const sword=held.geometry;
  expect(sword).not.toBe(first);
  expect(frame(false)).toEqual([]);
  expect(held.visible).toBe(true);
  expect(held.geometry).toBe(sword);
  expect(frame()).toEqual(['silverclaw','warden']);
  s.cur=1;
  expect(frame()).toEqual(['sabre','warden']);
  expect(held.geometry).not.toBe(sword);
  s.cur=2; // field optic
  expect(frame()).toEqual(['sabre','silverclaw','warden']);
  s.cur=0;
  s.treatT=1;
  expect(frame()).toEqual(['sabre','silverclaw','warden']);
  s.equip(true);
  s.cur=1;
  expect(frame()).toEqual(['sabre','stormwing']);
});

it('follows live replacements, reuses batch slots and releases an expired field pickup',()=>{
  const {s,rig,frame}=setup();
  const scene=new Scene(),batch=new ActorBatch(scene,rig.root);
  onTestFinished(()=>batch.dispose());
  batch.adopt(rig.root);
  const base=batch.count;
  expect(frame(true,batch)).toEqual(['pistol']);
  const secondary=rig.root.getObjectByName('Stowed · pistol') as Mesh;
  expect(secondary.parent).toBe(rig.joints.hips);
  expect(batch.count).toBe(base+1);
  s.slots[1].def=WEAPONS.rosehip;
  s.slots[0].def=WEAPONS.starfall;
  s.slots.push({...s.slots[1],def:WEAPONS.timber});
  s.cur=2;
  expect(frame(true,batch)).toEqual(['rosehip','starfall','timber']);
  expect(secondary.parent).toBe(rig.joints.hips);
  expect(secondary.userData.weapon).toBe('rosehip');
  expect(batch.count).toBe(base+3);
  s.slots.push({...s.slots[0],def:WEAPONS.emberwake});
  expect(frame(true,batch)).toEqual(['emberwake','rosehip','starfall','timber']);
  const shown=batch.shown;
  expect(frame(false,batch)).toEqual([]);
  expect(batch.shown).toBe(shown-4);
  s.cur=s.slots.length-1;
  expect(frame(true,batch)).toEqual(['rosehip','starfall','timber']);
  s.cur--;
  expect(frame(true,batch)).toEqual(['emberwake','rosehip','starfall']);
  s.slots.pop();
  s.cur=1;
  expect(frame(true,batch)).toEqual(['starfall','timber']);
  expect(batch.count).toBe(base+4);
  s.slots.pop();
  s.slots.push({...s.slots[0],def:WEAPONS.shatterbell});
  expect(frame(true,batch)).toEqual(['shatterbell','starfall']);
  rig.setLod(1);
  expect(frame(true,batch)).toEqual([]);
});

it('mounts opposite shoulders for each character and never treats kit tools as sidearms',()=>{
  for(const cls of CLASS_IDS){
    const {rig,s,frame}=setup(cls);
    s.kit='standard.rifle.pistol..winterblade';
    s.equip();
    s.cur=2;
    expect(frame()).toEqual(['pistol','rifle','winterblade']);
    const back=rig.joints.spine;
    expect(back.getObjectByName('Stowed · rifle')!.position.x).toBeGreaterThan(0);
    expect(back.getObjectByName('Stowed · winterblade')!.position.x).toBeLessThan(0);
    expect(rig.root.getObjectByName('Stowed · pistol')!.parent).toBe(rig.joints.hips);
    s.slots[1].def=WEAPONS.ammo;
    expect(frame()).toEqual(['rifle','winterblade']);
    s.state='down';
    expect(frame()).toEqual([]);
  }
});

it('keeps the active item in hand while reloading and stows it when both hands take the ladder',()=>{
  const {s,rig,frame}=setup();
  s.reloadT=s.slot.def.reload*.5;
  for(let i=0;i<20;i++)frame();
  expect(frame()).toEqual(['pistol']);
  expect(rig.joints.item.visible).toBe(true);
  s.reloadT=0;
  s.climbing=true;
  for(let i=0;i<20;i++)frame();
  expect(frame()).toEqual(['pistol','rifle']);
  expect(rig.joints.item.visible).toBe(false);
  expect(frame(false)).toEqual([]);
  expect(rig.joints.item.visible).toBe(false);
  s.climbing=false;
  for(let i=0;i<20;i++)frame(false);
  expect(rig.joints.item.visible).toBe(true);
});

it('uses the actual model for every arsenal choice and shares the fitted geometry across rigs',()=>{
  const {rig}=setup(),other=setup().rig;
  const seen=new Set();
  for(const {id,slot} of arsenal){
    rig.showLoadout(slot==='primary'||slot==='hunt'?id:'',slot==='secondary'?id:'',slot==='melee'?id:'');
    const part=rig.root.getObjectByName('Stowed · '+id) as Mesh;
    expect(part.visible,id).toBe(true);
    expect(part.geometry.boundingBox!.isEmpty(),id).toBe(false);
    seen.add(part.geometry);
  }
  expect(seen.size).toBe(arsenal.length);
  for(const r of [rig,other])r.showLoadout('warden','pistol','sabre');
  for(const id of ['warden','pistol','sabre']){
    const model=(r:CharacterRig)=>(r.root.getObjectByName('Stowed · '+id) as Mesh).geometry;
    expect(model(rig)).toBe(model(other));
  }
});
