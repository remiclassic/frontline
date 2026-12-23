"""Run after ARMOR_CHECK=1 foundry-final-report.py and isolated memory runs."""
from pathlib import Path
import csv, json, re
from statistics import median

root=Path('docs/warcamp/foundry/v3/armor')
names={'gpu':'WebGPU','gl':'WebGL2','touch':'Emulated touch'}
def mib(n):
    return round(n/1048576,3)

def read(name):
    return json.loads((root/(name+'.json')).read_text())

def memory():
    rows=[]
    for mode in names:
        for version in ('v2','v3'):
            data=read(mode+'-'+version+'-memory')
            assert data['version']==version
            first,mid,last=data['samples'][::4]
            assert first['frame']==mid['frame']==last['frame']=='assault'
            for idx,s in enumerate(data['samples']):
                row=dict(mode=mode,version=version,step=idx,frame=s['frame'])
                for key in ('staticBytes','rigBytes','bytes','batchBytes','matrixBytes','resident'):
                    row[key]=mib(s[key])
                for key in ('total','texturesSize','attributesSize','indexAttributesSize','programsSize'):
                    row[key]=mib(s['memory'][key])
                row['geometries']=s['memory']['geometries']
                row['textures']=s['memory']['textures']
                for key in ('usedSize','backingStorageSize'):
                    row[key]=mib(s['heap'][key]) if key in s.get('heap',{}) else ''
                rows.append(row)
    with (root/'memory.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]))
        w.writeheader();w.writerows(rows)
    md=['# Memory verification','',
        'All sizes are MiB. Each row comes from a fresh launch with one build and one pair of walkers. The first street measurement follows 120 warmup frames with Assault and Scout. Renderer totals are from Three. The JS figure is used V8 heap after a collection. Backing storage includes typed arrays. These counters overlap and should not be summed.','',
        '|Renderer|Build|Static arrays|Rig arrays|Armor subset|Uploaded buffers¹|Scene renderer|Scene textures|JS heap|Backing storage|',
        '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|']
    for r in rows[::9]:
        md.append('|'+names[r['mode']]+'|'+r['version'].upper()+'|'+''.join(str(r[k])+'|' for k in ('staticBytes','rigBytes','batchBytes','resident','total','texturesSize','usedSize','backingStorageSize')))
    md+=['','¹ Uploaded buffers are Foundry geometry and instance buffers with a backend allocation, deduplicated by buffer object. Matrix textures, programs and uniform buffers are outside this column. The static and rig columns count unique backing arrays referenced by the Foundry mesh and gantry scene graph, including transform carriers. They exclude unrelated scenery and separately batched signs. The armor column is part of the rig total. These measurements do not cover all process RAM, driver overhead or hardware VRAM.','',
         '## Repeated refits','',
         'Each cycle switches Assault → Siege → Support → Scout → Assault. The renderer has 20 frames per refit. The same frame and loadout are compared at steps 0, 4 and 8. Geometry totals in the first column include all scene-referenced Foundry vertex and index arrays.','',
         '|Mode|Build|Foundry arrays|Scene renderer|Scene geometries|JS heap|',
         '|---|---|---:|---:|---:|---:|']
    for i in range(0,len(rows),9):
        r=rows[i]
        key=r['mode']+'-'+r['version']+'-memory.json'
        md.append('|['+names[r['mode']]+']('+key+')|'+r['version'].upper()+'|'+''.join(' → '.join(str(rows[i+j][k]) for j in (0,4,8))+'|' for k in ('bytes','total','geometries','usedSize')))
    md+=['','[All 54 observations](memory.csv). The first cycle can allocate additional materials and programs. Other actors, transient effects and cache lifetimes can change scene totals. Two cycles do not establish long-session leak freedom.']
    (root/'memory.md').write_text('\n'.join(md),encoding='utf8')
    return rows

def pacing():
    with (root/'summary.csv').open() as f:
        results={(r['mode'],r['view'],r['build']):r for r in csv.DictReader(f)}
    output={}
    for mode in names:
        output[mode]=[]
        for view in ('front','street'):
            for version in ['V2','V3']:
                short=results[mode+'-short',view,version]
                timed=results[mode,view,version]
                output[mode].append([view.title(),version,*[round(float(short[k]),3) for k in ('frame ms','p95 ms','CPU ms')],round(float(timed['GPU ms']),3),float(short['calls'])])
        print(mode,read(mode)['rigDifference'])
    return output

if __name__=='__main__':
    timing=pacing()
    rows=memory()
    text=(root/'index.html').read_text(encoding='utf-8-sig')
    payload={mode:{'timing':timing[mode],'memory':[[r['version'].upper(),round(r['bytes'],2),round(r['total'],2),round(r['usedSize'],2)] for r in rows[::9] if r['mode']==mode]} for mode in names}
    text=re.sub(r'const results=.*',lambda _:'const results='+json.dumps(payload),text)
    (root/'index.html').write_text(text,encoding='utf8')
