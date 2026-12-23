import test from 'node:test';
import assert from 'node:assert/strict';
import {combat} from './bellCombat.mjs';
import {titanReader} from './bellTitanControls.mjs';

test('Ninth Bell 16 · two Captains escort the Colossus to Titan Sanctuary with player inputs',()=>{
  const result=combat('16',0,543,titanReader);
  assert.equal(result.won,true,JSON.stringify(result));
  assert.equal(result.reason,'Titan Sanctuary secured');
  assert.equal(result.kills.length,2);
  assert.ok(result.kills.every(k=>k>0),'Both Captains must participate in combat');
  assert.ok(result.tickets[0]>0);
});
