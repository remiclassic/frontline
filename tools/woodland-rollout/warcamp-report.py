from pathlib import Path
import statistics as st,json,math,datetime as dt
out=Path('output/warcamp-gpu')
clock=[]
for line in (out/'clock.csv').read_text().splitlines():
 try:
  stamp,util,mhz,power,temp=line.split(',')
  clock.append((dt.datetime.strptime(stamp,'%Y/%m/%d %H:%M:%S.%f').timestamp()*1000,int(mhz)))
 except ValueError:continue
def mean(a):return st.mean(a)
def fmt(a):return ' | '.join(str(round(x,2)) if isinstance(x,float) else str(x) for x in a)
lines=['# Warcamp WebGPU investigation','','A is the previous release 1e288826. B is the forest rollout e89893ed. C is the later live snapshot b92d1e8e with Copper Acorn. Chrome used WebGPU on NVIDIA Lovelace at 1280 × 800, High, fixed resolution. Each page loads the actual assets from its commit. All pages stop the animation loop, use the same random seed, and render the complete Warcamp scene. Timings exclude multiplayer, simulation and HUD.','',
'Each pass uses 32 positions along an 11 m approach. Alternating build order reverses every pass. Each route has 64 warmup frames per build. East reproduces the original dense view. West approaches the existing hand-placed clearing. Times are milliseconds per frame, except that the flow test reports amortized time across four frames. Queue wait includes scheduling and driver overhead. It is not a GPU timestamp.','',
'Full forces vegetation repacking each frame. Normal calls an extra unforced vegetation update. Game and flow call only the usual scenery update, including vegetation. Flow waits for GPU completion every fourth frame. Other tests wait after each submission. Boot time includes local asset retrieval, so compare only the floor installation timer.','']
header='| Route | Mode | Build | Passes | Mean | Median | p95 | Extra vegetation | Scenery | Submit | Wait | Triangles | Calls | MHz | GPU passes (ms) |'
divider='|'+14*'---|'
for name in ['ABC','CBA','BA']:
 path=out/(name+'.jsonl')
 if not path.exists():continue
 data=[json.loads(l) for l in path.read_text().splitlines() if l.endswith('}')]
 lines+=['## Load order '+name,'','Floor install (ms) '+', '.join(r['key']+' '+str(round(r['meta']['install'],2)) for r in data if r.get('meta',{}).get('install')),'',
 header,divider]
 def table(rows):
  groups={}
  for r in rows:groups.setdefault((r['route'],r['mode'],r['key']),[]).append(r)
  for k,blocks in sorted(groups.items()):
   vals=list(zip(*(s for r in blocks for s in r['samples'])))
   times=[mean(s) for s in vals]
   if k[1]=='flow':vals[0]=[mean(vals[0][j:j+4]) for j in range(0,len(vals[0]),4)]
   mhz=[v for r in blocks if 'timestamp' in r for t,v in clock if r['timestamp']<=t<=r['end']]
   gpu=[sum(f) for r in blocks for f in r.get('gpu',[]) if f]
   lines.append('| '+fmt([*k,len(blocks),times[0],st.median(vals[0]),sorted(vals[0])[math.ceil(.95*len(vals[0]))-1],*times[1:5],round(times[5]),times[6],round(mean(mhz)) if mhz else '-',mean(gpu) if gpu else '-'])+' |')
 table([r for r in data if r.get('block',99)<10])
 lines.extend(['','### Same-scene diagnostic','','Hidden suppresses all new draws. Wood suppresses logs and stumps only. Small suppresses everything added except logs and stumps. All modes retain the normal scene and placement work.','',header,divider])
 table([r for r in data if r.get('block',0)>=10])
 lines.append('')
lines.extend(['## Geometry and timing notes','','GPU passes are summed render-pass timestamps where supported. They exclude copies, CPU preparation and gaps between passes. MHz samples come from the NVIDIA driver during each timed block. CBA and BA record GPU timestamps. Chrome quantizes timestamps, so small differences have limited precision.','','| Approach | Additional batch | Mean triangles |','|---|---|---|'])
for r in [json.loads(l) for l in (out/'ABC.jsonl').read_text().splitlines()]:
 if r.get('block')==0 and r['mode']=='full' and r['key']=='B':
  for k,v in r['cost'].items():
   if v:lines.append('| '+fmt([r['route'],k,round(v)])+' |')
lines+=['','## Paired differences','','Positive numbers mean the later build took longer. Each pair uses the same route, load order, pass number and mode. These are within-session measurements. Individual frames are correlated. The last column shows the range of mean differences after grouping adjacent passes with opposite build order. It is not a confidence interval.','','| Route | Mode | Pair | Pass pairs | Mean delta (ms) | Median delta | Slower passes | Submit delta | Wait delta | Reversed pair range |','|---|---|---|---|---|---|---|---|---|---|']
from collections import defaultdict
pairs=defaultdict(dict)
for path in [out/(name+'.jsonl') for name in ('ABC','CBA','BA')]:
 if not path.exists():continue
 for line in path.read_text().splitlines():
  if not line.endswith('}'):continue
  r=json.loads(line)
  if r.get('block',99)>=10:continue
  pairs[r['route'],r['mode'],path.stem,r['block']][r['key']]=list(map(mean,zip(*r['samples'])))
for route,mode in sorted(set(k[:2] for k in pairs)):
 for early,late in ['AB','AC','BC']:
  deltas=[[v[late][i]-v[early][i] for i in [0,3,4]] for k,v in pairs.items() if k[:2]==(route,mode) and late in v and early in v]
  if not deltas:continue
  total,submit,wait=zip(*deltas)
  balanced=[(x+y)/2 for x,y in zip(total[::2],total[1::2])]
  spread=f'{min(balanced):+.2f} to {max(balanced):+.2f}' if balanced else '-'
  lines.append('| '+fmt([route,mode,early+' to '+late,len(total),mean(total),st.median(total),sum(t>0 for t in total),mean(submit),mean(wait),spread])+' |')
lines[1:1]=['','## Findings','','The earlier 3.8 to 4.9 ms slowdown did not recur under alternating comparisons. The scene has a small, variable additional rendering cost. In the game update mode the forest rollout averaged +0.15 ms east and +0.43 ms west. With four frames between synchronization points the differences were +0.04 and +0.46 ms. Both routes had reversed pass pairs favoring either build.','',
'The clearest lead is CPU-side rendering and submission in the western view. The four-frame test measured +0.46 ms in submission, +0.01 ms in scenery, and +0.04 ms in summed GPU passes. Removing the new draws temporarily on the same western scene reduced elapsed time by 0.72 ms. CPU and GPU intervals can overlap. These results cannot attribute individual driver costs or establish a fixed penalty across machines.','',
'In the east, wood accounts for about 80% of gross additional batch triangles. Suppressing wood alone did not consistently save more than suppressing smaller details. Keep the meshes and first profile per-batch submission and buffer updates. The results do not justify reducing moss or fracture detail. No game code or public files were changed.','','## Method','']
print('\n'.join(l for l in lines if l.startswith('| e') or l.startswith('| w')))
(out/'report.md').write_text('\n'.join(lines),encoding='utf8')
