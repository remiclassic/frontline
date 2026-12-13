/**
 * Opt-in Wild Frontiers balance run. Execute with
 * npx vitest run --config tools/vitest.balance.config.ts tools/frontier.sim.ts --silent=false --reporter=verbose
 * FRONTIER_RUNS=valley:5:942:0:2:6,coast:15:734:1:2:20 selects map, minutes, seed,
 * player team, difficulty and army size. Append :titan, :hold etc. for variants.
 * FRONTIER_RUNS=operations sweeps every operation. The human slot stays undeployed.
 * No renderer or browser storage. Timings include AI and director, exclude saves.
 * Default 60 Hz. Set FRONTIER_DT to 0.1 for a quick sweep.
 */
import { expect, it } from 'vitest';
import { cleanup, sane, seed, world } from '../tests/harness';
import { cargoMass, cargoValue, type Cargo } from '../src/core/FrontierGoods';
import { frontierRecipes, frontierRequirement } from '../src/core/FrontierForge';
import { settleFrontier } from '../src/core/FrontierSave';
import { loadHunter, validHunter } from '../src/core/Hunts';
import { defaultFrontier, frontierBattle, OPERATIONS, regionsFor, type FrontierMode } from '../src/sim/FrontierRules';
import { Match } from '../src/sim/Match';
import type { Soldier } from '../src/sim/Soldier';

const cases=process.env.FRONTIER_RUNS==='operations'?(Object.keys(OPERATIONS) as FrontierMode[]).map((mode,i)=>{
  const map=mode==='lost'?'jungle':mode==='salvage'?'iron':regionsFor(mode)[0];
  return [map,mode==='royal'?30:5,1017+i,i%2,2,12,mode].join(':');
}):(process.env.FRONTIER_RUNS??
  'valley:5:942:0:2:6,valley:5:942:1:2:6,valley:5:942:0:2,valley:5:942:1:2,valley:5:942:0:2:20,valley:5:942:1:2:20,coast:15:734:0:2,frost:5:631:1:4,valley:60:337:0:2').split(',');
const dt=Number(process.env.FRONTIER_DT??1/60);
const round=(x:number)=>Math.round(x*1000)/1000;
const sum=(bag:Cargo)=>Object.values(bag).reduce((n,x)=>n+x,0);

