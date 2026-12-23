from pathlib import Path
from filecmp import cmp
for folder in ['src','tests']:
 for p in Path(folder).rglob('*'):
  if p.is_file():
   orig=Path('../Shooter Game')/p
   if not orig.exists() or not cmp(p,orig,shallow=False):print(p)
