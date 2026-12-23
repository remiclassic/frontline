import json,math,sys
from pathlib import Path
d=Path('head-motion')/sys.argv[1]
a,b=[json.loads((d/(name+'.json')).read_text()) for name in ['native','r07']]
assert a['map']==b['map']=='valley' and a['backend']==b['backend']=='WebGL 2'
for q in [a,b]:
 assert len(q['rows'])==4
 for case in q['rows']:
  r=case['sequence'];hz=case['hz']
  assert all(v['aim']>.99 and v['crouch'] and v['gun'] and v['held']=='pistol' for v in r)
  assert max(v['pick'] for v in r)==1 and r[-1]['pick']==0
  assert all(abs(v['elapsed']-math.floor((i+1)*60/hz+1e-7)/60)<.0001 for i,v in enumerate(r))
  delta=[math.dist(x['head'],y['head']) for x,y in zip(r,r[1:])]
  angle=max(math.degrees(math.acos(min(1,sum(x*y for x,y in zip(v['axis'],r[-1]['axis']))))) for v in r)
  print(hz,max(delta)*hz,angle)
  assert max(delta)*hz<3 and angle<2
  assert all(y['pick']>x['pick'] for x,y in zip(r,r[1:]) if y['elapsed']<=.11)
 assert len([s for s in q['shots'] if s['counts']])==4
 for s in q['shots']:
  if s['counts']:
   noop,h,w,cape,l,r=s['counts']
   assert min(h,w,cape,l,r)>noop+100
for x,y in zip(a['rows'],b['rows']):
 assert x['hz']==y['hz']
 worst=max(math.dist(u['head'],v['head']) for u,v in zip(x['sequence'],y['sequence']))
 print('paired max',x['hz'],worst)
 assert worst<.015
