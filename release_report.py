from pathlib import Path
import json,statistics as st,collections
base=Path('head-release')
out=['# Release runs','','Each row is one fresh Chromium process and profile. Windows system load sampled once per second. HTTP cache disabled by Playwright routing. OS and driver caches retained. Local static Vite production output, Valley training, WebGL2, Low 1280 × 720 at scale 1, adaptive quality off. Navigation through gameplay, excluding process launch. Crouch is injected at first playable third-person body. TTI is the next callback after crouch is observed. Six seconds for A-D or 8.4 seconds for E-H after the response include walk, aim, trigger and reload. Post intervals start after TTI. Times in ms. CPU profiles sampled every 2 ms, mapped by approximate navigation offset. Fence interval is asynchronous elapsed wall time, not GPU execution time. No hardware GPU counters.','','|Case|CPU %|Min free MiB|Start max|Largest link wait|Fence|TTI|Post p95|Post max|>100|>500|ADS max|Ammo min|Reload max|','|---|'+'---:|'*13]
for path in sorted(base.glob('*.json'),key=lambda p:p.stat().st_mtime):
 d=json.loads(path.read_text())
 if 'tti' not in d:continue
 assert d['meta'][2:5]==[1280,720,'low']
 a,b=next((a,b) for k,a,b in d['phases'] if k=='settleView total')
 before=[v for t,v in d['frames'] if t<=d['tti']];after=[v for t,v in d['frames'] if t>d['tti']]
 row=[path.stem,round(st.mean(x[0] for x in d['load'])),min(x[1] for x in d['load']),max(before),max([x[2] for x in d['calls'] if x[3]==35714]+[0]),round(b-a),round(d['tti']),sorted(after)[int(len(after)*.95)],max(after),sum(v>100 for v in after),sum(v>500 for v in after),round(max(x[3] for x in d['play']),2),min(x[4] for x in d['play']),round(max(x[5] for x in d['play']),2)]
 out.append('| '+' | '.join(map(str,row))+' |')
 cp=json.loads(path.with_suffix('.cpuprofile').read_text())
 names={n['id']:n['callFrame']['functionName'] for n in cp['nodes']}
 t=-cp['navOffset'];hist=collections.Counter()
 for i,dt in zip(cp['samples'],cp['timeDeltas']):
  t+=dt/1000
  if a<t<b:hist[names[i]]+=1
 print(path.stem,hist.most_common(3),len([x for x in d['long'] if a<=x[0]<b-1]),d['meta'][:2])
out+=['',d['os']+' / Chromium '+d['version']+' / '+d['meta'][1]]
(base/'RESULTS.md').write_text('\n'.join(out),encoding='utf8')

