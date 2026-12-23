import fs from 'node:fs'
const out='output/ironwild/'
const load=k=>JSON.parse(fs.readFileSync(out+k+'.json'))
function page(title){
return `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${title} · Frontline</title>
<style>
*{box-sizing:border-box}body{background:#11191b;color:#ede6d6;max-width:1480px;margin:auto;padding:3vw 4vw 8vw;font:16px/1.6 system-ui}p{max-width:88ch}header{letter-spacing:.23em;color:#dfaf68;font-size:13px}h1,h2,h3{font:normal 40px Georgia;color:#ffdda3;margin:42px 0 16px}h1{font-size:clamp(49px,6vw,84px);margin:13px 0}h3{font-size:26px}nav{display:flex;gap:18px;flex-wrap:wrap;margin:15px 0}a{color:#efbd7e;text-decoration:none}a:hover{color:white}img,video{width:100%;display:block}figure{margin:0;background:#202b2b}figcaption{padding:10px 15px}.tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin:20px 0}.map{position:relative}.pin{position:absolute;border-radius:50%;display:grid;place-items:center;background:#842e28;color:#fff7cd;border:2px solid #ffdf89;width:clamp(20px,2vw,34px);aspect-ratio:1;transform:translate(-50%,-50%);font-size:clamp(10px,1.2vw,16px);font-weight:bold}.pin:hover{background:#172926}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap;text-align:right;font:14px monospace}th,td{padding:10px;border-bottom:1px solid #37433f}th,td:first-child{color:#f1c582;text-align:left}tr:nth-child(odd){background:#192224}.tag{padding:10px 17px;border-left:3px solid #d39e57;background:#25302b}.clip{margin:18px 0}summary{cursor:pointer;color:#edc194}@media(max-width:760px){.tiles{grid-template-columns:1fr}h2{font-size:31px}}
</style><header>FRONTLINE &nbsp; / &nbsp; ASCENDANT &nbsp; • &nbsp; WARCamp &nbsp; / &nbsp; DEVELOPMENT BUILD</header>
<h1>${title}</h1>
<nav><a href="index.html">Field review</a><a href="index.html#plan">Placement</a><a href="index.html#walk">Gameplay</a><a href="index.html#light">Lighting</a><a href="cost.html">Performance & tests</a><a href="standard.md">Kit guide</a><a href="/play.html?camp&fort&perimeter&ironwild=B">Enter Warcamp ↗</a></nav>`.replace('WARCamp','WARCAMP')
}
function grid(items){
return '<div class=tiles>'+items.map(i=>{
 const [k,t]=i.split('|')
 const src=k+'.jpg'
 if(!fs.existsSync(out+src))throw Error(src)
 return '<figure><a href="'+src+'"><img loading=lazy src="'+src+'" alt="'+t+'"><figcaption>'+t+'</figcaption></a></figure>'
}).join('')+'</div>'
}
const clip=(file,poster)=>'<video class=clip controls muted playsinline preload=metadata poster="'+poster+'.jpg" src="'+file+'.mp4"></video>'
const points=[
 [0,35.45,'Crown Gate','desktop-gate'],[-18,32,'West curtain','desktop-raised'],[27,32,'Lookout','desktop-corner'],[-30,30,'Corner','turn2'],[30,.5,'East road','desktop-east'],[-30,.5,'West road','desktop-west'],[-42,-33.7,'Range gallery','range'],[-56.2,-20.25,'Annex','annex2'],[-42,-8,'Training Grounds','desktop-training'],[-27,28,'Watch deck','deck2'],[30,16,'East connection','desktop-side'],[-32,-6,'Academy verge','desktop-verge']]
