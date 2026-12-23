import fs from 'node:fs'
const out='output/crown-v5/'
const json=k=>JSON.parse(fs.readFileSync(out+k+'.json'))
const stats=(a)=>{
 if(!a.length)return '—'
 a.sort((a,b)=>a-b)
 return [.5,.95,.99].map(q=>a[Math.ceil(a.length*q)-1].toFixed(2)).join(' / ')
}
const med=a=>a.sort((a,b)=>a-b)[Math.ceil(a.length*.5)-1]
const num=n=>n.toLocaleString('en-US')
function table(k){
 const d=json(k)
 const rows=[]
 for(const [mode,label] of Object.entries({camp:'Warcamp',core:'Gate',all:'Fort',far:'Far LOD',plain:'Plain',crowd:'+7 copies',cached:'Cached',empty:'Removed',shadow:'Refresh'})){
  for(const i of [0,3,4,5]){
   const s=d[i+mode]
   if(!s)continue
   const runs=mode==='camp'?[s,d[i+'repeat']]:[s]
   const f=runs.flatMap(x=>x.frames),gpu=runs.flatMap(x=>x.gpu)
   const col=j=>f.map(v=>v[j])
   rows.push('<tr><td>'+label+(i?' · V'+i:'')+'</td><td>'+f.length+' / '+gpu.length+'</td><td>'+stats(col(0))+'</td><td>'+stats(col(1))+'</td><td>'+stats(gpu)+'</td><td>'+med(col(2)).toFixed(2)+'</td><td>'+med(col(3))+'</td><td>'+num(med(col(4)))+'</td></tr>')
  }
 }
 return '<h3>'+d.backend+' · '+d.size.join(' × ')+' · '+(k==='desktop'?'High':'Medium, touch emulation')+'</h3><p>'+d.gpu+' · '+(d.memory.texturesSize/1048576).toFixed(2)+' MiB renderer texture estimate at initial V5 boot · <a href="'+k+'.json">Raw samples</a></p><div class=scroll><table><thead><tr><th>Pass</th><th>Frames / GPU</th><th>Interval</th><th>CPU</th><th>GPU</th><th>Submit</th><th>Calls</th><th>Triangles</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'
}
function grid(list,n=2){
 return '<div class="grid g'+n+'">'+list.map(x=>{
  const [file,title]=x.split('|'),src=file==='concept'?'../crown-v4/concept.png':file+'.jpg'
  if(!fs.existsSync(out+src))throw Error(src)
  return '<a href="'+src+'"><img loading=lazy src="'+src+'" alt="'+title+'"><span>'+title+'</span></a>'
 }).join('')+'</div>'
}
const tests=json('tests')
const compare=(a,b,l,r)=>'<div class=wipe><img src="'+a+'"><img class=upper src="'+b+'"><input aria-label="Adjust comparison" type=range min=0 max=100 value=50 oninput="this.parentElement.style.setProperty(\'--p\',this.value+\'%\')"><b>'+l+'</b><b>'+r+'</b></div>'
const h=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ironwild • Crown Gate V5</title>
<style>
*{box-sizing:border-box}body{background:#151519;color:#e7dfce;margin:auto;width:min(94%,1390px);font:16px/1.6 system-ui;padding:3vw 0 10vw}h1,h2,h3{font:normal 40px Georgia;color:#f7d496;margin:50px 0 16px}h1{font-size:clamp(48px,7vw,96px);margin:10px 0}h3{font-size:24px}header,nav{display:flex;gap:20px;flex-wrap:wrap}header{letter-spacing:.2em;color:#dfa959}nav{padding:16px 0}a{color:#f5c681;text-decoration:none}a:hover{color:white}p{max-width:96ch}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin:22px 0}.g3{grid-template-columns:repeat(3,1fr)}img{width:100%;display:block}.grid a{background:#242228}span{display:block;padding:9px 13px}.wipe{position:relative;--p:50%}.upper,.wipe input{position:absolute;inset:0;width:100%;height:100%}.upper{clip-path:inset(0 calc(100% - var(--p)) 0 0)}.wipe input{opacity:0;cursor:ew-resize;z-index:3;margin:0}.wipe:after{content:'';position:absolute;left:var(--p);top:0;bottom:0;border-left:2px solid white}.wipe b{position:absolute;bottom:4%;background:#121018d9;padding:4px 12px;left:2%}.wipe b+b{left:auto;right:2%}.scroll{overflow:auto}table{border-collapse:collapse;white-space:nowrap;width:100%;text-align:right;font:14px/1.65 monospace}td,th{padding:6px 10px;border-bottom:1px solid #413a38}th,td:first-child{text-align:left;color:#efbf7f}tr:hover,tr:nth-child(3){background:#33282a}@media(max-width:760px){.grid{grid-template-columns:1fr}h2{font-size:30px}}
</style>
<header>FRONTLINE / ASCENDANT &nbsp; • &nbsp; WARCamp &nbsp; / &nbsp; DEVELOPMENT REVIEW 05</header><h1>Crown Gate</h1>
<nav><a href="#grain">Craft</a><a href="#bay">Palisades</a><a href="#light">Lighting</a><a href="#bench">Frame costs</a><a href="#tests">Validation</a><a href="/play.html?camp&fort">Enter preview ↗</a></nav>
${compare('v5.jpg','v4.jpg','V4','V5')}
<p>Drag across the image to compare. Open any thumbnail at capture size. The gate geometry remains modular. The three experimental bays are absent from the camp. Existing walls share the revised timber finish.</p>
${grid(['v3|V3 · original','v4|V4 · hybrid','v5|V5 · walnut and chestnut'],3)}
<h2>From the approach</h2>
${grid(['concept|Approved illustration · supplied reference','match|V5 · aligned approach, 47° vertical field of view'])}
<p>The towers and crest align approximately. The illustration has no camera calibration. Its strongest differences are bright grazing light on the post edges, softer distant architecture and deeper shadow beneath each roof. In game the chapel, clouds and foreground compete for attention. The shingle outlines and the cut ends still read more uniformly than the painted reference.</p>
${grid(['exterior|Outside','rear|Inside','frontQuarter|Front quarter','rearQuarter|Rear quarter','first|First person','third|Third person','night|Night','mobile|WebGL2 · emulated touch'])}
<h2 id=grain>Timber and surface studies</h2>
${grid(['trial-wood-0|A · V4 strips','trial-wood-1|B · 35% contrast cut','trial-wood-2|C · irregular washes and shorter strokes'],3)}
<p>Original mesh, identical neutral light. B keeps the long bright bands. C breaks up that rhythm and keeps the knot readable. The final version raises the opacity of the short strokes from 48% to 68% and retains the contrast reduction. The 1024² atlas still uses seven directional strips. End cuts have their own swatch.</p>
${grid(['timber|Beam facets and grain','roof|Burgundy shingle courses','foundation|Stone, ground and stores','iron|Forged plates','crest|Crest and brass','banner|Cloth and trim','corner|Eaves','under|Arch underside'])}
<h2 id=bay>Three metres of palisade</h2>
<p>Same four trunks and rail connections. A leaves more uninterrupted grain. B has diagonal bracing on both sides. C uses a paired front brace. Each has a rear diagonal. The shoulders flow into unequal axe facets sharing the trunk perimeter. My preference is A for ordinary runs, with C reserved for approaches. All remain separate pending approval.</p>
${['bay','bayBack','bayNear','bayBackNear','bayPlay','bayBackPlay'].map((v,j)=>grid(['A','B','C'].map((x,i)=>v+'-'+i+'|'+x+' · '+['front','rear','front detail','rear detail','13 m outside','13 m inside'][j]),3)).join('')}
<h2 id=light>Light, relief and filtering</h2>
${grid(['gate-2|Neutral · left key','v5|Warcamp · afternoon','gate-Clay|Clay · overall','wood-Clay|Clay · beam joints','gate-reverse|Right key','gate-key|Key raised from 2.5 to 3.6','gate-fill|Hemisphere reduced from 1.31 to 0.62','gate-unlit|No diffuse lighting · baked colour retained'])}
${grid(['wood-2|V5 · 1024, mipmaps and 4× anisotropy','wood-noAO|Baked occlusion removed','wood-low|256 · same filtering','wood-nearest|1024 · nearest sample'])}
${compare('inkOff.jpg','v5.jpg','Normal ink','Depth width 0')}
<p>Studio pairs hold the camera and mesh constant. The gameplay view also changes projection, atmosphere and scenery. Changing key direction moves the bright bevels and reveals how strongly flat face normals govern the result. Less fill darkens the arch. Occlusion helps at intersections but cannot supply broad cast shadows. A smaller atlas loses knot detail. Nearest filtering sharpens edges at the cost of aliasing. Reducing ink depth width leaves the broad shading intact. This is a depth-edge control, not a bypass of every post effect. No global rendering settings changed.</p>
<h2 id=bench>Rendering costs</h2>
<p>Milliseconds shown as median / p95 / p99 using nearest ranks. Submit, calls and submitted triangles are medians. Counts include repeated passes. CPU is instrumented frame work, including submission. GPU is the renderer’s asynchronous render timestamp sample when available. Intervals include browser pacing. The columns overlap and should not be added. A dash means no valid timer. Small GPU samples make tail estimates particularly uncertain.</p>
${table('desktop')}${table('mobilegl')}

<h3>What belongs to the gate?</h3>
<p>The isolated V5 gate submits 12 calls, 76,553 triangles and a median 0.46 ms of WebGPU work. Including the flanks, returns and outer towers brings that to 34 calls, 184,566 triangles and 0.59 ms. The distant tier cuts that triangle count by 63% with 30 calls. V4 used 182,518 triangles near and the same 34 calls. A first V5 bevel experiment reached 195,702 triangles, so the final pass limits the extra cuts to selected beams. The plain Lambert override also measured 0.59 ms. This test gives no clear reason to simplify the shared shader or replace existing instancing.</p>
<p>The V5 atlas is one 1024² RGBA8 map, approximately 5.33 MiB with mipmaps, or 2.5% of 215.61 MiB. This is calculated using Three’s mip estimate. Sign lettering shares camp resources. The original 528 calls were a full frame from a different camera and run. They cannot be divided exactly after the fact. Here the cached camp drops from 650 to 622 median calls when fortification objects are detached. Shadow refresh raises 650 to 930 and 6.9 to 8.1 ms. These are scene deltas with moving residents, not isolated mesh counts.</p>
<h3>How the comparison was run</h3>
<p>Local Chrome, RTX 4070 Laptop GPU. Backends ran sequentially before tests. One boot per backend, dynamic resolution and automatic quality disabled, same camera at (0, ground + 3.45, 54), 49° vertical field, clear afternoon. Live camp samples used 45 warmup frames per switch and 80 measured frames in each direction, V5 → V4 → V3 then back. Frozen V3 and V4 replace the V5 object layer. Shared terrain, paving, labels, planting, collision and residents stay in the camp. Residents animate and their visibility varies. The small median differences do not establish a speedup. These are development measurements on a shared workstation.</p>
<p>Gate, Fort, Far LOD and Plain use separate direct scene renders with neutral lights, 12 warmup frames and no camp postprocessing or shadow pass. Their CPU column measures submission only. Gate includes inner towers, lintel, flags, leaves and supplies. Far forces the second tier at the same camera. Plain overrides the whole fort material. Cached, Removed and Refresh use full V5 camp with cached shadows, cached shadows without the fort layer and forced shadow redraws respectively. Raw frame arrays contain interval, CPU, submission, calls and triangles. Timestamp queries are asynchronous and can straddle pass boundaries. WebGL isolated timing tails are unstable.</p>
${grid(['crowd|Seven additional static local player models','aerial|Gate and modular perimeter'])}
<p>Normal runs have one local player and no remote clients. The crowd test adds seven pose copies to estimate drawing overhead only. It excludes network replication and extra animation or simulation. The touch run uses desktop hardware. No physical mobile device or live multiplayer session was tested.</p>
<h2 id=tests>Validation and remaining work</h2>
<p>TypeScript passed. ${tests.numPassedTests} of ${tests.numTotalTests} tests passed in 16 suites. <a href="tests.json">Test output</a> · <a href="trace.txt">Default camp traces</a>. Gate checks cover approach clearance, travel attendant, side openings, mesh levels and materials. The sample test checks all forty axe shoulder vertices against their trunks. Both renderer runs opened the gate page with Reed present. Visitor occupancy, party and co-op tests exercise simulated behavior.</p>
<p>All three failures also reproduced with frozen V3. A separate default-world trace identified the following production issues. No unrelated collision or navigation changes were made.</p>
<ol><li>Academy.ts lines 65 and 198 place a tower post at (−49.91, −32.86). It blocks part of the practice rectangle assumed empty by the test.</li>
<li>Academy.ts line 345 places the weapon bench collider at (−34.04, −7.68). The player radius clips the corner at (−32.18, −9.02) on a marked route. Alternate route checks pass. Reconcile the bench and road alignment in an Academy pass.</li>
<li>Rays toward the old overhead sign targets at height 7.48 intersect Tailor and Quartermaster geometry and a batched surface on the right. The lower merchant rays clear. Review actual sign anchors against the storefronts before changing either the sightline test or production meshes.</li></ol>
<p>Preview only. No deployment, new perimeter installation or global lighting changes. Physical mobile, sustained thermal behavior and live session performance remain approval gaps.</p>
`
fs.writeFileSync(out+'index.html',h.replace('WARCamp','WARCAMP'))
