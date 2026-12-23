import {expect,it} from 'vitest';
import {battlefield} from '../server/live/field';
import {bellMission,freshBell} from '../src/sim/BellRun';
import {journey,syncJourney} from '../src/sim/LiveExpedition';
import {storyMap} from '../src/sim/LiveCampaign';
import {MAPS} from '../src/world/maps';
import type {Operation} from '../src/sim/LiveInfantry';

it('keeps both Captains above water and restores the Pearl Landing once on reconnect',()=>{
  const op={...bellMission({...freshBell(),id:'D08',stage:'battle'}),seed:543} as Operation;
  expect(storyMap(op.chapter)?.pearlSound).toBe(true);
  expect(storyMap({id:'bell-fields',index:8,reserves:0,supplies:0})?.pearlSound).toBe(true);
  expect(MAPS.coast.pearlSound).toBeFalsy();
  const seats=['host','guest'].map(id=>({id,ws:true,last:0,dx:0,dz:0,action:false,aid:0}));
  const sim=battlefield(seats,true,op);
  try{
    const m=sim.match,route=m.scenario!.journey!;
    for(const s of m.teams[0].slice(0,2)){
      expect(s.pos.y).toBeGreaterThan(0);
      expect(m.terrain.heightAt(s.pos.x,s.pos.z)).toBeLessThan(0);
    }
    const deck=route.fittings.length;
    expect(journey(m)).toBeUndefined();
    syncJourney(m,{pier:true});
    const landing=route.fittings.length,colliders=m.col.all.length;
    expect(landing).toBeGreaterThan(deck);
    expect(route.reached).toBe(true);
    expect(sim.world().expedition).toEqual({pier:true});
    syncJourney(m,sim.world().expedition);
    expect(route.fittings).toHaveLength(landing);
    expect(m.col.all).toHaveLength(colliders);
  }finally{sim.dispose();}
},30000);