for(const entry of cases)it('Wild Frontiers · '+entry,()=>{
  const [map,min,sd,t,diff,size='12',variant='resource']=entry.split(':');
  const mode=variant as FrontierMode;
  const minutes=Number(min),team=Number(t),difficulty=Number(diff);
  const order={...defaultFrontier,map,minutes,team,difficulty,teamSize:Number(size),mode};
  expect(dt>0&&dt<=.1).toBe(true);
  const w=world(map,undefined,true);
  seed(Number(sd));
  const m=new Match(w.terrain,w.col,w.nav,{playerClass:'rifleman',playerTeam:team,training:false,
    battle:{...frontierBattle(order),seed:Number(sd)},frontier:order},w.builder.vehicleSpawns,w.builder.dyn);
  const f=m.frontier!,id='bench-'+sd,death=[0,0],deliveries=[0,0],hunts=[0,0],first=[0,0],last=[0,0];
  const couriers=m.teams.map(soldiers=>soldiers.filter(s=>f.runners.has(s)).length);
  const primary=[0,0];
  const species:Record<string,number>={},peak={beasts:0,sites:0,carriers:0,lootPiles:0};
  let save='',banksChanged=false,checkpointMs=0,dropUnits=0,droppedPacks=0,peakStepAt=0,maxTick=0;
  const store={getItem:()=>save||null,setItem:(_k:string,v:string)=>{save=v;}};
  const ticks:number[]=[];
  const settle=(final:boolean)=>{
    const start=performance.now();
    const ok=settleFrontier({id,map,team,banks:f.banks,xp:f.xp,kills:f.kills,seen:[...f.seen],final},store);
    checkpointMs=Math.max(checkpointMs,performance.now()-start);
    if(!ok)throw Error('Checkpoint failed at '+m.time);
    banksChanged=false;
  };
  const kill=f.wild.opts.onKill,loose=()=>f.sites.reduce((n,q)=>q.kind==='beast'?n+q.count:n,0);
  f.wild.opts.onKill=(b,s)=>{
    hunts[s.team]++;
    species[b.id]=(species[b.id]??0)+1;
    const before=loose();
    kill(b,s);
    dropUnits+=loose()-before;
  };
  const spill=f.spill.bind(f);
  f.spill=carrier=>{
    if(sum(f.carried.get(carrier)??{}))droppedPacks++;
    spill(carrier);
  };
  m.ev.on('dead',({target}:{target:Soldier})=>death[target.team]++);
  m.ev.on('wildBank',({s}:{s:Soldier})=>{
    deliveries[s.team]++;
    first[s.team]||=Math.round(m.time);
    last[s.team]=Math.round(m.time);
    if(f.contracts[0].amount(f.banks[s.team])>=f.contracts[0].target)primary[s.team]||=Math.round(m.time);
    banksChanged=true;
  });
  try{
    const timeline=[];
    let sample=0,mark=minutes*6;
    for(let i=0;i<(minutes*60+1)/dt&&!m.over;i++){
      const start=performance.now();
      m.update(dt);
      const elapsed=performance.now()-start;
      ticks.push(elapsed);
      if(elapsed>maxTick){maxTick=elapsed;peakStepAt=m.time;}
      if(banksChanged)settle(false);
      if(m.time>=sample){
        sample+=1;
        const issue=sane(m);
        if(issue)throw Error(issue+' at '+m.time);
        for(const b of f.wild.beasts)if(!Number.isFinite(b.pos.lengthSq()+b.hp))throw Error('Invalid creature '+b.id);
        peak.beasts=Math.max(peak.beasts,f.wild.beasts.length);
        peak.sites=Math.max(peak.sites,f.sites.length);
        peak.carriers=Math.max(peak.carriers,f.carried.size);
        peak.lootPiles=Math.max(peak.lootPiles,f.sites.filter(q=>q.kind==='drop'||q.kind==='beast').length);
        if(m.time>=mark-.01){
          timeline.push({sec:Math.round(sample-1),scores:f.scores.slice(),tickets:m.tickets.slice()});
          mark+=minutes*6;
        }
      }
    }
    settle(true);
    const h=loadHunter(store),record=h.frontier!;
    expect(sane(m)).toBe('');
    expect(m.over).toBe(true);
    expect(m.time).toBeCloseTo(m.duration,0);
    expect(validHunter(h)).toBe(true);
    expect(record.stock).toEqual(f.banks[team]);
    expect(record.rival).toEqual(f.banks[1-team]);
    if(mode==='resource')expect(f.scores).toEqual(f.banks.map(cargoValue));
    const values=f.keeps.some(k=>!k)?f.keeps:f.scores;
    expect(m.winner).toBe(values[0]===values[1]?-1:values[0]>values[1]?0:1);
    ticks.sort((a,b)=>a-b);
    console.log(JSON.stringify({
      entry,teamSize:order.teamSize,couriers,primary,dt,winner:m.winner,reason:m.endReason,minutes,seed:Number(sd),tickets:m.tickets,
      scores:f.scores,keeps:f.keeps,freight:f.freight,deliveries,first,last,death,hunts,species,dropUnits,droppedPacks,peak,
      stockUnits:f.banks.map(sum),stockKg:f.banks.map(cargoMass),banks:f.banks,bytes:Buffer.byteLength(save),
      recipesReady:frontierRecipes.filter(r=>!frontierRequirement(h,r)).length,
      simulationMs:{mean:round(ticks.reduce((a,b)=>a+b,0)/ticks.length),p95:round(ticks[Math.floor(.95*ticks.length)]),
        max:round(maxTick),peakAtSecond:round(peakStepAt),maxCheckpoint:round(checkpointMs)},timeline
    }));
    if(process.env.FRONTIER_RUNS==='operations')expect(f.scores.every(s=>s>0)).toBe(true);
  }finally{cleanup(w,m);}
});
