import csv,json,statistics,bisect
from pathlib import Path
root=Path('docs/warcamp/foundry/v3/saturation')
with (root/'results.csv').open('w',newline='') as out:
 w=csv.writer(out)
 w.writerow('run variant frames median p95 p99 max over33 over50 outside22 gpu_other_pct calls triangles callback_over33 samples timely_with_hud validation_over2_ms readback_over2_ms'.split())
 for f in sorted(root.glob('*.json')):
  if f.stem=='clear-control':continue
  d=json.loads(f.read_text());r=d['data'];e=d['engine']
  print(d.get('load'),len(e))
  split=d['compare'] or f.stem=='split-gl'
  for j in ([0,1] if split else ['whole']):
   ix=[i for i in range(len(r)-1) if not split or (i//d['size']%8 in (1,2,4,7))==j]
   gaps=sorted(r[i+1][0]-r[i][0] for i in ix)
   def med(k):return statistics.median(r[i][k] for i in ix)
   load=[e[min(len(e)-1,bisect.bisect_left(e,[r[i][0]+d['origin']]))][2] for i in ix] if e else [0]
   row=[f.stem,j,len(ix),statistics.median(gaps),gaps[int(.95*len(ix))],gaps[int(.99*len(ix))],max(gaps),sum(g>33.33 for g in gaps),sum(g>50 for g in gaps),sum(r[i+1][0]-r[i][6]>22 for i in ix),statistics.median(load),med(7),med(8)]
   times=[a[0] for a in r]
   def active(t):
    return times[0]<=t<times[-1] and (not split or ((bisect.bisect_right(times,t)-1)//d['size']%8 in (1,2,4,7))==j)
   samples=[a for a in d['samples'] if active(a[0])]
   def wait(key):
    if 'waits' not in d:return ''
    return sum(ms for t,k,ms in d['waits'] if active(t) and k==key)
   row.extend([sum(r[i][6]-r[i][0]>33.33 for i in ix),len(samples),
               sum(len(a)>4 and a[2]-a[0]<110 and not a[3] and a[4]>0 for a in samples),
               wait('isFramebuffer'),wait('getBufferSubData')])
   row=[round(v,3) if isinstance(v,float) else v for v in row]
   print(*row);w.writerow(row)

