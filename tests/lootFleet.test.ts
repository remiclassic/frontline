import { describe, expect, it } from 'vitest';
import { DEFAULT_MECH, MECH_FRAMES } from '../src/core/Mechs';
import { acquire, applyAction, costOf, roll } from '../src/loot/Economy';
import { Fleet, systems, validGarage } from '../src/loot/Fleet';
import { decodeProfile, newProfile, validProfile } from '../src/loot/Store';
import { Vehicle, VEHICLE_SPECS, type VehicleType } from '../src/sim/Vehicle';
import type { Match } from '../src/sim/Match';
import { MechBay } from '../src/sim/MechBay';
import type { Soldier } from '../src/sim/Soldier';
import { garageSystems } from '../src/ui/LockerFleet';

function sortie(type:VehicleType,id:string,parts:string[],competitive=false){
  const p=newProfile('workshop');
  p.credits=500;p.materials.scrap=p.materials.tech=p.materials.alloy=20;
  for(const part of parts)applyAction(p,{type:'refit',id,part});
  const v=new Vehicle(1,{type,team:0,x:0,z:0,yaw:0});
  if(id==='assault')v.mech={...DEFAULT_MECH};
  const player={vehicle:v,isPlayer:true,state:'alive',team:0} as Soldier;
  v.seats[0]=player;
  const fleet=new Fleet(p,competitive);
  const marks:unknown[]=[];
  const m={player,time:0,fleet,teams:[[],[]],smoked:()=>false,
    col:{raycast:()=>false},terrain:{raycast:()=>Infinity},
    addMark:(...args:unknown[])=>marks.push(args),notice:()=>{},ev:{emit:()=>{}},
    repairVehicle:(car:Vehicle,amount:number)=>{car.hp=Math.min(car.spec.hp,car.hp+amount);return 'hull';},
  } as unknown as Match;
  const tick=(dt=1/60)=>{m.time+=dt;fleet.tick(m,dt);};
  return {p,v,m,player,tick,fleet,marks};
}
describe('Specialized fleet modules',()=>{
  it('charges once, shares a discovered option, rejects incompatible or malformed saves and preserves older profiles',()=>{
    const p=newProfile('crew');
    expect(validProfile(p)).toBe(true);
    const action={type:'refit' as const,id:'truck',part:'springs'};
    const cost=costOf(p,action),amount=p.credits;
    applyAction(p,action);
    expect(p.credits).toBe(amount-cost.credits!);
    expect(costOf(p,action)).toEqual({});
    expect(()=>applyAction(p,{...action,id:'heli'})).toThrow();
    expect(()=>applyAction(p,{...action,part:'__proto__'})).toThrow();
    applyAction(p,{...action,id:'apc'});
    expect(p.credits).toBe(amount-cost.credits!);
    expect(p.garage!.rigs.apc.drive).toBe('springs');
    applyAction(p,action);
    expect(p.garage!.rigs.truck).toBeUndefined();
    expect(decodeProfile(JSON.stringify(p))?.garage).toEqual(p.garage);
    expect(validGarage({unlocked:['springs','springs'],rigs:{}})).toBe(false);
    expect(validGarage({unlocked:['springs'],rigs:{apc:{utility:'springs'}}})).toBe(false);
    expect(validGarage({unlocked:[],rigs:{apc:{drive:'springs'}}})).toBe(false);
    expect(validGarage({unlocked:['springs'],rigs:{scout:{drive:'springs'}}})).toBe(false);
    p.credits=0;
    expect(()=>applyAction(p,{...action,part:'sensor'})).toThrow();
    expect(p.garage!.unlocked).toEqual(['springs']);
  });
  it('discovers distinct permanent modules from mechanical drops and renders only compatible choices',()=>{
    const p=newProfile('garage');
    for(let n=0;n<6;n++)acquire(p,roll(p,'Objective','drop'+n,{slot:'mechSystem',rarity:2}));
    expect(p.garage?.unlocked).toHaveLength(6);
    expect(validProfile(p)).toBe(true);
    expect(garageSystems(p,'assault')).toContain('Clockwork relay');
    expect(garageSystems(p,'truck')).toContain('Outrider panniers');
    expect(garageSystems(p,'heli')).not.toContain('Ridge suspension');
    expect(garageSystems(p,'assault')).not.toContain('Rescue seats');
  });
  it('changes steering only for the pilot and does not mutate the original specs',()=>{
    const {v,player,tick}=sortie('apc','apc',['springs']);
    const before=v.spec;
    tick();
    expect(v.spec.accel).toBeCloseTo(before.accel*1.2);
    expect(v.spec.turn).toBeCloseTo(before.turn*1.08);
    expect(before).toBe(VEHICLE_SPECS.apc);
    player.vehicle=null;
    v.seats[0]=null;
    tick();
    expect(v.spec).toBe(before);
  });
  it('adds capacity without generating construction cargo and restores wounded passengers in motion',()=>{
    const {v,fleet,tick}=sortie('truck','truck',['freight']);
    const initial=v.cargo;
    tick();
    expect(fleet.freight(v)).toBe(40);
    expect(v.cargoCap).toBe(initial*1.25);
    expect(v.cargo).toBe(initial);
    const bus=sortie('rover','rover',['transit']);
    const passenger={state:'alive',hp:96} as Soldier;
    bus.v.seats[1]=passenger;
    bus.tick(1);expect(passenger.hp).toBe(96);
    bus.v.speed=4;bus.tick(1);expect(passenger.hp).toBe(98);
    bus.tick(4);expect(passenger.hp).toBe(100);
  });
  it('keeps shield damage across swaps, honors recharge time and never powers competitive builds',()=>{
    const {v,player,fleet,tick}=sortie('tank','tank',['shield']);
    tick(1);
    expect(fleet.absorb(v,100)).toBe(0);
    v.seats[0]=null;tick(1);v.seats[0]=player;tick(1);
    expect(fleet.absorb(v,100)).toBeCloseTo(8);
    tick(13);
    expect(fleet.absorb(v,100)).toBe(100);
    tick(14);
    expect(fleet.absorb(v,100)).toBe(0);
    const normalized=sortie('tank','tank',['shield','springs','woodland'],true);
    normalized.tick();
    expect(normalized.fleet.absorb(normalized.v,100)).toBe(100);
    expect(normalized.v.spec).toBe(VEHICLE_SPECS.tank);
    expect(normalized.fleet.palette(normalized.v)).toEqual(systems.woodland.colors);
  });
  it('respects repair delay, scan visibility and scanner cooldown',()=>{
    const rig=sortie('tank','tank',['repair']);
    rig.v.hp=700;rig.tick(3);expect(rig.v.hp).toBe(700);
    rig.tick(1);expect(rig.v.hp).toBeCloseTo(736);
    rig.v.speed=10;rig.tick(4);expect(rig.v.hp).toBeCloseTo(736);
    const {m,tick,marks}=sortie('rover','rover',['sensor']);
    const rival={state:'alive',pos:{x:10,y:0,z:1}} as Soldier;
    m.teams[1].push(rival);
    m.smoked=()=>true;tick(1);expect(marks).toHaveLength(0);
    m.smoked=()=>false;tick(8);expect(marks).toHaveLength(1);
    tick(1);expect(marks).toHaveLength(1);
    rival.pos.x=90;tick(8);expect(marks).toHaveLength(1);
  });
  it('keeps the pilot’s crest and charm while applying a frame-specific livery and cooldown',()=>{
    const {v,m,fleet}=sortie('apc','assault',['relay','ice']);
    expect(fleet.mechPaint(DEFAULT_MECH)).toEqual({...DEFAULT_MECH,paint:'ivory'});
    expect(fleet.mechPaint({...DEFAULT_MECH,frame:'support'}).paint).toBe(DEFAULT_MECH.paint);
    const bay=Object.assign(Object.create(MechBay.prototype),{m});
    expect(bay.activate(v)).toBe(true);
    expect(v.abilityReady).toBeCloseTo(MECH_FRAMES.assault.cooldown*.85);
  });
});

