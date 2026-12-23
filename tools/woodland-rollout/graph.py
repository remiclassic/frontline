import subprocess as sp,re
def read(f):return sp.check_output(['git','show','origin/gh-pages:'+f]).decode()
html=read('play.html')
def files(s):return set(re.findall(r'(?:assets/|\./)([\w.-]+\.js)',s))
play=re.search('assets/(play-[^"]+js)',html)[1]
d={play:read('assets/'+play)}
for k in ['Game-','WildView-','woodland-','three-']:
 for f in sorted(set.union(*(files(s) for s in d.values()))):
  if f.startswith(k) and f not in d:d[f]=read('assets/'+f)
from pathlib import Path
import hashlib,json
out=Path('tmp/forest-live/biomes')
(out/'assets').mkdir(parents=True,exist_ok=True)
allfiles=set(sp.check_output(['git','ls-tree','-r','--name-only','origin/gh-pages','assets/']).decode().splitlines())
pending=[play];seen=set()
cat=sp.Popen(['git','cat-file','--batch'],stdin=sp.PIPE,stdout=sp.PIPE)
while pending:
 f=pending.pop()
 if f in seen:continue
 seen.add(f)
 if f not in d:
  cat.stdin.write(('origin/gh-pages:assets/'+f+'\n').encode());cat.stdin.flush()
  d[f]=cat.stdout.read(int(cat.stdout.readline().split()[-1])).decode();cat.stdout.read(1)
 pending.extend(x for x in files(d[f]) if x not in seen and 'assets/'+x in allfiles)
cat.stdin.close();cat.wait()

