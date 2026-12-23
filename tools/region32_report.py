"""Report measured intervals, including all outliers. Leader files include peer browser startup."""
from pathlib import Path
import json,csv,statistics,sys
v5='v5' in sys.argv
v33='v33' in sys.argv
out=Path('output/living-v5/perf' if v5 else 'output/living-v33' if v33 else 'output/living-v32')
def write(name,rows):
 if rows:
  with (out/name).open('w',newline='') as stream:
   w=csv.DictWriter(stream,list(rows[0]));w.writeheader();w.writerows(rows)
rows=[];stalls=[];slow=[]
for path in sorted(out.glob('*.json')):
 if not path.stem.startswith(('v5',) if v5 else ('v33',) if v33 else ('base-','post-','trial-','verify-')):continue
 d=json.loads(path.read_text())
 if not isinstance(d,dict) or 'frames' not in d:continue
 frames=d['frames'][1:];res=d['resources'];t=d['begin'];name=path.stem
 dt=sorted(e[1] for e in frames)
 p=lambda k:round(dt[int(k*len(dt))],2)
 heap=[q[7]/1e6 for q in res]
 calls=[e for e in d['events'] if e[1]!='longFrame']
 for tm,k,ms,param,*_ in calls:
  slow.append(dict(run=name,offset_ms=round(tm-t,1),method=k,ms=round(ms,2),parameter=param))
 for now,gap,cpu,sim,x,z,gpu in frames:
  if gap<=100:continue
  overlaps=[e for e in d['events'] if e[0]<now and e[0]+e[2]>now-gap]
  js=sum(s[1] for e in overlaps if e[1]=='longFrame' for s in e[3])
  stalls.append(dict(run=name,offset_ms=round(now-t,2),gap=round(gap,2),last_game_ms=cpu,sim=sim,gpu=gpu,z=round(z,2),scripts_ms=round(js,1),calls=' '.join(e[1]+' '+str(round(e[2],1)) for e in overlaps if e[1]!='longFrame')))
 rows.append(dict(run=name,boot=d.get('boot'),seconds=round(sum(dt)/1000,2),n=len(dt),mean=round(statistics.mean(dt),2),p95=p(.95),p99=p(.99),maximum=round(dt[-1],1),stalls=sum(x>100 for x in dt),loss=len(d['loss']),heap_start=round(heap[0]),heap_end=round(heap[-1]),heap_peak=round(max(heap)),geos=res[-1][1],textures=res[-1][2],traffic=(res[-1][6] or 0)-(res[0][6] or 0),start_z=round(frames[0][5],2),peak_z=round(max(e[5] for e in frames),2),end_z=round(frames[-1][5],2),status_boot=round(sum(e[2] for e in calls if e[0]<t and e[1]=='getProgramParameter' and e[3]==35714)),sync=d['counts'].get('boot/createRenderPipeline'),async_pipelines=d['counts'].get('boot/createRenderPipelineAsync')))
write('bench.csv',rows);write('stalls.csv',stalls);write('slow-calls.csv',slow)
for r in rows:print(*list(r.values())[:10])

