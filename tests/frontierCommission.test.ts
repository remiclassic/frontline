import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { found, readRealm, regions, saveRealm } from '../src/core/Realm';
import { production, kingdom } from '../src/core/Kingdom';
import { migration } from '../src/core/Migration';
import { reliefOrder, reliefTarget, settleRelief } from '../src/core/FrontierCommission';
import { defaultFrontier, frontierBattle, regionsFor, type FrontierOrder } from '../src/sim/FrontierRules';
import { RealmUI } from '../src/ui/RealmUI';
import { Match } from '../src/sim/Match';
import { FrontierSession } from '../src/FrontierSession';
import type { Game } from '../src/Game';
import { cleanup, run, seed, world } from './harness';

vi.mock('../src/render/WildView',()=>({WildView:class{dispose(){}}}));
beforeEach(()=>{
  const map=new Map<string,string>();
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>map.set(k,v),
    removeItem:(k:string)=>map.delete(k),key:(i:number)=>[...map.keys()][i]??null,
    get length(){return map.size}
  });
});
afterEach(()=>vi.unstubAllGlobals());

it('offers viable regional operations with the campaign factions and difficulty',()=>{
  for(const [i,id] of regions.entries()){
    const r=found('aurora',123,42,'veteran');
    r.held=[i];
    const order=reliefOrder(0,r)!;
    expect(order.map).toBe(id);
    expect(order.difficulty).toBe(4);
    expect(regionsFor(order.mode)).toContain(id);
    expect(frontierBattle(order).factions).toEqual([r.faction,r.rival]);
    r.threat=i;
    expect(reliefOrder(0,r)).toBeNull();
  }
  const r=found('nwc',463);
  r.held=[0,2,8];
  expect(reliefOrder(0,r)).toBeNull();
  r.held=[];
  expect(reliefOrder(0,r)).toBeNull();
  r.held=[3];r.stores=12;r.kingdom!.stock.food=12;
  expect(reliefOrder(0,r)).toBeNull();
  r.kingdom!.towns[3].shortage=1;
  expect(reliefOrder(0,r)).toBeTruthy();
});

it('keeps legacy slots and solo contracts intact and pays at most once per turn',()=>{
  const r=found('nwc',45);
  delete r.kingdom;
  expect(saveRealm(1,r,null)).toBe(true);
  const o=reliefOrder(1,r)!;
  expect(settleRelief(o,reliefTarget,true)).toContain('Relief delivered');
  const next=readRealm(1)!;
  expect(next).toMatchObject({...r,stores:r.stores+1,kingdom:{frontierTurn:r.turn}});
  expect(migration(1,next)).toBeTruthy();
  expect(reliefOrder(1,next)).toBeNull();
  expect(settleRelief(o,reliefTarget,true)).toContain('unsaved');
  expect(readRealm(1)).toEqual(next);
  expect(reliefOrder(1,{...next,turn:next.turn+1})).toBeTruthy();
});

it('leaves partial runs, changed commissions, stale slots and ordinary matches unpaid',()=>{
  const r=found('nwc',456);
  expect(saveRealm(0,r,null)).toBe(true);
  const o=reliefOrder(0,r)!;
  expect(settleRelief(o,reliefTarget-1,true)).toContain('incomplete');
  expect(settleRelief(o,reliefTarget,false)).toContain('incomplete');
  expect(settleRelief({...o,difficulty:0},reliefTarget,true)).toContain('unavailable');
  expect(settleRelief({...o,population:50},reliefTarget,true)).toContain('unavailable');
  expect(settleRelief(defaultFrontier,reliefTarget,true)).toBeUndefined();
  expect(readRealm(0)).toEqual(r);
  const ui=new RealmUI(),g={ui:{openModal:vi.fn()},startFrontier:vi.fn()};
  ui.render();
  const replacement=found('aurora',999);
  expect(saveRealm(0,replacement,r)).toBe(true);
  ui.action(g as unknown as Game,'realm-relief','0');
  expect(g.startFrontier).not.toHaveBeenCalled();
  expect(settleRelief(o,reliefTarget,true)).toContain('unsaved');
  expect(readRealm(0)).toEqual(replacement);
});

it.each([false,true])('resolves the campaign offer only after both handoff and extraction (extract %s)',extract=>{
  const r=found('nwc',123);
  r.kingdom!.towns[3].shortage=2;
  r.kingdom!.stock.food=11;
  r.stores=11;
  expect(saveRealm(2,r,null)).toBe(true);
  expect(production(r,3)).toBe(0);
  const ui=new RealmUI(),startFrontier=vi.fn<(o:FrontierOrder)=>void>();
  const game={ui:{note:vi.fn(),toast:vi.fn(),openModal:vi.fn()},audio:{pack:vi.fn(),frontierCall:vi.fn()},
    startFrontier,quit:vi.fn()} as unknown as Game;
  ui.slot=2;
  expect(ui.render()).toContain('data-act="realm-relief"');
  ui.action(game,'realm-relief','0');
  const order=startFrontier.mock.calls[0][0];
  expect(order.commission?.town).toBe(3);
  const w=world(order.map);
  seed(331);
  const m=new Match(w.terrain,w.col,w.nav,{playerClass:'rifleman',playerTeam:0,training:false,
    battle:{...frontierBattle(order),seed:331},frontier:order},w.builder.vehicleSpawns,w.builder.dyn);
  const session=new FrontierSession(game,m);
  try{
    expect(m.deployPlayer('hq')).toBe(true);
    const f=m.frontier!,p=m.player;
    m.ai.update=()=>{};f.wild.update=()=>{};
    p.pos.copy(f.sites[0].pos);
    f.interact(true);run(m,1.3);
    p.pos.copy(f.exits[0].pos);run(m,4.2);
    expect(f.personal).toBeGreaterThanOrEqual(reliefTarget);
    expect(readRealm(2)).toEqual(r);
    if(extract){
      expect(f.interact(true)).toContain('final extraction');
      run(m,16);
      expect(f.extracted).toBe(true);
      expect(session.campaign).toContain('Relief delivered');
      Object.assign(game,{state:'results',match:m});
      ui.slot=0;
      ui.action(game,'realm-relief-return','0');
      expect(game.quit).toHaveBeenCalledOnce();
      expect(game.ui.openModal).toHaveBeenCalledWith('realm');
      expect(ui.slot).toBe(2);
      expect(ui.render()).not.toContain('data-act="realm-relief"');
    }
  }finally{session.dispose();cleanup(w,m)}
  const saved=readRealm(2)!;
  if(!extract){expect(saved).toEqual(r);return}
  expect(saved.stores).toBe(12);
  expect(kingdom(saved).stock.food).toBe(12);
  expect(production(saved,3)).toBeGreaterThan(0);
  expect(saved.turn).toBe(r.turn);
},20000);
