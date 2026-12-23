from pathlib import Path
import json,statistics as st
out=['# Browser-cold startup · WebGL2','',
'Each case uses the same candidate, Valley training, Low, 1280×720, scale 1, adaptive quality and dynamic resolution off. Fresh Chromium process and context for each run, GLB fulfilled locally by Playwright. No driver or filesystem cache purge. First prime excluded. Native suppresses R07. Old uses preview bytes, new the packed copy. Asset prepares the close WebGL actor without a scene prewarm. Full awaits scene warm-up and settle. Time starts at navigation. Ready requires a playable body and rig. TTI is the animation callback after observing crouch in response to an injected game input. This approximates input response, not physical display latency. Post window is four seconds. CPU and free physical RAM sampled system-wide once per second. Renderer memory is a Three estimate. Raw JSON contains calls over 30 ms, long tasks, frame intervals and load.','',
'|Run|Ready s|Attach s|TTI s|Prewarm s|Longest link-status wait s|Startup max gap ms|After p95 ms|After max ms|After >100 ms|Renderer MiB|CPU mean %|RAM min MiB|',
'|---|'+'---:|'*12]
for f in sorted(Path('head-qa').glob('*-*-*.json'),key=lambda p:p.stat().st_mtime):
 d=json.loads(f.read_text())
 if 'tti' not in d:continue
 t=d['tti'];a=[x for s,x in d['frames'] if s<=t];b=[x for s,x in d['frames'] if s>t]
 assert d['meta'][2:5]==[1280,720,'low'] and d['meta'][0]=='WebGL 2'
 if d['size']:assert d.get('attach')
 row=[f.stem,round(d['ready']/1000,2),round(d.get('attach',0)/1000,2) or '-',round(t/1000,2),round(d['meta'][5]/1000,2),max([x[2] for x in d['calls'] if x[3]==35714]+[0])/1000,max(a),sorted(b)[int(len(b)*.95)],max(b),sum(x>100 for x in b),round(d['meta'][6]/2**20,1),round(st.mean(x[0] for x in d['load'])),min(x[1] for x in d['load'])]
 out.append('| '+' | '.join(map(str,row))+' |')
out+=['',str([d['os'],d['version'],d['meta'][1]])]
Path('head-qa/COLD.md').write_text('\n'.join(out))
