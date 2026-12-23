from pathlib import Path
s=Path('tools/woodland-rollout/publish.py').read_text()
s=s[:s.index('report=')]+"""assert base.startswith('c4eba2bd')
assert all(r['identical'] for r in json.loads(Path('output/east-sync/barracks.jsonl').read_text().splitlines()[-1])['visual'])
for path in files[1:]:sp.run(['node','--check',str(stage/path)],check=True)
"""+s[s.index("git('read-tree'"):]
exec(s.replace('biomes','submit').replace('biome.index','cover.index').replace('biome-deployed','cover-deployed').replace('==8','==24').replace('bf26713905dd','csf2385ddb42').replace('Extend optimized forest dressing across Warcamp and forested submit','Reduce Warcamp ground-cover draw submission and instance uploads'))
