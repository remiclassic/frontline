// Read-only extraction. Source logs stay local. Only aggregate counters go in the report.
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
const rows=process.argv.slice(2).map(file=>{
 const log=readFileSync(file,'utf8').trim().replace(/^\uFEFF/,'').split(/\r?\n/).map(l=>JSON.parse(l));
 const end=log.find(l=>l.window),samples=log.filter(l=>l.progress),last=samples.at(-1);
 const seats=end?.seatsPerMatch??log[0].size??Number(basename(file).match(/(\d+)\.jsonl/)?.[1]);
 if(!seats||!last)throw Error('Missing seat count or sample');
 const target=new Map([[2,600],[4,900],[8,1800],[16,1800],[32,1800],[64,1800],[100,3600]]).get(seats);
 const window=end?.window??last;
 const battle=end?.battles[0],seconds=window.elapsedSec;
 const rates=samples.map((s,i)=>(s.ticks-(samples[i-1]?.ticks??0))/(s.elapsedSec-(samples[i-1]?.elapsedSec??0)));
 if(battle&&seconds-last.elapsedSec>1)rates.push((battle.ticks-last.ticks)/(seconds-last.elapsedSec));
 const report=end??last;
 return {seats,duration:Math.round(seconds),complete:!!end&&seconds>=target-.01&&(!log[0].started||!!log.at(-1).completed),
  hz:(battle?.ticks??last.ticks)/seconds,lowest:Math.min(...rates),below:rates.filter(v=>v<29).length,
  p95:battle?.workerStepP95WallMs,p99:battle?.workerStepP99WallMs,mainP99:report.schedulingP99ms,
  cpu:window.cpuPctOneCore,peak:end?.processPeakRssMiB??end?.sampledWindowPeakRssMiB??Math.max(...samples.map(s=>s.rssMiB)),
  growth:end?end.endRssMiB-(end.roundStartRss??end.baselineRssMiB):undefined,gc:end?.mainGcMs,mbps:report.outboundPayloadMbps??last.bytes*8/seconds/1e6,
  restarts:report.restarts,skips:report.skips,disconnects:report.disconnects,recoveries:report.recoveries,resume:report.worstResumeMs,gap:report.longestFrameGapMs};
}).sort((a,b)=>a.seats-b.seats);
if(!rows.length)throw Error('Pass explicit benchmark JSONL paths.');
const fmt=(n,digits=2)=>Number.isFinite(n)?n.toFixed(digits):'—';
console.log('# Local battle stress results\n');
console.log('Each row uses one separate Node server process and simulated WebSocket clients. Several workloads overlap on one Windows workstation. These trials measure game traffic with voice disabled. They exclude rendering, mobile thermals, network transit and provider overhead. A completed duration is not a capacity pass.\n');
console.log('| Seats | Seconds | Duration complete | Mean Hz | Lowest minute Hz | Minutes below 29 Hz | Step p95 / p99 ms | Scheduler lag p99 ms |');
console.log('|---:|---:|:---:|---:|---:|---:|---:|---:|');
for(const r of rows)console.log(`| ${r.seats} | ${r.duration} | ${r.complete?'Yes':'No'} | ${fmt(r.hz)} | ${fmt(r.lowest)} | ${r.below} | ${fmt(r.p95)} / ${fmt(r.p99)} | ${fmt(r.mainP99)} |`);
console.log('\n| Seats | CPU % of one core | Peak RSS MiB | RSS change MiB | Main GC ms | Outbound Mbps | Round changes | Skipped sends | Rejoined / dropped | Worst rejoin ms | Longest frame gap ms |');
console.log('|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const r of rows)console.log(`| ${r.seats} | ${fmt(r.cpu)} | ${fmt(r.peak)} | ${fmt(r.growth)} | ${fmt(r.gc)} | ${fmt(r.mbps)} | ${r.restarts} | ${r.skips} | ${r.disconnects? r.recoveries+'/'+r.disconnects:'—'} | ${fmt(r.resume)} | ${fmt(r.gap)} |`);
console.log('\nMean tick rate includes round transitions. The 29 Hz column identifies slow minute intervals against a 30 Hz target. Worker step cost excludes scheduling gaps. Skipped sends and late simulation frames are different measurements. The process RSS includes the game worker. RSS change uses the round-start sample. Scheduler lag measures accumulated lateness relative to the harness clock, including catch-up. It does not measure player latency. Short-term growth alone cannot establish a leak.');
console.log('\nThe 2, 4 and 8 seat runs use Green Valley conquest. Larger runs use Dust duels. The 100-seat run started earlier, overlapped a severe workstation stall, and used the previous timer-driven harness. Later sizes reset the scheduling clock after a stall. Reconnect tests intentionally drop a client on a two-minute schedule while the round is below tick 8,500 and reconnect with a fresh decoder. The 100-seat series had no injected drops. No result certifies hosted or human capacity.');

