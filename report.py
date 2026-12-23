import ast
from pathlib import Path
with open('PERFORMANCE.md','w',encoding='utf8') as out:
 def row(*a):print('| '+' | '.join(map(str,a))+' |',file=out)
 print("""# Training performance observations
Headless Chromium 1223, Intel UHD 0xA788 via ANGLE D3D11 or Intel gen-12lp WebGPU, Valley training, 1280×720 viewport. All durations in ms except Ready and Attach (navigation seconds to first observed player rig and model, including Vite and boot). Native is the candidate with r07native, not a pristine build. Browser context reused within each sequence, so cache and order matter. No causal speedup inferred. No hard FPS guarantee.
 
Fixed runs pin Low, 100%, dynamic resolution off and attempt to put up to four teammates near the player via Match.spawn. Heads counts attached near R07 groups, not verified on-screen pixel coverage. Bench runs use automatic quality and scaling. The lite flag is inherited from preview and does not guarantee a fixed preset. Frame samples are requestAnimationFrame wall intervals after eight warm-up samples. FPS includes stalls. Heap is performance.memory, renderer total is Three's estimate, both in MiB, neither is peak process or total device memory. GL probes in fixed.py wrap selected API calls and record calls over 200 ms including initialization. Other desktop activity and shader caches were uncontrolled.
""",file=out)
 row('Run','Backend','Quality','Buffer start/end','Heads','Ready','Attach','N','Median','p95','Worst','FPS','Heap','Renderer')
 row(*(['---']*14))
 for f in ['bench','fixed']:
  for line in Path(f+'.log').read_text(encoding='utf-8-sig').splitlines():
   if not line.startswith('{'):flags=line.strip();continue
   d=ast.literal_eval(line)
   n,median,p95,worst,fps=d['frames']
   fmt=lambda a:'×'.join(map(str,a))
   row(flags,d['backend'],d['quality'],fmt(d['initial'])+' / '+fmt(d['final']),d['heads'],round(d['ready']/1000,2),round(d['attached']/1000,2) if d['heads'] else '-',n,*[round(x,1) for x in (median,p95,worst,fps,d['heap']/2**20,d['renderer']/2**20)])

