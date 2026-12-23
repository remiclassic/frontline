from pathlib import Path
import json,collections
for p in Path('head-release').glob('*-?.json'):
 q=json.loads(p.read_text())
 if 'poll' not in q:continue
 a,b=next((a,b) for k,a,b in q['phases'] if k=='settleView total')
 v=[r for r in q['poll'] if a<=r[0]<=b]
 print(p.stem,round(b-a),len(v),max(x[1] for x in v),collections.Counter(x[2] for x in v),q['timer'][:2],min(x[4] for x in q['play']),max(x[5] for x in q['play']))
