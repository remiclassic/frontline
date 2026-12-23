from pathlib import Path
import sys
sys.stdout.reconfigure(encoding='utf8')
import statistics as st, json
import os
revision=os.getenv('CAMP_BASE','15702285')[:8]
root=Path('output/camp-submission')/revision/'cover'
data=[]
images=[]
for path in sorted(root.glob('paired*.jsonl')):
 records=[json.loads(l) for l in path.read_text().splitlines() if l.endswith('}')]
 for r in records:
  if 'meta' in r:
   assert r['meta']['backend']=='WebGPU' and r['meta']['size']==[1280,800]
   assert r['base'].startswith(revision)
   continue
  assert len(r['samples'])==32
  r['run']=path.stem
  data.append(r)
 for name in ['east','west']:
  pic=Path(str(path)+'.'+name+'.json')
  if pic.exists():images+=json.loads(pic.read_text())
lines=['# Warcamp submission profile','','Chrome WebGPU on NVIDIA Lovelace, 1280 × 800 High, fixed resolution. The baseline uses the public '+revision+' Git snapshot. The candidate applies only the local submission changes to those same assets in memory. Each run loads two independent pages with a fixed random seed. Build order alternates every pass. Each approach has 64 warmup frames per page, followed by repeated 32-frame passes through the full Warcamp scene. Simulation and HUD are excluded.','','Game uses the usual scenery update and waits for GPU completion every frame. Flow uses the same updates and waits every fourth frame. Full additionally forces vegetation repacking every frame. Times are in milliseconds per frame. Median pass uses the median of the 32-frame means. Other timing columns are means over all frames, including queue stalls. GPU times sum render-pass timestamps and overlap the CPU intervals. Submit includes rendering and command encoding. Queue audits are separate from timing.','','| Route | Mode | Passes per build | Total live → local | Median pass | Submit | GPU passes | Calls | Triangles | Faster passes |','|---|---|---|---|---|---|---|---|---|---|']
def rows(route,mode,key):
 return [r for r in data if r['route']==route and r['mode']==mode and r['key']==key]
def pair(f,n=2):
 return ' → '.join(f'{st.mean(f(r) for r in group):,.{n}f}' for group in both)
def avg(r,i):return st.mean(s[i] for s in r['samples'])
for route in ['east','west']:
 for mode in ['game','flow','full']:
  both=[rows(route,mode,key) for key in 'LP']
  if not all(both):continue
  lines.append('| '+' | '.join([route,mode,str(len(both[0])),pair(lambda r:avg(r,0)),' → '.join(f'{st.median(avg(r,0) for r in group):.2f}' for group in both),pair(lambda r:avg(r,3)),pair(lambda r:st.mean(map(sum,r['gpu']))),pair(lambda r:avg(r,6)),pair(lambda r:avg(r,5),0),str(sum(avg(p,0)<avg(l,0) for l,p in zip(*both)))])+' |')
lines+=['','## Load order and variance','','Only the revised cover-only candidate is included here. The earlier tree upload experiment failed side-view checks and was discarded. The renderer still submits tree buffers using the live implementation.','','| Session | Route | Mode | Mean frame time | Mean queue wait |','|---|---|---|---|---|']
for run in sorted({r['run'] for r in data}):
 for route in ['east','west']:
  for mode in ['game','flow','full']:
   both=[[r for r in rows(route,mode,key) if r['run']==run] for key in 'LP']
   if all(both):lines.append('| '+' | '.join([run,route,mode,pair(lambda r:avg(r,0)),pair(lambda r:avg(r,4))])+' |')
lines+=['','## Instance uploads','','WebGPU queue writes whose source buffers belong to vegetation matrices or colors. Counts and bytes per 32-frame approach. Uniform copies and other resources are excluded.','','| Route | Mode | Writes live → local | Bytes live → local |','|---|---|---|---|']
for route in ['east','west']:
 for mode in ['auditGame','audit']:
  both=[rows(route,mode,key) for key in 'LP']
  if all(both):lines.append('| '+' | '.join([route,'game' if mode=='auditGame' else 'forced',pair(lambda r:r['writes'],0),pair(lambda r:r['bytes'],0)])+' |')
lines+=['','## Visual checks','','Camera cuts settle for at least 12 frames on each side of the comparison. The animation clock stays fixed.']
lines+=['','### Frozen animation','','The same loaded scene is rendered again with full instance uploads and the extra frustum test disabled. A third render checks repeatability. Exact RGB matches across '+str(sum(r['identical'] for r in images))+' of '+str(len(images))+' views. Stable reference renders across '+str(sum(r['stable'] for r in images))+' views.','','Timed and audit frames recorded across both builds total '+str(len(data)*32)+'.']
if revision=='15702285':
 lines.extend(['','The two sessions used opposite load orders. Other activity saturated the GPU during portions of this test. Interpret single-pass timings with care.'])
print('\n'.join(l for l in lines if l.startswith('| e') or l.startswith('| w') or l.startswith('The same')))
checks=list(images)

if checks:
 lines+=['','### Separate controls after camera cuts','','The visual check waits at least 25 frames after each turn. It re-uploads the entire active buffer without switching culling, then compares an adjacent pair of frames with the culling test switched off and on.','','| Camera | Full upload changed pixels | Culling changed pixels | Reference repeat changed pixels |','|---|---|---|---|']
 for i,r in enumerate(checks):
  lines.append('| '+('East' if i%12<6 else 'West')+' '+str(1+i%6)+' pass '+str(i//12+1)+' | '+str(r['uploadDiff']['pixels'])+' | '+str(r['toggle']['pixels'])+' | '+str(r['ref']['pixels'])+' |')
for route in ['east','west']:
 image=root/('paired1.jsonl.'+route+'.png')
 if image.exists():lines.extend(['','['+route.title()+' sample]('+image.name+')'])
lines.extend(['','## Reproduction','','Use Node 24 with Chrome and the repository dependencies. Each output name must be new. Run these commands sequentially from the repository root. The script intercepts assets on localhost and never publishes.','','~~~','node tools/woodland-rollout/submission.mjs PL paired1','python tools/woodland-rollout/submission-report.py','~~~'])
if revision=='15702285':lines.insert(-2,'node tools/woodland-rollout/submission.mjs LP paired2')
if revision!='15702285':lines.insert(-3,"$env:CAMP_BASE='"+revision+"'")
(root/'report.md').write_text('\n'.join(lines),encoding='utf8')
