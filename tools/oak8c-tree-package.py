from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
folder=root/'docs/oak-v8-c'
out=root/'tmp/Ironwood-Oak-V8-Stage-C.zip'
with ZipFile(out,'w',ZIP_DEFLATED) as z:
    for p in folder.iterdir():
        if p.is_file() and p.name not in ['index.html','initial.webp','check.png']:
            z.write(p,p.name)
    z.writestr('index.html',(folder/'index.html').read_text(encoding='utf-8-sig').replace('../oak-v2/', 'reference/'))
    z.write(root/'docs/oak-v2/reference.png','reference/reference.png')
    z.write(root/'node_modules/three/LICENSE','three-license.txt')
    z.writestr('README.txt','Extract the folder and open index.html. The GLB contains the standalone hero tree. Ground dressing appears only in the presentation plates.')
with ZipFile(out) as z:
    assert z.testzip() is None
    print(out,len(z.namelist()))
