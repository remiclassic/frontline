import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root='output/field-woods/', read=id=>JSON.parse(readFileSync(root+id+'.json','utf8'))
const audit=read('audit')
assert.deepEqual(audit,read('original'))
const runs=['oakheart-gpu-ultra','valley-gl-high','frost-gl-high','jungle-touch-low','hollowlands-gpu-high','medcoast-gl-medium','dust-gl-high','briarwood-gpu-high','dreadmarsh-gl-high','vermilion-gl-high','silt-gl-high','combat-gl-high']
const titles={valley:'Valley',dust:'Dust Basin',oakheart:'Oakheart',jungle:'Jungle',medcoast:'Mediterranean Coast',dreadmarsh:'Dreadmarsh',frost:'Frostline',briarwood:'Briarwood',hollowlands:'The Hollowlands',combat:'Valley · 50 vs 50',vermilion:'Vermilion',silt:'Silt'}
const mean=v=>v.reduce((a,b)=>a+b)/v.length
const q=(v,p)=>[...v].sort((a,b)=>a-b)[Math.ceil(v.length*p)-1]
const r=n=>Math.round(n*10)/10
const metrics=a=>{
 const m=a.walk||a.live
 return {fps:r(1000/mean(m.times)),median:r(q(m.times,.5)),p95:r(q(m.times,.95)),p99:r(q(m.times,.99)),worst:r(Math.max(...m.times)),
 draws:Math.round(mean(m.callsByFrame)),triangles:Math.round(mean(m.trisByFrame)),resources:r(m.bytes/1048576),textures:r(m.textureBytes/1048576),mapMs:Math.round(a.load),bootMs:a.boot,changes:m.transitions,skipped:m.jumps}
}
const shots=[],stats=[],rows=[],details=[]
const tr=cells=>'<tr>'+cells.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
for(const id of runs)for(const pass of ['final','repeat']){
 const [map,api,quality]=id.split('-'),combat=map==='combat'
 const prefix=pass+'/'+id
 if(!existsSync(root+prefix+'-new.json')||!existsSync(root+prefix+'-old.json')){if(pass==='final')console.log('Pending',id);continue}
 const [a,b]=['old','new'].map(v=>read(prefix+'-'+v))
 if(a.stems){
  const stems=new Set(b.stems)
  assert.ok(a.stems.every(p=>stems.has(p)))
  assert.equal(a.other,b.other)
  details.push(titles[map]+' moved '+(b.stems.length-a.stems.length)+' existing plants from static scenery to instances.')
 }
 for(const k of a.stems?['map','backend','quality']:['map','backend','quality','placements','trees'])assert.deepEqual(a[k],b[k],id+' '+k)
 if(!combat)assert.equal(a.colliderHash,b.colliderHash,id)
 const tag=b.backend+' · '+quality+(api==='touch'?' · touch emulation':'')
 const title=titles[map], biome=audit.find(x=>x.id===b.map).biome
 for(const view of combat?['field']:['forest','close']){
  if(!combat)assert.deepEqual(a.frames[view].cam,b.frames[view].cam,id)
  if(pass==='final')shots.push({prefix,title,tag,biome,view,name:title+' / '+({forest:'Landscape',close:'Close view',field:'Combat'}[view]),models:b.models})
 }
 const before=metrics(a),after=metrics(b)
 stats.push({id,pass,before,after})
 const both=k=>[before,after].map(t=>t[k].toLocaleString('en-US')).join(' → ')
 rows.push(tr(['<b>'+title+(pass==='repeat'?' · reverse order':'')+'</b><br>'+tag,...['fps','median','p95','p99','worst','draws','triangles','resources','textures','mapMs','bootMs'].map(both),combat?'—':after.changes+' / '+after.skipped,'<a href="'+prefix+'-old.json">A</a> · <a href="'+prefix+'-new.json">B</a>']))
}
writeFileSync(root+'metrics.json',JSON.stringify(stats,null,2))
const layout=readFileSync('tools/field-woods/template.html','utf8').replace('{{1}}',rows.join('')).replace('{{2}}',audit.map(o=>tr([o.id,o.biome,o.season,o.colliders,Object.entries(o.counts).map(([k,n])=>k+' × '+n).join(', ')||'—'])).join('')).replace('{{shots}}',JSON.stringify(shots)).replace('{{maps}}',audit.length).replace('{{extra}}','<p>'+details.join(' ')+'</p>')
writeFileSync(root+'index.html',layout)
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.goto(pathToFileURL(root+'index.html').href)
 console.log(await page.evaluate(async()=>{for(let j=0;j<shots.length;j++){show(j);await Promise.all([...document.images].map(i=>i.decode()))}return shots.length}),'decoded pairs',details)
}finally{await browser.close()}
