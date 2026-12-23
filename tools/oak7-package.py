"""Offline review with all selector plates, atlases and raw trials."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
gallery = root / 'docs/oak-v7'
target = root / 'tmp/Ironwood-Oak-V7.zip'
target.parent.mkdir(exist_ok=True)
with ZipFile(target, 'w', ZIP_DEFLATED) as z:
    for p in gallery.iterdir():
        if p.is_file() and p.name not in ['index.html','check.png','probe.json']:
            z.write(p, p.name)
    html = (gallery / 'index.html').read_text(encoding='utf-8-sig')
    z.writestr('index.html', html.replace('../oak-v2/', 'reference/'))
    z.write(root / 'docs/oak-v2/reference.png', 'reference/reference.png')
    z.write(root / 'tools/oak6-ground.js', 'kit/oak6-ground.js')
    for p in (root / 'src/world').glob('oak5-????.webp'):
        z.write(p, 'textures/' + p.name)
    for p in (root / 'src/world').glob('oak7-*.webp'):
        z.write(p, 'textures/' + p.name)
with ZipFile(target) as z:
    assert z.testzip() is None
    print(target, len(z.namelist()), 'files')



