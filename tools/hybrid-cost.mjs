// Estimates only. No infrastructure or provider APIs.
import {readFileSync} from 'node:fs'
const runs=JSON.parse(readFileSync(new URL('../docs/autonomous/hosted-trials-v53.json',import.meta.url)))
const rate=Math.max(...runs.map(r=>r.server.mbps/r.server.size))
const population=[10,50,100,500,1000,10000],shares=[0,25,50,75,90]
const assumptions={battleFraction:.8,playersPerHost:100,compute:33,centralSeats:50,centralCompute:3.69,
 centralMbps:.02,voiceSpeakers:1,voiceBytes:368,overhead:1.2,usdGB:.02}
const a=assumptions
function monthly(n,share){
 const official=n*a.battleFraction*(100-share)/100
 const hosts=Math.ceil(official/a.playersPerHost)
 const central=Math.ceil(n/a.centralSeats)*a.centralCompute
 const mbps=n*a.centralMbps+official*(rate+a.voiceBytes*25*8*a.voiceSpeakers/1e6)
 return Math.round(central+hosts*a.compute+mbps*a.overhead*324*a.usdGB)
}
console.log(`# Hybrid hosting estimates · US East

USD per 30 days with constant concurrency. Columns show the fraction of battlefield seats operated by communities. These estimates are a planning scenario, not a capacity promise. No paid scaling is enabled.

| Concurrent players | Official only | 25% community | 50% community | 75% community | 90% community |
|---:|---:|---:|---:|---:|---:|`)
for(const n of population)console.log('| '+n+' | '+shares.map(s=>'$'+monthly(n,s)).join(' | ')+' |')
console.log(`
## Assumptions

- 80% of players are in battle. Each 100 official battle seats or fraction thereof budgets one performance 1x at $33. This density is experimental. The actual public limit is eight. Region and party fragmentation would raise cost.
- Every 50 concurrent accounts or fraction thereof budgets a shared 1x at $3.69 for central services, regardless of server choice. This is a placeholder, not a measured Warcamp capacity. Allow 20 kbps of central traffic per player.
- Each official battle seat budgets ${rate.toFixed(3)} Mbps for gameplay from the highest of four [short private runs](hosted-trials-v53.json), plus one continuous 368-byte voice stream at 25 packets per second. Add 20% protocol overhead. Each additional continuous speaker adds about $0.56 per official seat per month.
- One continuous Mbps equals 324 GB per 30 days. Assume $0.02 per GB internet egress and no free allowances. Community operators pay their own gameplay and voice costs. Excludes database, email, storage, moderation, taxes and regional premiums. See [Fly pricing](https://fly.io/docs/about/pricing/).
- Regenerate with node tools/hybrid-cost.mjs. Prices and assumptions are editable in that script.`)

