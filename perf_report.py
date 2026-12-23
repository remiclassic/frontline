from pathlib import Path
import statistics as s,json,math
root=Path('../R07-work-41c29')
rows=[]
def pct(v,p):
 return sorted(v)[math.ceil(len(v)*p)-1]
for d in (root,Path('.')):
 for f in sorted(d.glob('*.json')):
  if f.stem.split('-')[0] not in ('new','native','old','final'): continue
  a=json.loads(f.read_text())
  t=a['times'];m=a['snap'];M=2**20
  assert all(r[-2:]==[1280,720] for r in m) and a['quality']=='low'
  rows.append([f.stem if len(m)==25 or not f.stem.startswith("final") else f.stem+" (incomplete)",a['api'],round(a['ready']/1000,2),round(a['attached']/1000,2),round(a['prewarm']),len(t),round(1000/s.mean(t),1),*[pct(t,p) for p in [.5,.95,.99,1]],sum(v>100 for v in t),sum(v>500 for v in t),round(max(r[1] for r in m)/M,1),round(m[-1][1]/M,1),round(m[-1][2]/M,1),round(m[-1][3]/M,1),max(x[4] for x in m)])
with open('MEASUREMENTS.md','w',encoding='utf8') as out:
 print('''# Local Valley training runs

Intel UHD Graphics (ANGLE D3D11, WebGPU gen-12lp), headless Chromium 1223. Low preset, 1280×720 buffer, render scale 1, automatic quality and dynamic resolution disabled. Each run uses a fresh browser context within one browser process. No profile, account, microphone or network service. Order varies, so OS and shader caches and other desktop work can affect results. The first WebGL run paid Vite compilation costs. These are development builds.

- native uses the procedural path, old uses the frozen 2048 R07 candidate, new uses the warm-up build, final uses the expanded candidate. Ready is navigation to playing with a player rig, attach is first observed visible R07 (or native ready). Timings in seconds for ready and attach, milliseconds for prewarm and frame statistics. Spawn three same-team Engineers beside the local player on attach. Frames measured from next animation callback, including normal game updates and stalls. N is frame count. Rigs counts peak near R07 groups attached, regardless of camera culling.
- Renderer and texture sizes are Three estimates in MiB. Heap is Chromium used JS heap in MiB without forced GC. Neither is process RSS or hardware VRAM. Samples every five seconds. Stalls count frame intervals exceeding 100 and 500 ms. Raw waitGL arrays contain startup and runtime WebGL calls over 100ms. Soaks respawn the three AI teammates every 15 seconds.
''',file=out)
 print('| Run | Backend | Ready | Attach | Warm | N | FPS | p50 | p95 | p99 | Worst | >100 | >500 | Peak renderer | End renderer | Textures | Heap | Rigs |',file=out)
 print('|'+'---|'*18,file=out)
 for r in rows:print('| '+' | '.join(map(str,r))+' |',file=out)
 for f in Path('.').glob('final-*.json'):
  snap=json.loads(f.read_text())['snap']
  print('\n## '+f.stem+'\n\n| Seconds | Renderer MiB | Heap MiB | Rigs |\n|---|---|---|---|',file=out)
  for r in snap:print('| %.1f | %.1f | %.1f | %d |'%((r[0]-snap[0][0])/1000,r[1]/M,r[3]/M,r[4]),file=out)
