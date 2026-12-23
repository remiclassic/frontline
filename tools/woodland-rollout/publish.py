from pathlib import Path
import subprocess as sp, os, json
stage=Path('tmp/forest-live/biomes')
base=(stage/'base').read_text().strip()
files=json.loads((stage/'files.json').read_text())
os.environ['GIT_INDEX_FILE']=str((stage.parent/'biome.index').resolve())
def git(*args):
 return sp.check_output(['git','-c','gc.auto=0',*args]).decode().strip()
assert git('ls-remote','origin','refs/heads/gh-pages').split()[0]==base
assert git('show',base+':CNAME')=='frontlineascendant.com'
assert len(files)==8 and all(f=='play.html' or f.startswith('assets/') and f.endswith('-bf26713905dd.js') for f in files)
report=Path('output/woodland-rollout')
assert len(json.loads((report/'routes.json').read_text()))==60
for scene in ['warcamp-gpu','valley-gl','jungle-touch','frost-gl','oakheart-gpu','hollowlands-gpu','dreadmarsh-gl']:
 paths=[report/(scene+'-'+v+'.json') for v in ['old','new']]
 assert all(p.stat().st_mtime>=(stage/'base').stat().st_mtime for p in paths)
 old,new=[json.loads(p.read_text()) for p in paths]
 assert old['target']==new['target'] and new['visible'] and len(old['frames'])==len(new['frames'])==96
git('read-tree',base)
for f in files:
 sha=git('hash-object','-w','--no-filters',str(stage/f))
 git('update-index','--add','--cacheinfo','100644,'+sha+','+f)
diff=git('diff','--cached','--name-status','--no-renames',base).splitlines()
assert set(diff)=={'M\tplay.html',*('A\t'+f for f in files if f!='play.html')}
sha=git('commit-tree',git('write-tree'),'-p',base,'-m','Extend optimized forest dressing across Warcamp and forested biomes')
print(sha,flush=True)
(stage.parent/'biome-deployed').write_text(sha)
sp.run(['git','-c','gc.auto=0','push','origin',sha+':refs/heads/gh-pages'],check=True)
