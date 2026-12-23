import shutil,pathlib as p
root=p.Path('../Shooter Game')
for name in ['public','tests','tools']:
 shutil.copytree(root/name,name,dirs_exist_ok=True,ignore=shutil.ignore_patterns('node_modules'))
for pattern in ['*.html','*.json','*.config.ts']:
 for file in root.glob(pattern):shutil.copy(file,'.')
shutil.copy('../FrontlineR07/public/Rivet07.glb','public')
