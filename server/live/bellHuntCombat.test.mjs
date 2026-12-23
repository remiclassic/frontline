// Run after generating the normal server fixtures. Both seats must damage
// the boss and one must complete the in-game harvest interaction.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {combat} from './bellCombat.mjs';
import {huntReader} from './bellHuntControls.mjs';

for(const [id,boss] of [['05','Thornback'],['D04','Frostfang'],['D05','Stonemaw']]){
  test('Ninth Bell input-only cooperative hunt · '+boss,{timeout:90000},t=>{
    const result=combat(id,0,543,huntReader);
    const detail=JSON.stringify(result);
    t.diagnostic(detail);
    assert.equal(result.won,true,detail);
    assert.equal(result.harvested,true,detail);
    assert.equal(result.reason,'Harvest secured');
    assert.equal(result.huntDamage.length,2);
    assert.ok(result.huntDamage.every(value=>value>0),detail);
    if(id!=='05')assert.equal(result.huntSites,3,detail);
  });
}
