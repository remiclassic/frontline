from pathlib import Path
import json
from statistics import median
root=Path('output/bark')
names=['production','woodland','weathered','chestnut','ancient']
def read(path):
    return json.loads(path.read_text())
rows=[]
for folder in ['valley-webgl','oakheart-webgl','valley-gpu','valley-mobile']:
    dest=root/folder
    for base in sorted(dest.glob('production-*.json')):
        scene=base.stem.split('-')[1]
        if scene=='bench':continue
        ref=read(base)
        variants=names if folder.endswith('webgl') else names[:2]
        comparisons=[]
        for name in variants:
            path=dest/f'{name}-{scene}.json'
            data=read(path)
            assert data['view']==ref['view']
            assert path.with_suffix('.jpg').stat().st_size>10000
            comparisons.append(data)
        def describe(field):
            values=[str(d[field]) for d in comparisons]
            if len(set(values))==1:return values[0]
            print(folder,scene,field,values)
            return ' / '.join(values)
        fields=[folder,scene,len(variants),*[describe(k) for k in ['calls','triangles','bytes','textures','geometry']]]
        rows.append('<tr>'+''.join(f'<td>{v}</td>' for v in fields)+'</tr>')
timings=[]
for folder in ['timing/valley-webgl','valley-gpu','valley-mobile']:
    line=[]
    for name in names:
        file=root/folder/(name+'-bench.json')
        if file.exists():
            d=read(file)
            line.append(f"{median(d['samples']):.2f}")
        else:line.append('—')
    print(folder,line)
    timings.append('<tr><td>'+folder.split('/')[-1]+'</td>'+''.join(f'<td>{v}</td>' for v in line)+'</tr>')
(root/'results.html').write_text(f'''<!doctype html><meta charset="utf-8"><title>Bark review | Rendering checks</title>
<style>body{{max-width:1100px;margin:5vw auto;padding:0 2em;background:#171b16;color:#ece9d8;font:16px/1.5 system-ui}}a,h2{{color:#dbbd86}}table{{width:100%;text-align:left;border-collapse:collapse;font-variant-numeric:tabular-nums}}td,th{{border-bottom:1px solid #494936;padding:8px}}p{{max-width:85ch}}</style>
<a href="index.html">← Visual review</a><h1>Rendering checks</h1>
<p>Green Valley and Oakheart use the production review renderer with fixed camera coordinates, seeded randomness and the same sequence of lighting changes. The study intercepts tree generation only in the local capture server. It writes into existing color attributes before upload. No shader, mesh topology, texture, draw pass or LOD setting changes.</p>
<h2>Frame time in milliseconds</h2>
<table><tr><th>Profile</th><th>Production</th><th>Woodland</th><th>Weathered</th><th>Chestnut</th><th>Ancient</th></tr>{''.join(timings)}</table>
<p>Each cell gives the median elapsed time per frame across batches of ten stepped game frames in morning fog. Each batch includes one canvas JPEG readback. Desktop WebGL 2 uses 20 batches after 50 warmup frames. WebGPU and touch emulation use six after ten. These are short Chrome wall-clock checks, sensitive to machine load and readback. They do not measure live FPS or isolated GPU time. A dash means untested.</p>
<h2>Scene counters</h2>
<p>Each row compares production with the variants in the order above. A single value means all matched. Bytes include unique vegetation geometry attributes and indices. Textures and geometries are renderer-wide counts. These do not measure total VRAM, JS heap or transient color-generation work. Mobile uses WebGL 2 with touch emulation and low quality on desktop Chrome.</p>
<table><tr><th>Profile</th><th>Camera</th><th>Looks</th><th>Calls</th><th>Triangles</th><th>Bytes</th><th>Textures</th><th>Geometries</th></tr>{''.join(rows)}</table>
<h2>Scope</h2>
<p>Production examples come from procedural trees. Seeded differences follow existing tree templates, with the original per-instance variation preserved. Chestnut is a finish. No species was added. The atlas hooks for crownpine and Warcamp oak and wisteria need separate visual approval. Baked distant portraits remain unchanged. The optional botanical prototypes and separate landmark meshes are outside these captures.</p>''',encoding='utf8')
