import gzip,json
from pathlib import Path
d=Path('head-release')
a=json.load(gzip.open(d/'before-source.gz'))
assert all(len(a[i][1])==2 and a[i][3]==(i>=77) for i in [27,28,77,78,79,80])
def patch(name,old,new):
 p=Path('src/'+name+'.ts')
 s=p.read_bytes().decode()
 assert s.count(old)==1
 backup=d/(p.name+'.original')
 if not backup.exists():backup.write_bytes(p.read_bytes())
 p.write_bytes(s.replace(old,new).encode())
p=Path('src/render/fieldRelease.gz')
assert not p.exists()
p.write_bytes(gzip.compress(json.dumps([a[i][1] for i in [27,28,77,78,79,80]],separators=(',',':')).encode(),mtime=0))
patch('render/CampPrograms',"""    // The field pack contains just the two fullscreen passes, not the camp scene.
    const url = fieldPost ? new URL('./fieldPost.gz',import.meta.url).href :""","""    // Three generates different function identifiers in optimized bundles.
    // The release pack includes the initial first-person foreground variants.
    const url = fieldPost ? (import.meta.env.PROD
      ? new URL('./fieldRelease.gz',import.meta.url).href
      : new URL('./fieldPost.gz',import.meta.url).href) :""")
patch('Game','    releasePrograms?.();',"""    // A third-person start does not draw the weapon layer until first aim.
    // Keep only exact matches available for a bounded window after boot.
    if (import.meta.env.PROD && fieldPost && releasePrograms) window.setTimeout(releasePrograms, 45000);
    else releasePrograms?.();""")
patch('Game','Link the two Low Valley post-process programs','Link the Low Valley field programs')
