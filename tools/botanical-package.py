"""Bundle the review and its external material sheets for offline viewing."""
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
review = root / "docs/ironwild-botanical"
target = root / "tmp/Ironwild-Botanical-Review.zip"
target.parent.mkdir(exist_ok=True)
html = (review / "index.html").read_text(encoding="utf-8-sig")
with ZipFile(target, "w", ZIP_DEFLATED) as out:
    for path in review.rglob("*"):
        if path.is_file() and path.name != "index.html":
            out.write(path, path.relative_to(review))
    for name in ('botanical-1024.webp','botanical-512.webp','crown-sprays-v4.webp','crownpine.png'):
        out.write(root / "src/world" / name, "textures/" + name)
    html = html.replace("../../src/world/", "textures/")
    out.writestr("index.html", html)
with ZipFile(target) as archive:
    assert archive.testzip() is None
    for path in re.findall(r'(?:src|href)="([^"#]+)"', html):
        if not path.startswith("'+") and not path.startswith(("https:", "data:")):
            assert path in archive.namelist(), path
    print(target, len(archive.namelist()), "files")

