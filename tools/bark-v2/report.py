from pathlib import Path
import json,statistics,collections
from PIL import Image
root=Path('output/bark-v2')
looks=['original','v1','v2','moss']
def read(path):return json.loads(path.read_text())
def row(items):return '<tr>'+''.join(f'<td>{x}</td>' for x in items)+'</tr>'
def table(head,rows):return '<div><table><tr>'+''.join(f'<th>{k}</th>' for k in head)+'</tr>'+''.join(rows)+'</table></div>'
profiles={'live-gl':'Production · GL','sculpted-gl':'Sculpted · GL','seven-gl':'V7 · GL','sculpted-gpu':'Sculpted · GPU','sculpted-mobile':'Touch · GL','repeat-sculpted-gl':'Sculpted · GL repeat'}
times=[];frames=[];counts=[];coverage=[];portraits=[];series=0;differences=[];cameras={}
for name,label in profiles.items():
 path=root/name
 report=read(path/'report.json')
 trees=read(path/'trees.json')
 assert trees['backend']==('WebGPU' if name.endswith('gpu') else 'WebGL 2')
 if 'bench' not in report:raise RuntimeError(name)
 samples=[statistics.median(report['bench'][k]) for k in looks]
 print(label,[round(x,2) for x in samples])
 times.append(row([label]+[f'{v:.2f}' for v in samples]+[f'{(samples[-1]/samples[0]-1)*100:+.1f}%']))
 if name.startswith('repeat'):continue
 groups=collections.Counter((a,e) for a,x,y,z,e in trees['trees'])
 if name=='sculpted-gl':
  assert len(trees['trees'])==3325
  assert groups['maple','Maple']==241 and groups['oak','V8']==52
 if name=='seven-gl':assert groups['oak','Botanical']==52
 if name=='live-gl':assert groups['oak','V8']==52 and groups['wisteria','Pink']==22
 for kind,n in report['coverage'].items():
  if kind in ['wisteria','oak'] or (kind=='maple' and name!='live-gl'):
   sheets=[s for s in report['sheets'] if s['kind']==({'oak':'seven' if name=='seven-gl' else 'oak','wisteria':'pink','maple':'maple'}[kind])]
   assert sheets and all(s['count']>0 for s in sheets)
   assert min(n[:2])>0
  else:assert min(n)>0,(name,kind,n)
  if name=='sculpted-gl':
   coverage.append(row([kind,sum(c for (key,_),c in groups.items() if key==kind)]+[v or 'Atlas' for v in n]))
 for sheet in report['sheets']:
  if name in ['sculpted-gl','seven-gl'] and (name!='seven-gl' or sheet['kind']=='seven'):
   portraits.append(row([sheet['kind'],sheet['size'],f"{sheet['count']:,}"]))
 for id,data in report['frames'].items():
  series+=1
  assert cameras.setdefault(id,data['v'])==data['v']
  for look in looks:
   with Image.open(path/f'{id}-{look}.jpg') as im:
    assert im.size==((960,420) if name=='sculpted-mobile' else (2078,757))
    im.verify()
  for key in ['calls','triangles','attributesSize','indexAttributesSize','textures','texturesSize','geometries','visible']:
   values=[data[k][key] for k in looks]
   assert all(v==values[0] for v in values),(name,id,key,values)
  ref=data['original']
  totals=[data[k]['total'] for k in looks]
  if len(set(totals))>1:differences.append(f'{label}, {id} varied by {max(totals)-min(totals):,} bytes')
  frames.append(row([label,id,ref['calls'],f"{ref['triangles']:,}",ref['textures'],f"{min(totals)/1048576:.2f}",f"{max(totals)/1048576:.2f}"]))
 ref=report['frames']['forest']['original']
 counts.append(row([label,len(trees['trees']),f"{report['bytes']/1048576:.2f}",f"{report['instances']/1048576:.2f}",ref['calls'],f"{ref['triangles']:,}",f"{ref['total']/1048576:.2f}"]))
