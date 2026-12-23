import {afterEach,expect,onTestFinished,test,vi} from 'vitest';
import {Mesh,PerspectiveCamera,Scene} from 'three/webgpu';
import type {Game} from '../src/Game';
import {WEAPONS} from '../src/config';
import {DEFAULT_LOOK} from '../src/core/Career';
import {buildStats,weaponStats} from '../src/loot/Build';
import {compatible,MODS} from '../src/loot/Catalog';
import {acquire,applyAction,roll} from '../src/loot/Economy';
import {LOCKER_KEY,newProfile,validProfile} from '../src/loot/Store';
import {fitOrnaments,lootLook} from '../src/render/LootAppearance';
import {ViewModel} from '../src/render/ViewModel';
import {Practice} from '../src/warcamp/Practice';
import type {Walker} from '../src/warcamp/Walker';

afterEach(()=>vi.unstubAllGlobals());

test('the first-person inlay and every compatible attachment have finite, disposable geometry',()=>{
  const p=newProfile('model'),vm=new ViewModel(new PerspectiveCamera(),0);
  onTestFinished(()=>vm.dispose());
  const coverage=new Set<string>();
  for (const baseId of ['rifle','lmg','dmr','pistol','sabre','beastbreaker']) {
    const item=roll(p,'Practice',baseId,{baseId,kind:'weapon'}), model=vm.modelFor(baseId);
    const count=model.mesh.children.length;
    function fit(mods:string[]) {
      const clear=fitOrnaments(model,{item,mods});
      const part=model.mesh.children.at(-1) as Mesh;
      const data=part.geometry.getAttribute('position');
      expect(data.array.every(Number.isFinite)).toBe(true);
      expect(part.material).toBe(model.mesh.material);
      clear();
      expect(model.mesh.children).toHaveLength(count);
      return data.count;
    }
    const plain=fit([]);
    expect(plain).toBeGreaterThan(0);
    for (const id of Object.keys(MODS)) {
      const mod=roll(p,'Practice',id,{baseId:id,kind:'mod'});
      if (!compatible(item,mod)) continue;
      expect(fit([id])).toBeGreaterThan(plain);
      coverage.add(id);
    }
  }
  expect(coverage.size).toBe(Object.keys(MODS).length);
});

test('equipment overlays never replace player-selected cosmetics or change saved styles',()=>{
  const p=newProfile('model');
  const base={...DEFAULT_LOOK,gloves:'made-gauntlets'};
  const look=lootLook(base,{
    head:roll(p,'Practice','head',{slot:'head'}),
    gloves:roll(p,'Practice','gloves',{slot:'gloves'}),
    pack:roll(p,'Practice','mercy',{named:'mercy'}),
    legs:roll(p,'Practice','legs',{slot:'legs'})
  });
  expect(look).toMatchObject({gloves:'made-gauntlets',pack:'aid'});
  expect(look.helmet).toMatch(/^made-/);
  expect(look.leggings).toMatch(/^made-/);
  expect(base.helmet).toBe('standard');
  expect(base.pack).toBe('standard');
});

test('free practice uses the locker build while timed challenges keep stock stats and do not spend inventory',()=>{
  const p=newProfile('range'),weapon=p.items[0],mod=roll(p,'Practice','attachment',{kind:'mod',baseId:'magazine'});
  acquire(p,mod);
  applyAction(p,{type:'equip',id:weapon.id});
  applyAction(p,{type:'install',id:mod.id,weapon:weapon.id});
  expect(validProfile(p)).toBe(true);
  const saved=new Map([[LOCKER_KEY,JSON.stringify(p)]]);
  vi.stubGlobal('localStorage',{getItem:(key:string)=>saved.get(key)??null,setItem:(k:string,v:string)=>saved.set(k,v)});
  vi.stubGlobal('document',{body:{append(){}},createElement:()=>({
    style:{},dataset:{},classList:{contains:()=>false},querySelectorAll:()=>[],append(){},remove(){}
  })});
  const camera=new PerspectiveCamera();
  camera.position.set(-42,5.62,-7);
  const game={terrain:{heightAt:()=>4},col:{groundTop:()=>4},gr:{scene:new Scene(),camera},settings:{data:{reducedMotion:false}},
    audio:{switchWeapon(){},hit(){},shot(){}},input:{buttons:[false,false,false],btnPressed:[true]},
    choice:{cls:'leader'}} as unknown as Game;
  const walker={x:-42,z:-7,item:'',first:true,rangePose:'standing',rangeZoom:1,
    poseFirst(){},teleport(){}} as unknown as Walker;
  const practice=new Practice(game,walker);
  onTestFinished(()=>practice.dispose());
  expect(practice.panel()).toContain('practice:free:rifle');
  practice.start('free','rifle');
  const def=weaponStats(weapon,buildStats(p));
  expect(practice['activeDef']).toEqual(def);
  expect(walker.rangeFinish?.mods).toEqual(['magazine']);
  expect(practice.tick(.1)).toContain('damage');
  expect(practice['rounds']).toBe(def.mag-1);
  practice.start('range','rifle');
  expect(practice['activeDef']).toBe(WEAPONS.rifle);
  expect(walker.rangeFinish).toBeUndefined();
  expect(saved.get(LOCKER_KEY)).toBe(JSON.stringify(p));
});
