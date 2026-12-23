import json,statistics,sys
from pathlib import Path
out=Path('docs/warcamp/foundry')
samples=[json.loads(row[7:]) for f in sys.argv[1:] for row in Path(f).read_text(encoding='utf8').splitlines() if row.startswith('RESULT ')]
(out/'runs.json').write_text(json.dumps(samples,indent=2))
rows=['# Mech Foundry performance','',
'Chrome on this Windows host. The same settlement snapshot, clear 14:00 sky and scripted camera path were used for both passes. The original loads from the saved source, with its static vertex positions also copied for the clay review. Desktop is 1152 × 648 medium. Mobile is desktop Chrome touch emulation at 844 × 390 low. Each row takes the median of three runs after warm-up. Each run drops 20 frames and measures 109 frame intervals. The game keeps running between cameras. Other work on this machine, actors and browser scheduling can affect frame times.',
'','Times in ms. CPU measures renderer submission plus a forced visibility update. GPU comes from the in-game timer. Rig is the p95 cost of a zero-delta foundry update, a proxy for transform cost. Boot is one game load per browser configuration. Counts include the whole scene. Mesh and texture columns report scene geometry arrays and renderer texture allocations in MiB.',
'','|Backend / quality|Camera|Build|Frame median / p95 / p99|CPU|GPU|Rig p95|Calls|Triangles|Mesh|Textures|Boot|','|---|---|---|---|---|---|---|---|---|---|---|---|']
for key in sorted(set((r['backend'],r['quality'],r['name'],r['pass']) for r in samples)):
 backend,q,name,tag=key
 group=[r for r in samples if r['pass']==tag and r['name']==name]
 def med(k):return statistics.median(r[k] for r in group)
 def dist(k,i):return statistics.median(float(r[k].split('/')[i]) for r in group)
 t=' / '.join(str(dist('interval',i)) for i in [0,2,3])
 tex=statistics.median(r['memory']['texturesSize'] for r in group)
 label='original' if tag.startswith('before') else 'rebuild'
 if tag=='newBenchGLMobile':label='before LOD tuning'
 if tag=='lowTune':label='final LOD'
 if tag.endswith('Light'):label+=' (lighting test)'
 rows.append(f"|{backend} {q}|{name}|{label}|{t}|{med('cpuMedian'):.2f}|{med('gpuMedian') or 0:.2f}|{dist('rigUpdate',2)}|{med('frameCalls')}|{med('frameTris'):,}|{med('sceneBytes')/2**20:.2f}|{tex/2**20:.2f}|{med('boot')}|")
rows+=['','The new close batch uses 35,380 triangles and about 4.30 MiB. The old version was embedded in the district. Both versions reuse the camp lights. Shadow and light costs are included in total GPU time. The counters in [runs.json](runs.json) include lights and shadow casters. The lighting test uses separate sessions with the same front camera. The noShadows condition disables shadow casting on the visible lights. The noLights condition also hides those lights. Differences are whole-scene estimates, sensitive to timer granularity and changing system load. They cannot isolate an individual building in the shared shadow map.']
rows+=['','On low quality the near threshold now uses the district lowDetailScale of 0.27. At the tested distance the foundry passes 25,860 triangles instead of 35,380. The follow-up run was separate and had a longer boot. This confirms a geometry reduction. The timing change cannot be attributed entirely to the new threshold. Desktop results were captured during active work on the machine, with small LOD grouping changes between the paired views.','', 'The benchmark harness overrides the game camera and freezes stationary rig updates at zero delta for visibility checks. The video steps the actual animation clock separately. Physical devices and online sessions remain untested.']
(out/'performance.md').write_text('\n'.join(rows),encoding='utf8')
