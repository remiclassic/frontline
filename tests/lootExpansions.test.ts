import { expect, test } from 'vitest';
import { Box3, Mesh, MeshStandardMaterial } from 'three/webgpu';
import { arsenal } from '../src/core/Arsenal';
import { fitsMode } from '../src/core/Battlefields';
import { FIELD_IDS } from '../src/core/FrontierLedger';
import { BEAST_PATTERNS, beastPatterns, harvestPart } from '../src/loot/BeastPatterns';
import { applyAction, recipes, targets } from '../src/loot/Economy';
import { legendaryMission } from '../src/loot/Legendary';
import { settleOperation, weeklyOperation } from '../src/loot/Operations';
import { settleReward } from '../src/loot/Rewards';
import { decodeProfile, newProfile, validProfile } from '../src/loot/Store';
import { generateItem } from '../src/loot/Catalog';
import { PARTS, type Item } from '../src/loot/Types';
import { disposeLockerModel, lockerModel } from '../src/render/LockerModel';
import { MAPS } from '../src/world/maps';
import { equipLoot } from '../src/loot/Effects';
import { cleanup, match, seed, world } from './harness';

test('legacy saves gain only the new missing material set, partial or negative counts stay invalid',()=>{
  const p=newProfile('older');
  const old=structuredClone(p);
  for(const k of Object.keys(PARTS))delete (old.materials as Record<string,number>)[k];
  expect(decodeProfile(JSON.stringify(old))).toEqual(p);
  old.materials.crystal=1;
  expect(decodeProfile(JSON.stringify(old))).toBeUndefined();
  p.materials.venom=-1;
  expect(decodeProfile(JSON.stringify(p))).toBeUndefined();
});

test('all species unlock gear and award parts that pay the displayed craft costs',()=>{
  const p=newProfile('hunting');
  expect(beastPatterns(p).every(o=>o.locked)).toBe(true);
  const parts=new Set<string>();
  for(const species of FIELD_IDS){
    const {part}=BEAST_PATTERNS[species];
    parts.add(part);
    const donor=structuredClone(p);
    expect(harvestPart(species,0,0)[part]).toBe(1);
    const reward=settleReward(donor,{source:'boss',species,id:'test-'+species,map:'valley',risk:2,
      faction:'nwc',parts:2,complete:true,won:true});
    expect(reward.cost[part]).toBe(4);
    const choices=recipes(donor).filter(o=>o.id.startsWith('hunt-'+species));
    expect(choices.map(o=>o.item!.kind)).toEqual(['weapon','armor','skill',expect.stringMatching(/vehicle|mech/)]);
    for(const option of choices){
      const draft=structuredClone(donor);
      expect(option.locked).toBeUndefined();
      applyAction(draft,{type:'craft',id:option.id});
      expect(draft.items.at(-1)).toEqual(option.item);
      expect(draft.materials[part]).toBe(4-(option.cost[part]??0));
      expect(validProfile(draft)).toBe(true);
    }
  }
  expect(parts.size).toBe(Object.keys(PARTS).length);
});

test('legendary targets support every region and both team sizes, and successful runs cannot be replayed',()=>{
  const p=newProfile('legend');
  const maps=new Set<string>();
  for(const target of Object.keys(targets)){
    for(const low of [false,true]){
      const {battle,run,stage,rarity}=legendaryMission(p,low,target);
      const map=MAPS[battle.map];
      expect(fitsMode(map,battle.mode)).toBe(true);
      expect(map.weather.allowed).toContain(battle.weather);
      expect(battle.teamSize).toBe(low?12:20);
      expect(battle.hazards).toBe(stage>=2);
      expect(battle.waves).toBe(stage>=4?30:15);
      maps.add(battle.map);
      const before=structuredClone(p);
      settleOperation(p,run,battle,false);
      settleOperation(p,run,{...battle,seed:0},true);
      expect(p).toEqual(before);
      const label=settleOperation(p,run,battle,true);
      expect(label).toContain('Legendary win');
      const item=p.items.at(-1)!;
      expect(item.rarity).toBe(rarity);
      expect(rarity).toBe(stage%3===2?5:4);
      if(target.startsWith('set-'))expect(item.set).toBe(target.slice(4));
      if(['skill','vehicle','mod','mech'].includes(target))expect(item.kind).toBe(target);
      expect(p.receipts['legendary-wins']).toBe(stage+1);
      expect(weeklyOperation(p).stage).toBe(0);
      const after=structuredClone(p);
      settleOperation(p,run,battle,true);
      expect(p).toEqual(after);
      expect(validProfile(p)).toBe(true);
    }
  }
  expect(maps.size).toBe(8);
});

test('inspection models are finite and release every mesh for each arsenal design and gear blueprint',()=>{
  const material=new MeshStandardMaterial({vertexColors:true});
  function check(i:Item){
    const mesh=lockerModel(i,[],material);
    const bounds=new Box3().setFromObject(mesh,true);
    expect(bounds.isEmpty(),i.name).toBe(false);
    expect([...bounds.min,...bounds.max].every(Number.isFinite),i.name).toBe(true);
    let count=0;
    mesh.traverse(o=>{
      if(!(o instanceof Mesh))return;
      count++;
      o.geometry.addEventListener('dispose',()=>count--);
    });
    expect(count).toBeGreaterThan(0);
    disposeLockerModel(mesh);
    expect(count).toBe(0);
  }
  for(const w of arsenal)check(generateItem({seed:45,id:'show',source:'Demo',level:22,kind:'weapon',baseId:w.id}));
  for(const o of recipes(newProfile('model')))if(o.item)check(o.item);
  material.dispose();
});

test.each([true,false])('aircraft flight bonus is snapshotted per shot, normalized=%s',competitive=>{
  seed(584);
  const w=world('valley'),m=match(w,{teamSize:8,events:false});
  try{
    const p=newProfile('aviator');
    applyAction(p,{type:'craft',id:'vehicleSystem'});
    applyAction(p,{type:'equip',id:p.items.at(-1)!.id});
    equipLoot(m,p,competitive);
    const pilot=m.player;
    m.spawn(pilot,'hq');
    const v=m.vehicles.find(q=>q.team===pilot.team&&q.type==='heli')!;
    v.pos.set(0,80,0);v.alt=68;v.yaw=0;v.mountAt(0)!.yaw=0;
    expect(m.enterVehicle(pilot,v)).toBe(true);
    expect(m.fireMount(v,pilot)).toBe(true);
    const shot=m.missiles[0],origin=shot.pos.clone();
    expect(shot.speed).toBeCloseTo(125*(competitive?1:1.03));
    m.switchSeat(pilot);
    m.update(.02);
    expect(shot.pos.distanceTo(origin)).toBeCloseTo(shot.speed!*.02);
  }finally{cleanup(w,m);}
});
