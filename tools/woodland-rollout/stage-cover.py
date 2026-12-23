from graph import *
out=Path('tmp/forest-live/submit')
(out/'assets').mkdir(parents=True,exist_ok=True)
changes={k for k in seen if k.startswith(('WildView-','AvenueGround-','field-runtime-field','west-wood-'))}
assert len(changes)==4
source=Path('tools/woodland-rollout/submission.mjs').read_text()
fn=source[source.index('function candidate'):source.index('function save')]
code="""import {stripTypeScriptTypes} from 'node:module';import {readFileSync,writeFileSync} from 'node:fs';const revision='c4eba2bd';"""+fn+"""
const p=process.argv[2];writeFileSync(p,candidate(p,readFileSync(p)))"""
(out/'apply.mjs').write_text(code)
for f in changes:
 p=out/'assets'/f
 p.write_bytes(d[f].encode())
 sp.run(['node',str(out/'apply.mjs'),str(p)],check=True)
 assert p.read_bytes()!=d[f].encode()
 d[f]=p.read_bytes().decode()
src=Path('tools/woodland-rollout/stage.py').read_text()
exec(src[src.index('while True:'):].replace("'-bf'","'-cs'"))
