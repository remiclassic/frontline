from pathlib import Path
from statistics import median
import json,csv
root=Path('docs/warcamp/foundry/v3/saturation')
def summarize(intervals):
 a=sorted(intervals)
 return [len(a),round(median(a),3),round(a[int(.95*len(a))],3),round(a[int(.99*len(a))],3),round(max(a),3),sum(x>33.33 for x in a)]
with (root/'presentation.csv').open('w',newline='') as output:
 w=csv.writer(output)
 w.writerow(['run','metric','intervals','median','p95','p99','max','over33.33','other GPU median %'])
 for path in sorted(root.glob('*.json')):
  d=json.loads(path.read_text())
  start=next(t for k,t in d['events'] if k=='frame-marker')
  r=d['data']
  stop=start+1000*(r[-1][0]-r[0][0])
  load=[v for t,u,v in d['engine'] if r[0][0]<=t-d['origin']<r[-1][0]]
  print(path.stem,d.get('context'),d['counts'].get('Swap throttled'),d['load'])
  for key in ['callback','Display::FrameDisplayed','Display::DrawAndSwap']:
   times=[a[0] for a in r] if key=='callback' else sorted(t/1000 for k,t in d['events'] if k==key and start<=t<stop)
   if not times:continue
   row=[path.stem,key,*summarize([b-a for a,b in zip(times,times[1:])]),round(median(load),2) if load else None]
   print(*row);w.writerow(row)

with (root/'callback-gaps.csv').open('w',newline='') as out:
 w=csv.writer(out)
 w.writerow(['run','slow intervals','next message within 3ms','outside callback over 33.33ms','median callback ms during slow intervals','median gap ms during slow intervals','swap throttled events incl warmup'])
 for path in sorted(root.glob('*.json')):
  d=json.loads(path.read_text())
  r=d['data']
  if path.stem=='clear-control':continue
  slow=[(a,b) for a,b in zip(r,r[1:]) if b[0]-a[0]>33.33]
  w.writerow([path.stem,len(slow),sum(0<=b[3]-a[6]<3 for a,b in slow),sum(b[0]-a[6]>33.33 for a,b in slow),
              round(median(a[6]-a[0] for a,b in slow),3) if slow else '',
              round(median(b[0]-a[6] for a,b in slow),3) if slow else '',d['counts'].get('Swap throttled',0)])
