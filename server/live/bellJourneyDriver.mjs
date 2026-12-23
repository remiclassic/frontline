// Only loaded by bellJourneyPreload.mjs inside an isolated test worker.
// Retain the live squad worker's seat handling, end condition and postMessage.
import {battlefield as create} from './generated/field.mjs';
import {workerData} from 'node:worker_threads';
import assert from 'node:assert/strict';

export function battlefield(seats,first,op,...options){
  const id=op.chapter.story;
  let state=op.seed;
  Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const sim=create(seats,first,op,...options),m=sim.match;
  // Keep snapshots and dynamic module imports off the simulation RNG stream.
  let nextRandom=state;
  const actors=m.teams[op.side].slice(0,2);
  assert.equal(seats.length,2);
  assert.ok(actors.every(s=>s.isPlayer));
  let room,readers;
  // rules.mjs imports the entry module squad.mjs. Load controllers after
  // module evaluation to avoid an asynchronous import cycle.
  const ready=async()=>{
    const {Room}=await import('./rules.mjs');
    room=new Room();room.phase='play';room.mode='front';room.op=op;
    const controller=m.hunt?(await import('./bellHuntControls.mjs')).huntReader:
      id==='16'?(await import('./bellTitanControls.mjs')).titanReader:(await import('./bellCombat.mjs')).reader;
    readers=actors.map((s,i)=>controller(m,s,i,id));
  };
  // Accelerate the wall clock only. The game continues at fixed 1/30 s
  // simulation steps. Yield to worker messages and publish regular snapshots.
  const schedule=globalThis.setTimeout;
  globalThis.setTimeout=(callback,ms,...args)=>{
    if(callback.name!=='advance')return schedule(callback,ms,...args);
    if(!room)return setImmediate(async()=>{await ready();callback();});
    if(!sim.over)return setImmediate(callback);
  };
  const step=sim.step;
  sim.step=tick=>{
    state=nextRandom;
    assert.ok(tick<=36000,id+' exceeded 20 simulated minutes');
    room.tick=tick-1;
    for(const [i,p] of seats.entries()){
      room.input(p,{controls:readers[i](tick-1)});
      assert.ok(p.controls&&p.last===tick-1);
    }
    const score=step(tick);
    nextRandom=state;
    workerData.stride=sim.over?1:tick<12?2:60;
    return score;
  };
  return sim;
}
