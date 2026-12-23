from pathlib import Path
import re
out=['<!doctype html><meta charset=utf-8><title>R07 inspection</title><style>body{background:#15232d;color:#faecd4;font:16px system-ui;margin:4vw}img{max-width:100%}figure{margin:2rem 0}figcaption{margin:.7rem 0}a{color:#88dcff}</style><h1>R07 inspection · Candidate 41c29</h1><p>Captured test states. Open a frame for full size. Review coverage and exceptions in MATRIX.md.</p>']
for name,pattern in [('Gull Quay · offline test take','recorded.jpg'),('Two clients · equipped','remote?.jpg'),('After respawn','after?.jpg'),('Gameplay · spawn checked','alive-*.jpg'),('R07 texture comparison · new and old','compare-*.png'),('Headgear · three angles','fit-hats*.jpg'),('Combined custom looks','fit-faces*.jpg'),('Visemes and lids','fit-mouth*.jpg'),('Pose library · one sample per clip','fit-motion*.jpg')]:
 out.append(f'<h2>{name}</h2>')
 for f in sorted(Path('.').glob(pattern),key=lambda f:re.sub(r'\d+',lambda m:m[0].zfill(5),f.name)):
  out.append(f'<figure><figcaption>{f}</figcaption><a href="{f}"><img loading="lazy" alt="{f}" src="{f}"></a></figure>')
Path('evidence.html').write_text('\n'.join(out),encoding='utf8')
