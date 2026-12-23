import { expect, it } from 'vitest';
import { PerspectiveCamera, Scene } from 'three/webgpu';
import type { Game } from '../src/Game';
import { CLASS_IDS, type ClassId } from '../src/config';
import { cosmetic, DEFAULT_LOOK } from '../src/core/Career';
import { COMPANY, firstCamp } from '../src/core/Hearth';
import { armorFor, clearOutfit, copyOutfit, craft, draft, equip, equipFor, equipped, gearFor, validWorks } from '../src/core/Economy';
import { concludeHunt, forge, hunterLook, loadHunter, newHunter, saveHunter, validHunter, wear } from '../src/core/Hunts';
import { fullSet } from '../src/core/Regalia';
import { EntityViews } from '../src/render/Views';
import { ViewModel } from '../src/render/ViewModel';
import { Residents } from '../src/warcamp/Residents';
import { cleanup, match, world } from './harness';

function wardrobe(){
  const h=draft(newHunter());
  h.works.owned=['hood','goggles','gloves','gauntlets','thornback','charm','rack'];
  h.works.gear={head:'hood'};
  return h;
}

it('supplied lessons and paid recipes award one unlock without automatically changing outfits',()=>{
  const h=wardrobe();
  h.works.buildings.smith=1;
  const guards=craft(h,'sunbands',{autoEquip:false,bonusXp:5})!;
  expect(guards.inventory).toEqual(h.inventory);
  expect(guards.works.gear).toEqual({head:'hood'});
  expect(guards.works.xp.Blacksmith).toBe(11);
  expect(craft(guards,'sunbands',{autoEquip:false,bonusXp:5})).toBeNull();
  expect(craft(guards,'tinhelm',{autoEquip:false})).toBeNull();
  guards.inventory['Scrap metal']=3;
  const helm=craft(guards,'tinhelm',{autoEquip:false})!;
  expect(helm.inventory['Scrap metal']).toBe(1);
  expect(helm.works.gear).toEqual(h.works.gear);
  expect(helm.works.owned).toContain('tinhelm');
  expect(guards.works.owned).not.toContain('tinhelm');
  expect(validHunter(helm)).toBe(true);
});

it('inherits legacy outfits, replaces one slot, copies to all eight and clears just one saved outfit',()=>{
  const h=wardrobe();
  h.works.armor='thornback';
  const swapped=equipFor(h,'medic','goggles')!;
  const both=equipFor(swapped,'medic','gloves')!;
  expect(gearFor(both,'medic')).toEqual({head:'goggles',hands:'gloves'});
  expect(gearFor(both,'scout')).toEqual({head:'hood'});
  expect(armorFor(both,'medic')).toBe('thornback');
  expect(gearFor(equipFor(both,'medic','goggles')!,'medic')).toEqual({hands:'gloves'});
  const all=copyOutfit(both,'medic')!;
  for(const cls of CLASS_IDS){
    expect(gearFor(all,cls)).toEqual(gearFor(both,'medic'));
    expect(armorFor(all,cls)).toBe('thornback');
  }
  const bare=clearOutfit(all,'leader')!;
  const changed=equip(bare,'gauntlets','scout')!;
  const db=new Map<string,string>();
  const store={getItem:(key:string)=>db.get(key)??null,setItem:(key:string,value:string)=>db.set(key,value)};
  expect(saveHunter(changed,newHunter(),store)).toBe(true);
  expect(saveHunter(bare,newHunter(),store)).toBe(false);
  const restored=loadHunter(store);
  expect(gearFor(restored,'leader')).toEqual({});
  expect(armorFor(restored,'leader')).toBeNull();
  expect(gearFor(restored,'medic').hands).toBe('gloves');
  expect(gearFor(restored,'scout').hands).toBe('gauntlets');
  expect(restored.works!.owned).toEqual(h.works.owned);
  expect(restored.works!.gear).toEqual({head:'hood'});
  expect(equipped(restored.works!,'thornback','leader')).toBe(false);
});

it('rejects unowned items, unknown characters, incorrect slots and non-wearable recipes',()=>{
  const h=wardrobe();
  for(const id of ['boots','rack','missing'])expect(equipFor(h,'scout',id)).toBeNull();
  for(const invalid of ['unknown','__proto__'] as ClassId[]){
    expect(equipFor(h,invalid,'hood')).toBeNull();
    expect(clearOutfit(h,invalid)).toBeNull();
    expect(copyOutfit(h,invalid)).toBeNull();
  }
  for(const outfits of [
    {leader:{gear:{feet:'hood'},armor:null}}, {leader:{gear:{feet:'boots'},armor:null}},
    {leader:{gear:{},armor:'gloves'}}, {leader:{gear:{},armor:'frostfang'}},
    {fox:{gear:{},armor:null}}, {leader:null}, {leader:{gear:[],armor:null}}, null, []
  ])expect(validWorks({...h.works,outfits} as typeof h.works)).toBe(false);
});

