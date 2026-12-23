"""Check the matched daylight portraits without modifying the images."""
from pathlib import Path
from PIL import Image
import json

folder = Path('docs/crownpine-v4')

def sample(path):
    with Image.open(folder / path) as image:
        assert image.size == (600, 900)
        # Above the bed. Exclude sky, bark and antialiased neutral edges.
        colors = image.convert('RGB').crop((0, 0, 600, 680)).get_flattened_data()
        leaves = [(r, g, b) for r, g, b in colors if g > r and g > b + 8]
    sat = sorted((g - min(r, b)) / g for r, g, b in leaves)
    light = sorted(.2126*r + .7152*g + .0722*b for r, g, b in leaves)
    def percentiles(values):
        return [round(values[int(q*len(values))], 3) for q in (.1, .5, .9)]
    return dict(pixels=len(leaves), saturation=percentiles(sat), luma=percentiles(light))

data = {name: sample(name) for name in ('v3.png', 'previous/hero.png', 'hero.png')}
(folder / 'color.json').write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')
print(data)
