import json,sys
from pathlib import Path
d=Path('head-motion')
tags=sys.argv[1:]
raw=[json.loads((d/t/(k+'.json')).read_text())['rows'][0]['samples'] for t in tags for k in ('native','r07')]
data=[[dict(name=s['name'],selected=s['slot'],held=s['held'],visible=s['gun'],phase=round(s['swap'],3),mounts=[x[0].split()[-1] for x in s['hit']['mounted']])for s in r] for r in raw]
(d/'transfer.html').write_text("""<!doctype html><meta charset=utf-8><title>Rivet transfer review</title><style>body{background:#12202a;color:white;font:16px system-ui}img{width:48%;max-width:672px}input{width:60%}button,select{padding:6px}</style>
<h2>Valley Â· native left / R07 right</h2>
<select id=run></select> <button id=play>Play / pause</button> <select id=jump></select> <select id=part></select>
<p><input type=range min=0 value=0 id=bar> <span id=info></span></p>
<img id=a> <img id=b>
<p>Each block reads front, +90Â°, rear, âˆ’90Â°. Isolations show one angle with a part hidden. Playback slowed for review.</p>
<script>const tags="""+json.dumps(tags)+",rows="+json.dumps(data)+"""
tags.forEach((x,i)=>run.add(new Option(['Incoming','Final'][i]+' · '+x,x)))
bar.max=rows[0].length-1
const cases=['inspect','reverse11','reverse28','redirect12','redirect14','ammo']
cases.forEach(x=>jump.add(new Option(x,rows[0].findIndex(r=>r.name===x))))
function draw(){
const r=rows[2*run.selectedIndex]
bar.max=r.length-1
const s=r[+bar.value],last=part.value
for(const opt of jump.options)opt.value=r.findIndex(x=>x.name===opt.text)
jump.selectedIndex=cases.indexOf(s.name)
part.replaceChildren(new Option('Four views',''))
if(cases.includes(s.name))for(let i=0;i<4;i++)for(const p of ['cape',...s.mounts])part.add(new Option(['Front','+90','Rear','âˆ’90'][i]+' hide '+p,'-'+i+'-'+p))
part.value=last
if(part.selectedIndex<0)part.selectedIndex=0
info.textContent=s.name+' Â· '+s.selected+' / '+s.held+' Â· active visible '+s.visible+' Â· phase '+s.phase
a.src=run.value+'/native-'+s.name+part.value+'.jpg'
b.src=run.value+'/r07-'+s.name+part.value+'.jpg'
}
let timer
play.onclick=()=>{if(timer){clearInterval(timer);timer=null}else timer=setInterval(()=>{bar.value=(+bar.value+1)%rows[2*run.selectedIndex].length;draw()},175)}
jump.onchange=()=>{bar.value=jump.value;draw()}
bar.oninput=part.onchange=run.onchange=draw;
let previous=0
run.onchange=()=>{const old=rows[2*previous][+bar.value];previous=run.selectedIndex;bar.max=rows[2*previous].length-1;bar.value=Math.max(0,rows[2*previous].findIndex(v=>v.name===old.name));draw()}
draw()</script>""",encoding='utf8')
