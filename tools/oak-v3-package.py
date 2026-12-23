"""Bundle the local V3 study, including reference plates from V2."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
gallery = root / 'docs/oak-v3'
dest = root / 'tmp/Ironwood-Oak-V3.zip'
dest.parent.mkdir(exist_ok=True)
with ZipFile(dest, 'w', ZIP_DEFLATED) as z:
    for p in gallery.iterdir():
        if p.is_file() and p.name not in ['index.html','check.png']:
            z.write(p, p.name)
    html = (gallery / 'index.html').read_text(encoding='utf-8-sig')
    z.writestr('index.html', html.replace('../../src/world/', 'textures/').replace('../oak-v2/', 'reference/'))
    for p in (root / 'src/world').glob('ironwood-*.webp'):
        z.write(p, 'textures/' + p.name)
    for name in ['reference.png','old.webp','v1.webp','front.webp','stem.webp','roots.webp','branch.webp']:
        z.write(root / 'docs/oak-v2' / name, 'reference/' + name)
with ZipFile(dest) as z:
    assert z.testzip() is None
    print(dest, len(z.namelist()), 'files')
