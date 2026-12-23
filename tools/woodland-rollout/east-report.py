from pathlib import Path
import json,statistics as st, math
root=Path('output/east-sync')
def read(path):return [json.loads(l) for l in path.read_text().splitlines() if l.endswith('}')]
def avg(r,i):return st.mean(a[i] for a in r['samples'])
def metric(r):
 return [avg(r,i) for i in [0,2,3,4]]+[st.mean(map(sum,r['gpu'])) if r['gpu'] else 0,avg(r,6),avg(r,5)]
def show(x):
 return ' | '.join(f'{y:.3f}' if isinstance(y,float) else str(y) for y in x)
def table(cols):
 return ['','| '+cols+' |','|'+'---|'*(1+cols.count('|'))]
lines=['# Warcamp eastern forest WebGPU investigation','','The baseline loads published assets directly from the specified release. The candidate applies only the staged ground-cover changes in memory. Both use the same seeded Warcamp scene, 1280 × 800 High settings and 32 camera positions. Timings include scenery, rendering and queue waits. They exclude gameplay simulation and HUD. Times are milliseconds per frame. GPU render-pass timestamps overlap the CPU intervals and exclude work outside render passes.','',
'Initial warm-up runs 64 frames per page. The exploratory tailorA run used normal vegetation updates, retaining about 0.8% more triangles than the original. Subsequent runs use the original forced vegetation warm-up. Each group starts after five consecutive NVIDIA utilization samples at or below 20%, sampled every 100 ms. Both pages are warmed again before timing. Each group contains four passes in live–candidate–candidate–live order or the reverse. The paired unit is the entire group. Device clocks are observed, not locked. The stricter subset also requires every in-pass sample below 85% utilization and mean clocks between versions within 10%. No group is selected by its frame time.','',
'Sync waits for completion after every frame. Plain does the same without GPU timestamps. Flow waits every four frames. Plain GPU timing is unavailable.','']
def describe(title,rows):
 lines.extend(['## '+title]+table('Build | Passes | Total | Scenery | Submit | Wait | GPU | Calls | Triangles'))
 vals=[]
 for k in 'LP':
  rs=[r for r in rows if r['key']==k]
  if not rs:return
  m=list(map(st.mean,zip(*map(metric,rs))))
  vals.append(m)
  lines.append('| '+show(['Live' if k=='L' else 'Candidate',len(rs),*m[:4],m[4] or 'n/a',*m[5:]])+' |')
 lines.append('| '+show(['Difference','',*[b-a for a,b in zip(*vals)][:4],vals[1][4]-vals[0][4] if vals[0][4] else 'n/a','',''])+' |')
 lines.append('')
orig=[r for r in read(Path('output/camp-submission/392d2f15/cover/paired1.jsonl')) if r.get('mode')=='game' and r['route']=='east']
describe('Original comparison on 392d2f15',orig)
for path in sorted(root.glob('*.jsonl')):
 data=read(path)
 if not data:continue
 telefile=Path(str(path)+'.gpu.json')
 tele=json.loads(telefile.read_text()) if telefile.exists() else []
 gates=[r for r in data if 'idle' in r]
 lines+=['','## '+path.stem+' · '+data[0]['base'][:8],'',str(sum(not g['valid'] for g in gates))+' idle checks timed out. No timed frames were included from those attempts.']
 for mode in ['game','plain','flow']:
  groups=[]
  for g in gates:
   if not g['valid'] or g['phase']!=mode:continue
   rows=[r for r in data if 'samples' in r and r['block'] in [g['block'],g['block']+1]]
   if len(rows)!=4:continue
   clocks=[];loads=[]
   for k in 'LP':
    stats=[s for r in rows if r['key']==k for s in tele if r['timestamp']<=s['t']<=r['end']]
    clocks.append(st.mean(s['clock'] for s in stats) if stats else 0)
    loads.extend(s['load'] for s in stats)
   good=bool(min(clocks) and max(clocks)<=1.1*min(clocks) and max(loads)<85)
   delta=sum(avg(r,0)*(1 if r['key']=='P' else -1) for r in rows)/2
   groups.append((g['block'],good,delta,clocks,max(loads,default=0),rows))
  if not groups:continue
  label='Sync' if mode=='game' else mode.title()
  describe(label,[r for *_,rs in groups for r in rs])
  lines.extend(table('Block | Difference | Live MHz | Candidate MHz | Peak utilization (%) | Strict'))
  for i,good,d,clocks,load,rs in groups:lines.append('| '+show([i,d,*map(round,clocks),load,good])+' |')
  lines.append('')
  deltas=[g[2] for g in groups]
  lines+=['Mean and median paired differences are %.3f and %.3f ms. Candidate slower in %d of %d groups.'%(st.mean(deltas),st.median(deltas),sum(v>0 for v in deltas),len(groups)),'']
  if len(deltas)>1:
   critical=[0,12.706,4.303,3.182,2.776,2.571,2.447,2.365,2.306][len(deltas)-1]
   margin=critical*st.stdev(deltas)/math.sqrt(len(deltas))
   lines.extend(['Approximate 95%% paired t interval across groups: %.3f to %.3f ms. Adjacent groups can share load and temperature conditions, so this is descriptive.'%(st.mean(deltas)-margin,st.mean(deltas)+margin),''])
  filt=[r for _,ok,*_,rs in groups if ok for r in rs]
  if filt:describe(label+' with similar clocks and load headroom',filt)
 for r in data:
  if 'visual' in r:lines.append('Pixel-identical eastern views with full uploads and extra culling disabled: '+str(sum(v['identical'] for v in r['visual']))+' / '+str(len(r['visual']))+'.')
lines+=['','## Evidence and limits','','The first 392d2f15 comparison shows a 3.231 ms gap. Queue completion grew by 3.321 ms, while CPU submission fell by 0.123 ms. GPU render-pass timing increased by 1.763 ms but overlaps the queue interval. Neither the original queue wait nor GPU timestamps measure background contention separately. The original session did not record system GPU utilization, so its precise cause cannot be established retrospectively.','','Each file below includes all raw frame samples, checks before each block and the visual checks. Separate telemetry files record NVIDIA utilization, clock speed, power and temperature. The visual control compares a settled candidate frame with full instance uploads and the extra culling disabled. No change is deployed.','']
for p in sorted(root.glob('*.jsonl')):
 lines.append('- ['+p.stem+' frames]('+p.name+') and [device samples]('+p.name+'.gpu.json)')
(root/'report.md').write_text('\n'.join(lines),encoding='utf8')

