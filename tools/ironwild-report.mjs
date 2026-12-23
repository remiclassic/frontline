import './ironwild-results.mjs'
import fs from 'node:fs'
const root='output/ironwild-final/'
const read=n=>JSON.parse(fs.readFileSync(root+n,'utf8'))
const results=read('results.json'),audit=read('audit.json')
const source=['desktop-build','mobile-build','desktop-build-trace','desktop-trace','mobile-trace','desktop','mobile']
const rows=n=>results.filter(r=>r.file===n+'.json')
const label=n=>(n.startsWith('mobile')?'WebGL2':'WebGPU')+' · '+(n.includes('build')?'staged':'development')+(n.includes('trace')?' · timestamps':'')
const fmt=x=>Number.isFinite(x)?x.toFixed(2):'—'
function table(data){
return '<div><table><thead><tr><th>Camera<th>Frames<th>Median<th>p95<th>p99<th>Worst<th>Over 16.67 ms<th>GPU p99</tr></thead><tbody>'+data.map(r=>'<tr><td>'+r.key+'<td>'+r.n+r.ms.map(m=>'<td>'+fmt(m)).join('')+'<td>'+r.over16+'<td>'+fmt(r.gpu[2])+'</tr>').join('')+'</tbody></table></div>'
}
const gate=n=>rows(n).find(r=>r.key==='gate')
const baseline=[8.5,13.5,16.2]
const verdict=(n)=>{
 const r=gate(n),targets=n.startsWith('mobile')?[9.1]:baseline
 if(!r||r.n!==1000)return 'Incomplete'
 return targets.every((v,i)=>r.ms[i]<=v)?'Meets targets':'Above target'
}
const panel=n=>'<h3>'+label(n)+' <small>'+verdict(n)+'</small></h3>'+table(rows(n))
const files=['results.json','audit.json','activity.log',...fs.readdirSync(root).filter(n=>/^(desktop|mobile).*json$/.test(n))]
const overview=n=>rows(n).find(r=>r.key==='overview')
const content=`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Ironwild | Controlled validation</title>
<style>
body{max-width:1050px;margin:auto;padding:4vw;background:#101718;color:#dce1de;font:16px/1.6 system-ui}h1,h2{color:#fff0d0;font:normal clamp(28px,5vw,54px)/1.12 Georgia}h2{font-size:30px;border-top:1px solid #374445;padding-top:28px;margin-top:40px}h3{font-weight:500;margin-top:28px}a,summary,small,b{color:#efbe77}small{font-size:13px;padding-left:12px}p{max-width:87ch}div{overflow:auto}table{width:100%;border-collapse:collapse;text-align:right;font:14px system-ui;font-variant-numeric:tabular-nums}td,th{padding:10px;white-space:nowrap;border-bottom:1px solid #364142}th{color:#beb9a8}td:first-child,th:first-child{text-align:left;text-transform:capitalize}summary{cursor:pointer}a{display:inline-block;margin:6px 16px 6px 0}
</style>
<b>FRONTLINE &nbsp; / &nbsp; WARCAMP &nbsp; / &nbsp; RELEASE CANDIDATE</b>
<h1>Ironwild performance validation</h1>
<p>Frozen Crown Gate V6 and Treatment B. Local Chrome on a GeForce RTX 4070 Laptop GPU. No deployment. All times in milliseconds. The staged Warcamp bundle is Warcamp-Dv8HwVCw.js. The gate targets are <b>8.50 / 13.50 / 16.20</b> for WebGPU and <b>9.10 median</b> for WebGL2. Other cameras are diagnostic.</p>
<h2>Staged build</h2>
<p>Normal frame timing with the diagnostic GPU query switch off. The last column is available only for separate timestamp runs. The 16.67 ms count shows how often frames exceeded a 60 Hz budget.</p>
${panel('desktop-build')}${panel('mobile-build')}
<h2>Baseline cross-check</h2>
<p>The earlier RC review used the development server with GPU timestamp queries enabled. These rows repeat those conditions on the frozen visuals and include an instrumented staged WebGPU run. The original 260-frame sample per camera is extended to 1,000 frames to capture more of the tail.</p>
${panel('desktop-trace')}${panel('mobile-trace')}${panel('desktop-build-trace')}
<details><summary>Development server without GPU timestamps</summary>${panel('desktop')}${panel('mobile')}</details>
<h2>WebGL2 tail</h2>
<p>Earlier overview p99 was 17.80 ms. Available isolated runs measured ${fmt(overview('mobile-trace')?.ms[2])} ms with queries, ${fmt(overview('mobile')?.ms[2])} ms without queries and ${fmt(overview('mobile-build')?.ms[2])} ms in staging. These are separate browser sessions. Load isolation and longer capture windows both changed from the prior review. Outlier frames remain visible in the worst-frame column.</p>
<h2>Isolation and repeatability</h2>
<p>${audit.filter(b=>b.accepted).length} of ${audit.length} blocks accepted. Windows GPU Engine counters were sampled every half second. Each block was matched to Chrome’s GPU process and physical adapter. Reject a block if another process used that adapter, telemetry was missing, or any gap reached 900 ms. Windows System copy operations are allowed for presentation. Activity on the separate integrated adapter is excluded. Counter resolution is 0.001%.</p>
<p>WebGPU High at 1366 × 768. WebGL2 Medium at 844 × 390 with touch emulation on the same laptop. No physical phone measurements. Clear afternoon, ink on, fixed resolution, moving residents. Each camera warmed for 150 frames then recorded 500 animation intervals. The second pass reversed the camera order. Missing blocks are repeated separately. A dash indicates unavailable data. Only the first two uncontested blocks per view count. Percentiles are nearest rank across the pooled samples. Browser animation intervals include scheduling jitter. GPU query samples return asynchronously.</p>
<h2>Evidence</h2>${files.map(f=>'<a href="'+f+'">'+f+'</a>').join('')}<p><a href="../ironwild-rc/index.html">Earlier visual gallery and measurements</a></p></html>`
fs.writeFileSync(root+'index.html',content)

