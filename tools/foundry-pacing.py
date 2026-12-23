"""Report paired Foundry runs, retaining every observed interval."""
import csv,json
from pathlib import Path
from statistics import median
root=Path('docs/warcamp/foundry/v3/pacing')
with (root/'results.csv').open('w',newline='') as out:
 w=csv.writer(out)
 w.writerow(['run','view','build','intervals','frame ms','p95 ms','CPU submit ms','GPU ms','GPU samples','calls','scene triangles','static triangles','over 33.33 ms','largest stage for slow frames'])
 for path in sorted(root.glob('*.json')):
  if '-tandem' in path.stem:continue
  run=json.loads(path.read_text())
  for name,blocks in run['views'].items():
   for version in ('V2','V3'):
    group=[b for b in blocks if b['version']==version]
    pairs=[(a,b) for block in group for a,b in zip(block['frames'],block['frames'][1:])]
    gaps=sorted(b[0]-a[0] for a,b in pairs)
    gpu=[t for block in group for t in block['gpu']]
    assert len(gaps)==(480 if run['queries'] else 576)
    assert not run['queries'] or gpu
    slow={}
    for a,b in pairs:
     dt=b[0]-a[0]
     if dt<=33.33:continue
     stage='unknown'
     if len(a)>8 and len(b)>8:
      times=dict(submit=a[1],post=a[7],pre=b[6],outside=dt-a[1]-a[7]-b[6])
      stage=max(times,key=times.get)
     slow[stage]=slow.get(stage,0)+1
    row=[path.stem,name,version,len(gaps),median(gaps),gaps[int(.95*len(gaps))],median(a[1] for a,b in pairs),median(gpu) if gpu else '',len(gpu),*[median(a[k] for a,b in pairs) for k in (2,3,4)],sum(slow.values()),slow]
    row=[round(n,5) if isinstance(n,float) else n for n in row]
    w.writerow(row)
    print(*row)

with (root/'tandem.csv').open('w',newline='') as out:
 w=csv.writer(out)
 w.writerow(['run','view','V2 ms','V3 ms','median paired delta ms','V3 faster','pairs','delta V2 first','delta V3 first'])
 for path in sorted(root.glob('*-tandem.json')):
  for name,blocks in json.loads(path.read_text())['views'].items():
   pairs=[{b['version']:b['ms'] for b in block} for block in blocks]
   assert len(pairs)==480 and all(min(p.values())>0 for p in pairs)
   diff=[p['V3']-p['V2'] for p in pairs]
   row=[path.stem,name,median(p['V2'] for p in pairs),median(p['V3'] for p in pairs),median(diff),sum(d<0 for d in diff),len(diff),median(diff[1::2]),median(diff[::2])]
   row=[round(n,5) if isinstance(n,float) else n for n in row]
   w.writerow(row)
   print(*row)
