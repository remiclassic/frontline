import sys,json,math
from pathlib import Path
D=Path('head-motion')
poses={'out9':(.41667,'ammo',False),'back10':(.46875,'smr',False),'back12':(.57292,'smr',True),'late9':(.41667,'ammo',False),'late19':(.46535,'smr',False)}
def load(t,k):return json.loads((D/t/(k+'.json')).read_text())
issues=[]
for tag in [v for v in sys.argv[1:] if v!='--transfer-only']:
 for k in ['native','r07']:
  q=load(tag,k)
  base=load('gridHillsA' if 'Hills' in tag else 'gridFlatA',k)
  a=q['rows'][0]['samples'];refs=base['rows'][0]['samples']
  assert len(a)==len(refs)==(246 if 'Hills' in tag else 351)
  assert q['backend']=='WebGL 2' and q['map']=='valley'
  low=[];hp=[];cloth=[];mounted=[];vmin=[];excluded=[];terrain=[]
  for s,r in zip(a,refs):
   n=s['name'];o=s['options'];h=s['hit'];case=n.split('-')[-1]
   assert n==r['name'] and all(s[z]==r[z]for z in ['slot','held','gun','look','model','prone','body']) and abs(s['swap']-r['swap'])<1e-5,n
   assert o['kit']=='technician' and s['look']=='boonie' and s['prone'] and o['stance']>.99 and s['body'] and not s['crouch'] and s['model']==(k=='r07')
   assert math.dist(o['forward'],[1,0,0])<.001 and max(abs(s[f]+math.pi/2)for f in ['pcYaw','yaw'])<.001
   assert max(abs(s[f]-s['target'])for f in ['pcPitch','pitch'])<.002
   assert abs(o['actorTime']-s['time']-(1/120 if o['sub'] else 0))<.0001,n
   assert o['weaponVertices']=={'smr':11154,'ammo':1836}[s['held']],n
   assert max(s['wrists'])<.003
   assert math.dist(o['pos'],r['options']['pos'])<.005
   if h['headGun']or h['headCape']or any(h['headPaw'])or any(x[1]for x in h['mounted']):hp.append(n)
   if h['gunCape'] or any(x[2]for x in h['mounted']):issues.append((tag,k,n,'weapon/cloth'))
   if any(h['capePaw']):cloth.append(n)
   if any(x[3]or x[4]for x in h['mounted']):mounted.append(n)
   if case in poses:
    phase,item,on=poses[case]
    assert abs(phase-s['swap'])<.0001 and s['held']==s['slot']==item and s['gun']==on
    assert on or any(x[0].endswith('smr')for x in h['mounted'])
   for part in [o['weapon'],o['train'],*o['worn'],*o['paws']]:
    if part:
     terrain.append(part['terrain'])
     if part['terrain']<0:low.append((n,round(part['terrain'],4)))
   views=[x for x in q['shots']if x['label']==n]
   if case in poses:assert views,n
   if views:
    assert [v['degrees']for v in views]==[0,90,180,-90]
    clean=[v['counts']for v in views if not v['counts']['noop']]
    if len(clean)!=4:excluded.append(n)
    assert len(clean)>=3
    if case in poses:
     key='held' if s['gun']else next(z for z in clean[0]if z.endswith('smr'))
     peaks=[max(v[z]for v in clean)for z in ['head',key,'cape','paw1']]
     vmin.append(peaks)
     assert min(peaks[:2])>100 and min(peaks[2:])>10,(n,peaks)
     if not s['gun']:assert all(v['held']==0 for v in clean)
  print(tag,k,'n',len(a),'minimum peak pixels',list(map(min,zip(*vmin))),'excluded',excluded,'head',hp,'cloth',cloth,'mounted',mounted,'below',len(low),min(terrain),low[:3])
  if low or hp:issues.append((tag,k,'negative gap or head hit'))
  if cloth:issues.append((tag,k,'train/paw regression'))
  if 'HillsB' in tag and '--transfer-only' not in sys.argv:
   ads=q['rows'][0]['ads']
   assert len(ads)==32 and ads[-1]['aim']>.99
   for s in ads:
    h=s['hit']
    assert s['prone'] and s['body'] and s['model']==(k=='r07') and s['held']==s['slot']=='smr' and s['gun'] and s['swap']==1
    assert max(s['wrists'])<.003 and abs(s['pitch']+.12)<.002
    if h['headGun'] or h['headCape'] or any(h['headPaw']) or h['gunCape'] or any(h['capePaw']):issues.append((tag,k,s['name'],'ADS contact'))
   assert math.dist(ads[-1]['axis'],[math.cos(s['pitch']),math.sin(s['pitch']),0])<.001
   print('aim',ads[-1]['aim'],ads[-1]['axis'])
  assert all(v['counts']['noop']==0 for v in q['shots'])
  print('fresh',len(q['shots']))
print('failures',issues)
assert not issues