print('series',series,differences)
summary=table(['Asset set','Trees','Mesh MiB','Instance MiB','Calls','Triangles','Scene MiB'],counts)
timing=table(['Profile','Original','V1','V2','V2 moss','Moss Δ'],times)
levels=table(['Species','Trees','Hero','Near','Forest','Far','Horizon'],coverage)
masks=table(['Atlas','Cell width','Selected texels'],portraits)
detail=table(['Set','View','Calls','Triangles','Textures','Min MiB','Max MiB'],frames)
static=read(root/'live-gl/report.json').get('staticVertices',0)
(root/'report.html').write_text(f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Woodland Bark V2 · Audit</title>
<style>body{{background:#141814;color:#e7e9dd;max-width:1080px;margin:4vw auto;padding:0 3vw;font:16px/1.55 system-ui}}a,summary,th{{color:#e5c991}}summary{{cursor:pointer;padding:10px 0}}h1,h2{{font:normal 40px Georgia;color:#f3e9cf}}h2{{font-size:27px;margin-top:1.4em}}p,li{{max-width:90ch}}li{{margin:.5em 0}}div{{overflow-x:auto}}table{{width:100%;border-collapse:collapse;font:14px/1.5 system-ui;font-variant-numeric:tabular-nums;white-space:nowrap}}th,td{{padding:9px;border-bottom:1px solid #414b3c;text-align:right}}td:first-child,th:first-child{{text-align:left}}code{{color:#d7d8ae}}</style>
<a href="index.html">← Open comparison gallery</a>
<h1>Woodland Bark V2</h1>
<p>Art review only. {series*4} in-engine captures in {series} matched sets. All four finishes share the same camera, clock, weather, meshes, instance transforms, material graphs, draw counts, triangle counts, vegetation band assignments and texture allocation within each set.</p>
<h2>Which trees are in the game?</h2>
<ul>
<li><b>Production Warcamp.</b> Game startup prepares Ironwood V8N1 and pink wisteria V1. WorldBuilder uses those packed assets when ready. Its default broadleaf, birch and maple still use Forest and TreeLevels through TreeCache. The shopfront lilac shares a static district batch. The review identified {static:,} static wood vertices there.</li>
<li><b>Crownpine V4.</b> CampEvergreens consolidates pine, fir, cedar, snowpine and larch records into growth habits. SprayMaterial samples separate needle and wood textures. The last two bands retain vertex colors without that texture. V2 and V3 conifer overrides remain diagnostic paths.</li>
<li><b>Sculpted Warcamp.</b> The separate Warcamp tree study uses packed Autumn Maple, Botanical broadleaf, birch and lilac, plus production conifers, wisteria and V8N1 oak. These assets account for the more detailed grove. The review reuses the plant selection without activating experimental collision changes.</li>
<li><b>V7 master.</b> The oakV7 master option selects OakMaster with OakModuleFinish near the player and OakFinish for the relief and billboard. It supersedes V8N1 in this series. Earlier oak studies remain optional. Loading a V8 file alone does not establish which oak was drawn.</li>
<li><b>Outside Warcamp.</b> Battle maps use Forest, Conifer, ElderFig and Wisteria or opted-in Botanical profiles. ScenicTrees and TrainingValley also consume treeModel. Orchard, WildDistricts, PilgrimTree and WildWonders include separately authored or merged wood. SkylineTree and the Alpine backdrop include canopy-only silhouettes. The gallery verifies Warcamp. Standalone districts, training, landmark trees, fallback modes and older studies have not been visually certified.</li>
</ul>
<h2>Material findings</h2>
<p>The average packed play-mesh wood RGB is about 50/22/12 for oak, 44/17/11 for maple and 46/18/14 for wisteria, in 8-bit linear vertex channels. The wood tiles average roughly 119/78/60 before the shared power and gain. Multiplying these warm inputs exaggerates the red. The per-instance tint and warm light can amplify it. Botanical wood uses the red channel of its atlas as a brightness wash. Crownpine uses a separate RGB wash.</p>
<p>V2 retains baked light variation and uses charcoal-brown shadows, tan ridges, small variations along the UV rings and species offsets. The moss option uses local height, position and baked shade. Existing moss, shelf fungi and ground vegetation are retained. V1 is the prior woodland treatment adapted to the new assets, including the new maple and V7 which had no V1 captures. It keeps the original distant portraits.</p>
<p>The production scene is available separately. The default sculpted gallery shows the original material on those same upgraded meshes. Use the drag comparison to bring the production scene into the same view. A change of asset set can change shapes, shading, LOD membership and memory independently of the finish.</p>
<h2>Camera reconstruction</h2>
<p>The supplied 2078 × 757 PNG has no camera or time metadata. The forest camera approximates the western grove using the maple cluster, crownpine and wisteria as landmarks. The camera is 1.68 m above terrain, with 78° vertical FOV and clear weather at 13.05 game hours. The HUD is omitted. The three gameplay-distance captures use one camera at 13.4, 17.65 and 23 hours. Position, clock and light are locked within each comparison. Renderer animation or fog may cause minor differences.</p>
<h2>Dense forest resources</h2>
{summary}
<p>Mesh bytes count unique five-band tree geometry attributes and indices. Instance bytes count matrix and tint buffers. Scene memory is the renderer’s tracked total, including non-tree resources. It excludes browser heap and driver overhead. The local switcher holds additional CPU copies of color arrays and canvases to compare variants. Mask construction loads bake-source assets on the review machine, even for the compact preview. A shipping build should bake the selected finish into the existing atlas sizes offline.</p>
<h2>Steady-scene timing</h2>
{timing}
<p>Median wall milliseconds per render, including one JPEG readback per batch. Eight timed batches of five renders per finish rotate through a balanced order. The repeat uses 24 batches of twelve. A warmup and texture upload precede timed work. These are short Chrome renderer checks without game simulation. They measure neither live FPS nor isolated GPU time. Positive deltas are slower. Touch is low-quality WebGL 2 emulation, not physical phone hardware.</p>
<p>The short tests were noisy. The production V2 median increased by 1.53 ms, while the moss version was faster in that same profile. The longer sculpted WebGL run was within 0.04 ms of baseline for both V2 finishes. The repeat uses a different batch size, so compare within each row only. Sustained performance on physical mobile hardware remains unverified.</p><h2>Distance coverage</h2>
{levels}
<p>Numbers after the tree count are tagged vertex references across the sculpted grove’s batches. Shared meshes can contribute to several batches. Packed tree levels 2–4 use the existing relief and portrait sheets. The review reconstructs wood masks from original bake cameras, depth, alpha and pigment checks. The process leaves atlas size, alpha and sampling unchanged. Distant filtering can blend bark with adjacent leaves. Coverage counts do not prove every boundary texel or transition is perfect.</p>
<details><summary>Portrait masks by projection</summary>{masks}</details>
<details open><summary>Matched render counters</summary>{detail}</details>
<p>{'. '.join(differences) or 'No scene allocation differences were recorded'}. These totals include uniform buffer growth and, in the WebGPU forest capture, five additional cached programs. The study does not change shader code. The counters alone cannot attribute the growth to a particular cause.</p>
</html>''',encoding='utf-8')

