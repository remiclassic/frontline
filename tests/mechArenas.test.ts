import { describe, expect, it } from 'vitest';
import { MECH_MODE_IDS, MECH_POWER, MECH_WRECKS, MODE_IDS } from '../src/config';
import { fieldBattle, fieldModes, fitsMode } from '../src/core/Battlefields';
import { legalRound } from '../src/core/Rotation';
import { MAPS, MAP_IDS, MECH_MAP_IDS } from '../src/world/maps';
import { ARENA_PIECES } from '../src/world/maps/mechArenas';
import { amberStride } from '../src/world/atlas/Amber';
import { layersFor } from '../src/world/Layers';
import { cleanup, match, pathLength, run, sane, seed, world } from './harness';

it('keeps mech arenas and standard battlefield rosters separate',()=>{
  expect(MECH_MAP_IDS).toEqual(['brassworks','starfrost','amber']);
  for(const map of MAP_IDS) for(const mode of MECH_MODE_IDS) expect(fitsMode(MAPS[map],mode)).toBe(false);
  for(const map of MECH_MAP_IDS) {
    const def=MAPS[map];
    expect(fieldModes(def)).toEqual(MECH_MODE_IDS);
    expect(layersFor(def).map(l=>l.id)).toEqual(['standard']);
    for(const mode of MODE_IDS)expect(fitsMode(def,mode)).toBe(false);
    for(const mode of MECH_MODE_IDS) {
      expect(fitsMode(def,mode)).toBe(true);
      expect(legalRound({map,mode})).toBe(false);
      expect(fieldBattle(map,mode)).toMatchObject({map,mode,teamSize:6,wildlife:false,vehicles:false,events:false,respawn:true});
      expect(fieldBattle(map,mode,true).teamSize).toBe(4);
    }
  }
});

it('runs the Amber crane and vents on the match clock and keeps bypass lanes clear',()=>{
  const {builder,terrain}=world('amber');
  expect(terrain.heightAt(0,257)-terrain.heightAt(0,0)).toBeGreaterThan(45);
  expect(Math.abs(terrain.heightAt(0,-109)-terrain.heightAt(0,109))).toBeLessThan(1);
  const crane=builder.scenery.getObjectByName('Skyline · Amber Crucible')!;
  builder.furnace!(19);
  const timer=builder.scenery.getObjectByName('Furnace countdown')!;
  expect(timer.visible).toBe(true);
  const yaw=crane.rotation.y;
  builder.furnace!(24);
  expect(timer.visible).toBe(false);
  expect(crane.rotation.y).not.toBe(yaw);
  for(const z of [-29,29]){
    expect(amberStride(19,0,z)).toBe(1);
    expect(amberStride(24,0,z)).toBeLessThan(1);
    for(const side of [-1,1]){
      expect(amberStride(27,10.5*side,z)).toBe(1);
      expect(amberStride(27,14*side,z)).toBeLessThan(1);
    }
    expect(amberStride(24,24,z)).toBe(1);
    expect(amberStride(32,0,z)).toBe(1);
  }
  builder.furnace!(0);
});