const survey=load('desktop').survey.filter(a=>a[2])
const total=survey.reduce((n,a)=>n+a[2].length,0)
const bays=survey.reduce((n,a)=>n+a[2].count,0)
const field=page('Ironwild fortifications')+`
${clip('tour','desktop-raised')}
<p class=tag>Tier 1 · Treatment B · ${bays} fitted bays on ${survey.length} runs · ${total.toFixed(1)} m of nominal wall spans, including overlaps at returns. The stone citadel and public roads remain open as before.</p>
<h2 id=plan>Where the walls meet</h2>
<p>Select a numbered location to open the corresponding in-game view. The survey covers the existing timber defenses. The northern citadel frontage, civilian fences and motor course markers serve different purposes.</p>
<div class=map><img src="desktop-map.jpg" alt="Top-down Warcamp survey">${points.map(([x,z,t,k],i)=>'<a class=pin title="'+t+'" href="'+(i===2?'tower':k)+'.jpg" style="left:'+(50+(x+12)*.631)+'%;top:'+(50+z*1.122)+'%">'+(i+1)+'</a>').join('')}</div>
<nav>${points.map(([x,z,t,k],i)=>'<a href="'+(i===2?'tower':k)+'.jpg">'+(i+1)+' '+t+'</a>').join('')}</nav>
<details><summary>Run lengths, centre coordinates and assembly counts</summary><div class=scroll><table><tr><th>Module</th><th>X</th><th>Z</th><th>Span, m</th><th>Bays</th></tr>${survey.map(([n,[x,y,z],s])=>'<tr><td>'+n+'</td><td>'+x+'</td><td>'+z+'</td><td>'+s.length+'</td><td>'+s.count+'</td></tr>').join('')}</table></div></details>
${grid(['full|Southern approach · entire settlement','desktop-overview|From above the training district','desktop-gate|Crown Gate · exterior','desktop-rear|Crown Gate · interior','desktop-old-wall|V6 · original side curtain','desktop-wall|Integrated · fitted oak bays','desktop-raised|High exterior · sharpened shoulders','desktop-inner|Interior · diagonal braces','turn2|Southwest return','tower|Guard tower','desktop-east|East opening · foundry approach','desktop-west|West opening · Academy approach','deck2|Lookout deck · decorative structure','desktop-side|Connection along the east wall','range|Academy · rear curtain and raised walk','desktop-gallery|Firing lane · original target placements','annex2|West annex · low partition','desktop-verge|Road detour beside the weapons bench'])}
<h2>Terrain and distance</h2>
<p>All installed socket elevations measured 4 m. These two temporary 18 m test runs use the same instancing code on actual Warcamp hills. Each bay interpolates between adjacent sill samples. The test runs were removed after capture. Neither blocks a permanent route.</p>
${grid(['grade1|Descending bank · 3.73 m fall','grade2|Ascending bank · 4.54 m rise'])}
${clip('lod','lod0')}
<p>The camera pulls away across the desktop 42 m threshold. The near and distant meshes share tip positions. Plates simplify and the lower timber shading changes at the switch. Distance is measured to the run centre. Touch uses 28 m.</p>
<h2 id=walk>Through the gate</h2>
${clip('walk','desktop-first')}
<p>Scripted walker movement in first and third person. Captures are encoded at 24 fps. Playback speed does not measure GPU throughput.</p>
${grid(['desktop-first|First person · arrival','desktop-third|Third person · arrival','desktop-merchant|Tailor · shop approach','desktop-town|Central avenue · residents and foliage','mobile-east|Touch viewport · east road','mobile-third|Touch viewport · third person'])}
<figure><a href="controls.jpg"><img src="controls.jpg" alt="Touch controls on the arrival lane" style="max-width:844px"><figcaption>Live movement stick · desktop touch emulation</figcaption></a></figure><h2 id=light>Light across the camp</h2>
${clip('light','desktop-town19')}
${grid(['desktop-gate8|Morning','desktop-gate19|Evening','desktop-gate23|Night · gate','desktop-east23|Night · eastern road','desktop-mill|Windmill','desktop-lodge|Huntsmaster’s Lodge','desktop-training|Training Grounds','desktop-foundry|Mech Foundry','desktop-gate|WebGPU · high','mobile-gate|Desktop WebGL2 · touch emulation'])}
<p>The directional treatment is active on the review server. Fortification surfaces use the material-specific bake. The rest of the world receives the sun, sky and shadow adjustments. Existing palettes, vegetation, hero silhouettes and ink remain in place.</p>`
fs.writeFileSync(out+'index.html',field)

