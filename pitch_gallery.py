from pathlib import Path
import json,sys
d=Path('head-motion')
tags=['gridPitchViewA',sys.argv[1]]
def get(t,k):return json.loads((d/t/(k+'.json')).read_text())
raw=get(tags[0],'native')
names=list(dict.fromkeys(x['label']for x in raw['shots'] if not x['label'].startswith('zoom-')))
data={}
for t in tags:
 for k in ['native','r07']:
  q=get(t,k)
  data[t+'/'+k]={s['name']:[s['slot'],s['held'],s['gun'],round(s['swap'],4),s['pitch'],s['yaw'],round(s['terrainMin'],4),s['hit']['headGun']]for s in q['rows'][0]['samples'] if s['name']in names}
controls={n:[x.stem[len('native-'):] for x in sorted((d/tags[0]).glob('native-*'+n+'*.jpg')) if x.stem.split('native-')[-1].removeprefix('zoom-') in [n]+[n+'-'+str(j)+'-'+h for j in range(4) for h in ['head','held']]]for n in names}
(d/'pitch.html').write_text("""<!doctype html><meta charset=utf-8><title>Prone SMR review</title>
<style>body{margin:2%;background:#101b24;color:#ebf1f4;font:16px system-ui}button,select{padding:6px}img{width:48%;max-width:672px}p{margin:6px}</style>
<h2>Valley · prone SMR | incoming left · revised right</h2>
<select id=kind><option>r07</option><option>native</option></select>
<button id=prev>Previous</button> <select id=step></select> <button id=next>Next</button> <select id=layer></select>
<p id=state></p><img id=before> <img id=after>
<p>Front and +90° above rear and −90°. Single images hide the named part at angles 0 / 1 / 2 / 3 in the same order. Zoom follows the weapon. Samples are unevenly spaced.</p>
<script>const [tags,data,names,controls]="""+json.dumps([tags,data,names,controls])+"""
const stepEl=document.getElementById('step')
names.forEach(n=>stepEl.add(new Option(n,n)))
function draw(){
 const n=stepEl.value
 const r=data[tags[1]+'/'+kind.value][n]
 state.textContent='Pitch '+r[4].toFixed(4)+' · yaw '+r[5].toFixed(4)+' · phase '+r[3]+' · selected '+r[0]+' · held '+r[1]+' · displayed '+r[2]+' · terrain gap '+(r[2]?r[6]:'hidden')
 ;[before,after].forEach((el,i)=>el.src=tags[i]+'/'+kind.value+'-'+layer.value+'.jpg')
}
function choose(){
 const n=stepEl.value
 layer.replaceChildren(...controls[n].map(v=>new Option(v,v)))
 layer.value=n;draw()
}
function move(d){stepEl.selectedIndex=(stepEl.selectedIndex+d+names.length)%names.length;choose()}
prev.onclick=()=>move(-1);next.onclick=()=>move(1)
stepEl.onchange=choose;kind.onchange=layer.onchange=draw;stepEl.value='plus-out8';choose()
</script>""",encoding='utf8')
