import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/Game';
import { FrostfallSession, packValue } from '../src/FrostfallSession';
import { Frostfall, FROST_MISSIONS, type FrostPos } from '../src/core/Frostfall';
import { LOCKER_KEY, newProfile, readProfile } from '../src/loot/Store';
import { frostBattle } from '../src/sim/Frostfall';
import { frostRescues, rescueFor } from '../src/sim/FrostRescue';
import {
  flatDistance, frostCourier, FrostEscape, frostRoutes, frostWeather, levelName, points, underCover, viaRamp,
} from '../src/sim/FrostRoute';
import { Match } from '../src/sim/Match';
import { FROSTFALL, frostExits, frostHaven, frostSites, frostWalks } from '../src/world/Frostfall';
import { frostRailStops, frostPower, frostGarageLift, frostGarage, frostGarageRamp, frostVaultLift } from '../src/world/Frostfall';
import { seed, world } from './harness';

// Keep real terrain, colliders, actors, rules, event dispatch and locker writes.
// These checks do not need a canvas or an audio device.
vi.mock('../src/render/FrostfallView',()=>({FrostfallView:class {rail={depart(){},draw(){}};dispose(){}}}));
vi.mock('../src/render/WildView',()=>({WildView:class {dispose(){}}}));

const site=(id:string)=>frostSites.find(s=>s.id===id)!;
const [convoy,airlift,service]=frostExits;
const originalRandom=Math.random;
function memory(){
  const data=new Map<string,string>([[LOCKER_KEY,JSON.stringify(newProfile('session'))]]);
  return {
    fail:false,getItem:(k:string)=>data.get(k)??null,
    setItem(k:string,v:string){
      if(this.fail&&k===LOCKER_KEY)throw new DOMException('full','QuotaExceededError');
      data.set(k,v);
    },
  };
}
let dispose:(()=>void)|undefined;
afterEach(()=>{
  dispose?.();
  dispose=undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Math.random=originalRandom;
});

