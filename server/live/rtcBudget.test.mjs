import test from 'node:test';
import assert from 'node:assert/strict';
import {budget} from './rtcBudget.mjs';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('delayed usage reports, active relay exposure, shutdown and restart',t=>{
 const dir=mkdtempSync(join(tmpdir(),'rtc-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const env={CF_CONTROL_FILE:join(dir,'control'),CF_USAGE_FILE:join(dir,'usage')};
 let now=Date.UTC(2026,10,15);const events=[];
 const start=()=>budget(env,()=>now,(_,n)=>events.push(n));
 let meter=start();
 function control(reportedGB,off=false){
   now+=1100;writeFileSync(env.CF_CONTROL_FILE,JSON.stringify({reportedGB,month:'2026-11',off}));
   return meter.refresh();
 }
 assert.equal(meter.refresh().off,true);
 assert.equal(control(500).level,500);
 assert.ok(meter.reserve(true));
 assert.equal(meter.sample(2,1).rtcTurnLeases,1);
 assert.equal(control(700).level,700);
 assert.equal(control(800).level,800);
 assert.equal(meter.reserve(true),false);
 assert.ok(meter.reserve(false));
 assert.equal(control(900).turn,false);
 assert.equal(control(905,true).sfu,false);
 assert.equal(control(905).sfu,true);
 assert.equal(control(950).off,true);
 meter=start();assert.equal(control(100).off,true);
 assert.deepEqual(events,[500,700,800,900,950]);
 now=Date.UTC(2026,11,1);assert.equal(meter.refresh().off,false);
});

