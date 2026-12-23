import sys,json
from pathlib import Path
from PIL import Image,ImageDraw
d=Path('head-motion')/sys.argv[1]
for k in sys.argv[2:]:
 rows=json.loads((d/(k+'.json')).read_text())['rows'][0]['samples']
 print(k,len(rows))
 for key in ['headGun','headCape','headPaw','capePaw','gunCape','mounted']:
  print(key,[(s['name'],s['hit'][key])for s in rows if key=='mounted' and any(x[1] for x in s['hit'][key]) or key!='mounted' and any(s['hit'][key] or [])][:6])
 print('min ground',min((s['y'][0],s['name']) for s in rows if s['gun']),'wrist',max((max(s['wrists']),s['name'])for s in rows))
 for a in ['reverse','redirect','rise']:
  seq=[s for s in rows if s['name'].startswith(a)]
  for j in range(1,5):
   print(a,j,[i+1 for i,s in enumerate(seq) if any(x[j] for x in s['hit']['mounted'])])
  im=Image.new('RGB',(8*160,160*((len(seq)+7)//8)))
  for i,s in enumerate(seq):
   im.paste(Image.open(d/(k+'-'+s['name']+'.jpg')).resize((160,160)),(160*(i%8),160*(i//8)))
  im.save(d/(k+'-'+a+'.jpg'),quality=87)
