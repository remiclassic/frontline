import { expect, test, onTestFinished } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { arsenalItem } from '../src/core/Arsenal';
import { newProfile, validProfile, readProfile, transact } from '../src/loot/Store';
import { grantReward, previewReward, settleReward, type Award } from '../src/loot/Rewards';
import { FieldDrops, DROP_LIMIT } from '../src/loot/FieldDrops';
import { Match } from '../src/sim/Match';
import { defaultFrontier, frontierBattle } from '../src/sim/FrontierRules';
import { cleanup, seed, world } from './harness';

function memory(){
  const db=new Map<string,string>();
  return {getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>{db.set(k,v);}};
}
const mission:Award={id:'sortie',map:'valley',risk:0,faction:'nwc',source:'mission',complete:true};
test('mission receipts cover balances, XP, rewards, rep and weekly progress',()=>{
  const s=memory();
  const first=grantReward({...mission,support:10},s);
  expect(first.ok).toBe(true);expect(first.profile.materials.alloy).toBe(1);
  expect(grantReward(mission,s).ok).toBe(false);
  expect(readProfile(s)).toEqual(first.profile);
  grantReward({...mission,support:10,id:'sortie2'},s);
  const third=grantReward({...mission,id:'sortie3'},s);
  expect(third.profile.rep.nwc).toBe(3);
  expect(third.profile.materials.alloy).toBe(2);
  expect(third.profile.weekly.missions).toBe(3);
  expect(third.profile.items).toHaveLength(7);
  expect(third.profile.blueprints.length).toBeGreaterThanOrEqual(3);
  expect(validProfile(third.profile)).toBe(true);
});
test('targeted finds, guaranteed legendary, boss-exclusive milestone and species crafting',()=>{
  const p=newProfile('target');
  p.target='sniper';
  expect(arsenalItem(previewReward(p,mission)!.baseId)?.family).toBe('sniper');
  p.target='set-fortress';p.pity=34;
  const drop=settleReward(p,mission).item!;
  expect(drop.set).toBe('fortress');expect(drop.rarity).toBeGreaterThanOrEqual(4);
  expect(p.pity).toBe(0);
  const s=memory();
  const a:Award={...mission,source:'boss',species:'thornback',won:true,parts:3};
  const r=grantReward(a,s);
  expect(r.profile.hunts.thornback).toBe(1);
  expect(r.profile.materials.hide).toBe(6);
  expect(r.profile.blueprints).toContain('ironfang');
  const crafted=transact({type:'craft',id:'ironfang'},r.profile.revision,s);
  expect(crafted.ok).toBe(true);
  expect(crafted.profile.materials.core).toBe(0);
  expect(crafted.profile.items.at(-1)?.named).toBe('ironfang');
  expect(transact({type:'craft',id:'ironfang'},undefined,s).ok).toBe(false);
  for(let i=2;i<=12;i++){
    const result=grantReward({...a,id:'hunt-'+i},s);
    expect(result.ok).toBe(true);
    if(i===6)expect(result.prize?.item?.named).toBe('worldbreaker');
  }
  const named=readProfile(s).items.map(i=>i.named).filter(Boolean);
  expect(new Set(named).size).toBe(named.length);
});
function field(hunt=false){
  const s=memory(),w=world('valley');
  seed(67);
  const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'rifleman',training:false,hunt:hunt?'thornback':undefined,
    battle:{...DEFAULT_BATTLE,map:'valley',teamSize:hunt?4:64}},w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  const drops=new FieldDrops(m,readProfile(s),()=>{},false,s);
  expect(m.deployPlayer('hq')).toBe(true);
  return {m,s,drops};
}
test('128 participants, bounded drop population, single pickup and result delivery',()=>{
  const {m,s,drops}=field(),p=m.player;
  expect(m.soldiers.length).toBe(128);
  const cache=drops.drops[0];
  expect(cache.award.source).toBe('cache');
  p.pos.set(cache.x,cache.y,cache.z);
  expect(drops.nearby()).toContain(cache);
  expect(drops.take(cache)).toBe(true);
  expect(drops.take(cache)).toBe(false);
  expect(readProfile(s).items).toHaveLength(5);
  const enemy=m.teams[1][0];enemy.cls='leader';
  for(let i=0;i<1000;i++)m.ev.emit('kill',{attacker:p,target:enemy});
  expect(drops.drops).toHaveLength(DROP_LIMIT);
  const obj=m.objectives[0];
  p.pos.x=obj.def.x;p.pos.z=obj.def.z;
  for(let j=0;j<2;j++)m.ev.emit('capture',{obj,team:p.team});
  expect(readProfile(s).items).toHaveLength(6);
  m.ev.emit('battleEvent',{state:'done',event:{kind:'rescue'}});
  m.winner=p.team;m.over=true;
  m.ev.emit('matchEnd');m.ev.emit('matchEnd');
  expect(drops.summary).toContain('Mission');
  expect(readProfile(s).items).toHaveLength(8);
  expect(Object.keys(readProfile(s).receipts)).toEqual(['closed-'+drops.run]);
  expect(grantReward(cache.award,s).ok).toBe(false);
});
test('protected drops cannot suppress boss rewards, including a final hit just before settlement',()=>{
  const s=memory(),order=defaultFrontier,w=world(order.map);
  seed(137);
  const m=new Match(w.terrain,w.col,w.nav,{playerClass:'rifleman',playerTeam:order.team,training:false,
    battle:frontierBattle(order),frontier:order},w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  const field=new FieldDrops(m,readProfile(s),()=>{},false,s);
  expect(m.deployPlayer('hq')).toBe(true);
  const boss=(id:string)=>m.ev.emit('hit',{attacker:m.player,killed:true,beast:{id,pos:m.player.pos}});
  boss('worldbreaker');
  const chest=field.drops.find(d=>d.award.source==='boss')!;
  expect(chest).toBeDefined();
  const cache=field.drops.find(d=>d.award.source==='cache')!;
  while(field.drops.length<DROP_LIMIT)field.drops.push({...cache});
  boss('broodmother');
  expect(readProfile(s).bosses).toBe(1);
  expect(field.drops.length).toBe(DROP_LIMIT);
  m.over=true;m.ev.emit('matchEnd');m.ev.emit('matchEnd');
  const saved=readProfile(s);
  expect(saved.bosses).toBe(2);
  expect(saved.hunts).toEqual({worldbreaker:1,broodmother:1});
  expect(saved.collection).toContain('worldbreaker');
  expect(grantReward(chest.award,s).ok).toBe(false);
});
test('boss equipment is granted on completed harvest and never from an unclaimed defeat',()=>{
  const {m,s,drops}=field(true);
  m.hunt!.armor=[0,0,0];m.hunt!.hp=0;
  expect(readProfile(s).bosses).toBe(0);
  m.hunt!.harvested=true;m.winner=0;m.over=true;
  m.ev.emit('matchEnd');
  expect(readProfile(s).bosses).toBe(1);
  expect(drops.summary).toContain('Boss chest');
  expect(readProfile(s).materials.hide).toBe(6);
});