function deploy(store=memory(),mission='watch'){
  dispose?.();
  vi.unstubAllGlobals();
  const w=world('frostfall',FROSTFALL);
  seed(381);
  const ledger=new Frostfall(store);
  if(!ledger.run)expect(ledger.start(mission,false,frostHaven.name).ok).toBe(true);
  const run=ledger.run!,saved=run.checkpoint,night=!!run.startDark;
  const m=new Match(w.terrain,w.col,w.nav,{
    playerTeam:0,playerClass:'medic',training:false,battle:frostBattle(),
    frostfall:{entry:saved??frostHaven,resume:saved?.resume,night,rescue:rescueFor(run.mission),recruited:run.stage===1},
  },w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  m.update(.05);
  const node=()=>({append(){},appendChild(){},remove(){},setAttribute(){}});
  vi.stubGlobal('document',{createElement:node,getElementById:node});
  vi.stubGlobal('window',new EventTarget());
  const g={
    gr:{scene:{},look:{night:{value:night?1:0}}},pc:{frostUse:(_:boolean)=>''},
    ui:{note:vi.fn(),toast:vi.fn()},settings:{data:{dynWeather:true,reducedMotion:true}},
    audio:{pack:vi.fn(),play:vi.fn(),frontierCall:vi.fn(),chitter:vi.fn(),beast:vi.fn(),zombieCall:vi.fn()},
    access:{caption:vi.fn()},actionEffects:{reward:vi.fn()},shiftWeather:vi.fn(),
  };
  const session=new FrostfallSession(g as unknown as Game,m,ledger);
  session.arrive();
  dispose=()=>{session.dispose();m.disposeBattleObjects();};
  const p=m.player;
  function move(q:FrostPos){p.pos.set(q.x,q.y,q.z);}
  function interact(q:FrostPos,press=true){move(q);return g.pc.frostUse(press);}
  // Advance only the session clock between contacts, so the exact timer
  // assertions are independent of random encounters. Match owns the verdict.
  function elapse(dt:number){m.time+=dt;session.step(dt);}
  return {store,ledger,session,g,m,p,interact,move,elapse};
}

describe('Frostfall routes',()=>{
  it('restores electric service once and resumes beside the north-bound train before returning',()=>{
    const a=deploy(),[south,north]=frostRailStops;
    const supplies=a.session.city.town.supplies;
    expect(a.interact(south)).toContain('No service');
    expect(a.session.waypoint).toBe(frostPower.id);
    expect(a.interact({...frostPower,y:8})).toBe('');
    expect(a.interact(frostPower)).toContain('Restore');
    expect(a.session.city.town.supplies).toBe(supplies-2);
    expect(a.interact(south)).toContain(north.name);
    expect(a.p.pos.z).toBeCloseTo(north.z);
    a.session.save();
    const b=deploy(a.store);
    expect(b.session.city.town.rail).toBe(true);
    expect(b.p.pos.y).toBeCloseTo(3);
    expect(b.p.pos.z).toBeCloseTo(north.z);
    expect(b.interact(north)).toContain(south.name);
    expect(b.p.pos.z).toBeCloseTo(south.z);
    expect(b.session.city.town.supplies).toBe(supplies-2);
  });

  it('offers matching lift controls on both levels and marks the garage approach from outside',()=>{
    const a=deploy();
    expect(viaRamp(frostHaven,frostGarage)).toEqual(frostGarageRamp);
    for(const [top,base] of [frostVaultLift,frostGarageLift]){
      expect(a.interact(top)).toContain(base.name);
      expect(a.p.pos.y).toBeCloseTo(base.y);
      expect(a.interact(base)).toContain(top.name);
      expect(a.p.pos.y).toBeCloseTo(top.y);
    }
  });

  it('guides underground transfers beneath North Gate and keeps surface ramp guidance',()=>{
    const old=site('substation'),next=site('hs-platform'),gate={x:0,y:8,z:-94};
    expect(viaRamp(old,next)).toMatchObject({x:0,y:3,z:-52});
    expect(viaRamp(gate,next)?.z).toBe(-105);
    expect(viaRamp(next,old)).toMatchObject({x:0,y:3,z:-141});
    expect(viaRamp(gate,old)?.z).toBe(-85);
    expect(viaRamp(next,site('hs-pump'))).toBeUndefined();
    expect(viaRamp({x:0,y:8,z:-255},site('hs-pump'))?.z).toBe(-235);
    expect(viaRamp({x:0,y:7,z:-110},next)).toBeUndefined();
    for(const bridge of frostWalks)expect(underCover(bridge)).toBe(true);
  });

  it('distinguishes streets, interiors, roofs and tracks at the same horizontal address',()=>{
    expect(levelName(site('aid'))).toBe('Street');
    expect(levelName(site('dispatch'))).toBe('Floor 2');
    expect(levelName(site('switch'))).toBe('Roof');
    expect(levelName(service)).toBe('Underground');
    expect(underCover(site('dispatch'))).toBe(true);
    expect(underCover(site('switch'))).toBe(false);
    expect(underCover(service)).toBe(true);
    expect(underCover({...service,y:8})).toBe(false);
    expect(flatDistance({...service,y:8},service)).toBe(0);
    expect(new FrostEscape().call({...service,y:8},false)).toBe(false);
  });

  it('cycles weather on the expedition clock and blocks only new airlift calls',()=>{
    const names=[0,55,105,125,158,190,240].map(t=>frostWeather(t,1).name);
    expect(names).toEqual(['Light snow','Overcast','Storm warning','Whiteout','Heavy snow','Clear','Light snow']);
    expect(frostWeather(240,2).name).toBe('Clear');
    const flight=new FrostEscape();
    expect(flight.call(airlift,true)).toBe(false);
    expect(flight.call(airlift,false)).toBe(true);
    expect(flight.call(convoy,false)).toBe(false);
    expect(flight.step(airlift,16,true)).toBe('extracted');
    expect(flight.step(airlift,16,true)).toBeUndefined();
    for(const q of [convoy,service]){
      expect(flight.call(q,true)).toBe(true);
      expect(flight.step(q,20,false)).toBe('cancelled');
      expect(flight.elapsed).toBe(0);
    }
  });

  it.each(frostExits.map((q,i)=>({...q,i})))('requires an uninterrupted hold at $name',q=>{
    const e=new FrostEscape(),{delay,radius}=frostRoutes[q.i];
    const edge={...q,x:q.x+radius};
    expect(e.call(edge,false)).toBe(true);
    e.step(q,delay-.5,true);
    expect(e.remaining).toBe(.5);
    expect(e.step({...q,x:q.x+radius+.01},.5,true)).toBe('cancelled');
    expect(e.call(q,false)).toBe(true);
    expect(e.remaining).toBe(delay);
    expect(e.step(q,delay,true)).toBe('extracted');
    expect(e.index).toBe(-1);
  });
});

describe('Night passenger journeys',()=>{
  it.each(frostRescues.map((q,i)=>({q,person:q.person,exit:[service,frostExits[3],airlift][i]})))(
    'locates $person, suspends after recruitment and requires both travellers to hold the exit',({q,exit})=>{
      const a=deploy(memory(),q.id),start=a.ledger.credits;
      expect(a.m.frostfall!.night.enabled).toBe(true);
      expect(a.session.escort?.phase).toBe('hiding');
      expect(a.session.target).toMatchObject({id:q.id,x:q.x,y:q.y,z:q.z});
      expect(a.session.target.name).toContain(q.building);
      a.session.waypoint='exit0';
      expect(a.interact(convoy)).toContain('Locate '+q.person);
      expect(a.session.target.id).toBe(q.id);
      a.elapse(convoy.route.delay);
      expect(a.m.frostfall!.verdict()).toBeNull();
      expect(a.interact({...q,y:q.y+4},false)).not.toContain('Escort');
      a.move(q);
      a.elapse(.1);
      expect(a.g.access.caption).toHaveBeenCalledWith('wildCall',expect.stringContaining(q.building),q.x,q.z);
      expect(a.interact(q,false)).toContain('Escort '+q.person);
      expect(a.ledger.run!.stage).toBe(0);
      expect(a.interact(q)).toContain('New Lands');
      expect(a.session.escort?.following).toBe(true);
      expect(a.session.passenger).toMatchObject({id:'passenger',name:q.person});
      expect(a.session.target.id).toMatch(/^exit/);
      expect(points(a.ledger.state).some(t=>t.id===q.id)).toBe(false);
      expect(a.ledger.credits).toBe(start);
      window.dispatchEvent(new Event('pagehide'));
      expect(a.ledger.run!.checkpoint?.resume?.escort?.id).toBe(q.id);

      const b=deploy(a.store),e=b.session.escort!;
      expect(e.rescue.id).toBe(q.id);
      expect(e.following).toBe(true);
      expect(b.ledger.run!.stage).toBe(1);
      expect(b.interact(exit)).toContain('Wait for '+q.person);
      b.elapse(.1);
      expect(b.session.target.id).toBe('passenger');
      expect(b.m.frostfall!.verdict()).toBeNull();
      // Place the party at the rendezvous without simulating the full
      // city crossing. The real transport, hold and ledger still run.
      expect(e.travelTo({...exit,x:exit.x+1})).toBe(true);
      b.elapse(.1);
      expect(b.session.target.id).toMatch(/^exit/);
      expect(b.interact(exit)).toContain('with '+q.person);
      b.elapse(exit.route.delay-.5);
      e.travelTo({...exit,x:exit.x+exit.route.radius+2.2});
      b.elapse(.5);
      expect(b.m.frostfall!.verdict()).toBeNull();
      expect(b.g.ui.note).toHaveBeenCalledWith(expect.stringContaining('Wait for '+q.person));
      expect(b.ledger.state.rescued).toBeUndefined();
      e.travelTo({...exit,z:exit.z+1});
      expect(b.interact(exit)).toContain('Hold '+exit.route.delay+'s');
      b.elapse(exit.route.delay-.5);
      expect(b.m.frostfall!.verdict()).toBeNull();
      b.elapse(.5);
      b.m.update(.05);
      expect(b.m.winner).toBe(b.p.team);
      expect(b.ledger.state.report).toMatchObject({mission:q.id,result:'extracted',completed:true,credits:q.credits,rep:q.rep});
      expect(b.ledger.state.rescued).toEqual([q.id]);
      b.session.finish();
      expect(new Frostfall(b.store).credits).toBe(start+q.credits);
    });

  it('delays a freight lift until the escort arrives, then reserves separate places on both floors',()=>{
    const q=frostRescues[2],a=deploy(memory(),q.id),[top,base]=frostGarageLift;
    a.interact(q);
    const e=a.session.escort!;
    expect(a.interact(top)).toContain('Wait for '+q.person);
    expect(a.p.pos.y).toBe(top.y);
    expect(e.pos.z).toBe(q.z);
    e.travelTo({...top,z:top.z+1.6});
    expect(a.interact(top)).toContain(base.name);
    expect(a.p.pos.y).toBe(base.y);
    expect(e.pos.y).toBe(base.y);
    expect(e.distance).toBeGreaterThan(1);
    expect(e.distance).toBeLessThan(4);
    const b=deploy(a.store);
    expect(b.session.escort!.inside(base,4)).toBe(true);
    expect(b.interact(base)).toContain(top.name);
    expect(b.p.pos.y).toBe(top.y);
    expect(b.session.escort!.inside(top,4)).toBe(true);
  });

  it('keeps the passenger at the hideout if the locker rejects recruitment',()=>{
    const q=frostRescues[0],a=deploy(memory(),q.id);
    a.store.fail=true;
    a.interact(q);
    expect(a.session.escort!.following).toBe(false);
    expect(a.session.target.id).toBe(q.id);
    expect(a.ledger.run!.stage).toBe(0);
    a.store.fail=false;
    a.interact(q);
    expect(a.session.escort!.following).toBe(true);
    expect(a.ledger.run!.checkpoint?.resume?.escort?.id).toBe(q.id);
  });
});

describe('The Outer Barricades expedition',()=>{
  it('keeps both districts in one expedition through a transfer, a save and a return trip',()=>{
    const a=deploy(memory(),'undercurrent');
    a.interact(site('hs-platform'));
    a.interact(site('hs-pump'));
    const run=a.ledger.run!.id,items=a.ledger.run!.bag.map(i=>i.id);
    a.move({x:0,y:8,z:-94});
    a.session.save();
    const b=deploy(a.store);
    expect(b.ledger.run!.id).toBe(run);
    expect(b.session.target.id).toBe('substation');
    expect(b.interact(site('hs-platform'))).toBe('');
    b.interact(site('substation'));
    b.interact(service);
    b.elapse(4);
    b.m.update(.05);
    const r=b.ledger.state.report!;
    expect(r.completed).toBe(true);
    expect(r.secured.map(i=>i.id)).toEqual([...items,run+'-substation']);
  });

  it('exposes every cache from its own floor and refuses to search through the road deck',()=>{
    const {ledger,interact}=deploy();
    for(const address of frostSites){
      const item=ledger.preview(address.id)!;
      expect(interact(address,false),address.name).toContain(item.name);
      expect(interact({...address,y:address.y+4},false),address.name).toBe('');
    }
    expect(interact({...site('tram'),y:8})).toBe('');
    expect(ledger.run!.opened).toHaveLength(0);
  });

  it.each(FROST_MISSIONS.map((contract,j)=>{const i=[0,1,2,3,2,3,0,1,2][j];return {contract,exit:frostExits[i].name,i};}))(
    'delivers a contract via $exit and settles once',({contract,i})=>{
      const {ledger,session,g,m,interact,elapse,store}=deploy(memory(),contract.id);
      const alert=vi.spyOn(m.frostfall!,'alert');
      const initial=readProfile(store);
      for(const id of contract.sites){
        const q=site(id),preview=ledger.preview(id)!;
        expect(session.target.id).toBe(id);
        expect(interact(q,false)).toContain(preview.name);
        expect(ledger.preview(id)).toEqual(preview);
        expect(interact({...q,y:q.y+4})).toBe('');
        expect(interact(q)).toMatch(/Search/);
        expect(interact(q)).toBe('');
        expect(g.ui.toast).toHaveBeenCalledWith(q.name,preview.note,'f',5);
      }
      expect(ledger.run!.stage).toBe(contract.sites.length);
      const value=packValue(ledger.run!.bag);
      const exit=frostExits[i],{delay}=frostRoutes[i];
      expect(interact(exit)).toContain(delay+'s');
      expect(alert).toHaveBeenCalledTimes(i===2?0:1);
      elapse(delay-.5);
      expect(m.frostfall!.verdict()).toBeNull();
      elapse(.5);
      m.update(.05);
      expect(m.winner).toBe(m.player.team);
      expect(ledger.state.report).toMatchObject({result:'extracted',mission:contract.id,completed:true,value});
      expect(ledger.run).toBeUndefined();
      const after=readProfile(store);
      expect(after.xp).toBeGreaterThan(initial.xp);
      session.finish();
      m.ev.emit('matchEnd',m.winner);
      expect(readProfile(store)).toEqual(after);
    });

  it('cancels a convoy on leaving the ring and lets a pre-storm airlift finish',()=>{
    const {m,g,interact,move,elapse,ledger}=deploy();
    interact(convoy);
    elapse(9);
    move({...convoy,x:convoy.x+6});
    elapse(1);
    expect(g.ui.note).toHaveBeenCalledWith(expect.stringContaining('cancelled'));
    expect(m.frostfall!.verdict()).toBeNull();
    m.time=120;
    interact(airlift);
    elapse(6);
    expect(g.shiftWeather).toHaveBeenLastCalledWith('fog');
    elapse(10);
    m.update(.05);
    expect(ledger.state.report?.result).toBe('extracted');
  });

  it('keeps a whiteout on reload, protects sheltered players and leaves the service exit open',()=>{
    const a=deploy();
    a.interact(site('aid'));
    a.move(airlift);
    a.m.time=124;
    a.p.hp=63;a.p.kills=3;
    a.session.exposure=78;
    a.elapse(2);
    expect(a.p.stamina).toBeLessThanOrEqual(.48);
    expect(a.session.grounded).toBe(true);
    expect(a.interact(airlift)).toContain('grounded');
    a.elapse(16);
    expect(a.m.frostfall!.verdict()).toBeNull();
    window.dispatchEvent(new Event('pagehide'));
    const b=deploy(a.store);
    expect(b.ledger.run!.opened).toEqual(['aid']);
    expect(b.session.grounded).toBe(true);
    expect(b.session.exposure).toBe(a.session.exposure);
    expect(b.session.stats.kills).toBe(3);
    expect(b.session.stats.distance).toBeCloseTo(a.session.stats.distance);
    expect(b.p.hp).toBeCloseTo(a.p.hp);
    expect(b.p.pos.x).toBeCloseTo(airlift.x);
    expect(b.session.target.id).not.toBe('exit1');
    expect(b.interact(airlift)).toContain('grounded');
    b.interact(service);
    b.elapse(4);
    expect(b.session.exposure).toBeLessThan(a.session.exposure);
    b.m.update(.05);
    expect(b.ledger.state.report).toMatchObject({result:'extracted',completed:true,kills:3});
  });

  it('honors disabled weather changes and restores warmth at the protected yard',()=>{
    const {session,g,move,elapse}=deploy();
    g.settings.data.dynWeather=false;
    move(airlift);
    elapse(130);
    expect(session.grounded).toBe(false);
    expect(session.exposure).toBeGreaterThan(0);
    move(frostHaven);
    elapse(10);
    expect(session.exposure).toBe(0);
  });

  it('remembers the chosen route when suspending an expedition after the objective',()=>{
    const a=deploy();
    a.interact(site('aid'));
    a.session.waypoint='exit2';
    a.session.save();
    const b=deploy(a.store);
    expect(b.session.target.name).toBe(service.name);
    b.session.waypoint='';
    expect(b.session.target.name).toBe(convoy.name);
  });

  it('allows departure with a full pack even when a lost pack covers the entire exit',()=>{
    const a=deploy();
    a.interact(site('aid'));
    a.move(service);
    a.m.damage(a.p,500,null);
    a.m.update(.05);
    const b=deploy(a.store);
    expect(b.interact(service,false)).toContain('Recover');
    for(const address of frostSites.slice(0,8))b.interact(address);
    expect(b.ledger.run!.bag).toHaveLength(8);
    expect(b.interact(service)).toContain('quietly');
    b.elapse(4);
    b.m.update(.05);
    expect(b.ledger.state.report?.secured).toHaveLength(8);
    expect(b.ledger.state.death?.items).toHaveLength(1);
  });

  it('pays a courier once, drops unsecured loot on the correct floor, recovers and extracts',()=>{
    const a=deploy();
    a.interact(site('aid'));
    a.interact(frostCourier);
    expect(a.interact(frostCourier)).toContain('dispatched');
    const secured=a.ledger.run!.secured[0];
    const room=site('dispatch');
    a.interact(room);
    const item=a.ledger.run!.bag[0];
    a.m.damage(a.p,500,null);
    a.m.update(.05);
    expect(a.ledger.state.report).toMatchObject({result:'dead',secured:[secured],lost:[item]});
    const b=deploy(a.store);
    const cache=points(b.ledger.state).find(p=>p.id==='death')!;
    expect(cache.y).toBeCloseTo(room.y);
    expect(b.interact({...cache,y:8})).toBe('');
    expect(b.interact(cache)).toContain('Recover');
    expect(b.ledger.state.death).toBeUndefined();
    expect(b.ledger.run!.bag).toEqual([item]);
    b.interact(service);
    b.elapse(4);
    b.m.update(.05);
    expect(b.ledger.state.report).toMatchObject({result:'extracted',secured:[item],completed:false});
  });

  it('harvests a beast, persists its absence and lets a nearby scavenger take the last find',()=>{
    const a=deploy();
    a.move(convoy);
    const wild=a.m.frostfall!.wild,b=wild.beasts[0];
    wild.hit(a.p,9999,b.uid*4+3);
    expect(a.ledger.run!.bag).toHaveLength(1);
    a.m.ev.emit('frostHarvest',{id:'frost-'+b.uid});
    expect(a.ledger.run!.bag).toHaveLength(1);
    const resumed=deploy(a.store);
    expect(resumed.m.frostfall!.wild.beasts.some(q=>q.uid===b.uid)).toBe(false);
    resumed.m.damage(resumed.p,500,null);
    resumed.m.update(.05);
    const next=deploy(a.store),d=next.ledger.state.death!;
    next.m.teams[1][0].pos.set(d.x,d.y,d.z);
    next.elapse(26);
    expect(next.ledger.state.death).toBeUndefined();
    expect(next.g.ui.note).toHaveBeenCalledWith(expect.stringContaining('Ashborn'));
  });

  it('reports checkpoint and settlement failures without losing the retry or duplicating a payment',()=>{
    const {session,ledger,interact,elapse,m,store}=deploy();
    interact(site('aid'));
    store.fail=true;
    session.save();
    expect(session.error).toBeTruthy();
    interact(service);
    elapse(4);
    m.update(.05);
    expect(session.error).toBeTruthy();
    expect(ledger.state.report).toBeUndefined();
    expect(readProfile(store).xp).toBe(0);
    store.fail=false;
    session.finish();
    session.finish();
    expect(session.error).toBe('');
    expect(readProfile(store).xp).toBe(ledger.state.report!.xp);
    expect(ledger.state.report!.completed).toBe(true);
  });
});
