from pathlib import Path
import json, math
from PIL import Image,ImageDraw
base=Path('head-contact')
rows=[]
for stage in ('run','after','final','review','supplyBefore','supplyAfter','checked'):
 for path in sorted((base/stage).glob('*.json')):
  q=json.loads(path.read_text());L=q['log']
  visible=[(math.dist(a[11:14],b[11:14]),b[1]-a[1],a[0],b[0],i) for i,(a,b) in enumerate(zip(L,L[1:])) if a[9] and b[9] and a[22] and b[22]]
  mv=max(r for r in visible if r[2]==r[3]=='primary')
  peak=max(visible)
  tests=[r for r in q['shots'] if len(r)==5]
  contacts=q.get('checks',[])
  rows.append(f'| [{stage}/{path.stem}]({stage}/{path.name}) | {len(L)} | {mv[0]:.4f} / {1000*mv[1]:.1f} | {peak[0]:.4f} / {1000*peak[1]:.1f} ({peak[3]} #{peak[4]}) | {max(x[2] for x in tests)} | {min(x[3] for x in tests)} | {min(x[4] for x in tests)} | {sum(bool(any(x[2:])) for x in contacts)} / {len(contacts)} |')
(base/'TABLE.md').write_text('''# Submitted samples

Times in ms of simulation, distances in root-local model units. Compare the rate-controlled tests for the effect of smoothing. Peak frame deltas in the browser vary with update spacing. Index marks the first of two log rows. Pixel columns use the no-op maximum and minimum component-removal counts over profile checks. Contact counts are frames with at least one intersection over tested frames. 0 / 0 means no mesh test. Early fixed crops with a zero pixel count are excluded. Only review, supply and checked have corrected secondary views.

| Evidence | Rows | Swap step / dt | Largest visible step / dt | No-op | Head | Held | Contact |
|---|---:|---:|---|---:|---:|---:|---:|
'''+'\n'.join(rows)+'\n',encoding='utf8')
for stage in ['review','supplyBefore','supplyAfter','checked']:
 for k in ['gear','']:
  images=[(f'{s}{k}',name) for s in ['native','r07'] for name in ('aim-86','reload--37','crouch--37','lowAim-146','primary-86','sprint-86')]
  if not all((base/stage/f'{s}-{name}.jpg').exists() for s,name in images):continue
  sheet=Image.new('RGB',(1200,446))
  for i,(s,name) in enumerate(images):
   x=i%6*200;y=i//6*223
   sheet.paste(Image.open(base/stage/f'{s}-{name}.jpg').resize((200,200)),(x,y))
   ImageDraw.Draw(sheet).text((x,y+201),s+' '+name)
  sheet.save(base/(stage+'-'+(k or 'stock')+'.jpg'),quality=93)
