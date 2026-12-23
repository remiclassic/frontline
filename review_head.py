from pathlib import Path
from html import escape
p=Path('head-qa')
out=['<!doctype html><meta charset="utf-8"><title>R07 follow-up</title><style>body{background:#112431;color:#f6efdf;font:16px system-ui;margin:4vw}img{width:100%;max-width:1152px}a{color:#7ccfea}figure{margin:2rem 0}</style><h1>R07 · follow-up evidence</h1><p>Use the linked frames for full size. Each transition sheet shows samples 1 and 5 of six zero-based steps per clip. See MATRIX.md for limits.</p>']
def show(name):
 if (p/name).exists():out.append(f'<figure><figcaption>{escape(name)}</figcaption><a href="{name}"><img loading="lazy" src="{name}" alt="{name}"></a></figure>')
for name in ['boonie','made-hood','made-goggles','graveking','dawnwoken','standard']:
 out.append(f'<h2>{name}</h2>')
 for angle in [0,90]:
  file=f'{name}-{angle}.jpg'
  show(file);show('adjusted/'+file)
out.append('<h2>Restored appearance</h2>');show('adjusted/restored.jpg')
for name in ['duel','wild']:
 out.append(f'<h2>{name} · reconnect</h2>')
 for i in range(2):
  for key in ['peer','rejoined']:show(f'{name}-{key}{i}.jpg')
out.append('<h2>Recorded take</h2>');show('recorded.jpg')
(p/'index.html').write_text('\n'.join(out),encoding='utf8')
