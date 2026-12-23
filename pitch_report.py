from pathlib import Path
import sys,json
d=Path('head-motion')/sys.argv[1]
for f in d.glob('*.json'):
 q=json.loads(f.read_text());r=q['rows'][0]['samples']
 print(f.stem,len(r),q['backend'])
 for t in ['plus','zero','minus']:
  a=[s for s in r if s['name'].startswith(t)]
  print(t,[(k,round(min(s[k] for s in a),5),round(max(s[k]for s in a),5))for k in ['pitch','yaw','pcYaw','rigYaw']])
  print('head',[(s['name'],s['hit']['headGun'])for s in a if s['hit']['headGun']])
  print('mounted',[(s['name'],x[0])for s in a for x in s['hit']['mounted'] if x[1]][:10])
  for k in ['smr','ammo']:
   b=[s for s in a if s['gun']and s['held']==k]
   print(k,'Y',min((round(s['y'][0],4),s['name'])for s in b),'terrain',min((round(s['terrainMin'],4),s['name'])for s in b))
 print('wrist',max(max(s['wrists']) for s in r))
