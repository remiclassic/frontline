from pathlib import Path
import math,json,sys,statistics
from PIL import Image,ImageDraw
for tag in sys.argv[1:]:
 d=Path('head-motion')/tag
 for f in sorted(d.glob('*.json')):
  data=json.loads(f.read_text())
  print(f,data['backend'],data['map'])
  for case in data['rows']:
   hz=case['hz'];rows=case['sequence']
   def angle(a,b):return math.degrees(math.acos(min(1,max(-1,sum(i*j for i,j in zip(a,b))))))
   def distance(a,b):return math.dist(a['head'],b['head'])
   pairs=list(zip(rows,rows[1:]))
   delta=[distance(a,b) for a,b in pairs]
   peak=max(delta)
   fixed=max(distance(a,b) for a,b in pairs if a['elapsed']==b['elapsed']) if hz==120 else 0
   print(hz,'peak',round(peak,5),'at',round(rows[delta.index(peak)+1]['elapsed'],4),'speed',round(peak*hz,3),'repeat',round(fixed,4),'path',round(sum(delta),4),'aim min',round(min(a['aim'] for a in rows),4),'axis max',round(max(angle(a['axis'],rows[-1]['axis']) for a in rows),3),'weapon step',round(max(math.dist(a['w'],b['w']) for a,b in pairs),4),'pickup',max(a['pick'] for a in rows))
   if hz==120:print('120 paired steps', [round(x,4) for x in delta[:16]])
  print('verified',[(x['label'],x['counts']) for x in data['shots'] if x['counts']][:4])
  img=Image.new('RGB',(192*6,211*4))
  for j,hz in enumerate((30,60,120,20)):
   for i,t in enumerate((.0333,.0667,.1,.1667,.4667,.5333) if hz!=20 else (.05,.1,.15,.2,.5,.55)):
    k=round(t*hz);x=i*192;y=j*211
    img.paste(Image.open(d/f'{f.stem}-s{hz}-{k}.jpg').resize((192,192)),(x,y))
    ImageDraw.Draw(img).text((x,y+192),f'{f.stem} {hz} Hz {k/hz:.3f}')
  img.save(d/(f.stem+'-sheet.jpg'),quality=91)
