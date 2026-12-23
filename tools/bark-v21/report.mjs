import fs from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
import {pathToFileURL} from 'node:url'
const root='output/bark-v21/'
const read=id=>JSON.parse(fs.readFileSync(root+id+'.json'))
const rows=[], cards=[]
const names={live:'Warcamp',sculpted:'Preview only · sculpted Warcamp',seven:'Preview only · Ironwood V7'}
for(const file of fs.readdirSync(root).filter(f=>f.endsWith('-legacy.json'))){
 const id=file.slice(0,-12), look=fs.existsSync(root+id+'-default.json')?'default':'woodland'
 if(id==='vermilion-gl'&&fs.existsSync(root+'vermilion-zones-default.json'))continue
 const a=read(id+'-legacy'), b=read(id+'-'+look)
 if(a.woodland||!b.woodland||a.backend!==b.backend)throw Error(id)
 const [map,profile]=id.split('-')
 for(const [view,f] of Object.entries(b.frames)){
  const g=a.frames[view]
  const diffs=['calls','tris','textures','texturesSize','geometries','total','cam'].filter(k=>JSON.stringify(f[k])!==JSON.stringify(g[k]))
  if(a.bytes!==b.bytes||JSON.stringify(a.trees)!==JSON.stringify(b.trees))diffs.push('trees')
  if(diffs.length)throw Error([id,view,...diffs].join(' '))
  rows.push({id,view,backend:b.backend,changes:diffs,original:g,woodland:f,treeBytes:b.bytes})
  cards.push({id,look,view,title:(names[map]||map[0].toUpperCase()+map.slice(1))+' / '+({field:"Landscape",forest:"Forest",grove:"Daylight",night:"Night",sunset:"Sunset",pink:"Wisteria",oak:"Ironwood",far:"Distance"}[view]||view)+' / '+(profile==='mobile'?'Touch emulation':b.backend),rank:({live:0,oakheart:1,kingsfall:2,sculpted:5,seven:6}[map]??3)+(profile==='gl'||profile==='zones'?0:10)})
 }
}
cards.sort((a,b)=>a.rank-b.rank)
fs.writeFileSync(root+'captures.json',JSON.stringify(rows,null,2))
const median=a=>{const s=[...a].sort((x,y)=>x-y);return (s[5]+s[6])/2}
let timing=''
for(const profile of ['gl','gpu','mobile']){
 if(!fs.existsSync(root+'paired-'+profile+'.json'))continue
 const p=read('paired-'+profile)
 if(p.frames.some(f=>f[0]<10)||new Set(p.frames.map(JSON.stringify)).size!==1)throw Error("Unstable scene "+profile)
 const result=[profile,p.backend,median(p.legacy).toFixed(2),median(p.woodland).toFixed(2),...p.frames[0]]
 console.log(result,new Set(p.frames.map(JSON.stringify)).size)
 timing+='<tr>'+result.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
}
fs.writeFileSync(root+'index.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Woodland · V2.1</title>
<style>body{background:#131914;color:#ede9db;margin:3vw;font:16px/1.55 system-ui}h1{font:36px Georgia;margin:0}button,select{background:#28362c;border:1px solid #768974;color:inherit;font:inherit;padding:.4em;border-radius:5px;margin:5px 0;max-width:100%}main{display:grid;gap:12px;grid-template-columns:1fr 1fr}main.large{display:block}img{width:100%;display:block}a{color:#d6c393}table{display:block;overflow:auto}td,th{padding:5px 12px;text-align:left}p{max-width:88ch}@media(max-width:800px){main{display:block}}</style>
<h1>Woodland Bark V2.1</h1><p>Matched gameplay views · Select a frame to open the full capture. The forest camera approximates the supplied reference. Preview models remain optional.</p>
<button id=prev>←</button> <select id=scene></select> <button id=next>→</button> <button onclick="document.querySelector('main').classList.toggle('large')">Stack / compare</button>
<main>${['Original materials','Woodland V2.1 · localized moss'].map(t=>'<div><h3>'+t+'</h3><a target=_blank><img alt="'+t+'"></a></div>').join('')}</main>
<h2>Warcamp rendering</h2><p>All ${rows.length} pairs matched on camera, tree counts, tree buffer bytes, draw calls, triangles and renderer memory. The optional previews use different models from live Warcamp. Compare within each pair.</p><p>Median milliseconds per frame across 12 batches of 16 desktop or 48 touch renders per material, alternating in one scene with GPU synchronization. Excludes downloads and initial uploads. Touch emulation uses a desktop GPU. A shorter touch run measured 1.38 ms original and 1.44 ms woodland. The longer repeat below reversed that difference. Treat the timings as a regression check only.</p>
<table><tr><th>Profile<th>Backend<th>Original ms<th>V2.1 ms<th>Calls<th>Triangles<th>Texture bytes</tr>${timing}</table>
<p>The native-size lossless atlas files add 2.78 MiB for both Warcamp resolutions combined, or 0.61 MiB for far textures alone. Only the selected material set loads. Append <code>&amp;bark=legacy</code> to a game URL with existing parameters or use <code>?bark=legacy</code> and reload to restore the originals.</p>
<a href="captures.json">Camera and renderer counters for all ${rows.length} comparisons</a>
<script>const data=${JSON.stringify(cards)},s=document.querySelector('select')
data.forEach(x=>s.add(new Option(x.title)))
function show(i){s.selectedIndex=(i+data.length)%data.length;const c=data[s.selectedIndex];document.querySelectorAll('img').forEach((img,j)=>img.parentNode.href=img.src=c.id+'-'+(j?c.look:'legacy')+'-'+c.view+'.jpg')}
s.onchange=()=>show(s.selectedIndex);document.querySelector('#prev').onclick=()=>show(s.selectedIndex-1);document.querySelector('#next').onclick=()=>show(s.selectedIndex+1);show(0)</script>`)
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.goto(pathToFileURL(root+'index.html').href)
 await page.evaluate(async()=>{for(let i=0;i<data.length;i++){show(i);await Promise.all([...document.images].map(img=>img.decode()))}})
 console.log(cards.length,'pairs decoded')
}finally{await browser.close()}




