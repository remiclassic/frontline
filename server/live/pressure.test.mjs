import test from 'node:test';
import assert from 'node:assert/strict';
import {framePressure} from './squad.mjs';
test('admission ignores a single stall and waits for a healthy cadence after sustained load',()=>{
 const observe=framePressure();
 assert.deepEqual([0,48,108,156,204,260,320].map((t,i)=>observe(t,i*2000)),
 [false,false,false,false,true,true,false]);
});
test('disconnected party cannot hold other sessions behind its frozen clock',()=>{
 const observe=framePressure();
 observe(0,0);observe(40,2000);assert.equal(observe(80,4000),true);
 assert.equal(observe(80,4500,false),false);
 assert.equal(observe(80,9000,false),false);
 assert.equal(observe(140,11000),false);
});
