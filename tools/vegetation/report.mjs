import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const out='output/vegetation/'
const read=f=>JSON.parse(readFileSync(out+f,'utf8').replace(/^\uFEFF/,''))
const maps=read('maps.json')
const network=existsSync(out+'loopback.json')?read('loopback.json'):null
const table=(head,body)=>'<div class=table><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const rows=[],cards=[],comparisons=[],checks=[]
function quantile(xs,q){return [...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*q)-1]}
function mean(xs){return xs.reduce((a,b)=>a+b,0)/xs.length}
const labels={'camp-gl-high':'Warcamp · High / WebGL2','camp-gpu-ultra':'Warcamp · Ultra / WebGPU','camp-gl-medium':'Warcamp · Medium / WebGL2','camp-touch-low':'Warcamp · Touch Low / WebGL2','valley-gl-high':'Valley · 50 v 50 / WebGL2','hollowlands-gpu-high':'Hollowlands · High / WebGPU'}
for(const [id,title] of Object.entries(labels)){
 const key='final/'+id
 if(!existsSync(out+key+'-new.json')||!existsSync(out+key+'-old.json'))continue
 const [a,b]=['old','new'].map(v=>read(key+'-'+v+'.json'))
 const camp=id.startsWith('camp'),battle=id.startsWith('valley')
 if(a.backend!==b.backend||a.quality!==b.quality||a.map!==b.map||a.placements!==b.placements)throw Error('Unmatched '+id)
 if(!battle&&a.colliderHash!==b.colliderHash)throw Error('Collider change '+id)
 if(camp&&(b.models.maple!=='Sculpted'||b.models.broad!=='Botanical'||b.models.birch!=='Botanical'||b.models.lilac!=='Botanical'||b.models.oak!=='Ironwood'||b.models.wisteria!=='Pink'))throw Error('Unexpected model '+id)
 for(const view of camp?['forest','close','sunset']:['field']){
  const f=a.frames[view],g=b.frames[view]
  if(!battle&&JSON.stringify(f.cam)!==JSON.stringify(g.cam))throw Error('Camera mismatch '+id)
  cards.push({key,view,title:title+' · '+({forest:'Forest',sunset:'Sunset',close:'Ironwood',field:battle?'Spectator':'Landscape'}[view])})
 }
 checks.push([title,b.collisions,battle?'Dynamic match':a.colliderHash===b.colliderHash?'Identical':'Changed',b.walk?.transitions??'—',b.walk?.jumps??'—'])
 for(const type of ['live','walk']){
  if(!a[type])continue
  const label=title+' · '+(type==='live'?'Game loop':'Camera route')
  const values=[a,b].map(o=>{
   const t=o[type],f=o.frames[camp?'forest':'field'],xs=t.times
   const metrics={max:+Math.max(...xs).toFixed(2),median:+quantile(xs,.5).toFixed(2),fps:+(1000/mean(xs)).toFixed(1),p95:+quantile(xs,.95).toFixed(2),p99:+quantile(xs,.99).toFixed(2),draws:Math.round(mean(t.callsByFrame)),triangles:Math.round(mean(t.trisByFrame)),rendererMiB:+(t.bytes/1048576).toFixed(1),textureMiB:+(t.textureBytes/1048576).toFixed(1),bootMs:o.boot,loadMs:Math.round(o.load),frame:f}
   return metrics
  })
  comparisons.push({label,previous:values[0],sculpted:values[1]})
  const pair=k=>values.map(v=>v[k].toLocaleString('en-US')).join(' → ')
  rows.push([label,pair('fps'),pair('median'),pair('p95'),pair('p99'),pair('max'),pair('draws'),pair('triangles'),pair('rendererMiB'),pair('textureMiB'),pair('loadMs'),pair('bootMs'),'<a href="'+key+'-old.json">A</a> / <a href="'+key+'-new.json">B</a>'])
 }
}
writeFileSync(out+'results.json',JSON.stringify(comparisons,null,2))
const page=`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Warcamp • Sculpted woodland</title>
<style>*{box-sizing:border-box}body{background:#121914;color:#eee9db;font:16px/1.55 system-ui;margin:3vw}h1,h2{font:clamp(30px,4vw,66px) Georgia;margin:10px 0}h2{font-size:32px;margin-top:40px}small,h3,a{color:#e1c795}small{letter-spacing:.17em;font-weight:bold}h3{font-size:16px}p{max-width:93ch}select,button{font:inherit;color:inherit;background:#243a2f;border:1px solid #526754;padding:.5em .8em;border-radius:6px;max-width:100%;margin:.2em 0}main{display:grid;gap:12px;grid-template-columns:1fr 1fr}main.big{display:block}img,video{width:100%;display:block;border-radius:6px}table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}td,th{padding:.7em;text-align:left;border-bottom:1px solid #364335;white-space:nowrap}th{background:#284034;color:#eee5cf}tr:nth-child(even){background:#18251f}.table{overflow:auto}details{padding:16px;background:#1a251e;margin:20px 0}summary{cursor:pointer}code{color:#c7da9b}@media(max-width:850px){main{display:block}}</style>
<small>FRONTLINE &nbsp; / &nbsp; LOCAL ART REVIEW</small><h1>Warcamp woodland</h1>
<p>Woodland Bark V2.1 on both sides. The right-hand image is the default in the playable build. Open either frame at native resolution. Combat snapshots follow independent simulations.</p>
<button id=prev>←</button> <select id=scene aria-label="Capture"></select> <button id=next>→</button> <button onclick="document.querySelector('main').classList.toggle('big')">Stack / compare</button>
<main>${['Previous models','Sculpted default'].map(t=>'<div><h3>'+t+'</h3><a target=_blank><img alt="'+t+'"></a></div>').join('')}</main>
<h2>The approach</h2><p>Same 22 m camera path in High on WebGL2. Each video contains 121 rendered frames encoded at 24 fps. Playback speed is independent of the benchmark.</p>
<button id=play>Replay together</button><main>${['old','new'].map((v,i)=>'<div><h3>'+(i?'Sculpted default':'Previous models')+'</h3><video muted controls playsinline preload=metadata src="final/camp-gl-high-'+v+'.mp4"></video></div>').join('')}</main>
<h2>Performance</h2><p>Previous → current. Each row compares one launch per version. Chrome ran locally at 1600 × 900 or 960 × 420 in touch emulation. Dynamic resolution and the WebGL program pack were disabled. Map load is the game's map construction timer. Boot is elapsed time from navigation to the game’s boot marker, including shader compilation. Launch order and cache warmth can substantially change it.</p>
${table(['Scene','FPS','Median ms','p95 ms','p99 ms','Peak ms','Draws','Triangles','Renderer MiB','Textures MiB','Map load ms','Boot ms','Raw'],rows)}
<p>Isolated pauses around half a second occurred on both sides, including in the High game loop with the new models and on the previous Ultra route. They are included in FPS and peak times. The tests do not establish their cause. The game loop uses 140 consecutive frame intervals after warmup. The route uses 151 samples with the camera and scenery updated each step and a GPU completion wait. This isolates rendering from combat and player input. FPS is 1000 divided by mean milliseconds. Draws and triangles are frame averages. Memory is Three.js resource accounting at the end of each sample, including textures. It excludes driver allocations and system memory.</p>
<p>Valley uses the game’s seeded 100-soldier benchmark. The two simulation runs can diverge as wall time advances. Hollowlands uses the playable map with a scripted camera. Neither map selects the Warcamp autumn pack.</p>
${network?'<p>The local multiplayer duel used '+network.size+' WebSocket clients and ran at '+network.simulationHz+' Hz. Worker p95 was '+network.workerP95ms+' ms and p99 for the server step and broadcast was '+network.p99StepAndSendMs+' ms. This separate test excludes rendering and internet latency. <a href="loopback.json">Network results</a></p>':''}
<h2>Placement and transitions</h2>
${table(['Scene','Colliders','Collision hash','Band changes','Skipped bands'],checks)}
<p>Placement hashes cover all 3,324 pre-existing instanced Warcamp trees. The raised-bed lilac moved from a static batch to an instance at its authored site. All five bands remain available. A skipped band counts a direct change of more than one level among visible trees. This test cannot rule out all visible silhouette changes or clipping around the original collision volumes.</p>
<details><summary>Tree inventory · ${maps.length} layouts</summary><p>Seeded placement counts before render batching. Warcamp converts its fir, cedar and pine instances to Crownpine V4. Other maps retain their local field models. Static landmarks, authored street geometry and the raised-bed lilac are separate.</p>${table(['Map','Biome','Season or map rule','Instances'],maps)}</details>
<p>Reload with <code>?vegetation=legacy</code> to restore previous models. Change the initial question mark to an ampersand on a URL with existing options. Reload when switching mesh budgets. <a href="results.json">Measurements</a> · <a href="../../tools/vegetation/README.md">Asset dependencies</a></p>
<script>const cards=${JSON.stringify(cards)},s=document.querySelector('select')
cards.forEach(x=>s.add(new Option(x.title)))
function show(i){s.selectedIndex=(i+cards.length)%cards.length;const c=cards[s.selectedIndex];document.querySelectorAll('img').forEach((img,j)=>img.parentNode.href=img.src=c.key+'-'+(j?'new':'old')+'-'+c.view+'.jpg')}
s.onchange=()=>show(s.selectedIndex);document.querySelector('#prev').onclick=()=>show(s.selectedIndex-1);document.querySelector('#next').onclick=()=>show(s.selectedIndex+1);show(0)
document.querySelector('#play').onclick=()=>document.querySelectorAll('video').forEach(v=>{v.currentTime=0;v.play()})</script></html>`
writeFileSync(out+'index.html',page)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.goto(pathToFileURL(out+'index.html').href)
 console.log(await p.evaluate(async()=>{for(let i=0;i<cards.length;i++){show(i);await Promise.all([...document.images].map(im=>im.decode()))}
 return [cards.length,...[...document.querySelectorAll('video')].map(v=>v.duration)]}))
}finally{await browser.close()}


