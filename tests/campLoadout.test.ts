import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest';
import { PerspectiveCamera, Scene, Vector3, type Object3D } from 'three/webgpu';
import type { Game } from '../src/Game';
import { DEFAULT_LOOK } from '../src/core/Career';
import { saveKit } from '../src/core/Kits';
import { acquire, applyAction, roll } from '../src/loot/Economy';
import { newProfile } from '../src/loot/Store';
import { Vehicle } from '../src/sim/Vehicle';
import { CampActor } from '../src/warcamp/CampActor';
import { campLoadout } from '../src/warcamp/CampLoadout';
import { Turntable } from '../src/warcamp/Turntable';

beforeEach(()=>{
  const data=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:vi.fn((k:string)=>data.get(k)??null),setItem:(k:string,v:string)=>data.set(k,v)});
});
afterEach(()=>vi.unstubAllGlobals());

function locker(...ids:string[]) {
  const p=newProfile('camp');
  for(const baseId of ids){
    const item=roll(p,'Test',baseId,{kind:'weapon',baseId});
    acquire(p,item);
    applyAction(p,{type:'equip',id:item.id});
  }
  return p;
}
function game(){
  return {gr:{scene:new Scene(),camera:new PerspectiveCamera(),removeViewmodel(){}},
    terrain:{heightAt:()=>0},col:{groundTop:()=>0},settings:{data:{showCarriedWeapons:true,reducedMotion:false}}} as unknown as Game;
}
function visible(root:Object3D){
  const ids:string[]=[];
  root.traverseVisible(o=>{if(o.userData.weapon)ids.push(o.userData.weapon);});
  return ids.sort();
}

it('keeps three independent choices, including older melee kits and eligible locker overrides',()=>{
  localStorage.setItem('frontline.kit.v1.leader',JSON.stringify('standard.warden.sabre.stormwing'));
  expect(campLoadout('leader',locker())).toEqual(['warden','pistol','sabre']);
  expect(saveKit('leader','standard.warden.rosehip.stormwing.sabre')).toBe(true);
  expect(saveKit('medic','evac')).toBe(true);
  expect(campLoadout('leader',locker())).toEqual(['warden','rosehip','sabre']);
  expect(campLoadout('leader',locker('stormwing','timber'))).toEqual(['warden','rosehip','timber']);
  const equipped=locker('ashguard','silverclaw');
  expect(campLoadout('leader',equipped)).toEqual(['ashguard','silverclaw','sabre']);
  expect(campLoadout('medic',equipped)).toEqual(['ashguard','','']);
  const trio=locker('ashguard','silverclaw','dirk');
  expect(campLoadout('leader',trio)).toEqual(['ashguard','silverclaw','dirk']);
  expect(campLoadout('medic',trio)).toEqual(['ashguard','','dirk']);
});

it('updates the hero without polling storage, hides gear at rest and leaves residents alone',()=>{
  const g=game(),hero=new CampActor(g,1,'leader',DEFAULT_LOOK,true),resident=new CampActor(g,2,'leader');
  onTestFinished(()=>{hero.dispose();resident.dispose();});
  const frame=()=>hero.tick(.05,8,0,0);
  frame();
  expect(visible(hero.root)).toEqual(['pistol','rifle']);
  vi.mocked(localStorage.getItem).mockClear();
  resident.tick(.05,8,0,0);
  expect(visible(resident.root)).toEqual([]);
  hero.loadout=['warden','silverclaw','sabre'];
  frame();
  expect(visible(hero.root)).toEqual(['sabre','silverclaw','warden']);
  g.settings.data.showCarriedWeapons=false;
  frame();
  expect(visible(hero.root)).toEqual([]);
  g.settings.data.showCarriedWeapons=true;
  for(const activity of ['sit','sleep','read'] as const){
    hero.atHome(activity);
    frame();
    expect(visible(hero.root)).toEqual([]);
  }
  hero.atHome();
  frame();
  expect(visible(hero.root)).toEqual(['sabre','silverclaw','warden']);
  hero.drive(.05,new Vehicle(1,{x:8,z:0,yaw:0,type:'rover',team:0}),new Vector3(8,0,0));
  expect(visible(hero.root)).toEqual([]);
  expect(localStorage.getItem).not.toHaveBeenCalled();
});

it('refreshes the previewed class when only the loadout changes',()=>{
  vi.stubGlobal('document',{createElement:()=>({})});
  const g=game(),preview=new Turntable(g,{cls:'medic',look:DEFAULT_LOOK});
  onTestFinished(()=>preview.dispose());
  const scene=g.gr.viewmodel!.layer.scene;
  expect(visible(scene)).toEqual(['pistol','smr']);
  saveKit('medic','standard.smr.pistol..sabre');
  preview.refreshLoadout(locker());
  preview['pose'](.05);
  expect(visible(scene)).toEqual(['pistol','sabre','smr']);
  saveKit('medic','evac');
  preview.refreshLoadout(locker('warden','sabre'));
  preview['pose'](.05);
  expect(visible(scene)).toEqual(['sabre','warden']);
  g.settings.data.showCarriedWeapons=false;
  preview['pose'](.05);
  expect(visible(scene)).toEqual([]);
});
