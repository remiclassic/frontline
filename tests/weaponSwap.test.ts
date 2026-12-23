import { expect, it, onTestFinished } from 'vitest';
import { Matrix4, Object3D, Vector3 } from 'three/webgpu';
import { CLASS_IDS, WEAPONS, type ClassId } from '../src/config';
import { Soldier } from '../src/sim/Soldier';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { carryPose } from '../src/render/CarriedWeapons';
import { STOW_END, DRAW_START } from '../src/render/ActionLayers';

function setup(cls:ClassId='leader'){
  const s=new Soldier(1,'',0,cls);
  s.kit='standard.rifle.silverclaw..sabre';
  s.equip();
  s.state='alive';
  const rig=new CharacterRig(s,null);
  onTestFinished(()=>rig.disposeCape());
  const {layers}=rig.interaction;
  const {item}=rig.joints;
  const duration=.32*s.handling.swap;
  let now=1;
  function frame(t:number,visible=true,playback=false){
    rig.update(s,{t,dt:Math.min(1/60,Math.max(0,t-now)),move:0,prone:0,crouch:0,lie:0,
      kick:0,reviving:false,ground:()=>0,playback});
    now=t;
    rig.fieldLoadout(s,visible);
    rig.root.updateMatrixWorld(true);
    const shown:string[]=[];
    rig.root.traverseVisible(o=>{if(o.userData.weapon)shown.push(o.userData.weapon);});
    if(item.visible)shown.push(s.slots[layers.heldSlot].def.id);
    return shown.sort();
  }
  frame(now);
  function select(slot:number){
    layers.switchItem(now);
    s.cur=slot;
    const start=now;
    return (phase:number,visible=true)=>frame(start+phase*duration,visible);
  }
  return {s,rig,layers,item,frame,select};
}

it('stows and draws exactly at the live belt and shoulder joints for every character',()=>{
  for(const cls of CLASS_IDS){
    const {s,rig,select,item,layers}=setup(cls);
    const {character,depth,rifle}=rig.interaction.mounts!;
    const expected=new Object3D();
    const atMount=(slot:number)=>{
      const id=s.slots[slot].def.id;
      expect(item.visible).toBe(true);
      expect(layers.heldSlot).toBe(slot);
      expect(item.geometry).toBe(rig.interaction.carriedModel(id,rifle));
      const joint=carryPose(Math.min(slot,2),id,item.geometry,character,depth,expected);
      expected.updateMatrix();
      const world=new Matrix4().multiplyMatrices(rig.joints[joint].matrixWorld,expected.matrix);
      const error=Math.max(...world.elements.map((x,i)=>Math.abs(x-item.matrixWorld.elements[i])));
      expect(error,cls+' '+id).toBeLessThan(.0001);
      const hand=expected.position.x<0?0:1;
      const grasp=new Vector3(...rig.interaction.sockets[hand]!.at).applyMatrix4(item.matrix);
      expect(grasp.distanceTo(rig.joints.hands[hand]),cls+' '+id+' hand').toBeLessThan(.035);
    };
    for(const next of [1,s.slots.length-1,0]){
      const previous=s.cur;
      const sample=select(next);
      const all=['rifle','sabre','silverclaw'];
      for(const phase of [0,.12,.28,STOW_END-.0001])expect(sample(phase)).toEqual(all);
      atMount(previous);
      expect(sample(.45)).toEqual(all);
      expect(item.visible).toBe(false);
      expect(sample(DRAW_START+.0001)).toEqual(all);
      atMount(next);
      for(const phase of [.63,.81,1.001])expect(sample(phase)).toEqual(all);
      expect(layers.fromSlot).toBe(-1);
      expect(item.scale.toArray()).toEqual([1,1,1]);
    }
  }
});

it('reverses a partial stow and redirects a partial draw without teleporting the prop',()=>{
  const {s,layers,item,select}=setup();
  select(1)(.23);
  const first=item.position.clone();
  const back=select(0);
  expect(back(0,false)).toEqual(['rifle']);
  expect(item.position.distanceTo(first)).toBeLessThan(.01);
  back(.32);
  back(.65);
  expect(layers.fromSlot).toBe(-1);
  const pistol=select(1);
  pistol(.38);
  pistol(.72);
  const second=item.position.clone();
  const blade=select(s.slots.length-1);
  expect(blade(0,false)).toEqual(['silverclaw']);
  expect(item.position.distanceTo(second)).toBeLessThan(.01);
  blade(.36);
  expect(blade(.7,false)).toEqual(['sabre']);
  expect(blade(1,false)).toEqual(['sabre']);
});

it('releases the animation for climbing, reloads, respawns and retired cache slots',()=>{
  const {s,select,layers,frame}=setup();
  const climb=select(1);
  climb(.2);
  s.climbing=true;
  climb(.25);
  expect(layers.fromSlot).toBe(-1);
  s.climbing=false;
  const reload=select(0);
  reload(.11);
  s.reloadT=.5;
  reload(.19);
  expect(layers.fromSlot).toBe(-1);
  s.reloadT=0;
  const spawn=select(1);
  spawn(.11);
  s.spawnCount++;
  spawn(.23);
  expect(layers.fromSlot).toBe(-1);
  s.slots.push({...s.slots[0],def:WEAPONS.emberwake});
  s.cur=s.slots.length-1;
  frame(2);
  const regular=select(0);
  regular(.1);
  s.slots.pop();
  expect(regular(.2)).toEqual(['rifle','sabre','silverclaw']);
  expect(layers.fromSlot).toBe(-1);
  expect(layers.heldSlot).toBe(0);
});

it('consumes same-slot events and animates consecutive playback frames only until a seek',()=>{
  const {s,layers,frame}=setup();
  layers.switchItem(1);
  frame(1.01);
  s.cur=1;
  frame(1.02);
  expect(layers.fromSlot).toBe(-1);
  s.cur=0;
  frame(1.03,true,true);
  frame(1.07,true,true);
  expect(layers.fromSlot).toBe(1);
  expect(layers.swapPhase).toBeGreaterThan(0);
  frame(1,true,true);
  expect(layers.fromSlot).toBe(-1);
  s.cur=1;
  frame(3,true,true);
  expect(layers.fromSlot).toBe(-1);
});
