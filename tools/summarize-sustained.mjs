// Recover useful intervals even when the run was interrupted. Never assume
// that a node process finishing proves the simulation met its target rate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=process.argv[2];
assert.ok(file,'Provide one local capacity JSONL file');
const lines=readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(s=>JSON.parse(s));
const final=lines.find(r=>r.window),windows=lines.filter(r=>r.progress);
if(final)windows.push({...final,elapsedSec:final.window.elapsedSec,ticks:final.battles[0].ticks});
assert.ok(windows.length,'No complete timing samples');
const intervals=[];
let previous={elapsedSec:0,ticks:0,steps:0,sent:0,restarts:0,skips:0};
for(const r of windows){
  const dt=r.elapsedSec-previous.elapsedSec;
  if(dt<=0)continue;
  const rate=k=>+((r[k]-previous[k])/dt).toFixed(2);
  intervals.push({toSec:r.elapsedSec,wallHz:rate('ticks'),hostHz:rate('steps'),
    newRounds:r.restarts-previous.restarts,sent:r.sent-previous.sent,skips:r.skips-previous.skips,
    rssMiB:r.rssMiB??r.endRssMiB});
  previous=r;
}
const latest=intervals.at(-1),lowest=intervals.reduce((a,b)=>a.wallHz<=b.wallHz?a:b);
console.log(JSON.stringify({complete:!!final,elapsedSec:previous.elapsedSec,overallHz:+(previous.ticks/previous.elapsedSec).toFixed(2),
  lowest,latest,ticks:previous.ticks,skips:previous.skips,sent:previous.sent,
  below29Hz:intervals.filter(r=>r.wallHz<29).map(r=>r.toSec),restarts:previous.restarts}));
if(process.argv.includes('--all'))console.table(intervals);
