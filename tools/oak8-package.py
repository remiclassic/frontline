from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
folder = root / 'docs/oak-v8'
out = root / 'tmp/Ironwood-Oak-V8-Stage-A.zip'
out.parent.mkdir(exist_ok=True)
with ZipFile(out, 'w', ZIP_DEFLATED) as z:
    for p in folder.iterdir():
        if p.is_file() and p.name not in ['index.html','check.png']:
            z.write(p,p.name)
    z.writestr('index.html',(folder/'index.html').read_text(encoding='utf-8-sig').replace('../oak-v2/', 'reference/'))
    z.write(root/'docs/oak-v2/reference.png','reference/reference.png')
    for p in (root/'src/world').glob('oak8-*'):
        z.write(p,'runtime/'+p.name)
    z.write(root/'src/world/OakMasterModules.ts','runtime/OakMasterModules.ts')
    for p in (root/'tools').glob('oak8-*.mjs'):
        z.write(p,'authoring/'+p.name)
    for name in ['oak8-paint.js','oak8-viewer.js','ironwood-atlas.mjs']:
        z.write(root/'tools'/name,'authoring/'+name)
    z.write(root/'node_modules/three/LICENSE','three-license.txt')
with ZipFile(out) as z:
    assert z.testzip() is None
    print(out,len(z.namelist()),'files')

