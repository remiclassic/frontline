from pathlib import Path
from statistics import mean,median
import json,sys
sys.stdout.reconfigure(encoding='utf8')
root=Path('output/forest-public')
maps={}
for path in sorted(root.glob('*.jsonl')):
 rows=[json.loads(l) for l in path.read_text().splitlines() if l.endswith('}')]
 if not rows or 'visual' not in rows[-1]:continue
 a,b=rows[:2]
 assert {r['base'][:8] for r in [a,b]}=={'d93f1b53',('c38fa57a' if path.stem=='oakheart-repeat' else '5ad94fe3')} and a['target']==b['target']
 assert a['meta']['counts']==b['meta']['counts'] and all(r['meta']['backend']=='WebGPU' for r in [a,b])
 assert all(len(r['samples'])==32 for r in rows if 'samples' in r)
 maps[path.stem]=rows
primary=[maps.get(name+'-repeat',rs) for name,rs in maps.items() if not name.endswith('-repeat')]
def groups(rs,mode):
 result=[[r for r in rs if r.get('mode')==mode and r['key']==k] for k in 'LP']
 assert all(len(g)==(2 if mode=='auditGame' else 6) for g in result)
 return result
def frame(r,j):return mean(s[j] for s in r['samples'])
def pair(g,fn,n=2):return ' → '.join(f'{mean(fn(r) for r in a):,.{n}f}' for a in g)
def total(mode,fn):return [sum(mean(fn(r) for r in groups(rs,mode)[j]) for rs in primary) for j in range(2)]
report=['# Forest map WebGPU comparison','','Each baseline is the full published previous build d93f1b53 loaded locally from Git. The new version loads directly from frontlineascendant.com at 5ad94fe3 for the initial run. The summary uses the Oakheart repeat on c38fa57a, which retained the same forest module. See [first run](first.md) for the original totals. Chrome used NVIDIA WebGPU at 1280 × 800 High, fixed resolution, a seeded full scene, and the same 32 camera positions. HUD and gameplay simulation are excluded. Each page warms for 64 frames. Order alternates across six timed passes per mode. Two additional passes count writes sourced from vegetation matrices and colors.','','## Summary','','Load and clocks can change during passes.','']
for name,mode,fn in [('Draw calls','game',lambda r:frame(r,6)),('Queue writes','auditGame',lambda r:r['writes']),('Upload bytes','auditGame',lambda r:r['bytes'])]:
 a,b=total(mode,fn)
 report.append(f'- {name} reduced by {(1-b/a)*100:.2f}% across {len(primary)} routes.')
for mode in ['game','flow']:
 a,b=total(mode,lambda r:frame(r,0))
 report.append(f'- {mode} mean across routes {a/len(primary):.2f} → {b/len(primary):.2f} ms.')
print(*report[-5:],sep=' / ')
def table(cols):report.extend(['','| '+cols+' |','|'+'---|'*(cols.count('|')+1)])
def row(cols):report.append('| '+' | '.join(map(str,cols))+' |')
for mode in ['game','flow']:
 report+=['','## '+('Game with completion wait every frame' if mode=='game' else 'Flow with completion wait every fourth frame'),'','Times in milliseconds per frame, previous → public. GPU render passes overlap CPU work. Wins count faster public build passes out of six.']
 table('Map | Mean | Median pass | Submission | Queue wait | GPU passes | Wins')
 for name,rs in maps.items():
  g=groups(rs,mode)
  row([name,pair(g,lambda r:frame(r,0)),' → '.join(f'{median(frame(r,0) for r in a):.2f}' for a in g),pair(g,lambda r:frame(r,3)),pair(g,lambda r:frame(r,4)),pair(g,lambda r:mean(map(sum,r['gpu']))),sum(frame(b,0)<frame(a,0) for a,b in zip(*g))])
report+=['','## Work and visual checks','','Calls and triangles per frame, writes and bytes per approach. Six frozen views including wide turns compare the public build with full uploads and extra culling disabled. Map links open the near view.']
table('Map | Calls | Triangles | Writes | Bytes | RGB matches')
for name,rs in maps.items():
 g=groups(rs,'game')
 h=groups(rs,'auditGame')
 v=rs[-1]['visual']
 row(['['+name+']('+name+'.png)',pair(g,lambda r:frame(r,6)),pair(g,lambda r:frame(r,5),0),pair(h,lambda r:r['writes'],0),pair(h,lambda r:r['bytes'],0),str(sum(r['identical'] for r in v))+'/6'])
 print(name,[(r['j'],r['diff']['pixels'],r['toggle']['pixels'],r['uploadDiff']['pixels']) for r in v if not r['identical'] or r['toggle']['pixels'] or r['uploadDiff']['pixels']])
(root/'report.md').write_text('\n'.join(report),encoding='utf8')
