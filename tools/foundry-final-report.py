import os
"""Summarize captured frames and newly resolved GPU readings."""
from pathlib import Path
from statistics import median
import json,csv
root=Path('docs/warcamp/foundry/v3')/('armor' if os.getenv('ARMOR_CHECK') else 'final')
def stats(blocks):
    frames=[row for b in blocks for row in b['frames'][:-1]]
    gaps=sorted(y[0]-x[0] for b in blocks for x,y in zip(b['frames'],b['frames'][1:]))
    gpu=[v for b in blocks for v in b['gpu']]
    def med(k):return median(row[k] for row in frames)
    return [len(gaps),median(gaps),gaps[int(len(gaps)*.95)],med(1),median(gpu) if gpu else None,len(gpu),med(3),med(2),med(4),med(5)]
def fmt(vals):return [round(v,4) if isinstance(v,float) else v for v in vals]
with (root/'summary.csv').open('w',newline='') as f,(root/'blocks.csv').open('w',newline='') as g:
    summary,raw=csv.writer(f),csv.writer(g)
    header=['mode','view','build','intervals','frame ms','p95 ms','CPU ms','GPU ms','GPU count','triangles','calls','static triangles','rig ms']
    summary.writerow(header);raw.writerow(['block',*header])
    for mode in ['gpu','gl','touch','gpu-short','gl-short','touch-short']+(['gl-short-repeat'] if os.getenv('ARMOR_CHECK') else []):
        path=root/(mode+'.json')
        if not path.exists():continue
        d=json.loads(path.read_text())
        print(mode,d['backend'],d['canvas'],d['quality'],d['queries'])
        for view,blocks in d['views'].items():
            short='-short' in mode
            assert len(blocks)==(96 if short else 8)
            for i,b in enumerate(blocks):
                assert len(b['frames'])==(13 if short else 121)
                expected={'V2':27042,'V3':25942} if mode.startswith('touch') and view=='front' else {'V2':38996,'V3':37168}
                assert all(r[4]==expected[b['version']] for r in b['frames'][:-1])
                raw.writerow([i+1,mode,view,b['version'],*fmt(stats([b]))])
            for version in ['V2','V3']:
                group=[b for b in blocks if b['version']==version]
                assert len(group)*2==len(blocks)
                row=[mode,view,version,*fmt(stats(group))]
                summary.writerow(row);print(*row)


tests=(root/'tests.txt').read_text(encoding='utf-8')
measurements=[json.loads(line.split('SWEEP ',1)[1]) for line in tests.splitlines() if 'SWEEP {' in line]
if measurements:
    assert len(measurements)==8
    lines=['# Clearance margins','',
           'Metres remaining to the conservative test limits. Positive values pass. Outside zone means the frame never reached the lateral post test region beyond 2.81 m, so no post distance was sampled. Assembly uses upper limits of 8.47 for the roof, 7.84 under the rail and 2.55 forward. The rear limit is −1.88 and the minimum post distance is 0.78. Stride Trials uses ±2.62 across and ±6.16 along the lane below 0.88 high, plus a 0.43 corner radius below 3.42 high.','',
           '|Frame|Roof|Rail|Forward|Rear|Posts|Across lane|Along lane|Corner|',
           '|---|---:|---:|---:|---:|---:|---:|---:|---:|']
    for name in ['scout','assault','support','siege']:
        a,b=sorted([r for r in measurements if r['frame']==name],key=lambda x:x['trials'])
        m=[8.47-a['top'],7.84-a['underRail'],2.55-a['front'],a['rear']+1.88,(a['post']-.78 if a['post'] is not None else float('inf')),2.62-b['side'],6.16-b['end'],b['corner']-.43]
        assert min(m)>0
        lines.append('|'+name.title()+'|'+''.join((f'{n:.3f}|' if n!=float('inf') else 'Outside zone|') for n in m))
    lines+=['','[Raw sweep and tests](tests.txt) · [Sampling and limitations](method.md)']
    (root/'clearance.md').write_text('\n'.join(lines),encoding='utf-8')
if all((root/(mode+suffix+'.json')).exists() for mode in ('gpu','gl','touch') for suffix in ('','-short')):
    with (root/'summary.csv').open() as f:
        results={(r['mode'],r['view'],r['build']):r for r in csv.DictReader(f)}
    labels={'gpu':'WebGPU','gl':'WebGL2','touch':'Touch WebGL2'}
    lines=['# Measured timing','',
           'Each cell shows V2 → optimized V3 in milliseconds. CPU is renderer submission. The two schedules use separate launches.','']
    for suffix,title in [('-short','Frame pacing with GPU queries off'),('','GPU timing enabled')]:
        lines+=['## '+title,'','|Renderer|View|Frame median|Frame p95|CPU median|'+('GPU median|' if not suffix else 'Median draws|'),'|---|---|---:|---:|---:|---:|']
        for key,name in labels.items():
            for view in ('front','street'):
                a,b=[results[key+suffix,view,v] for v in ('V2','V3')]
                def pair(k):
                    precision=0 if k=='calls' else 3
                    return ' → '.join(f'{float(r[k]):.{precision}f}' for r in (a,b))
                lines.append('|'+name+'|'+view.title()+'|'+'|'.join(map(pair,['frame ms','p95 ms','CPU ms','calls' if suffix else 'GPU ms']))+'|')
        lines.append('')
    lines+=['[Raw summary](summary.csv) · [Per block](blocks.csv) · [Protocol](method.md)']
    (root/'timing.md').write_text('\n'.join(lines),encoding='utf8')



