import { describe, expect, it } from 'vitest';
import { commit, readProfile } from '../src/loot/Store';
import { explored, fieldOrder, resolveTrail, trailStep, trails, trailFor } from '../src/core/TideAtlas';
import { regions } from '../src/core/Realm';
import { Match } from '../src/sim/Match';
import { frontierBattle, regionsFor } from '../src/sim/FrontierRules';
import { TrailEncounter } from '../src/sim/TrailEncounter';
import { WATER_Y } from '../src/world/Layout';
import { seed, world } from './harness';

describe('Tidewater atlas',()=>{
  it('persists all 27 finds and a single capstone with the field locker',()=>{
    const map=new Map<string,string>(),store={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>map.set(k,v)};
    for(const [i,t] of trails.entries()){
      expect(t.maps[0]).toBe(regions[i]);
      expect(t.maps.every(m=>trailFor(m)===t)).toBe(true);
      expect(regionsFor(t.mode)).toContain(t.maps[0]);
      for(let n=0;n<3;n++){
        expect(trailStep(t,readProfile(store))).toBe(n);
        const find=()=>commit(p=>resolveTrail(p,t,n),undefined,store);
        const r=find();
        expect(r.ok,r.message).toBe(true);
        expect(find().ok).toBe(false);
      }
    }
    const p=readProfile(store);
    expect(p.revision).toBe(27);
    expect(p.rep.tidewater).toBe(27);
    expect(explored(p)).toBe(9);
    expect(p.receipts['tide-cartographer']).toBe(1);
    expect([...p.items,...p.pending].some(i=>i.set==='hunter'&&i.rarity===6)).toBe(true);
  });
  it.each(trails)('$name has working field triggers, completion and recovery',t=>{
    const o=fieldOrder(t),w=world(o.map);
    seed(53212);
    const m=new Match(w.terrain,w.col,w.nav,{playerClass:'rifleman',playerTeam:0,training:false,
      battle:{...frontierBattle(o),seed:53212},frontier:o},w.builder.vehicleSpawns,w.builder.dyn);
    try{
      expect(m.deployPlayer('hq')).toBe(true);
      const f=m.frontier!,p=m.player,paid:number[]=[];
      const trail=f.trail=new TrailEncounter(f,t,0,n=>{paid.push(n);return {ok:true,message:'XP'}},()=>{});
      const tick=(seconds:number)=>{for(let i=0;i<seconds*20;i++)trail.update(.05)};
      expect(trail.target.y).toBeGreaterThan(WATER_Y);
      expect(m.nav.isBlocked(trail.target.x,trail.target.z)).toBe(false);
      const foe=m.teams[1][0];m.spawn(foe,'hq');
      for(const [step,{task}] of t.steps.entries()){
        expect(trail.index).toBe(step);
        if(task==='drive'){
          p.pos.copy(trail.target);tick(2);expect(trail.index).toBe(step);
          const v=m.vehicles.find(v=>v.type==='rover'&&v.team===0)??m.vehicles.find(v=>v.team===0);
          expect(v).toBeDefined();expect(m.enterVehicle(p,v!)).toBe(true);
        }
        if(task==='duel'){
          tick(.1);m.ev.emit('kill',{attacker:foe,target:foe});tick(.1);
          expect(trail.index).toBe(step);
          const target=m.teams[1].find(s=>s.name==='Marshal Vesper'||s.name==='Ivory Standard')!;
          expect(target).toBeDefined();m.ev.emit('kill',{attacker:p,target});
        }
        if(task==='recover')m.ev.emit('wildPickup',f.sites[0]);
        if(task==='hunt')f.kills.razorbug=2;
        if(task==='boss')f.kills.stonemaw=1;
        if(task==='escape'){
          p.spawnCount++;p.pos.copy(f.exits[0].pos);tick(.1);
          expect(trail.index).toBe(step);
          p.pos.copy(trail.target);tick(.1);
        }
        if(task==='race'){
          (p.vehicle??p).pos.lerp(trail.target,.5);
          tick(170);expect(trail.label).toContain('restart');
          (p.vehicle??p).pos.copy(trail.target);tick(.1);
        }
        if(p.vehicle&&!['race','drive'].includes(task))m.exitVehicle(p);
        (p.vehicle??p).pos.copy(trail.target);
        if(t.id==='sun'&&task==='beacon'){
          p.yaw=0;tick(6);expect(trail.index).toBe(step);
          p.yaw=-Math.PI/2;tick(2);p.yaw=Math.PI;
        }
        tick(task==='hold'?19:task==='race'||task==='duel'?0.2:6.1);
        expect(trail.index,task+' · '+trail.label).toBe(step+1);
      }
      tick(1);expect(paid).toEqual([0,1,2]);
    }finally{m.disposeBattleObjects()}
  },30000);
});
