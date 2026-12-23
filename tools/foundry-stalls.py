"""Summarize callback start intervals. No slow frames are excluded."""
import csv,json
from pathlib import Path
from statistics import median
root=Path('docs/warcamp/foundry/v3/stalls')
with (root/'summary.csv').open('w',newline='') as stream:
    out=csv.writer(stream)
    out.writerow(['run','sampler','intervals','median','p95','p99','max','over 33.33','over 50','outside >22','outside >22 after copy','bitmap copies','samples','samples ending within 110ms with active HUD','long tasks','other GPU avg %'])
    for path in sorted(root.glob('*.json')):
        d=json.loads(path.read_text())
        rows=d['data']
        def variant(i):
            if not d.get('compare'):
                return 'bitmap' if path.stem.startswith('base') else 'tile'
            return 'bitmap' if (i//d.get('size',150))%8 in (0,3,5,6) else 'tile'
        for mode in ('bitmap','tile'):
            indices=[i for i in range(len(rows)-1) if variant(i)==mode]
            if not indices:continue
            spans=[(rows[i][0],rows[i+1][0]) for i in indices]
            gaps=sorted(b-a for a,b in spans)
            outside=[i for i in indices if rows[i+1][0]-rows[i][6]>22]
            def active(t):
                return any(a<=t<b for a,b in spans)
            copies=[t[0] for t in d['copies'] if active(t[0])]
            samples=[s for s in d.get('samples',[]) if active(s[0])]
            tasks=[t for t in d['tasks'] if active(t[0])]
            engines=[e[2] for e in d.get('engine',[]) if active(e[0]-d['origin'])]
            line=[path.stem,mode,len(gaps),median(gaps),gaps[int(.95*len(gaps))],gaps[int(.99*len(gaps))],max(gaps),sum(t>33.33 for t in gaps),sum(t>50 for t in gaps),len(outside),sum(any(rows[i][0]<=c<=rows[i][6] for c in copies) for i in outside),len(copies),len(samples),sum(len(s)==5 and s[2]-s[0]<110 and s[3]==0 and s[4]>0 for s in samples),len(tasks),sum(engines)/len(engines) if engines else '']
            line=[round(n,3) if isinstance(n,float) else n for n in line]
            out.writerow(line)
            print(*line)