describe.each(MECH_MAP_IDS)('mech arena %s',id=>{
  it('has solid cover, a moving landmark, open spawn pads and clear vehicle routes to all three relays',()=>{
    const w=world(id),{def,nav,builder}=w;
    expect(builder.vehicleSpawns).toEqual([]);
    expect(builder.flags).toHaveLength(3);
    const animate=id==='amber'?builder.furnace:builder.animateLandmarks;
    expect(animate).toBeTypeOf('function');
    animate!(.1);
    const skyline=builder.scenery.getObjectByName('Skyline · '+def.name);
    expect(skyline).toBeDefined();
    let clearance=Infinity;
    for(const [x,z,width,depth] of ARENA_PIECES[id]) {
      expect(nav.vehicleBlocked(x,z)).toBe(true);
      for(const lane of def.roads)for(let i=1;i<lane.length;i++){
        const [x0,z0]=lane[i-1],[x1,z1]=lane[i];
        const n=Math.ceil(Math.hypot(x1-x0,z1-z0));
        for(let k=0;k<n;k++){
          const dx=Math.abs(x0+(x1-x0)*k/n-x)-width/2;
          const dz=Math.abs(z0+(z1-z0)*k/n-z)-depth/2;
          clearance=Math.min(clearance,Math.max(dx,dz));
        }
      }
    }
    expect(clearance).toBeGreaterThanOrEqual(4);
    for(const hq of def.hq){
      for(const offset of [-9,0,9])for(const dz of [-8,0,8])expect(nav.vehicleBlocked(hq.x+offset,hq.z+dz)).toBe(false);
      for (const {x,z} of def.objectives) {
        expect(nav.vehicleBlocked(x,z)).toBe(false);
        const path=nav.findPath(hq.x,hq.z,x,z,true);
        expect(nav.lastPartial).toBe(false);
        expect(path.length).toBeGreaterThan(0);
        // Amber's staging pads are 248 m from centre, with the outer
        // relays a further 109 m off axis and a furnace bank in the way.
        expect(pathLength(path,hq.x,hq.z)).toBeLessThan(id==='amber'?340:260);
        expect(Math.hypot(path.at(-2)!-x,path.at(-1)!-z)).toBeLessThan(5);
      }
    }
  });

  it.each(MECH_MODE_IDS)('runs %s with one walker per pilot, both teams engaging and no dismounted troops',mode=>{
    seed(892);
    const w=world(id),m=match(w,fieldBattle(id,mode));
    try {
      expect(m.deployPlayer('hq')).toBe(true);
      expect(m.vehicles).toHaveLength(12);
      expect(m.vehicles.every(v=>!!v.mech)).toBe(true);
      expect(m.objectives).toHaveLength(mode==='mechclash'?0:3);
      run(m,2);
      expect(m.soldiers.every(s=>s.vehicle?.mech && s.state==='alive')).toBe(true);
      run(m,83);
      expect(sane(m)).toBe('');
      expect(m.soldiers.every(s=>s.state==='dead'||s.vehicle?.mech)).toBe(true);
      for(const team of m.teams)expect(team.some(s=>s.kills>0)).toBe(true);
      if(mode==='mechclash')expect(Math.min(...m.tickets)).toBeLessThan(MECH_WRECKS);
      else expect(m.objectives.some(o=>o.owner!==-1)).toBe(true);
      for(let seconds=85;seconds<=600&&!m.over;seconds+=5){
        if(m.player.state==='dead'&&m.player.respawnT<=0)m.deployPlayer('hq');
        run(m,5);
      }
      expect(m.over).toBe(true);
      expect(sane(m)).toBe('');
      expect(m.vehicles).toHaveLength(12);
      expect(Math.min(...m.tickets)).toBeLessThan(m.ticketsStart);
      expect(m.mode.summary?.(m)).toBeTruthy();
    } finally { cleanup(w,m); }
  });
});

it('counts a wreck immediately in Clash and never double-charges it on redeployment',()=>{
  const w=world('brassworks'),m=match(w,fieldBattle('brassworks','mechclash'));
  try {
    m.deployPlayer('hq');
    const v=m.player.vehicle!;
    m.damageVehicle(v,v.spec.hp*2,null);
    expect(m.tickets).toEqual([MECH_WRECKS-1,MECH_WRECKS]);
    m.player.respawnT=0;
    m.deployPlayer('hq');
    expect(m.tickets[0]).toBe(MECH_WRECKS-1);
    m.tickets[0]=1;
    m.damageVehicle(m.player.vehicle!,v.spec.hp*2,null);
    expect(m.mode.verdict(m)?.winner).toBe(1);
  }finally {cleanup(w,m);}
});

it('requires two relays to drain power and doubles the rate with three',()=>{
  const w=world('starfrost'),m=match(w,fieldBattle('starfrost','mechcontrol'));
  try {
    m.objectives[0].owner=0;
    m.mode.tick(m,5);
    expect(m.tickets).toEqual([MECH_POWER,MECH_POWER]);
    m.objectives[1].owner=0;
    m.mode.tick(m,5);
    expect(m.tickets[1]).toBe(MECH_POWER-5);
    m.objectives[2].owner=0;
    m.mode.tick(m,5);
    expect(m.tickets[1]).toBe(MECH_POWER-15);
    m.mode.tick(m,MECH_POWER);
    expect(m.mode.verdict(m)?.winner).toBe(0);
  }finally {cleanup(w,m);}
});
