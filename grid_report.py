from pathlib import Path
import json,sys,math
from PIL import Image,ImageDraw
d=Path('head-motion')/sys.argv[1]
for f in sorted(d.glob('*.json')):
 q=json.loads(f.read_text());rows=q['rows'][0]['samples']
 img=Image.new('RGB',(180*5,202*math.ceil(len(rows)/5)))
 for i,(s,shot) in enumerate(zip(rows,q['shots'])):
  n=s['name'];x=i%5*180;y=i//5*202
  img.paste(Image.open(d/(f.stem+'-'+n+'.jpg')).resize((180,180)),(x,y))
  ImageDraw.Draw(img).text((x,y+180),n+' '+(s['slot'] if s['blade'] else s['held']))
  h=s['hit']
  hit=[k for k in ('headGun','headCape','headPaw','capePaw','gunCape') if h[k] and any(h[k])]
  hit+=[r[0]+':'+str([i for i,x in enumerate(r[1:]) if x]) for r in h['mounted'] if any(r[1:])]
  print(f.stem,n,s['look'],(s['slot'] if s['blade'] else s['held']),int(s['prone']),round(s['swap'],2),[round(k,3)for k in s['wrists']],shot['counts'],hit)
 img.save(d/(f.stem+'-cases.jpg'),quality=91)
