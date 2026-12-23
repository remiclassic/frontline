import fs from 'node:fs'
const out='output/crown-v6/',json=k=>JSON.parse(fs.readFileSync(out+k+'.json'))
const modes=['V5','A','B','C'],bay=json('bays')
const style=`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ironwild · Light studies</title>
<style>
*{box-sizing:border-box}body{margin:auto;width:min(94%,1440px);background:#14161c;color:#e8e3dc;font:16px/1.6 system-ui;padding:4vw 0 10vw}h1,h2,h3{font:normal 38px Georgia;color:#ffda97;margin:44px 0 15px}h1{font-size:clamp(48px,6vw,88px);margin:10px 0}h3{font-size:25px}header{color:#e6ad69;letter-spacing:.24em}a,button{color:#ffcb82;text-decoration:none}a:hover{color:white}p{max-width:93ch}nav{display:flex;align-items:center;flex-wrap:wrap;gap:15px;margin:14px 0}button,select{font:inherit;background:#282834;border:1px solid #655340;color:#ffe1b4;padding:6px 14px;cursor:pointer}button.active{background:#ebba77;color:#241907}.pairs,.trio{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:18px 0}.trio{grid-template-columns:repeat(3,1fr)}img{display:block;width:100%}.pairs a,.trio a{background:#21242c}span{display:block;padding:7px 13px}.wipe{position:relative;--x:50%}.wipe img+img,.wipe input{position:absolute;inset:0;width:100%;height:100%;margin:0}.wipe img+img{clip-path:inset(0 calc(100% - var(--x)) 0 0)}.wipe input{opacity:0;cursor:ew-resize;z-index:4}.wipe:after{content:'';width:2px;background:white;position:absolute;left:var(--x);top:0;bottom:0}.wipe b{position:absolute;bottom:4%;left:2%;padding:5px 11px;background:#151519de}.wipe b+b{left:auto;right:2%}.scroll{overflow:auto}table{width:100%;white-space:nowrap;font:14px monospace;text-align:right;border-collapse:collapse}td,th{padding:9px;border-bottom:1px solid #3c3a3c}th,td:first-child{color:#ffce84}td:first-child{text-align:left}tr:hover,tr:nth-child(4){background:#382a28}@media(max-width:750px){.pairs,.trio{grid-template-columns:1fr}h2{font-size:30px}}
</style><header>FRONTLINE / ASCENDANT &nbsp; · &nbsp; ART REVIEW 06</header>`
function tile(name,title){
 const path=name+(name.endsWith('concept')?'.png':'.jpg')
 if(!fs.existsSync(out+path))throw Error(path)
 return '<a href="'+path+'"><img loading=lazy src="'+path+'" alt="'+title+'"><span>'+title+'</span></a>'
}
const grid=(k,l=modes)=>'<div class=pairs>'+l.map(m=>tile(k+'-'+m,m+' · '+titles[k])).join('')+'</div>'
const titles={day:'Afternoon',off:'World ink off',night:'Night',rear:'Inner approach',neutral:'Neutral key',timber:'Joinery and cloth',lamp:'Lantern and iron',roof:'Shingle lips',crest:'Brass and heraldry',base:'Foundations',mill:'Windmill',lodge:'Huntsmaster’s Lodge',foundry2:'Mech Foundry',training:'Training Grounds',mobile:'Touch emulation'}
function table(name){
 const d=json(name)
 const q=(values,p=.5)=>values.sort((a,b)=>a-b)[Math.ceil(p*values.length)-1]
 const series=a=>[.5,.95,.99].map(p=>q(a,p)?.toFixed(2)??'–').join(' / ')
 const rows=['on','off','gate'].flatMap(pass=>modes.map(m=>{
  const run=d[m+pass],f=run.flatMap(r=>r.frames),gpu=run.flatMap(r=>r.gpu)
  const col=i=>f.map(a=>a[i])
  return '<tr>'+[m+' · '+pass,f.length+' / '+gpu.length,series(col(0)),series(col(1)),series(gpu),q(col(2)),q(col(3)).toLocaleString('en-US')].map(x=>'<td>'+x+'</td>').join('')+'</tr>'
 }))
 return '<h3>'+d.backend+' · '+d.size.join(' × ')+' · '+(name==='desktop'?'High':'Medium, simulated touch')+'</h3><p>'+d.gpu+' · '+(d.memory/1048576).toFixed(2)+' MiB total renderer texture estimate at boot · <a href="'+name+'.json">Raw timing data</a></p><div class=scroll><table><tr><th>Study</th><th>Frames / GPU</th><th>Interval</th><th>CPU</th><th>GPU</th><th>Calls</th><th>Triangles</th></tr>'+rows.join('')+'</table></div>'
}
fs.writeFileSync(out+'index.html',style+`
<h1>Crown Gate <i>in light</i></h1>
<nav><a href="palisade.html">Palisade studies ↗</a><a href="#detail">Materials</a><a href="#town">Buildings</a><a href="#timing">Performance</a><a href="#qa">Validation</a><a href="/play.html?camp&fort&ironwild=B">Play B ↗</a></nav>
<nav><select id=view aria-label="Scene">${Object.entries(titles).map(([k,t])=>'<option value="'+k+'">'+t+'</option>').join('')}</select><button>A</button><button class=active>B</button><button>C</button><button>Ink on / off</button></nav>
<div class=wipe><img id=right src="day-B.jpg"><img id=left src="day-V5.jpg"><input type=range aria-label="Comparison split" oninput="this.parentNode.style.setProperty('--x',this.value+'%')"><b id=l>V5</b><b id=r>B</b></div>
<script>
const buttons=[...document.querySelectorAll('button')],sel=document.querySelector('select')
let m='B',ink=false
function update(){
 document.querySelector('#left').src=ink?'day-'+m+'.jpg':sel.value+'-V5.jpg'
 document.querySelector('#right').src=(ink?'off':sel.value)+'-'+m+'.jpg'
 document.querySelector('#l').textContent=ink?m+' on':'V5'
 document.querySelector('#r').textContent=ink?m+' off':m
 buttons.forEach((b,i)=>b.classList.toggle('active',i===3?ink:b.textContent===m))
}
buttons.forEach((b,i)=>b.onclick=()=>{if(i===3){ink=!ink;sel.value='day'}else m=b.textContent;update()})
sel.onchange=()=>{ink=false;update()}
</script>
<p>Drag to compare against V5. Choose a treatment before toggling the afternoon ink pair. Open any thumbnail for the full render.</p>
<h2>Recommendation · B for everyday play</h2>
<p>A warms the existing sun and cools the hemisphere. B adds a broad directional wash on the original vertex normals, softer shadow sampling and distinct metal, cloth, timber and tile responses. C deepens baked joint occlusion and brings the fog ramp forward. C separates the distant chapel most clearly, but it also closes up the shaded footings and mutes distant landmarks. B keeps the clearest balance for navigation. Treat C as an optional scenic study.</p>
<div class=pairs>${tile('../crown-v4/concept.png'.replace('.png',''),'Approved concept').replace('concept.jpg','concept.png')}${tile('day-B','B · real-time capture')}</div>
<p>The illustration has brighter, broken edge strokes and more varied roof silhouettes. The screen capture retains V5’s profiles. Lighting improves plane separation but does not reproduce the brushwork. The reference has no calibrated camera.</p>
${grid('day')}${grid('off')}${grid('night')}${grid('rear',['V5','B'])}
<h2 id=detail>Material response</h2>
<p>Neutral shots hold the light rig constant and isolate the gate without shared camp lettering. The material pass reuses existing UV swatches, normals and baked occlusion. Iron gets a cooler edge, brass a warmer shoulder, and cloth less lift. Shingle undersides darken. Glass emission varies by facet within the existing housing. Wood uses the same seven V5 strips, so repeated grain is still visible. No extra faces, textures, bloom or sharpening.</p>
${grid('neutral')}${['timber','roof','lamp','crest','base'].map(k=>grid(k,['V5','B'])).join('')}
<h2 id=town>Across the settlement</h2>
<p>Only the shared sunlight, ambient, shadow and atmospheric controls extend to these buildings. The material-specific wash is confined to the fortification mesh. The mill’s pale sails and the Lodge’s shaded entry remain readable. The Foundry retains its darker iron, while the Training Grounds gains less because its entrance is already strongly lit. Keep existing asset palettes. For future kits, reserve separate material IDs for cloth, tile, iron, brass and wood, and use a broad normal-based highlight only on hard edges. Check the same scene at night before adoption.</p>
${['mill','lodge','foundry2','training'].map(k=>grid(k,['V5','B'])).join('')}
<h2 id=timing>Cost and variance</h2>
<p>Milliseconds shown as median / p95 / p99. CPU measures app frame work including submission. GPU uses asynchronous render timestamps. Intervals include pacing. Timings overlap. Calls and submitted triangles are medians across passes. Gate rows measure submission and GPU work under neutral lighting without camp postprocessing. The isolated interval includes the browser refresh floor.</p>
${table('desktop')}${table('mobile')}${grid('mobile',['V5','B'])}
<p>One Chrome session per backend. Same camera, geometry, clear afternoon, quality and resolution within each session. Dynamic resolution and automatic quality off. 32 warmup frames per switch, then 65 samples per pass in forward and reverse order for camp. Residents continue moving. Gate rows use one pass. The ink switch bypasses the world contour contribution but retains the same shader and mask work. These numbers do not estimate savings from removing the ink pipeline. Timestamp counts are smaller than frame counts, making tail values noisy.</p>
<p>The original V5 benchmark recorded 8.60 / 13.30 / 16.90 ms. In this run B and C have similar full-camp timing. The isolated shader is identical across treatments and only vertex data changes, so small GPU differences need repetition. The single 1024² RGBA atlas remains approximately 5.33 MiB with mipmaps. The lab retains extra CPU colour copies for switching. No new render targets or texture allocations were required.</p>
<h2 id=qa>Validation · separate from lighting</h2>
<p>The Academy now contains intentional obstacles and graded terrain. Updated tests check its drill course, firing lane and a real tower collision. Merchant rays now target the two current lettering planes. The unchanged road still clips the bench at (−32.18, −9.02). A <a href="academy.patch">separate route patch</a> keeps the lane at x = −32 until z = −4. It leaves the bench and its collider intact. <a href="regression.txt">75 tests passed</a> with that candidate. The unchanged road failed one of nine focused checks. Production is unchanged.</p>
<p><a href="live.json">Eight live loopback WebSocket clients</a> joined the Warcamp-only server for eight measured seconds. The run exercised movement, roster, chat and state delivery at 12 Hz with local account fixtures. It does not validate hosted sessions, remote latency or multiple graphical clients. WebGL2 used touch emulation on the laptop GPU. Physical mobile and thermal performance remain unverified.</p>
`)
const views={front:'Outside',rear:'Inside',tips:'Shared axe-cut shoulders',detail:'Rail connections',inside:'Inside bracing',play:'13 m approach',run:'21 m run',corner:'Right-angle return',grade:'17% grade',clay:'Clay',near:'27.9 m · near tier',far:'28.1 m · distant tier'}
fs.writeFileSync(out+'palisade.html',style+`<h1>Three metres of timber</h1><a href="index.html">← Crown Gate study</a>
<p>Recommend A for long runs. Its rear diagonal ties the rails together while the clear outer face preserves the rhythm of the trunks. B is a stronger exposed brace for short defensive sections, but the repeated diagonals dominate long runs. C is the heaviest and concentrates both brace ends at one point. All remain uninstalled.</p>
<div class=scroll><table><tr><th>Variant</th><th>Near triangles</th><th>Far triangles</th><th>21 m near</th><th>21 m far</th><th>Mesh calls</th></tr>
${[0,1,2].map(i=>'<tr>'+[['A · rear brace','B · double sided','C · chevron'][i],bay['front'+i].triangles-1,(bay['far'+i].triangles-1)/7,bay['near'+i].triangles-1,bay['far'+i].triangles-1,bay['run'+i].drawCalls-1].map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')}</table></div>
<p>One instanced mesh per run. <a href="bays.json">Raw WebGL2 counts</a> exclude the ground and include one fullscreen output triangle, subtracted above. Each variant uses the same trunk seed, rail endpoints, studio light and camera per row. The corner is a butt joint. The slope shears bays along a test plane. These are visual fit studies without collision. A 28 m study switch simplifies trunks and hardware while preserving tips. The 21 m row switches as a group. Watch for a change in the lower bark shading.</p>
${Object.entries(views).map(([key,title])=>'<h3>'+title+'</h3><div class=trio>'+[0,1,2].map(i=>tile(key+i,'ABC'[i]+' · '+title)).join('')+'</div>').join('')}`)

