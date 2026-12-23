"""Rebuild comparison sheets and benchmark tables from local Chrome captures."""
from pathlib import Path
import json,sys,statistics
from PIL import Image,ImageDraw,ImageFont

root=Path('docs/warcamp/foundry/v2')
font=ImageFont.truetype('C:/Windows/Fonts/georgiab.ttf',23)
def sheet(name,items,w=640,cols=2):
    h=w*9//16
    canvas=Image.new('RGB',((w+12)*cols+12,(h+54)*((len(items)+cols-1)//cols)+12),'#171922')
    d=ImageDraw.Draw(canvas)
    for i,(key,label) in enumerate(items):
        x=12+(i%cols)*(w+12)
        y=12+(i//cols)*(h+54)
        im=Image.open(root/(key+'.jpg')).resize((w,h),Image.Resampling.LANCZOS)
        canvas.paste(im,(x,y))
        d.text((x+9,y+h+8),label,font=font,fill='#f1d49a')
    canvas.save(root/(name+'.jpg'),quality=94)
sheet('progression',[(v+'-'+k,label+'  /  '+title) for k,title in [('hero','Day'),('silhouette','Silhouette'),('clay','Clay')] for v,label in [('before','Original'),('v1','V1'),('v2','V2')]],640,3)
sheet('construction',[('v2-'+k,t) for k,t in [('roof','Slate courses'),('joint','Front truss'),('wall','Bearing wall'),('hoist','Service hoist'),('table','Assembly'),('track','Stride trials'),('board','Siege drawing'),('desk','Control station')]])
sheet('distance',[('v2-lod'+str(i),t) for i,t in enumerate(['Skyline','Far','Medium','Close'])])
sheet('light',[('v2-'+k,t) for k,t in [('front','Day'),('sunset','Sunset'),('night','Night'),('street','Viewing apron')]])
if (root/'live-night.jpg').exists():
    sheet('gameplay',[('live-'+k,t) for k,t in [('lens0','Yard'),('lens1','Assembly'),('lens2','Stride trials'),('night','Night')]])
if len(sys.argv)==1:sys.exit()
samples=[json.loads(row[7:]) for f in sys.argv[1:] for row in Path(f).read_text(encoding='utf8').splitlines() if row.startswith('RESULT ')]
(root/'runs.json').write_text(json.dumps(samples,indent=2))
rows=['# V1 and V2 performance','',
'Local Chrome, pinned top-level Warcamp TypeScript sources for the paired comparison, same Windows host and front camera at 14:00 in clear weather. Desktop is medium quality at 1152 × 648. Mobile is a desktop touch viewport at 844 × 390 on low quality. These are whole-scene numbers from separate sessions. Ambient actors, background load and shader compilation can vary. No vegetation, mech or district distance reductions were used.',
'','Each row is the median of three runs. After waiting for 30 frames initially, each run discards 20 samples, then keeps 110 frames and 109 intervals. CPU measures render submission plus the camera harness visibility update. GPU uses the game timer. The rig column is the p95 time of that extra zero-delta update, a proxy for animation overhead. Boot measures one game load per session. Mesh memory counts scene geometry arrays. Texture memory uses renderer allocations.',
'','|Renderer|Quality|Build|Frame ms median / p95 / p99|CPU ms|GPU ms|Rig ms|Calls|Triangles|Mesh MiB|Textures MiB|Boot ms|','|---|---|---|---|---|---|---|---|---|---|---|---|']
for tag in ['v1','v2','v1GL','v2GL','v1GLMobile','v2GLMobile']:
    g=[r for r in samples if r['pass']==tag and r['name']=='front']
    if len(g)!=3:continue
    def med(k):return statistics.median(r[k] for r in g)
    def dist(k,i):return statistics.median(float(r[k].split('/')[i]) for r in g)
    t=' / '.join(str(dist('interval',i)) for i in [0,2,3])
    tex=statistics.median(r['memory']['texturesSize'] for r in g)
    rows.append(f"|{g[0]['backend']}|{g[0]['quality']}|{tag[:2].upper()}|{t}|{med('cpuMedian'):.2f}|{med('gpuMedian'):.2f}|{dist('rigUpdate',2)}|{med('frameCalls')}|{med('frameTris'):,}|{med('sceneBytes')/2**20:.2f}|{tex/2**20:.2f}|{med('boot')}|")
rows+=['','## Lighting and geometry','',
'The WebGPU lighting sweep first disables shadow casting, then hides the visible lights. Differences are whole-scene estimates and can be smaller than measurement noise. No new dynamic light was added.','']
for tag in ['v1','v2']:
    g=[r for r in samples if r['pass']==tag]
    def gpu(n):return statistics.median(r['gpuMedian'] for r in g if r['name']==n)
    a,b,c=map(gpu,['front','noShadows','noLights'])
    counts=', '.join(f'{i//3:,}' for i in g[0]['lod'])
    rows+= [f"- {tag.upper()} GPU medians were {a:.3f} ms normally, {b:.3f} without shadows and {c:.3f} without lights. Far, medium and close geometry use {counts} triangles. The foundry batch uses {g[0]['meshBytes']/2**20:.2f} MiB."]
rows+=['','[Raw samples](runs.json) · [Forced LOD comparison](distance.jpg). The existing district hysteresis is unchanged. V2 adjusts only the foundry low-quality detail scale from 0.27 to 0.23 because the paved apron extends the nearest bounding face toward the camera. The automated test crosses all four detail levels in both directions. The stills force the four index ranges for inspection. These runs do not measure hitching during continuous traversal.']
(root/'performance.md').write_text('\n'.join(rows),encoding='utf8')
