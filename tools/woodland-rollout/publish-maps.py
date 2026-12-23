from pathlib import Path
s=Path('tools/woodland-rollout/publish.py').read_text()
s=s[:s.index('report=')]+"""assert base.startswith('d93f1b53')
checks=[v for f in Path('output/forest-submit').glob('*.jsonl') for v in json.loads(f.read_text().splitlines()[-1])['visual']]
assert len(checks)==66 and all(v['identical'] for v in checks)
for path in files[1:]:sp.run(['node','--check',str(stage/path)],check=True)
"""+s[s.index("git('read-tree'"):]
exec(s.replace('Extend optimized forest dressing across Warcamp and forested biomes','Enable optimized ground cover on maps with forest dressing').replace('biomes','forestmaps').replace('biome.index','maps.index').replace('biome-deployed','maps-deployed').replace('bf26713905dd','fm6f6c14b9a4'))
