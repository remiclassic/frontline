from pathlib import Path
import sys,json,math
from PIL import Image,ImageDraw
d=Path('head-motion')
tags=['gridPitchViewA',sys.argv[1]]
for k in ['native','r07']:
 for t in tags:
  q=json.loads((d/t/(k+'.json')).read_text())
  states=q['rows'][0]['samples']
  print(t,k,'head vs held',sum(bool(s['hit']['headGun']) for s in states),'head vs paw',sum(any(s['hit']['headPaw']) for s in states))
  for f in ['headGun','gunCape','headPaw','capePaw']:
   print(f,[s['name']for s in states if any(s['hit'][f]or[])])
  print('low',[s['name'] for s in states if s['gun'] and s['terrainMin']<0])
  print('mounted cloth',sum(any(o[2] for o in s['hit']['mounted'])for s in states))
  print('mounted paws',sum(any(o[3] or o[4] for o in s['hit']['mounted'])for s in states))
  print('no-op exclusions',[(x['label'],x['degrees'],x['counts']['noop']) for x in q['shots'] if x['counts'].get('noop')])
  for s in states:
   if 'low' in s['options']:
    print(s['name'],'paws minimum',s['options']['low'])
    assert min(s['options']['low'])>0
  for s in states:
   if s['name']=='plus-out8':
    print('out8 controls',[x['counts'] for x in q['shots'] if x['label']==s['name']])
for j,n in enumerate(['plus-out8','plus-back12','minus-back17']):
 im=Image.new('RGB',(1008,782))
 for i,k in enumerate(['native','r07']):
  for c,t in enumerate(tags):
   a=Image.open(d/t/(k+'-zoom-'+n+'.jpg'))
   for l,v in enumerate([0,2,3] if j!=2 else [0,1,3]):
    x,y=v%2*336,v//2*336
    im.paste(a.crop((x,y,x+336,y+336)).resize((252,252)),(252*(i*2+c),l*252+26))
   ImageDraw.Draw(im).text((252*(i*2+c)+8,6),k+' '+('incoming' if not c else 'revised'))
 im.save(d/('compare-'+n+'.jpg'),quality=90)

