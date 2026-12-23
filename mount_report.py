from pathlib import Path
import json,sys
p=Path('head-motion')/sys.argv[1]
for k in ['smr','rifle','carbine','sabre']:
 tests=[{tuple(z[:3]):z[3] for z in r['options'][k]} for f in p.glob('*.json') for r in json.loads(f.read_text())['rows'][0]['samples'] if k in r['options']]
 common=set.intersection(*map(set,tests))
 print(k,len(tests),len(common),sorted([(sum(t[v] for t in tests),v) for v in common])[:10])
