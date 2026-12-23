from pathlib import Path
import json,statistics as st,sys,random
sys.stdout.reconfigure(encoding='utf8')
root=Path('output/forest-controlled')
data={}
for f in sorted(root.glob('*.jsonl')):
 r=[json.loads(x) for x in f.read_text().splitlines() if x.endswith('}')]
 if not r or 'visual' not in r[-1]:continue
 assert r[0]['meta']['counts']==r[1]['meta']['counts']
 assert all(x['meta']['backend']=='WebGPU' and x['meta']['size']==[1280,800] for x in r[:2])
 assert all(max(i[1] for i in x['idle'])<=20 for x in r if 'idle' in x)
 data[f.stem]=r
mean=st.mean
med=st.median
def values(x):
 s=x['samples']
 assert len(s)==len(x['gpu'])==32
 return [mean(v[j] for v in s) for j in (0,2,3,4,5,6)]+[mean(map(sum,x['gpu']))]
out=['# Full forest WebGPU results','','Published snapshots d93f1b53 (L) and 5ad94fe3 (P) served locally in Chrome. NVIDIA WebGPU, High, 1280 × 800, seeded scenes. Scenery and rendering only, no HUD or gameplay simulation. Each batch starts after three readings at ≤20% utilization, sampled every 200 ms. 64 warmup frames per build plus 12 per batch. Each batch contains two reversed pairs of 32-frame approaches. Utilization includes the benchmark itself. GPU timestamps overlap CPU time.','']
def row(a):out.append('| '+' | '.join(map(str,a))+' |')
def header(a):row(a.split(','));row(['---']*len(a.split(',')))
for mode in ['game','flow']:
 groups=[]
 for name,r in data.items():
  batches=[];a=[]
  for x in r:
   if x.get('mode')==mode:a.append(x)
   if 'monitor' in x and a:
    assert len(a)==4
    m=[u[1] for u in x['monitor'] if a[0]['timestamp']<=u[0]<=a[-1]['end']]
    peak=max(m or [101])
    v=[[values(y) for y in a if y['key']==k] for k in 'LP']
    batches.append((peak,[[mean(t) for t in zip(*g)] for g in v]))
    a=[]
  groups.append((name,batches))
 out+=['## Controlled '+mode,'','Batches with any sampled utilization ≥90% during the four timed passes are excluded together. One batch is two pairs. Equal map weights. Times in ms.','']
 header('Map,Peaks %,Pairs,L mean,P mean,Δ frame,Δ scenery,Δ submit,Δ wait,Δ GPU passes')
 clean=[]
 for name,batches in groups:
  keep=[b for peak,b in batches if peak<90]
  if not keep:
   row([name,str([p for p,b in batches]),0]+['—']*7);continue
  A,B=[[mean(t) for t in zip(*g)] for g in zip(*keep)]
  v=[A[0],B[0]]+[B[i]-A[i] for i in [0,1,2,3,6]]
  clean.append(v)
  row([name,str([p for p,b in batches]),2*len(keep)]+[f'{x:.3f}' for x in v])
 if clean:row(['Controlled mean','','']+[f'{mean(t):.3f}' for t in zip(*clean)])
 if clean:
  rng=random.Random(141)
  sets=[[b[1][0]-b[0][0] for peak,b in batches if peak<90] for name,batches in groups]
  sets=[a for a in sets if a]
  estimates=sorted(sum(sum(rng.choices(a,k=len(a)))/len(a) for a in sets)/len(sets) for _ in range(10000))
  out+=['',f'Exploratory 95% interval for mean frame delta, resampling whole retained batches within each map (10,000 draws): {estimates[250]:+.3f} to {estimates[9749]:+.3f} ms. Only three batches per map before filtering, so small differences remain uncertain.']
 out+=['']

 out+=['## All batches, wait every '+('frame' if mode=='game' else 'fourth frame'),'','Milliseconds per frame. Deltas are median paired differences (P minus L). Each pair uses the same camera path.','']
 header('Map,L mean,P mean,L median,P median,Δ frame,Δ scenery,Δ submit,Δ wait,Δ GPU passes,P faster /6')
 totals=[]
 for name,r in data.items():
  a,b=[[values(x) for x in r if x.get('mode')==mode and x['key']==k] for k in 'LP']
  assert len(a)==len(b)==6
  dif=[[y[j]-x[j] for x,y in zip(a,b)] for j in [0,1,2,3,6]]
  v=[fn(x[0] for x in g) for fn in [mean,med] for g in [a,b]]+[med(d) for d in dif]
  totals.append(v)
  row([name]+[f'{x:.3f}' for x in v]+[sum(x<0 for x in dif[0])])
 if totals:row(['Map mean']+[f'{mean(x):.3f}' for x in zip(*totals)]+[''])
 out+=['']