it('previews locked pieces, layers individual fittings above regalia and restores the underlying outfit',()=>{
  const h=wardrobe(),royal=fullSet('dawn');
  const preview=hunterLook(DEFAULT_LOOK,h,royal,'leader','rowancape');
  expect(preview).toMatchObject({cape:'made-rowancape',shoulders:'royal-dawn'});
  expect(gearFor(h,'leader')).toEqual({head:'hood'});
  expect(h.works.owned).not.toContain('rowancape');
  const made=equipFor(h,'leader','gloves')!;
  expect(hunterLook(DEFAULT_LOOK,made,royal,'leader')).toMatchObject({gloves:'made-gloves',uniform:'royal-dawn'});
  expect(hunterLook(DEFAULT_LOOK,made,royal,'scout').gloves).toBe('royal-dawn');
  const bare=clearOutfit(made,'leader')!;
  expect(hunterLook(DEFAULT_LOOK,bare,royal,'leader').gloves).toBe('royal-dawn');
  expect(hunterLook(DEFAULT_LOOK,bare,undefined,'leader')).toEqual(DEFAULT_LOOK);
});

it('can wear a lodge set on one character while another keeps guild armor',()=>{
  const h=forge(concludeHunt(wardrobe(),'thornback',true,60,[0,0,0]).next,'thornback')!;
  const armored=copyOutfit(equipFor(h,'leader','thornback')!,'leader')!;
  const lodge=wear(armored,'thornback','medic')!;
  expect(validHunter(lodge)).toBe(true);
  expect(armorFor(lodge,'medic')).toBeNull();
  expect(hunterLook(DEFAULT_LOOK,lodge,undefined,'medic').cape).toBe('hunt-thornback');
  expect(hunterLook(DEFAULT_LOOK,lodge,undefined,'leader').cape).toBe('made-thornback');
  expect(armorFor(armored,'medic')).toBe('thornback');
});

it('updates all seven companion actors in camp, keeping independent badges and avoiding repeated rebuilds',()=>{
  const game={career:{data:{look:DEFAULT_LOOK}},gr:{scene:new Scene(),hour:12}} as unknown as Game;
  const residents=new Residents(game),d=firstCamp();
  const all=copyOutfit(equipFor(wardrobe(),'scout','gloves')!,'scout')!;
  d.members[0].badge='star';
  residents.syncCompany(d,all);
  for(const member of COMPANY){
    const actor=residents.locate(member.name)!.actor;
    expect(actor['rig']['wardrobe']).toMatchObject({helmet:'made-hood',gloves:'made-gloves'});
  }
  const clover=residents.locate('Clover')!,bramble=residents.locate('Bramble')!,before=bramble.actor;
  expect(clover.actor['rig']['wardrobe']?.badge).toBe('star');
  residents.syncCompany(d,equipFor(all,'medic','charm')!);
  expect(clover.actor['rig']['wardrobe']?.badge).toBe('made-charm');
  expect(bramble.actor).toBe(before);
  residents.dispose();
  expect(game.gr.scene.children).toHaveLength(0);
});

it('uses the right class outfit on deployment, class changes and first-person arms, leaving opponents alone',()=>{
  const map=world('valley'),m=match(map,{teamSize:4},{cls:'leader',training:true});
  const h=equipFor(equipFor(wardrobe(),'medic','gloves')!,'leader','gauntlets')!;
  const outfits=new Map(CLASS_IDS.map(cls=>[cls,hunterLook(DEFAULT_LOOK,h,undefined,cls)]));
  const camera=new PerspectiveCamera(),views=new EntityViews(new Scene(),m,[],outfits);
  const vm=new ViewModel(camera,0,views.lookFor('leader'));
  const hero=()=>views['soldiers'].find(v=>v.s===m.player)!;
  expect(hero().look?.gloves).toBe('made-gauntlets');
  expect(views['soldiers'].find(v=>v.s.team===0&&v.s.cls==='medic')!.look?.gloves).toBe('made-gloves');
  expect(views['soldiers'].filter(v=>v.s.team===1).every(v=>v.look===null)).toBe(true);
  m.player.cls='medic';
  views.update(.016,camera);
  expect(hero().look?.gloves).toBe('made-gloves');
  vm.setCharacter('rabbit',views.lookFor(m.player.cls));
  expect(vm.arms[0]['gloves']).toEqual(cosmetic('gloves','made-gloves').colors);
  const arm=vm.arms[0];
  vm.setCharacter('rabbit',views.lookFor(m.player.cls));
  expect(vm.arms[0]).toBe(arm);
  vm.dispose();views.dispose();cleanup(map,m);
});
