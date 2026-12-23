import {expect,it,vi} from 'vitest';
import {applyReinforcements,battlefield,bonus,found,plan,readRealm,recruit,regions,resolveTurn,restoreRegion,roll,saveRealm,seasonalMap,validRealm} from '../src/core/Realm';
import {activeRoads,canVisit,dailyContract,finishErrand,kingdom,localDay,production,publicWorks,report,season} from '../src/core/Kingdom';
import {MAPS} from '../src/world/maps';
import {setActiveMap,riverX,heightFn} from '../src/world/Layout';
import {cleanup,match,world} from './harness';
import {findStreet,offset} from '../src/ui/SettlementVisit';
import {RealmUI} from '../src/ui/RealmUI';
import {pages} from '../src/ui/Chronicle';

it('resets the selected frontier and paid battlegroup when another run replaces a loaded slot',()=>{
  let raw=JSON.stringify(found('nwc',91));
  vi.stubGlobal('localStorage',{getItem:()=>raw});
  try{
    const ui=new RealmUI();
    ui.render();
    ui.group='light';ui.target=4;
    ui.render();
    expect(ui.group).toBe('light');
    raw=JSON.stringify(found('aurora',92));
    ui.render();
    expect(ui.group).toBe('combined');
    expect(ui.target).toBe(1);
  }finally{vi.unstubAllGlobals()}
});

it('replays the same charter across slots without reusing companion lineage or modifying base maps',()=>{
  const a=found('nwc',100,42,'veteran'), b=found('nwc',101,42,'veteran');
  expect(a.id).not.toBe(b.id);
  expect(a.rival).toBe(b.rival);
  const e=plan(0,a,1,'combined'),f=plan(2,b,1,'combined');
  expect(battlefield(e)).toEqual(battlefield(f));
  expect(roll(e)).toBe(roll(f));
  expect(report(a)).toEqual(report(b));
  const m={tickets:[180,180]};
  applyReinforcements(m,e);
  const light={tickets:[180,180]};
  applyReinforcements(light,plan(0,found('nwc',100,42,'casual'),1,'combined'));
  expect(m.tickets[1]-light.tickets[1]).toBe(30);
  const base=MAPS.frost,raw=JSON.stringify(base);
  const sky=['rain','clear','fog','rain'];
  for(let n=0;n<4;n++){
    const realm={...a,turn:n+1};
    const map=seasonalMap(base,{realm,target:1});
    expect(map.weather.default).toBe(sky[n]);
    expect(map.season).toBe(season(realm));
    expect(battlefield({...e,realm}).weather).toBe(map.weather.default);
    setActiveMap(map);
    const x=riverX(73);
    expect(heightFn(x,73)>0).toBe(n===3);
  }
  expect(JSON.stringify(base)).toBe(raw);
  setActiveMap(base);
});

it('checks resources, roads, shortages and local errands against the current territory',()=>{
  const r=found('aurora',23),original=JSON.stringify(r);
  expect(publicWorks(r,0,'road',1)).toBeNull();
  expect(publicWorks(r,0,'road',6)).toBeNull();
  expect(publicWorks(r,7,'upgrade')).toBeNull();
  expect(publicWorks(r,3,'rebuild')).toBeNull();
  expect(publicWorks(r,3,'trade',0)).toBeNull();
  const t=publicWorks(r,0,'upgrade')!,road=publicWorks(t,0,'road',3)!;
  expect(publicWorks(road,3,'road',0)).toBeNull();
  expect(publicWorks(road,6,'upgrade')).toBeNull();
  expect(publicWorks(road,6,'trade',1)?.kingdom?.stock.timber).toBe(1);
  expect(production(road,0)).toBe(2);
  expect(bonus(plan(0,road,1,'combined'))).toBe(52);
  const saved=resolveTurn(plan(0,road,1,'combined'),1);
  expect(saved.stores).toBe(6);
  expect(production(saved,3)).toBe(2);
  expect(activeRoads(saved)).toEqual([[0,3]]);
  expect(activeRoads({...saved,held:[0,1]})).toEqual([]);
  const muster=publicWorks(r,3,'muster')!;
  expect(muster.army).toBe(100);
  expect(recruit({...muster,army:80})).toBeNull();
  expect(publicWorks({...muster,army:80},3,'muster')).toBeNull();
  expect(canVisit(r,1)).toBe(false);
  expect(canVisit({...saved,threat:1},1)).toBe(false);
  const helped=finishErrand(saved,1)!;
  expect(finishErrand(helped,1)).toBeNull();
  expect(helped.stores).toBe(saved.stores+1);
  expect(JSON.stringify(r)).toBe(original);
  expect(validRealm(helped)).toBe(true);
  expect(pages(kingdom(road))).toBe(3);
  expect(pages(kingdom(helped))).toBe(4);
});

it('pays a contract only for a played mission and only once per local day, including across midnight',()=>{
  const r=found('nwc',199),day=localDay(new Date(2026,11,13,23,59));
  expect(day).toBe(20261213);
  const e={...plan(0,r,1,'combined'),day},task=dailyContract(r,day);
  const auto=resolveTurn(e,1);
  expect(auto.kingdom?.contracts).toBeUndefined();
  const w=world('frost',MAPS.frost,true),m=match(w,battlefield(e));
  m.player.score=1000;
  expect(resolveTurn(e,1,m).kingdom?.contracts).toBeUndefined();
  m.player.spawnCount=1;
  const played=resolveTurn(e,1,m);
  expect(played.kingdom?.contracts).toBe(1);
  expect(played.kingdom?.lastContract).toBe(day);
  expect(played.kingdom!.stock[task.good]-auto.kingdom!.stock[task.good]).toBe(3);
  expect(played.stores-auto.stores).toBe(2);
  expect(dailyContract(played,day).paid).toBe(true);
  expect(pages(kingdom(played))).toBe(1);
  const replay={...plan(0,{...played,threat:1},1,'combined'),day};
  expect(resolveTurn(replay,1,m).kingdom?.contracts).toBe(1);
  expect(resolveTurn({...replay,day:20261214},1,m).kingdom?.contracts).toBe(2);
  expect(dailyContract(played,20261214).paid).toBe(false);
  cleanup(w,m);
});

