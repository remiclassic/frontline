"""Convert Hovl Studio Magic Effects FREE sprites and inventory for Frontline."""
import json
from pathlib import Path
import sys
import tarfile
from PIL import Image, ImageChops

SPRITES = {
    'Flash': 'flash', 'FlashFree1': 'burst', 'GlowFree1': 'glow',
    'SmokeFree1': 'smoke', 'Smoke26': 'cloud', 'MagicCircle': 'rune',
    'MagicCircle2': 'sigil', 'TechCircle': 'tech', 'Circle2': 'ring',
    'Slash': 'slash', 'Electro': 'bolt', 'CrystalFree1': 'crystal',
    'Star': 'star', 'Heart': 'heart', 'Snowflake': 'snow', 'Stone': 'stone',
    'Crack': 'crack', 'Point1': 'spark', 'Trail67': 'trail',
}

def main(archive):
    out = Path('public/magic-fx')
    out.mkdir(parents=True, exist_ok=True)
    effects = []
    with tarfile.open(archive) as pack:
        for entry in pack.getmembers():
            if not entry.name.endswith('/pathname'):
                continue
            path, *_ = pack.extractfile(entry).read().decode().splitlines()
            asset = Path(path)
            if '/Prefabs/' in path and asset.suffix == '.prefab':
                effects.append({'name': asset.stem, 'family': asset.parent.name})
            if '/Textures/' not in path or asset.stem not in SPRITES:
                continue
            with pack.extractfile(entry.name.rsplit('/', 1)[0]+'/asset') as stream:
                sprite = Image.open(stream).convert('RGBA')
                sprite.thumbnail((256, 256), Image.Resampling.LANCZOS)
                r,g,b,a = sprite.split()
                luminance = ImageChops.lighter(ImageChops.lighter(r,g),b)
                if a.getextrema() == (255, 255):
                    a = luminance
                # Some additive Unity textures carry a nonzero matte across the
                # entire tile. Remove it before using the mask as sprite alpha.
                floor, peak = a.getextrema()
                if 0 < floor < peak:
                    a = a.point(lambda value: round(255 * (value - floor) / (255 - floor)))
                # A clipped particle must fade before the edge of its quad.
                width, height = a.size
                fade_width = max(2, round(min(width, height) * .035))
                border = Image.new('L', a.size)
                border.putdata([
                    round(255 * min(1, min(x, y, width-1-x, height-1-y) / fade_width))
                    for y in range(height) for x in range(width)
                ])
                a = ImageChops.multiply(a, border)
                white = Image.new('RGBA', sprite.size, 'white')
                white.putalpha(a)
                white.save(out / (SPRITES[asset.stem]+'.webp'), lossless=True)
    effects.sort(key=lambda e: (e['family'],e['name']))
    Path('src/render/MagicPackCatalog.json').write_text(json.dumps(effects, indent=2)+'\n', encoding='utf8')

if __name__ == '__main__':
    main(sys.argv[1])
