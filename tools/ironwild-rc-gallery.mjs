import fs from 'node:fs'
const dir='output/ironwild-rc/'
const read=k=>JSON.parse(fs.readFileSync(dir+k+'.json','utf8').replace(/^\uFEFF/,''))
const q=(a,p=.5)=>a.slice().sort((a,b)=>a-b)[Math.ceil(p*a.length)-1]
const ms=a=>[.5,.95,.99].map(p=>q(a,p).toFixed(2)).join(' / ')
const fig=(k,t)=>'<figure><a href="'+k+'.jpg"><img alt="'+t+'" src="'+k+'.jpg"></a><figcaption>'+t+'</figcaption></figure>'
const pair=(k,t)=>'<div class="grid">'+fig('desktop-before-'+k,'Previous · '+t)+fig('desktop-'+k,'Candidate · '+t)+'</div>'
const grid=items=>'<div class="grid">'+items.map(([k,t])=>fig('desktop-'+k,t)).join('')+'</div>'
const table=(cols,rows)=>'<div class="scroll"><table><tr>'+cols.split('|').map(s=>'<th>'+s+'</th>').join('')+'</tr>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</table></div>'
const d=read('desktop-idle'),m=read('mobile-idle'),o=read('mobile-offscreen'),tests=read('tests'),touch=read('preview')
const frames=(data,k,v)=>ms(data[k][v].flatMap(s=>s.frames.map(r=>r[0])))
const scene=(suffix='')=>table('Scene|Previous · ms|Candidate · ms',['desktop','mobile'].flatMap(n=>{
 const data=read(n+suffix)
 return ['gate','east','overview'].map(k=>[data.backend+' · '+k,frames(data,k,'old'),frames(data,k,'new')])
}))
const assets=table('Isolated pass|Calls|Triangles|Buffers · MiB|WebGPU · ms|GL2 screen · ms|GL2 offscreen · ms',[
 ['sologate','Crown Gate V6'],['soloold','Previous · overview'],['solonew','Candidate · overview'],['solooldAll','Previous · near'],['soloall','Candidate · near']
].map(([k,t])=>[t,...[2,3].map(i=>q(d[k].frames.map(r=>r[i])).toLocaleString('en-US')),(d[k].bytes/1048576).toFixed(2),q(d[k].gpu).toFixed(2),q(m[k].gpu).toFixed(2),o[k]?q(o[k].flatMap(s=>s.gpu)).toFixed(2):'—']))
const tail=['gate','east','overview'].map(k=>{
 const f=m[k].new.flatMap(s=>s.frames).sort((a,b)=>b[0]-a[0])[0]
 return [k,...[0,1,4,2].map(i=>Number(f[i].toFixed(2))),ms(m[k].new.flatMap(s=>s.gpu))]
})
const links=['desktop-idle.json','mobile-idle.json','gpu.csv','desktop-repeat.json','desktop.json','mobile.json','mobile-offscreen.json','tests.json','network.txt','preview.json','controls.json','standard.md','desktop-initial.json','mobile-initial.json','mobile-offscreen-initial.json']
fs.writeFileSync(dir+'index.html',`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ironwild • Timber perimeter</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#111719;color:#d6dbd9;max-width:1210px;padding:4vw 3vw;font:16px/1.55 system-ui}h1,h2{font:normal clamp(32px,5vw,67px)/1.07 Georgia;color:#fcf1d7;margin:18px 0}h2{font-size:clamp(26px,3vw,41px);margin-top:48px;border-top:1px solid #4a4940;padding-top:26px}p{max-width:84ch}a,summary,b{color:#edc17d}a{margin-right:15px}small{color:#dbb16d;letter-spacing:.16em}figure{margin:16px 0;background:#1d2528}figure a{margin:0}img{display:block;width:100%}figcaption{padding:10px 13px;color:#eee4cd;font-size:14px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}table{width:100%;border-collapse:collapse;font:14px/1.6 system-ui;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:10px;border-bottom:1px solid #424645;white-space:nowrap}th{color:#e7bc77}th:first-child,td:first-child{text-align:left}.scroll{overflow:auto}summary{cursor:pointer;margin:20px 0}footer{margin:30px 0;line-height:2.2}@media(max-width:710px){.grid{display:block}body{padding:24px 4vw}small{font-size:11px}}
</style>
<small>FRONTLINE &nbsp; / &nbsp; ASCENDANT &nbsp; / &nbsp; WARCAMP</small>
<h1>Ironwild fortifications</h1>
<p>Timber Palisade · Treatment B · Local release candidate awaiting approval</p>
<a href="#timber">Woodwork</a><a href="#play">Gameplay</a><a href="#results">Validation</a><a href="http://127.0.0.1:54989/play.html?camp">Play staged build ↗</a>
${fig('desktop-high','The Warcamp perimeter · 12 runs, 70 bays including the Academy. Open any image for full resolution.')}
<h2 id=timber>From bark to blade cut</h2>
<p>Eight log profiles share two instanced bays. Grain continues across the uneven shoulder into pale matte cuts. Darker bark survives on selected facets. Joint straps replace repeated pairs of plates.</p>
${pair('tips','Axe cuts')}${pair('wall','Exterior braces and iron')}${grid([['long','Continuous run'],['inner','Interior bracing'],['foot','Ground contact'],['tower','Tower and corner return'],['deck','Watch deck'],['range','Academy approach']])}
<details><summary>More matched views</summary>${pair('line','South wall')}${pair('foot','Sill')}${pair('inner','Inner face')}</details>
<h2>Day and night</h2>
${grid([['gate','Crown Gate V6 · day'],['gate-night','Crown Gate V6 · night'],['east','East entrance · day'],['east-night','East entrance · night']])}
<details><summary>Approaches and sightlines</summary><div class=grid>${fig('desktop-repeat-merchant','Merchants from the avenue')}${fig('desktop-repeat-west','West entrance')}${fig('desktop-repeat-town','Inside Crown Gate')}${fig('desktop-line-night','Night patrol')}</div></details>
<h2 id=play>At player height</h2>
${grid([['first','First person'],['third','Third person']])}
<div class=grid>${fig('controls','Compiled preview · touch movement')}${fig('table','Grand War Table · touch mode selection')}</div>
<h2 id=results>Release checks</h2>
<p><b>${tests.numPassedTests} tests passed · ${tests.numFailedTests} failed.</b> Every quarter metre of surveyed wall centreline was checked against terrain and collision. Both south returns now block passage. Reversed grades were tested separately. Coverage includes resident patrols, player routes, Academy, shops and secondary entrances.</p>
<p>The Grand War Table previously selected the wrong navigation section. It now maps its three pages to Hub, Play and Hub. The touch menu uses its own mode list. Staged taps selected ${touch.pages.join(', ')}. The gate panel showed Reed.</p>
<p>Three local Chrome peers passed direct connection, host succession and relay denial. Eight local Warcamp clients received at least 11.98 Hz at a 12 Hz social broadcast setting, independent of combat simulation. Eight server checks passed. External hosted testing still needs the allocator and QA accounts. No physical phone was attached.</p>
<h2>Frame time</h2>
<p>Median / p95 / p99 in milliseconds. Chrome on the same RTX 4070 Laptop GPU. WebGPU High at 1366 × 768 and WebGL2 Medium with emulated touch at 844 × 390. Compare within each row. Reference gate targets are 8.50 / 13.50 / 16.20 and WebGL2 median 9.10.</p>
<p>Final rerun started at 4% GPU utilization. WebGL2 reached its gate target. Utilization climbed to 99–100% during the subsequent WebGPU gate test. The candidate missed the absolute WebGPU targets. Repeated runs show substantial variability. Performance acceptance remains open.</p>${scene("-idle")}<details><summary>Earlier rebuilt runs with changing system load</summary>${scene()}
<p>WebGPU repeat on the rebuilt candidate</p>
${table('Scene|Previous · ms|Candidate · ms',['gate','east','overview'].map(k=>[k,...['old','new'].map(v=>frames(read('desktop-repeat'),k,v))]))}
<p><b>Performance acceptance remains open.</b> The first rebuilt gate run missed the absolute targets on both backends. During WebGL2 east the laptop GPU reached 100% utilization with several browser processes active. Block medians in capture order were 14.6, 35.6, 41.0 and 40.1 ms. The previous meshes also slowed substantially when restored. The samples show a change in load during the comparison. They do not establish its cause.</p></details>
<details><summary>Method and first run before the 5.3 mm socket correction</summary><p>Each camera used previous, candidate, candidate, previous in one loaded camp. Each block warmed up for 60 frames and measured 130. Lighting, ink, camera and world stayed fixed while fortification meshes changed. Residents continued moving. Shared terrain, planting and collision stayed in place.</p>${scene('-initial')}</details>
<h2>Perimeter cost</h2>
<p>Final rerun for both screen passes. The separate WebGL2 offscreen test ran during the higher-load session. Direct isolated rendering without world postprocessing or shadow passes. The perimeter includes side portals, outer towers and decks. Buffer totals count unique geometry and instance arrays at both detail levels. Add one shared 5.33 MiB mipmapped atlas across the kit. Driver allocations are excluded. GPU times are medians. Counts below use the WebGPU screen pass, including its background triangle. The WebGL2 offscreen pass omits that draw. The isolated pass excludes shared planting and terrain dressing.</p>
${assets}
<details><summary>Offscreen WebGL2 timing stability</summary>
${table('Perimeter|First · ms|Second · ms|Queries',Object.entries({soloold:'Previous overview',solonew:'Candidate overview',solooldAll:'Previous near',soloall:'Candidate near'}).map(([k,t])=>[t,...o[k].map(v=>q(v.gpu).toFixed(3)),o[k].flatMap(v=>v.gpu).length]))}
<p>The near pass had a higher pooled candidate median on WebGL2. The two previous-mesh blocks alone differed by more than 3 ms. GPU query counts vary because timestamps return asynchronously. A controlled rerun is required before sign-off.</p></details>
<details open><summary>WebGL2 tail investigation</summary>
<p>Longest candidate frame at each camera with CPU and render submission samples in milliseconds. The last column gives GPU median / p95 / p99 for the whole view. GPU queries arrive asynchronously.</p>
${table('View|Frame|CPU|Submit|Calls|GPU · ms',tail)}
<p>The final overview p99 rose from 13.10 to 17.80 ms even though GPU p99 fell from 8.30 to 7.23 ms. The worst frame spent 17.80 ms submitting rendering work. The east p99 also rose from 12.50 to 14.10 ms. Direct screen timing varied between runs. The isolated repeat above used a fixed offscreen target and reversed order to reduce presentation effects. The initial overview pass had a 32 ms outlier with about 29 ms in render submission. These samples cannot attribute individual stalls to a particular mesh or predict phone thermals.</p></details>
<footer>${links.map(k=>'<a href="'+k+'">'+k+'</a>').join(' ')}</footer></html>`)