it('keeps all books attainable after the shortest victory',()=>{
  let r=found('nwc',91);
  for(const i of [1,2,1,7,8])r=resolveTurn(plan(0,r,i,'combined'),1);
  for(const i of [0,2,8])r=finishErrand(r,i)!;
  expect(pages(kingdom(r))).toBe(27);
});

it('reads old saves without mutating them, preserves stale-write checks and rejects malformed new fields',()=>{
  const legacy=found('tidewater',123);delete legacy.kingdom;
  let raw=JSON.stringify(legacy);
  const store={getItem:()=>raw,setItem:(_:string,v:string)=>{raw=v}};
  const r=readRealm(0,store)!;
  expect(r.kingdom).toBeUndefined();
  const t=publicWorks(r,3,'road',0)!;
  expect(saveRealm(0,t,r,store)).toBe(true);
  expect(saveRealm(0,t,r,store)).toBe(false);
  expect(readRealm(0,store)).toEqual(t);
  const k=kingdom(t);
  for(const bad of [{seed:-1},{difficulty:'untested'},{roads:[[3,0]]},{roads:[[0,3],[0,3]]},
    {stock:{...k.stock,food:13}},{towns:[null,...k.towns.slice(1)]}]){
    expect(validRealm({...t,kingdom:{...k,...bad} as typeof k})).toBe(false);
  }
  for(const damage of [{parts:[['span/2/3/0',5]],wrecks:[]},{parts:[],wrecks:[[0,0,null]]},null]){
    const corrupt=JSON.parse(raw);
    corrupt.kingdom.towns[0].damage=damage;
    expect(validRealm(corrupt)).toBe(false);
  }
});

it('restores the exact broken bridge, doors, windows and cover in the next season and repairs them without touching another match',()=>{
  const realm=found('nwc',199),e=plan(0,realm,1,'combined');
  const w=world('frost',seasonalMap(MAPS.frost,e),true);
  const m=match(w,battlefield(e));
  const dyn=m.dyn,span=dyn.sections.find(p=>p.kind==='span')!;
  m.damageSection(span,3);
  const wall=dyn.sections.find(p=>p.kind==='house'&&!p.stage)!;
  m.damageSection(wall,2);
  const door=dyn.doors[0];
  door.broken=true;dyn.setDoor(m.col,door,true);
  dyn.panes[0].broken=true;
  m.breakProp(dyn.breakables[0]);
  const truck=m.vehicles.find(v=>v.type==='truck')!;
  truck.pos.set(-80,w.terrain.heightAt(-80,50),50);
  m.damageVehicle(truck,99999,null);
  const captured=resolveTurn(e,1,m);
  expect(validRealm(captured)).toBe(true);
  expect(kingdom(captured).towns[1].damage.wrecks).toHaveLength(1);
  expect(production(captured,1)).toBe(0);
  cleanup(w,m);
  const defend=plan(0,{...captured,threat:1},1,'combined');
  const fresh=seasonalMap(MAPS.frost,defend);
  expect(fresh.props.length).toBe(MAPS.frost.props.length+1);
  setActiveMap(fresh);
  const rebound=world('frost',fresh,true),b=match(rebound,battlefield(defend),{team:1});
  restoreRegion(b,defend);
  const crossing=b.dyn.sections.find(p=>p.kind==='span')!;
  expect(crossing.stage).toBe(3);
  expect(crossing.col).toBeNull();
  expect(b.nav.vehicleBlocked(crossing.x,crossing.z)).toBe(true);
  expect(b.dyn.sections.find(p=>p.kind==='house'&&p.x===wall.x&&p.z===wall.z)?.stage).toBe(2);
  expect(b.dyn.doors[0].broken).toBe(true);
  expect(b.dyn.panes[0].broken).toBe(true);
  expect(b.dyn.breakables[0].alive).toBe(false);
  expect(b.nav.pending).toBe(0);
  cleanup(rebound,b);
  const repaired=publicWorks(captured,1,'rebuild')!;
  expect(kingdom(repaired).towns[1].damage.parts.length).toBe(0);
  expect(kingdom(repaired).towns[1].damage.wrecks.length).toBe(0);
  expect(production(repaired,1)).toBeGreaterThan(0);
  const normal=match(rebound);
  expect(crossing.stage).toBe(0);
  expect(crossing.col).not.toBeNull();
  expect(normal.dyn.doors[0].broken).toBe(false);
  cleanup(rebound,normal);
});

it.each(regions)('finds a continuous walkable market aisle on %s',id=>{
    const r=found('nwc',23),target=regions.indexOf(id);
    const def=seasonalMap(MAPS[id],{target,realm:{...r,turn:target%4+1}});
    setActiveMap(def);
    // Only retain one world at a time in the harness cache.
    const w=world('market',def,true);
    const street=findStreet(w);
    expect(street,id).toBeTruthy();
    for(let u=-6;u<=6;u+=.25){
      const p=offset(street!,u,2.65);
      expect(w.col.resolveCircle(p,.34,w.terrain.heightAt(p.x,p.z),1.76,.4),id).toBe(false);
    }
    w.builder.dispose();
});
