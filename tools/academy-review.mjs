import {readFileSync,writeFileSync,existsSync} from 'node:fs'

const root='output/academy/'
const scenes=[
 ['Previous · approach','pass-two/approach.jpg'],['Revised · approach','after/approach.jpg'],
 ['Previous · low view','pass-two/path.jpg'],['Revised · path depression','after/path.jpg'],
 ['Previous · west side','pass-two/left.jpg'],['Revised · west side','after/left.jpg'],
 ['Previous · overhead','pass-two/inspection.jpg'],['Revised · overhead','after/inspection.jpg'],
 ['Inside the arch','after/reverse.jpg'],['East equipment station','after/right.jpg'],
 ['Original Warcamp','before/third.jpg'],['Academy preview','after/third.jpg'],
 ['Supplied concept','concept.png'],['Entrance silhouette','after/facade.jpg'],
 ['First pass · entrance','pass-one/facade.jpg'],['Revised · entrance','after/facade.jpg'],
 ['Hewn timber and lamp','after/timber.jpg'],['Chipped plinth and fire bowl','after/stone.jpg'],
 ['Original entrance','before/entry.jpg'],['Gate and crest','after/entry.jpg'],
 ['Original footprint','before/overview.jpg'],['Compound from the east','after/overview.jpg'],
 ['Firing lanes','after/range.jpg'],['Melee court','after/court.jpg'],
 ['Cover course','after/course.jpg'],['Forgework and timber','after/detail.jpg'],
 ['Trench and moving wolf','after/trench.jpg'],['Breach house · firing slit','after/house.jpg'],
 ['Watchtower deck','after/deck.jpg'],['Drillmaster and company orders','after/orders.jpg'],
 ['Friendly bout','after/bout.jpg'],['Guard and counter','after/guard.jpg'],
 ['First person','after/first.jpg'],['Third person','after/third.jpg'],
 ['Sabre exercise','after/sabre.jpg'],['Rifle exercise','after/rifle.jpg'],
 ['High · desktop','after/entry.jpg'],['Low · emulated touch','after-mobile/entry.jpg'],
 ['Before · emulated touch','before-mobile/third.jpg'],['After · emulated touch','after-mobile/third.jpg'],
 ['Previous WebGL2 check · desktop','gl-after/third.jpg'],['Previous WebGL2 check · emulated touch','gl-after-mobile/third.jpg']
]
const values=['before','pass-one','pass-two','after','before-mobile','after-mobile','gl-after','gl-after-mobile'].filter(d=>existsSync(root+d+'/stats.json')).map(d=>{
 const s=JSON.parse(readFileSync(root+d+'/stats.json'))
 return [d,s.backend,s.quality,s.median.toFixed(1),s.p95.toFixed(1),s.calls,s.triangles.toLocaleString('en-US'),(s.heap/1048576).toFixed(1),(s.memory.total/1048576).toFixed(1)]
})
const rows=values.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')
const photos=scenes.filter(([,file])=>existsSync(root+file)).map(([title,file])=>'<figure><a href="'+file+'"><img loading="lazy" alt="'+title+'" src="'+file+'"></a><figcaption>'+title+'</figcaption></figure>').join('')
writeFileSync(root+'index.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Frontline • Training Grounds review</title>
<style>
body{margin:0 auto;padding:4vw;max-width:1500px;color:#ede3d7;background:#14141b;font:16px/1.55 system-ui}h1,h2{font:normal clamp(32px,5vw,76px) Georgia;color:#ffdfaa;margin:.3em 0}h2{font-size:32px;margin-top:1.2em}p{max-width:90ch}header{letter-spacing:.18em;color:#edb969;font-size:13px}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin:32px 0}figure{margin:0;background:#201f27}img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#0e0e12}figcaption{padding:.6em 1em;color:#eed3ac}a{color:#edbc77}article{overflow:auto}table{width:100%;text-align:right;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{padding:10px;white-space:nowrap;border-bottom:1px solid #47434b}th{color:#edbc77}td:first-child,th:first-child{text-align:left}code{color:#ffe3a5}@media(max-width:760px){section{grid-template-columns:1fr}}
#compare{position:relative;overflow:hidden;margin:2em 0 .4em;background:#100e13}
#compare img{width:100%;display:block}#compare img+img{position:absolute;inset:0;clip-path:inset(0 0 0 var(--split,45%))}
#compare:after{position:absolute;content:"";top:0;bottom:0;left:var(--split,45%);width:2px;background:#ffd797}
input{width:100%;accent-color:#e6ad5a;cursor:ew-resize}
</style>
<header>FRONTLINE &nbsp; / &nbsp; WARCAMP &nbsp; / &nbsp; LOCAL ART REVIEW</header>
<h1>Training Grounds</h1>
<p><a href="/play.html?camp&amp;academy">Enter Warcamp</a> · Local preview, pending art approval</p>
<div id="compare"><img src="pass-two/approach.jpg" alt="Previous preview"><img src="after/approach.jpg" alt="Revised entrance"></div>
<label>Previous pass on the left · Revised entrance on the right<input aria-label="Compare the two entrance passes" type="range" value="45" oninput="document.getElementById('compare').style.setProperty('--split',this.value+'%')"></label>
<p>Matched cameras · <a href="compare-approach.jpg">Gate</a> · <a href="compare-path.jpg">Path</a> · <a href="compare-left.jpg">West side</a> · <a href="compare-inspection.jpg">Overhead</a></p>
<p>The approach slopes into a shallow rut. It drops 15.5 cm at the wet hollow and about 6.5 cm at the firing line. The stonework stays at the original elevation. Both views use the same 48° lens and camera position at (−42, 5.64, 2.86), looking toward (−42, 7.12, −8) in clear afternoon light.</p>
<p>Use the camp map to travel to Training Grounds. Captain Briar keeps the main range, kits and slalom. Talk to an instructor or choose Company scores to see the daily order, challenge the drillmaster, or compare Red and Gold scores on this device.</p>
<p>Enter the ring to the left of the gate. Use E or the action button to begin. Click or tap to strike. Guard with F, right click or the Guard button. Time a late parry to get a longer opening. The first to three touches wins a bout, with a 30-second time limit.</p>
<p>Continue past the bags for the rifle course. Move between the trench and breach house. R reloads. Escape or End returns your kit. Use E at either rear ladder to climb, cross the gallery, and use E again on the deck to descend.</p>
<p><a href="#metrics">Performance and tests</a> &nbsp; · &nbsp; <a href="original.png">Supplied game screenshot</a> &nbsp; · &nbsp; Open any photograph for the full frame.</p>
<section>${photos}</section>
<h2 id="metrics">Frame measurements</h2>
<article><table><thead><tr><th>Build</th><th>Backend</th><th>Preset</th><th>Median ms</th><th>P95 ms</th><th>Draws</th><th>Triangles</th><th>JS MiB</th><th>Renderer MiB</th></tr></thead><tbody>${rows}</tbody></table></article>
<p>Chrome, one local player, clear afternoon. Same entrance camera at (−42, 6, 2) facing (−42, 7, −8) with a 45° field of view. Desktop uses 1440 × 810, touch emulation uses 844 × 390. Each row samples 90 frame intervals after a short warm-up. Draws, triangles and memory are whole-scene snapshots. JS heap and renderer estimates can overlap. Browser scheduling, animated residents and background workloads affect the results. WebGL2 rows show the previous pass for reference. The latest pass was checked on WebGPU.</p>
<p>The batched academy architecture uses 35,884 / 77,193 / 79,493 triangles and 11,714,900 bytes of vertex and index buffers. Actors, dynamic targets, signs and effects are separate.</p>
<h2>Validation and open work</h2>
<p>TypeScript passed. <a href="tests.log">104 tests passed</a> across eight suites. The optional story-combat matrix was skipped. Checks include terrain interpolation, slab spacing, deck clearance, finite material data, the nine gates, stair heights, tower landings, cover, kit restoration, sparring, local records and daily rotation. Peer migration and wake tests ran locally.</p>
<p>Scores and turn-taking stay on the same device. No network service changes or production release. Touch emulation runs in desktop Chrome. Physical phones and live multiplayer sessions are unverified.</p>
<p>Run <code>npm run dev</code> and open <code>/play.html?camp&amp;academy</code> in the local development server. Run <code>node tools/academy.mjs before</code>, <code>node tools/academy.mjs</code> and <code>node tools/academy.mjs gl</code> individually, followed by <code>node tools/academy-review.mjs</code> and <code>node tools/academy-compare.mjs</code> to rebuild this review.</p></html>`)

