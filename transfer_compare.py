import json,math
from pathlib import Path
d=Path('head-motion')
def samples(tag,k):
 a=json.loads((d/tag/(k+'.json')).read_text())
 assert a['backend']=='WebGL 2' and a['map']=='valley'
 return {s['name']:s for s in a['rows'][0]['samples']}
for k in ['native','r07']:
 a,b,c=[samples(tag,k)for tag in ['gridClothA','gridClothLast1','gridClothDetail']]
 assert a.keys()<=b.keys()
 for n in a:
  assert all(a[n][f]==b[n][f] for f in ['look','slot','held','gun','prone','crouch']),n
  assert abs(a[n]['swap']-b[n]['swap'])<1e-5 and abs(a[n]['pitch']-b[n]['pitch'])<.01,n
 print(k,'matched',len(a),'max head and active prop position difference',*[max(math.dist(s[f],b[n][f]) for n,s in a.items() if s['gun'])for f in ['head','w']])
 for r in [c,b]:
  print('ammo',sum(x[0]=='weapon' for x in r['ammo']['options']['smr']['cloth']),'rise steps intersecting',sum(any(x[0]=='weapon' for x in r['rise'+str(i)]['options']['smr']['cloth'])for i in range(1,44)))
  for n in ['inspect','reverse11','reverse28']:
   assert all(v[0]=='hardware' for v in r[n]['options']['carbine']['cloth'])
 assert all(s['slot']=='ammo' and s['prone'] for n,s in b.items() if n.startswith('stow'))
 print('stow head checks',[(n,h['hit']['headGun']) for n,h in b.items()if n.startswith('stow') and h['hit']['headGun']])
