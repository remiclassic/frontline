import sys,json
from pathlib import Path
root=Path('head-motion')/sys.argv[1]
errors=[]
for k in ['native','r07']:
 q=json.loads((root/(k+'.json')).read_text())
 rows=q['rows'][0]['samples']
 assert len(rows)==len(q['shots'])==25
 m={r['name']:r for r in rows}
 assert m['reverse4']['swap']<.39 and m['reverse6']['swap']>.51 and m['reverse28']['slot']=='pistol'
 assert m['redirect12']['swap']>.51 and m['redirect14']['slot']=='repair' and m['redirect36']['swap']==1
 assert m['smrProne']['prone'] and m['ammoProne']['prone'] and m['back']['prone']
 assert m['sabre']['blade'] and not m['back']['blade'] and abs(m['smrLean']['lean'])>.3
 assert m['silverHigh']['pitch']>1.1 and m['silverLow']['pitch']<-.6
 assert {x['look'] for x in rows}=={'made-goggles','boonie','graveking'}
 print(k,'max wrist residual',max(max(x['wrists']) for x in rows))
 for s,img in zip(rows,q['shots']):
  name=s['name'];h=s['hit'];v=img['counts']
  assert name==img['label']
  if v and min(v[1:3])<=v[0]+100:errors.append((k,name,'head or item not visible',v))
  if h['headGun'] or h['headCape'] or any(h['headPaw']):errors.append((k,name,'head crossing'))
  for item,head,cape,l,r in h['mounted']:
   if head:errors.append((k,name,item,head))
  if max(s['wrists'])>.003:errors.append((k,name,'wrist target'))
  if name=='ammoProne' and s['w'][1]<.15:errors.append((k,name,'pack near ground'))
 print('observable profiles',sum(bool(x['counts']) for x in q['shots']))
for e in errors:print(e)
assert not errors
