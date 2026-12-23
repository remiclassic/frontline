"""Run from the project root after pacing.mjs. Raw traces remain alongside report.md."""
from pathlib import Path
from statistics import mean
from math import ceil
import json,random

root=Path('output/forest-pacing-v4')
def read(ext):
 data={}
 for f in sorted(root.glob('*.'+ext)):
  r=[json.loads(l) for l in f.read_text().splitlines() if l.endswith('}')]
  if not r or 'visual' not in r[-1]:continue
  assert r[0]['base']==r[1]['base'] and r[0]['meta']['counts']==r[1]['meta']['counts']
  assert all(x['meta']['backend']=='WebGPU' and x['meta']['size']==[1280,800] for x in r[:2])
  assert all(max(y[1] for y in x['idle'])<=20 for x in r if 'idle' in x)
  data[f.stem]=r
 return data
def batches(r,mode):
 a=[]
 for x in r:
  if ('frames' in x if mode=='raf' else x.get('mode')==mode):a.append(x)
  if a and 'monitor' in x:
   assert len(a)==(2 if mode=='raf' else 4)
   m=[u[1] for u in x['monitor'] if a[0]['timestamp']<=u[0]<=a[-1]['end']]
   yield max(m or [101]),a
   a=[]
def p95(a):return sorted(a)[ceil(len(a)*.95)-1]
def stats(g,mode):
 cpu=[];dt=[];jitter=[];gpu=[];wait=[];work=[];done=[];skips=0
 for x in g:
  if mode=='raf':
   frames=[f for f in x['frames'] if 'cpu' in f]
   skips+=len(x['frames'])-len(frames)
   cpu.extend(f['cpu'] for f in frames)
   done.extend(f['done']-f['start'] for f in frames)
   steps=[y['start']-z['start'] for y,z in zip(frames[1:],frames)]
  else:
   stride=1 if mode=='game' else 4
   s=x['samples']
   assert len(s)==len(x['gpu'])==32
   steps=[mean(t[0] for t in s[i:i+stride]) for i in range(0,32,stride)]
   cpu.extend(t[3] for t in s);wait.extend(t[4] for t in s);work.extend(t[2] for t in s)
   gpu.extend(map(sum,x['gpu']))
  dt.extend(steps)
  jitter.extend(abs(y-z) for y,z in zip(steps[1:],steps))
 return [mean(cpu),mean(dt),p95(dt),mean(jitter)]+([p95(done),skips] if mode=='raf' else [mean(gpu),mean(wait),mean(work)])
def compare(b,mode):
 sides=[stats([x for g in b for x in g if x['key']==k],mode) for k in 'LP']
 return [v for pair in zip(*sides) for v in pair]
out=['# Full forest WebGPU submission and pacing','','L is a locally served public snapshot. P uses the same assets with staged visibility changes. Chrome WebGPU on NVIDIA at 1280 × 800 High. Seeded full scenes with scenery updates and rendering, excluding gameplay simulation and HUD. GPU pass timings overlap CPU submission. All timings are ms.','','Each batch starts after three GPU utilization readings ≤20% sampled at 200 ms intervals. Peaks include benchmark load. Entire batches reaching 90% in timed windows are excluded from controlled results. All batches are also shown. Equal map weights. Jitter is the mean absolute change between adjacent samples in a pass.','','Forced waits use 64 warmup frames per build plus 12 per batch. Three batches per route with two reversed pairs of 32 camera positions per batch. Four-frame timing divides each group duration by four. These tests isolate rendering without the pacing policy.','','Browser runs use four pairs in alternating order, 32 animation callbacks each. P applies ForestFrameQueue around the world draw. Both sides measure GPU completion notification from callback start. Intervals measure submitted frame starts, not monitor presentation. Skips are deferred draws per map.','']
def row(*a):out.append('| '+' | '.join(f'{x:.3f}' if isinstance(x,float) else str(x) for x in a)+' |')
def head(*a):row(*a);row(*(['---']*len(a)))
base=read('jsonl');raf=read('cadence')
for mode,title in [('game','Wait every frame'),('flow','Wait every fourth frame'),('raf','Browser animation frames')]:
 data=raf if mode=='raf' else base
 if not data:continue
 out+=['## '+title,'','Snapshot '+', '.join(sorted({r[0]['base'][:8] for r in data.values()})),'']
 metrics=['CPU','Interval','P95','Jitter']+(['P95 completion','Skips'] if mode=='raf' else ['GPU','Wait','Update'])
 head('Map','Peaks %','Pairs',*[m+' '+k for m in metrics for k in 'LP'])
 kept=[];allruns=[];deltas=[]
 for name,r in data.items():
  blocks=list(batches(r,mode))
  peaks=[p for p,g in blocks];keep=[g for p,g in blocks if p<90]
  allruns.append(compare([g for p,g in blocks],mode))
  if not keep:row(name,peaks,0);continue
  values=compare(keep,mode);kept.append(values)
  row(name,peaks,sum(map(len,keep))//2,*values)
  deltas.append([compare([g],mode) for g in keep])
 for label,runs in [('Controlled',kept),('All batches',allruns)]:
  if runs:row(label,'','',*map(mean,zip(*runs)))
 if not kept:continue
 rng=random.Random(18)
 for j,metric in [(0,'CPU'),(2,'Interval')]:
  ds=[[g[j+1]-g[j] for g in m] for m in deltas]
  sims=sorted(sum(sum(rng.choices(a,k=len(a)))/len(a) for a in ds)/len(ds) for _ in range(5000))
  out+=['',f'{metric} delta, exploratory 95% interval resampling batches within each map, {sims[125]:+.3f} to {sims[4874]:+.3f} ms.']
 out+=['']
out+=['## Validation','','Frozen views compare the staged renderer with full buffer refreshes and optimized bounds disabled on the same page. One separate 32-frame audit per build counts vegetation buffer writes.','']
head('Map','Writes L','Writes P','Bytes L','Bytes P','RGB matches','Stable references','Max differing pixels','Browser RGB matches')
for name,r in base.items():
 a,b=sorted([x for x in r if x.get('mode')=='auditGame'],key=lambda x:x['key'])
 v=r[-1]['visual']
 row(name,a['writes'],b['writes'],a['bytes'],b['bytes'],sum(x['identical'] for x in v),sum(x['stable'] for x in v),max(x['diff']['pixels'] for x in v),sum(x['identical'] for x in raf[name][-1]['visual']) if name in raf else '-')
(root/'report.md').write_text('\n'.join(out),encoding='utf8')
print(len(base),len(raf),*[x for x in out if x.startswith('| Controlled')])
repeat=read('recheck')
if repeat:
 out+=['','## Browser repeats','','Same snapshot and camera path. Eight additional pairs per map starting with the staged build. These repeats are separate from the nine-map average.','']
 head('Map','Peak %','Pairs','CPU L','CPU P','Interval L','Interval P','P95 L','P95 P','Jitter L','Jitter P','P95 completion L','P95 completion P','Skips L','Skips P','RGB matches')
 for name,r in repeat.items():
  groups=list(batches(r,'raf'))
  keep=[g for peak,g in groups if peak<90]
  if keep:row(name,max(p for p,g in groups),len(keep),*compare(keep,'raf'),sum(x['identical'] for x in r[-1]['visual']))
 (root/'report.md').write_text('\n'.join(out),encoding='utf8')
