import math,json,sys
from pathlib import Path
for folder in sys.argv[1:]:
 for f in (Path('head-contact')/folder).glob('*.json'):
  L=[r for r in json.loads(f.read_text())['log'] if r[0]=='lowAim']
  print(f,len(L),max(r[-1]['pickup'] for r in L))
  for a,b in zip(L,L[1:]):
   d=math.dist(a[11:14],b[11:14])
   if d>.06 or bool(a[-1]['pickup'])!=bool(b[-1]['pickup']):print(*[round(x,4) for x in (a[1],b[1],d,a[-1]['pickup'],b[-1]['pickup'])],a[-1]['clip'],b[-1]['clip'])