out+=['## Audit','','Calls and triangles per frame, vegetation writes and bytes per approach. Frozen views compare optimized rendering against full uploads and extra culling disabled on the same build.','']
header('Map,Calls L → P,Triangles L → P,Writes L → P,Bytes L → P,RGB matches,Max pre-load %,Median MHz during timed runs')
for name,r in data.items():
 a,b=sorted([x for x in r if x.get('mode')=='auditGame'],key=lambda x:x['key'])
 samples=[s for x in r if 'monitor' in x for s in x['monitor'] if any(y.get('mode') in ('game','flow') and y['timestamp']<=s[0]<=y['end'] for y in r)]
 row([name]+[f'{values(a)[j]:.1f} → {values(b)[j]:.1f}' for j in (5,4)]+[str(a[j])+' → '+str(b[j]) for j in ['writes','bytes']]+[sum(x['identical'] for x in r[-1]['visual']),max(i[1] for x in r if 'idle' in x for i in x['idle']),med(x[2] for x in samples)])
(root/'report.md').write_text('\n'.join(out),encoding='utf8')
print(len(data),*[x for x in out if 'Controlled mean' in x])


out+=['','## Isolating the two changes','','Same rollout page with full uploads and extra culling disabled (base), extra culling only (C), partial uploads only (U), or both (CU). Four balanced orders. Each configuration gets a 32-frame refresh with full uploads before its timed run. Exclude a whole block at ≥90% sampled utilization. Times are median ms/frame across retained runs.']
header('Scene,Blocks,Variant,Frame,Scenery,Submit,Wait,GPU passes,Calls')
for f in sorted(root.glob('*.factor')):
 a=[];groups=[]
 for l in f.read_text().splitlines():
  x=json.loads(l)
  if 'variant' in x:k=x['variant']
  if 'samples' in x:a.append((k,x))
  if 'monitor' in x:
   m=[u[1] for u in x['monitor'] if a[0][1]['timestamp']<=u[0]<=a[-1][1]['end']]
   if m and max(m)<90:groups.append(dict(a))
   a=[]
 if not groups:continue
 for k in ['base','C','U','CU']:
  v=[values(g[k]) for g in groups]
  row([f.stem,len(groups),k]+[f'{med(y[i] for y in v):.3f}' for i in [0,1,2,3,6,5]])
for f in sorted(root.glob('*.repeat')):
 out+=['','## Reversed order repeat on '+f.stem,'']
 header('Mode,Peak %,L,P,Δ submit,Δ wait,Δ GPU passes')
 a=[]
 for l in f.read_text().splitlines():
  x=json.loads(l)
  if x.get('mode') in ('game','flow'):a.append(x)
  if 'monitor' in x:
   m=[u[1] for u in x['monitor'] if a[0]['timestamp']<=u[0]<=a[-1]['end']]
   A,B=[[mean(t) for t in zip(*(values(y) for y in a if y['key']==k))] for k in 'LP']
   row([a[0]['mode'],max(m or [101])]+[f'{n:.3f}' for n in [A[0],B[0],B[2]-A[2],B[3]-A[3],B[6]-A[6]]])
   a=[]
(root/'report.md').write_text('\n'.join(out),encoding='utf8')
