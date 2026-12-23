import assert from 'node:assert/strict';
import {battlefield} from './generated/field.mjs';
import {arenaMaps} from './rules.mjs';

const failed=[];
const requested=process.argv.slice(2);
for(const players of [2,4,6,8])for(const map of requested.length?requested:arenaMaps){
  const seats=Array.from({length:players},(_,i)=>({id:'p'+i,ws:true,last:0}));
  const size=players/2;
  let sim;
  try{
    sim=battlefield(seats,true,undefined,true,true,map);
    const m=sim.match;
    assert.equal(m.battle.map,map);
    const rows=sim.view();
    for(let i=0;i<size;i++){
      assert.equal(rows[i][4],0);
      assert.equal(rows[i+size][4],1);
      assert.ok(Math.abs(rows[i+size][1]-rows[i][1]-44)<.01);
      assert.equal(rows[i+size][2],rows[i][2]);
    }
    for(let tick=1;tick<=30;tick++)sim.step(tick);
    assert.ok(sim.pack().length);
    assert.ok(m.soldiers.every(s=>s.state==='alive'&&!s.swimming));
    console.log(map,players,'OK');
  }catch(e){console.error(map,players,e.message);failed.push([map,players]);}
  finally{sim?.dispose();}
}
assert.deepEqual(failed,[]);
