import json,sys,math
from pathlib import Path
from collections import Counter
d=Path('head-motion')
def read(tag,k):return json.loads((d/tag/(k+'.json')).read_text())
def rows(tag,k):return {s['name']:s for s in read(tag,k)['rows'][0]['samples']}
names='inspect reverse11 reverse28 redirect12 redirect14 ammo'.split()
for k in ['native','r07']:
 t=sys.argv[1]
 q=read(t,k)
 r=rows(t,k)
 old=rows('gridFinal',k)
 assert len(r) in (117,150) and len(q['shots'])==len(r)*4
 for n in names:
  s=r[n]
  assert all(s[key]==old[n][key] for key in ['slot','held','look','gun','prone','crouch'])
  assert abs(s['swap']-old[n]['swap'])<.001
  views=[x['counts'] for x in q['shots'] if x['label']==n]
  assert len(views)==4
  if any(v['noop'] for v in views):print('Excluded noisy controls',n,[v['noop'] for v in views])
  views=[v for v in views if not v['noop']]
  assert len(views)>=3
  print(k,n,s['slot'],s['held'],s['gun'],s['swap'],{key:max(v[key]for v in views) for key in views[0]})
  assert all(max(v[key] for v in views)>10 for key in views[0] if key!='noop' and (key!='held' or s['gun']))
 for n,s in r.items():
  h=s['hit']
  if n in old:assert abs(s['pitch']-old[n]['pitch'])<.01,n
  if any(h['capePaw']) or h['gunCape']:print('review',n,h['capePaw'],h['gunCape'])
  if n in ('stow11','stow14','stow16','stow18'):
   counts=[x['counts'] for x in q['shots'] if x['label']==n]
   pixels=[x['held']-x['noop'] for x in counts]
   print('pack pixels',n,pixels)
   assert max(pixels)>100 and s['gun'] and s['held']=='ammo'
  assert not (h['headGun'] or h['headCape'] or any(h['headPaw']) or (any(h['capePaw']) and n!='stow9') or (h['gunCape'] and n!='stow7') or any(x[1] for x in h['mounted'])),n
  assert max(s['wrists'])<.003
  if s['gun']:assert s['y'][0]>0,n
 print(k,'min Y',min(s['y'][0] for s in r.values() if s['gun']),'max wrist',max(max(s['wrists']) for s in r.values()))
 det=rows(sys.argv[2],k)
 for n in names:
  print(n,[(i,x,dict(Counter(z[0] for z in v)))for i,o in det[n]['options'].items() for x,v in o.items() if x!='count' and v])
 for n in ['ammoProne','pack']+['rise'+str(i) for i in range(1,44)]+['ammo']:
  assert not any(z[0]=='weapon' for z in det[n]['options']['smr']['cloth']),n