const percentile=(a,p=.5)=>a.slice().sort((a,b)=>a-b)[Math.ceil(p*a.length)-1]
const timing=a=>[.5,.95,.99].map(p=>percentile(a,p)?.toFixed(2)??'–').join(' / ')
function row(label,runs){
 const frames=runs.flatMap(r=>r.frames),gpu=runs.flatMap(r=>r.gpu)
 const col=i=>frames.map(a=>a[i])
 return '<tr>'+[label,frames.length+' / '+gpu.length,timing(col(0)),timing(col(1)),timing(gpu),percentile(col(2)),percentile(col(3)).toLocaleString('en-US')].map(item=>'<td>'+item+'</td>').join('')+'</tr>'
}
function samples(mobile){
 const id=mobile?'mobile':'desktop',key=mobile?'mobile-paired':'paired'
 const pair=load(key),current=load(id),old=load(id+'-old')
 const open='<div class=scroll><table><tr><th>Scene</th><th>Frames / GPU</th><th>Interval</th><th>CPU</th><th>GPU</th><th>Calls</th><th>Triangles</th></tr>'
 const end='</table></div>'
 let matched='',boots=''
 for(const k of ['gate','east','overview']){
  matched+=row(k+' · V6',pair[k].old)+row(k+' · integrated',pair[k].new)
  boots+=row(k+' · V6',[old[k]])+row(k+' · integrated',[current[k]])
 }
 return '<h3>'+pair.backend+' · '+pair.size.join(' × ')+(mobile?' · medium, touch emulation':' · high')+'</h3><p>'+pair.gpu+' · renderer texture estimate '+(old.memory/1048576).toFixed(2)+' → '+(current.memory/1048576).toFixed(2)+' MiB. Shared fort atlas ≈ 5.33 MiB.</p>'+open+matched+end+'<details><summary>Separate boots and isolated Crown Gate</summary>'+open+boots+row('core · V6',[old.core])+row('core · integrated',[current.core])+end+'</details><nav><a href="'+key+'.json">Paired samples</a><a href="'+id+'-old.json">V6 boot</a><a href="'+id+'.json">Integrated boot</a></nav>'
}
const tests=load('tests')
fs.writeFileSync(out+'cost.html',page('Performance & validation')+`
<p class=tag>The matched WebGPU gate median stayed at 8.50 ms. GPU median increased from 2.16 to 2.36 ms. Gate p99 rose from 15.80 to 16.20 ms. The overhead p99 moved from 15.10 to 18.80 ms. On desktop WebGL2 the east-road p99 rose from 11.70 to 18.50 ms. Repeat these tail measurements before release.</p>
<p>Times are milliseconds, shown as median / p95 / p99. Calls and submitted triangles are medians across all passes. GPU timestamps arrive asynchronously and have fewer observations. CPU measures instrumented app work including rendering submission. Intervals include pacing. The three columns overlap.</p>
${samples(false)}${samples(true)}
<h3>Measurement boundaries</h3>
<p>Local Chrome, same laptop and quality settings within each comparison, clear afternoon, dynamic resolution and automatic quality off. In one running camp per backend the order was V6, integrated, integrated, V6. Each switch used 60 warmup frames and 130 measurements. Only the fort object layer changed. The shared Academy background, path dressing, lighting, road fix and collision stayed in place. Residents continued moving. The small differences cannot establish a speedup.</p>
<p>The separate boot tables include the full wall and Academy changes. Those runs showed much larger CPU variation, including an integrated WebGPU gate median of 18.70 ms. Their isolated core rows use a direct neutral scene with the inner towers, arch, flags, leaves and supplies. CPU there measures submission. Both keep 12 calls and 76,553 triangles. The original V6 gate-facing camp reference was 8.30 / 12.90 / 14.70 ms. The current matched result exceeds that reference, particularly at the tail. Physical mobile performance remains unverified.</p>
<h3>Regression checks</h3>
<p>${tests.numPassedTests} of ${tests.numTotalTests} browser-independent checks passed. <a href="tests.json">Vitest details</a>. The integrated test configuration uses the Academy road candidate. Its turn stays at x = −32 until z = −4 to clear the workbench. No collider was removed. The one remaining failure also reproduces without the integration. The War Table navigation test expects Hub, Play, Hub across carousel pages. Warcamp currently chooses Play for every command page. Neither that menu nor its assertion was changed. The range fixture now supplies flat terrain and floor sampling for its Academy actors. The route is confined to the review server and test configuration.</p>
<p>Both browser runs opened Reed’s gate page. The walkthrough moves the real walker from z = 18 to z = 36.91. A <a href="controls.json">touch drag on the movement stick</a> moved the walker from z = 18 to z = 21.86 across the input and screenshot sequence. The touch run uses Chrome emulation on the same laptop. It is not evidence of handheld thermals, physical controls or battery cost.</p>
<h3>Network cadence</h3>
<p>The Warcamp-only server defaults to 12 Hz and accepts 10–15 Hz. Its timer calls campFrame to deliver changed state, with unchanged updates suppressed. This is the social state broadcast schedule, independent of browser rendering and separate from combat simulation. Eight local socket clients sustained 12 Hz for eight measured seconds, with 1 ms p95 round-trip and 94.6 ms p99 interval. Eight server tests passed. <a href="network.txt">Network results</a>.</p>
<p>Local accounts and loopback sockets exercised joins, roster, movement, chat and state decoding. No hosted allocator or QA accounts were available. Internet hosting, graphical multiplayer clients and physical mobile remain pending. No public build was deployed.</p>`)


