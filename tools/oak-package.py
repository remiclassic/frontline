"""Portable review. Preserve the gallery's relative texture and migration links."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
dest = root / 'tmp/Ironwood-Oak-V2.zip'
dest.parent.mkdir(exist_ok=True)
gallery = root / 'docs/oak-v2'
with ZipFile(dest, 'w', ZIP_DEFLATED) as z:
    for p in gallery.iterdir():
        if p.is_file() and p.name not in ['index.html', 'results.md', 'check.png']:
            z.write(p, p.name)
    z.writestr('index.html', (gallery / 'index.html').read_text(encoding='utf-8-sig').replace('../../src/world/', 'textures/'))
    z.writestr('results.md', (gallery / 'results.md').read_text(encoding='utf-8').replace('../ironwild-botanical/', 'inventory/'))
    for p in (root / 'src/world').glob('oak-*.webp'):
        z.write(p, 'textures/' + p.name)
    for name in ['migration.md', 'inventory.md', 'inventory.json']:
        z.write(root / 'docs/ironwild-botanical' / name, 'inventory/' + name)
with ZipFile(dest) as z:
    assert z.testzip() is None
    print(dest, len(z.namelist()), 'files')

