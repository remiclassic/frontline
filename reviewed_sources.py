from pathlib import Path
import json,gzip,hashlib
base=Path('head-release')
def read(p):return json.load(gzip.open(p))
prod=read('src/render/fieldRelease.gz')
dev=read('src/render/fieldPost.gz')
baseline=read(base/'baseline-source.gz')
updated=read(base/'reviewed-source.gz')
assert len(prod)==6
assert all(any(row[1]==pair for row in baseline) for pair in prod)
assert all(any(row[1]==pair for row in updated[:6]) for pair in prod)
assert all(not any(row[1]==pair for row in updated[6:]) for pair in prod)
assert all(not any(pair==r[1] for r in baseline[2:]) for pair in dev)
print('PASS two fullscreen and four foreground sources match the baseline release and link only once in the updated capture')
print('Additional links after interaction',len([r for r in updated if r[3]]))
pack=next(Path('dist-reviewed-qa/assets').glob('fieldRelease-*.gz'))
assert pack.read_bytes()==Path('src/render/fieldRelease.gz').read_bytes()
print('PASS packaged field release',pack,hashlib.sha256(pack.read_bytes()).hexdigest())

