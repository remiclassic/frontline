import assert from 'node:assert/strict';
import {battlefield,allowed} from './generated/field.mjs';
import {versusModes,squadFrame} from './rules.mjs';

// Reuse one headless process, discarding each terrain before building the next.
const selected=process.argv.slice(2).filter(s=>!s.startsWith('--'));
const fogOnly=process.argv.includes('--fog');
const failures=[];
let tested=0;
for(const [map,modes] of Object.entries(allowed)){
  if(selected.length&&!selected.includes(map))continue;
  for(const mode of modes.filter(m=>versusModes.includes(m)&&(!fogOnly||m==='raas'||m==='caches'))){
    let sim;
    try{
      const seats=Array.from({length:8},(_,i)=>({id:'p'+i,ws:true,last:0}));
      sim=battlefield(seats,true,{map,mode,seed:42,versus:true});
      for(let n=1;n<=6;n++)sim.step(n);
      const state={players:sim.view(),world:sim.world()};
      assert.equal(sim.match.battle.mode,mode);
      assert.equal(state.world.op.map,map);
      assert.deepEqual(state.players.slice(0,8).map(q=>q[4]),[0,0,0,0,1,1,1,1]);
      for(const team of [0,1]){
        const {world}=JSON.parse(JSON.stringify(squadFrame(state,team)));
        assert.ok(world.panels[team*4]);
        assert.equal(world.panels[(1-team)*4],null);
        assert.equal(world.orders[1-team],null);
        assert.ok(world.spawns);
      }
      tested++;
    }catch(e){failures.push({map,mode,why:e.message});console.error(map,mode,e.message);}
    finally{sim?.dispose();}
  }
  if(global.gc)global.gc();
  console.log(map,tested);
}
assert.deepEqual(failures,[]);
assert.ok(tested);
