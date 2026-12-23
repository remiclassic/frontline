import json,sys,math
from pathlib import Path
D=Path('head-motion')
def read(tag,k):return json.loads((D/tag/(k+'.json')).read_text())
errors=[]
for k in ['native','r07']:
 q=read(sys.argv[1],k)
 a=q['rows'][0]['samples'];ref=read('gridPitchViewA',k)['rows'][0]['samples']
 assert len(a)==len(ref)==351 and q['backend']=='WebGL 2' and q['map']=='valley'
 print(k,'shots',len(q['shots']))
 for s,r in zip(a,ref):
  n=s['name'];h=s['hit']
  assert all(s[f]==r[f] for f in ['name','slot','held','gun','look','prone','model','body']) and abs(s['swap']-r['swap'])<1e-6,n
  assert s['body'] and s['prone'] and s['look']=='boonie' and s['model']==(k=='r07')
  assert max(abs(s[f]+math.pi/2) for f in ['yaw','pcYaw'])<.001
  assert max(abs(s[f]-s['target']) for f in ['pitch','pcPitch'])<.002
  if h['headGun'] or h['headCape'] or any(h['headPaw']) or any(x[1] for x in h['mounted']):errors.append((k,n,'head'))
  if s['gun'] and min(s['terrainMin'],s['y'][0])<0:errors.append((k,n,'ground'))
  assert max(s['wrists'])<.003
 if 'ads' in q['rows'][0]:
  ads=q['rows'][0]['ads']
  assert len(ads)==32 and ads[-1]['aim']>.99
  print('ADS',ads[-1]['aim'],ads[-1]['axis'])
  for s in a+ads:
   assert math.dist(s['worldForward'],[1,0,0])<.001
  for s in ads:
   assert s['body'] and s['prone'] and s['held']=='smr' and s['gun']
   assert not s['hit']['headGun'] and s['terrainMin']>0 and max(s['wrists'])<.003
 for code in ['plus','zero','minus']:
  sub={s['name'].split('-')[1]:s for s in a if s['name'].startswith(code)}
  for n,slot,held,phase,visible in [('out7','ammo','smr',.31250,True),('out8','ammo','smr',.36458,True),('out9','ammo','ammo',.41667,False),('back12','smr','smr',.57292,True),('early9','smr','smr',.5419,True),('late15','smr','ammo',.257,True),('late21','smr','smr',.5695,True)]:
   s=sub[n]
   assert (s['slot'],s['held'],s['gun'])==(slot,held,visible) and abs(s['swap']-phase)<.0001
  for n in ['out7','out8','out9','back12','early8','late14']:
   views=[v['counts']for v in q['shots'] if v['label']==code+'-'+n]
   clean=[v for v in views if not v['noop']]
   assert len(views)==4 and len(clean)>=3,(n,views)
   keys=['head','held' if n!='out9' else next(z for z in clean[0] if z.endswith('smr'))]
   peak=[max(x[z]for x in clean) for z in keys]
   print(code,n,len(clean),peak)
   assert min(peak)>100
   if n=='out9':assert all(v['held']==0 for v in clean)
  for h in ['gunCape','capePaw','pawGun']:
   print(code,h,sum(any(s['hit'][h] or [])for s in sub.values()))
 print('wrist',max(max(s['wrists'])for s in a),'terrain',min(s['terrainMin']for s in a if s['gun']))
print('diagnostics',errors)
assert not errors
