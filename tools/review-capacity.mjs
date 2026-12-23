// Offline review only. A passing short probe cannot authorize deployment.
import {readFileSync} from 'node:fs'
const file = process.argv[2] ?? new URL('../docs/autonomous/hosted-trials-v53.json', import.meta.url)
const runs = JSON.parse(readFileSync(file, 'utf8'))
if (!Array.isArray(runs) || !runs.length) throw Error('Expected hosted trial records')
let estimated = 0
for (const {server:s, clients} of runs) {
  const sum = key => clients.reduce((n,c) => n+c[key],0)
  if(s.reason){
    const cost=Math.max(s.charged,sum('bound'))
    if(!Number.isSafeInteger(cost)||cost<0)throw Error('Invalid incomplete trial estimate')
    estimated+=cost
    console.log(s.size,s.map,'HOLD',s.reason,'at tick',s.tick,'client snapshots received',sum('total'))
    process.exitCode=1
    continue
  }
  const hz = s.sent / (s.size * s.elapsed)
  const cadence = s.snapshotHz ?? Math.round(hz)
  const gap = Math.max(...clients.map(c => c.gap99))
  const checks = {
    participants: [16,32,64,100].includes(s.size) && clients.every(c =>
      c.size === s.size && c.opened > 0 && c.closed === c.opened && c.shooters === c.opened && c.minimum > 0
    ) && sum('opened') === s.size,
    delivery: s.sent > 0 && clients.every(c => c.minimum === s.sent/s.size) && s.drops === 0 && s.skips === 0 && s.sent === sum('frames') && s.raw === sum('raw'),
    simulation: s.elapsed >= 30 && Math.abs(s.hz - 30) < 0.3,
    worker: s.workerP99ms > 0 && s.workerP99ms < 1000/30,
    memory: s.minMachineFreeMiB >= 100,
    snapshots: [10,15].includes(cadence) && Math.abs(hz-cadence) < 0.1 && gap > 0 && gap < 2000/cadence,
  }
  if(s.mixed){
    checks.shards = clients.length===4 && new Set(clients.map(c=>c.shard)).size===4 && clients.every(c=>c.mixed && c.opened===25 && c.backlog===0 && c.rttSamples>0)
    checks.traffic = s.charged<1_450_000_000 && sum('bound')<1_420_000_000 && s.voiceCharge>0 && clients.every(c=>c.voiceCharge>0)
    const voice = s.voiceStats
    const [a,b] = s.score
    const validEnd = s.finish==='score' ? Math.max(a,b)>=150 : s.finish==='clock' && s.lastTick===9000
    checks.final = validEnd && s.winner===(a===b?-1:a>b?0:1) && clients.every(c=>
      c.results===c.opened && c.final?.tick===s.lastTick && c.final.winner===s.winner &&
      c.final.score[0]===a && c.final.score[1]===b && c.final.finish===s.finish)
    checks.continuity = s.firstTick===3 && s.frames*3===s.lastTick && s.slow===0
    checks.voice = voice?.outgoing>0 && voice.ready===s.size && voice.connections===s.size && voice.perSide.every(n=>n>0)
      && clients.every(c=>c.voiceStats?.listeners===c.opened && c.voiceStats.connections===c.opened && c.voiceStats.gap99>0 && c.voiceStats.sources>0)
    const heard=clients.reduce((n,c)=>n+(c.voiceStats?.delivered??0),0)
    checks.audioDelivery=heard>0 && heard===voice.delivered
    const mbps=(s.raw+voice.outgoing)*8/s.elapsed/1e6
    console.log('  duration',s.elapsed.toFixed(1),'seconds, score',s.score.join('-'),
      'combined outbound',mbps.toFixed(2),'Mbps, received/sent audio',heard+'/'+voice.delivered,
      'worst shard p99 audio gap',Math.max(...clients.map(c=>c.voiceStats.gap99)),'ms')
  }
  const cost = Math.max(s.charged,sum('bound'))
  if (!Number.isSafeInteger(cost) || cost < s.raw) throw Error('Invalid traffic estimate')
  estimated += cost
  const failed = Object.keys(checks).filter(k => !checks[k])
  console.log(s.size, s.map, hz.toFixed(1)+' Hz', gap+' ms p99 gap', failed.length ? 'HOLD '+failed.join(', ') : s.mixed?'mixed match checks passed':'short probe passed')
  if (failed.length) process.exitCode = 1
}
console.log(estimated,'estimated bytes in these trials only. Owner review required before rollout.')
