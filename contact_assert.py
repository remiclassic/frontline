from pathlib import Path
import json,math,sys,collections
for folder in sys.argv[1:]:
 for file in sorted((Path('head-contact')/folder).glob('*.json')):
  q=json.loads(file.read_text())
  rows=q['log']
  print(file,len(rows))
  if folder.startswith('ai'):
   print(q['shots'])
   assert len(q['shots'])==4 and all(h>ctrl+100 for name,state,gun,ctrl,h,w in q['shots'])
   assert q['shots'][0][-1]>100 and q['shots'][-1][1]=='down'
   continue
  for name,deg,*rest in q['shots']:
   if deg==86:continue
   assert file.with_name(f'{file.stem}-{name}-{deg}.jpg').read_bytes()!=file.with_name(f'{file.stem}-{name}-86.jpg').read_bytes()
  assert not q['fail'] and q['map']=='valley'
  assert all(r[22] and (r[21] or file.stem.startswith('native')) for r in rows)
  assert any(r[0]=='sights' and not r[9] for r in rows) and rows[-1][8]=='down'
  d=[(math.dist(a[11:14],b[11:14]),round(b[1]-a[1],4),i) for i,(a,b) in enumerate(zip(rows,rows[1:])) if a[0]==b[0]=='primary' and a[9] and b[9]]
  print('primary peak and dt',max(d))
  assert min(r[4] for r in rows if r[0]=='fire')<rows[0][4] and any(r[5]>0 for r in rows)
  assert any(r[0]=='ready' and r[4]==rows[0][4] for r in rows)
  shots=[r for r in q['shots'] if len(r)==5]
  print('controls',max(r[2] for r in shots),'head min',min(r[3] for r in shots),'held min',min(r[4] for r in shots))
  print('contact samples',len(q['checks']),collections.Counter((r[1],i,x) for r in q['checks'] for i,h in enumerate(r[2:]) for x in (h or [])))
  assert len(shots)==13 and all(min(r[3:])>r[2]+100 for r in shots)
  assert not any(any(r[2:]) for r in q['checks'])

