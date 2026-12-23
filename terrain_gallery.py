from pathlib import Path
import sys,json
d=Path('head-motion')
cases=[]
for old,new in zip(['gridFlatA','gridHillsA'],sys.argv[1:]):
 def read(tag,k):
  q=json.loads((d/tag/(k+'.json')).read_text())
  return {s['name']:s for s in q['rows'][0]['samples'] if any(x['label']==s['name']for x in q['shots'])}
 rows=[read(t,k) for k in ['native','r07'] for t in [old,new]]
 for n in rows[0]:
  if n not in rows[1]:continue
  paths=[t+'/'+k+'-'+n for k in ['native','r07']for t in [old,new]]
  opts=[f.stem[len('native-'+n):] for f in sorted((d/old).glob('native-'+n+'-*.jpg'))]
  opts=['']+[o for o in opts if all((d/(p+o+'.jpg')).exists()for p in paths)]
  states=[]
  for r in rows:
   s=r[n];q=s['options']
   states.append([s['pitch'],s['swap'],s['slot'],s['held'],s['gun'],q['paws'][0]['terrain'],bool(s['hit']['capePaw'][1]),any(x[4] for x in s['hit']['mounted'])])
  cases.append([n,paths,opts,states])
(d/'terrain.html').write_text("""<!doctype html><meta charset=utf-8><title>Engineer transfer · field review</title>
<style>body{background:#102029;color:#f4f4ef;font:16px system-ui;margin:2%}button,select{padding:7px}figure{display:inline-block;vertical-align:top;width:48%;margin:0}img{width:100%;max-width:672px}figcaption{margin:12px 0}</style>
<h2>Prone handoff · native and R07</h2>
<select id=k><option value=2>R07</option><option value=0>Native</option></select>
<button id=prev>Previous</button> <select id=pose></select> <button id=next>Next</button>
<select id=layer></select><p id=info></p>
<figure><figcaption id=oldcap></figcaption><img id=oldpic></figure>
<figure><figcaption id=newcap></figcaption><img id=newpic></figure>
<p>Front and +90° above rear and −90°. Single panels hide one part. Paw 0 is left, paw 1 right. Gap is left paw over the height field in model units. A hit marks a triangle crossing. Review visibility separately. Suffix h denotes an extra pose-time sample.</p>
<script>const cases="""+json.dumps(cases)+"""
cases.forEach(([n],i)=>pose.add(new Option(n,i)))
function draw(){
 const [name,paths,opts,states]=cases[pose.selectedIndex],i=+k.value
 const [pitch,phase,slot,held,on]=states[i]
 info.textContent='Pitch '+pitch.toFixed(4)+' · phase '+phase.toFixed(5)+' · selected '+slot+' · held '+held+' · displayed '+(on?held:'mounted SMR only')
 ;[oldpic,newpic].forEach((el,j)=>{
 el.src=paths[i+j]+layer.value+'.jpg'
 const s=states[i+j]
 ;[oldcap,newcap][j].textContent=(j?'Revised':'Incoming')+' · gap '+s[5].toFixed(4)+' · right paw hits '+([s[6]?'train':'',s[7]?'mount':''].filter(Boolean).join(' + ')||'none')
 })
}
function change(){
 layer.replaceChildren(...cases[pose.selectedIndex][2].map(o=>new Option(o?['Front','+90','Rear','−90'][+o[1]]+' hide '+o.slice(3):'Four angles',o)))
 draw()
}
pose.onchange=change;k.onchange=layer.onchange=draw
function move(d){pose.selectedIndex=(pose.selectedIndex+d+cases.length)%cases.length;change()}
prev.onclick=()=>move(-1);next.onclick=()=>move(1)
pose.selectedIndex=cases.findIndex(x=>x[0]==='flat0-back12');change()
</script>""",encoding='utf8')
print(len(cases),'panels',sum(len(c[2])*4 for c in cases))
