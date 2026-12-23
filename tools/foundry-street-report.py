from pathlib import Path
from statistics import median,mean
import json,csv
d=Path('docs/warcamp/foundry/v3/street')
with (d/'summary.csv').open('w',newline='') as f:
 out=csv.writer(f)
 out.writerow(['backend','view','version','frames','frame','p95','cpu','rig','calls','triangles','mean','GPU median','GPU count'])
 for path in sorted(d.glob('*.json')):
  data=json.loads(path.read_text())
  for view,entry in data['views'].items():
   print(path.stem,view,entry.get('diff',{}))
   for name in ['V2','prior','new']:
    blocks=[b['frames'] for b in entry['blocks'] if b['version']==name]
    frames=[x for b in blocks for x in b[:-1]]
    intervals=sorted(y[0]-x[0] for b in blocks for x,y in zip(b,b[1:]))
    def mid(i):return median(f[i] for f in frames)
    row=[len(intervals),median(intervals),intervals[int(.95*len(intervals))],mid(1),mid(5),mid(2),mid(3),mean(intervals)]
    queries=[q for b in entry['blocks'] if b['version']==name for q in b.get('gpu',[])]
    if queries:row.extend([median(queries),len(queries)])
    out.writerow([path.stem,view,name,*row,*([] if queries else ["",""])])
    print(name,*[round(n,4) for n in row])
