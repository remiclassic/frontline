import { expect, it, onTestFinished } from 'vitest';
import { CLASS_IDS, type ClassId } from '../src/config';
import { Soldier } from '../src/sim/Soldier';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { STOW_END, DRAW_START } from '../src/render/ActionLayers';

const kit=['rifle','sabre','silverclaw'];

function setup(cls:ClassId='leader'){
  const s=new Soldier(1,'',0,cls);
  s.kit='standard.rifle.silverclaw..sabre';
  s.equip();
  s.state='alive';
  const rig=new CharacterRig(s,null);
  onTestFinished(()=>rig.disposeCape());
  const {layers}=rig.interaction;
  const {item,hands}=rig.joints;
  let now=1;
  function frame(t=now+1/60,visible=true,move=0){
    rig.update(s,{t,dt:Math.min(1/60,t-now),move,prone:0,crouch:0,lie:0,kick:0,reviving:false,ground:()=>0});
    now=t;
    rig.fieldLoadout(s,visible);
    const shown:string[]=[];
    rig.root.traverseVisible(o=>{if(o.userData.weapon)shown.push(o.userData.weapon);});
    if(item.visible&&!s.treatT)shown.push(s.slots[layers.heldSlot].def.id);
    return shown.sort();
  }
  function toggle(holstered:boolean,slot=s.cur){
    const start=now;
    layers.switchItem(start);
    s.holstered=holstered;
    s.cur=slot;
    return (phase:number,visible=true)=>frame(start+phase*.32*s.handling.swap,visible);
  }
  frame();
  return {s,rig,layers,item,hands,frame,toggle};
}

it('keeps a single copy of each item through full stow, walking and drawing any slot',()=>{
  for(const cls of CLASS_IDS){
    const {s,toggle,item,layers,frame,hands}=setup(cls);
    for(const next of [1,s.slots.length-1,0]){
      const putAway=toggle(true);
      expect(putAway(STOW_END-.001)).toEqual(kit);
      expect(item.visible).toBe(true);
      for(const phase of [STOW_END+.001,.67,.92,1.001]){
        expect(putAway(phase)).toEqual(kit);
        expect(item.visible).toBe(false);
      }
      expect(layers.fromSlot).toBe(-1);
      expect(frame(undefined,false)).toEqual([]);
      for(const wrist of hands)expect(wrist.y).toBeLessThan(.055);
      s.walkPhase=0;
      expect(frame(undefined,true,.75)).toEqual(kit);
      const [left,right]=hands.map(v=>v.z);
      s.walkPhase=Math.PI;
      expect(frame(undefined,true,.75)).toEqual(kit);
      expect(left-hands[0].z).toBeLessThan(-.14);
      expect(right-hands[1].z).toBeGreaterThan(.14);
      const draw=toggle(false,next);
      for(const phase of [0,.23,DRAW_START-.001]){
        expect(draw(phase)).toEqual(kit);
        expect(item.visible).toBe(false);
      }
      for(const phase of [DRAW_START+.001,.77,1.001]){
        expect(draw(phase)).toEqual(kit);
        expect(item.visible).toBe(true);
        expect(layers.heldSlot).toBe(next);
      }
    }
  }
});

it('reverses a partial reach without flashing the prop and cancels cleanly for a ladder or respawn',()=>{
  const {s,layers,hands,item,toggle,frame}=setup();
  const stow=toggle(true);
  stow(.36);
  stow(.68);
  const releasing=hands[1].clone();
  const back=toggle(false);
  expect(back(0)).toEqual(kit);
  expect(hands[1].distanceTo(releasing)).toBeLessThan(.025);
  expect(item.visible).toBe(false);
  back(.13);
  const returning=hands[1].clone();
  const cancel=toggle(true);
  expect(cancel(0)).toEqual(kit);
  expect(hands[1].distanceTo(returning)).toBeLessThan(.025);
  expect(item.visible).toBe(false);
  cancel(.5);
  expect(cancel(.8,false)).toEqual([]);
  const draw=toggle(false,1);
  draw(.36);
  draw(.65);
  expect(item.visible).toBe(true);
  const again=toggle(true);
  expect(again(0)).toEqual(kit);
  expect(item.visible).toBe(true);
  s.climbing=true;
  expect(again(.15)).toEqual(kit);
  expect(item.visible).toBe(false);
  expect(layers.fromSlot).toBe(-1);
  s.climbing=false;
  for(let i=0;i<30;i++)frame();
  s.treatT=1;
  expect(frame()).toEqual(kit);
  expect(item.visible).toBe(true);
  s.treatT=0;
  expect(frame()).toEqual(kit);
  expect(item.visible).toBe(false);
  s.spawnCount++;
  s.holstered=false;
  expect(frame(undefined,false)).toEqual(['silverclaw']);
  expect(layers.fromSlot).toBe(-1);
});

it('puts class tools away without adding them to the visible mounts',()=>{
  const {s,item,frame,toggle}=setup();
  s.cur=2;
  frame();
  const stow=toggle(true);
  stow(.3);
  expect(stow(.68)).toEqual(kit);
  expect(item.visible).toBe(false);
  stow(1.01);
  const draw=toggle(false);
  draw(.4);
  expect(draw(.7)).toEqual([...kit,'optic'].sort());
  expect(draw(1.001,false)).toEqual(['optic']);
});
