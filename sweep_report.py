from pathlib import Path
import json,sys,collections
for folder in sys.argv[1:]:
 for path in sorted((Path('head-contact')/folder).glob('*.json')):
  q=json.loads(path.read_text())
  print(path,len(q['log']),q['fail'])
  assert q['map']=='valley' and not q['fail']
  for name in dict.fromkeys(r['name'] for r in q['checks']):
   rows=[r for r in q['checks'] if r['name']==name]
   print(name,len(rows),round(rows[-1]['pitch'],3),collections.Counter(tuple(r['hand']) for r in rows if r['hand']),collections.Counter('still' if r['tests'][-1] else q['offsets'][len(r['tests'])-1] for r in rows if r['tests']))
  assert all(any(r['tests'] for r in q['checks'] if r['name']==name) for name in ['p0','p1','p2','p3','p4','p5'])
  assert all(not r['tests'] or not r['tests'][0] for r in q['checks']), 'head penetrates stowed primary'
  assert all(not r['hand'] for r in q['checks']), 'head penetrates handheld'
