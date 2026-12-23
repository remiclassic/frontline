from pathlib import Path
import json,sys
p=Path('head-motion')/sys.argv[1]
tests=[]
for f in p.glob('*.json'):
 for r in json.loads(f.read_text())['rows'][0]['samples']:
  if r['name'] in ['back','ammoProne','ammo','silverHigh','sabre','sabreH']:print(f.stem,r['name'],r['y'][0],r['hit']['headGun'],r['hit']['mounted'],r['wrists'])
  if 'smr' in r['options']:tests.append({tuple(z[:4]):z[4] for z in r['options']['smr']})
print([len(t) for t in tests])
common=set.intersection(*map(set,tests))
print(sorted((sum(t[v] for t in tests),v[-1],v) for v in common)[:6])
