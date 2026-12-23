from pathlib import Path
import json,sys,math
D=Path('head-motion')
for tag in sys.argv[1:]:
 for f in sorted((D/tag).glob('*.json')):
  q=json.loads(f.read_text());a=q['rows'][0];print(tag,f.stem,len(a['samples']))
  for site in a['sites']:
   code=site['code'];r=[s for s in a['samples'] if s['name'].startswith(code+'-')]
   h={(i,j):v for i,j,v in site['heights']}
   dx=(h[1,0]-h[-1,0])/2;dz=(h[0,1]-h[0,-1])/2
   print(code,site['X'],site['Z'],*[round(v,4)for v in [dx,dz,max(abs(y-h[0,0]-dx*x-dz*z)for (x,z),y in h.items())]])
   for key in ['ammo','smr','left','right','cloth','mount']:
    def obj(s):
     o=s['options']
     if key=='mount':return next(iter(o['worn']),None)
     if key=='cloth':return o['train']
     if key in ['left','right']:return o['paws'][int(key=='right')]
     return o['weapon'] if s['held']==key else None
    seq=[(obj(s)['terrain'],s['name'],obj(s)['root'])for s in r if obj(s)]
    v,n,y=min(seq)
    print(key,round(v,5),n,round(y,5),'negative',sum(i<0 for i,_,_ in seq))
   print('half',[(s['name'],round(s['swap'],5),round(s['options']['actorTime']-s['time'],5))for s in r if s['options']['sub']])
   for k in ['headGun','headPaw','headCape','gunCape','capePaw','mountHead','mountCloth','mountPaw']:
    def hit(s):
     m=s['hit']['mounted']
     if k.startswith('mount'):return any(any(o[j]for j in {'mountHead':[1],'mountCloth':[2],'mountPaw':[3,4]}[k])for o in m)
     return any(s['hit'][k] or [])
    print(k,[s['name'].split('-')[-1]for s in r if hit(s)])
   print('noops',[(x['label'],x['degrees'],x['counts']['noop']) for x in q['shots'] if x['label'].startswith(code)and x['counts']['noop']])
