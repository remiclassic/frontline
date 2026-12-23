"""Summarize same-frame and live Warcamp CPU comparisons (stdlib only)."""
import csv
import json
from pathlib import Path
from statistics import median, mean

root = Path('docs/warcamp/foundry/v3/cpu')
def stats(rows):
    def col(i):
        return [row[i] for row in rows]
    return [median(col(2)), median(col(6)), median(col(9)), sorted(col(9))[int(len(rows)*.95)],
            mean(col(9)), median(col(3)), median(col(4)), median(col(7))]

def rounded(values):
    return ' '.join(f'{x:.4f}' for x in values)

def summarize(data):
    for view in ('front','street'):
        samples, pairs, deltas = [], [], []
        for name, run in data.items():
            group = run['views'][view]
            assert run['backend']=='WebGPU' and run['quality']=='medium' and not run['queries']
            assert run['canvas']==[1152,648] and run['isolated']
            live = group['live']
            assert (len(live)-1)%96==0
            for row in live+group['pairs']:
                assert row[5]==(37168 if row[0] else 38996)
            timed = [u+[v[1]-u[1]] for u,v in zip(live,live[1:])]
            for k in range(0,len(timed),96):
                window=timed[k:k+96]
                ab=[stats([r for r in window if r[0]==v]) for v in [0,1]]
                deltas.append([b-a for a,b in zip(*ab)])
                for v in [0,1]:
                    table.writerow([name,view,k//96+1,'V'+str(2+v),*ab[v]])
            samples += timed
            p=group['pairs']
            for x,y in zip(p[::2],p[1::2]):
                assert x[0]!=y[0]
                a,b=sorted([x,y])
                pairs.append([b[i]-a[i] for i in (2,3,4)])
            print(name,view,'changed pixels',group['image']['changed'])
        print(view,len(pairs),'pairs, median V3-V2 submission, calls, triangles:',rounded(map(median,zip(*pairs))))
        print('live: CPU rig interval p95 mean calls tris batch')
        for v in (0,1):
            group=[r for r in samples if r[0]==v]
            print('V'+str(v+2),len(group),rounded(stats(group)))
        print('median cycle differences',rounded(map(median,zip(*deltas))))
        if len(deltas)==30:
            # Order statistics only. Adjacent cycles may have correlated timings.
            for col in (0,2):
                values=sorted(d[col] for d in deltas)
                print(('CPU' if col==0 else 'interval'), 'cycle wins',sum(v<0 for v in values), 'of 30, middle order statistics',rounded([values[9],values[20]]))

with (root/'cycles.csv').open('w',newline='') as f:
    table=csv.writer(f)
    table.writerow(['session','view','cycle','version','CPU','rig','interval','p95','mean','calls','triangles','static CPU (profile only)'])
    for names in [['profile'],['forward','reverse'],['current']]:
        available={name:json.loads(path.read_text()) for name in names if (path:=root/(name+'.json')).exists()}
        if available:
            summarize(available)
