from graph import *
out=Path('tmp/forest-live/forestmaps')
(out/'assets').mkdir(parents=True,exist_ok=True)
wood,=[k for k in seen if k.startswith('west-wood-')]
print(wood,play)
key='if (nt(e.veg, e.group, d, l,'
assert d[wood].count(key)==1 and 'e.veg.campSubmission=s;' in d[wood]
assert 'this.campSubmission' in d[next(k for k in seen if k.startswith('field-runtime-field'))]
d[wood]=d[wood].replace(key,'if(d.batches.size)e.veg.campSubmission=true;'+key)
changes={wood}
src=Path('tools/woodland-rollout/stage.py').read_text()
exec(src[src.index('while True:'):].replace("'-bf'","'-fm'"))
