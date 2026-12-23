"""Summarize the Chrome frame samples from living-v31 and region-pair31."""
from pathlib import Path
from statistics import mean
import json,csv
out=Path('output/living-v31')
rows=[]
def summarize(title,a,peer=False):
 if len(a)<3:return
 c=sorted(x[0] for x in a)
 heap=[x[3 if peer else 5]/1e6 for x in a]
 p=lambda x,k:sorted(x)[int(k*len(x))]
 sim=[x[2] for x in a]
 rows.append([title,len(c),round(sum(c)/1000,1),round(mean(c),2),round(p(c,.95),1),round(p(c,.99),1),round(max(c),1),sum(x>100 for x in c),round(p(sim,.95),3),*[round(v,1) for v in [heap[0],max(heap),heap[-1]]]])
for f in sorted(out.glob('*.json')):
 d=json.loads(f.read_text())
 if 'stats' in d:
  summarize(f.stem,d['stats'][1:],True)
  print(f.stem,'bytes',d['bytes'],'gpu errors',d.get('loss','not sampled'),'pipeline count',d.get('pipelines','not sampled'))
 elif 'samples' in d:
  a=d['samples']
  summarize(f.stem,a[1:])
  if 'soak' not in f.name:continue
  start=next((i for i,e in enumerate(a) if e[4]>28),1)
  end=next((i for i,e in enumerate(a) if e[4]>=87.3),len(a))
  summarize(f.stem+' first interaction route',a[start:end+1])
  for j,((i,label),(k,_)) in enumerate(zip(d['marks'],d['marks'][1:])):
   if label.endswith('-out'):
    summarize(f.stem+' '+str(j//2+1)+' '+label,a[i:k])
  calls=[q for q in d['slow'] if q[0]>d['begin']]
  print(f.stem,'boot',round(d['bootSeconds'],1),'slow GL calls',len(calls),'ms',round(sum(e[2] for e in calls),1),'device loss',d['loss'],'loads',len(d['resources']))
  print('GPU pipeline counts',d['gpuCalls'])
  print('sample, sites, geometries, textures, colliders at ridge',[q for q in d['heap'] if a[q[0]][4]>87][-12:])
  print('long tasks',str(sorted(d['tasks'],key=lambda q:-q[1])[:2])[:300])
with (out/'measurements.csv').open('w',newline='') as stream:
 csv.writer(stream).writerows([['run','frames','seconds','mean_ms','p95_ms','p99_ms','max_ms','over100','living_p95_ms','heap_start_MB','heap_peak_MB','heap_end_MB'],*rows])
for r in rows:print(*r)
for f in sorted(out.glob('*.json')):
 d=json.loads(f.read_text())
 a=d.get('stats',d.get('samples',[]))[1:]
 if not a:continue
 worst=max(a,key=lambda q:q[0])
 print(f.stem,'worst interval / game CPU / smoothed living ms',*[round(x,3) for x in worst[:3]])
