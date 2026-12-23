from pathlib import Path
import json, math
d=Path('head-motion')
for k in ['native','r07']:
 def load(tag):return json.loads((d/tag/(k+'.json')).read_text())
 q=load('gridHillsBCheek')
 a=q['rows'][0]['ads']
 b=load('gridHillsB')['rows'][0]['ads']
 assert len(a)==len(b)==32
 for s,r in zip(a,b):
  assert s['name']==r['name'] and s['body'] and s['model']==(k=='r07') and s['prone'] and s['gun'] and s['held']==s['slot']=='smr' and s['swap']==1
  assert abs(s['yaw']+math.pi/2)<.001 and abs(s['pitch']+.1197)<.001 and s['options']['kit']=='technician'
  assert math.dist(s['axis'],r['axis'])<.001 and math.dist(s['w'],r['w'])<.005
 print(k,'head contact counts',*[sum(bool(s['hit']['headGun'])for s in series)for series in [b,a]])
 for i in (3,8,32):
  label='ads'+str(i)
  views=[v for v in q['shots']if v['label']==label]
  assert [v['degrees']for v in views]==[0,90,180,-90]
  assert not any(v['counts']['noop']for v in views)
  counts=[[v['counts'][p]for v in views]for p in ['head','held']]
  assert all(max(row)>100 for row in counts)
  s=a[i-1];tr=s['options'].get('trace',[])
  print(label,s['aim'],counts,s['hit']['headGun'],tr[:2])
from PIL import Image,ImageDraw
out=Image.new('RGB',(1008,6*182))
draw=ImageDraw.Draw(out)
for y,(k,i) in enumerate((k,i) for k in ['native','r07'] for i in [3,8,32]):
 stem=str(d/'gridHillsBCheek'/f'{k}-ads{i}')
 for j in [0,1]:
  for col,ext in enumerate(['',f'-{j}-head',f'-{j}-held']):
   pic=Image.open(stem+ext+'.jpg')
   x=336*j if col==0 else 0
   tile=pic.crop((x,0,x+336,336)).resize((168,168))
   out.paste(tile,(504*j+168*col,182*y+14))
   draw.text((504*j+168*col+2,182*y),k+' '+str(i)+' '+['full','no head','no SMR'][col])
out.save(d/'terrain-cheek.jpg',quality=92)
