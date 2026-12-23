// Heavy input-only checks. Invoke directly after the normal server build.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {combat} from './bellCombat.mjs';
for(const [id,field=0,seed=543] of [
  ['01'],['02'],['03'],['04',0,42],['06',0,42],['07'],['08'],['08',1],['09',0,42],['10'],['11'],['12'],['13'],['14'],['15'],
  ['D01',0,42],['D02'],['D02',1],['D03'],['D06'],['D07'],['D08'],['D09'],['D10'],['D11'],['D12']
]){
  test('Ninth Bell input-only victory '+id+' field '+(field+1),{timeout:90000},()=>{
    const result=combat(id,field,seed);
    assert.equal(result.won,true,JSON.stringify(result));
    if(id==='D08'){
      assert.equal(result.sailedTogether,true);
      assert.deepEqual(result.progress,[100,100]);
    }else if(id==='07'||id==='14'){
      assert.equal(result.extracted,true);
      assert.ok(result.banked.every(value=>value>0),JSON.stringify(result));
    }else assert.ok(result.kills.every(k=>k>0),JSON.stringify(result));
    assert.ok(result.tick>30&&result.reason);
  });
}
