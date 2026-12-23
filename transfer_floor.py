import sys,json
from pathlib import Path
d=Path('head-motion')/sys.argv[1]
for f in d.glob('*.json'):
 r=json.loads(f.read_text())['rows'][0]['samples']
 print(f,[(s['name'],round(s['y'][0],3),s['hit']['headGun'])for s in r if s['name'].startswith('stow') and 10<int(s['name'][4:])<=20])
 print('crossings',[(s['name'],s['hit'])for s in r if s['hit']['headGun'] or s['hit']['headCape'] or any(s['hit']['headPaw']) or any(s['hit']['capePaw']) or s['hit']['gunCape'] or any(x[1] for x in s['hit']['mounted'])][:2])
 print('max wrist',max(max(s['wrists'])for s in r))
