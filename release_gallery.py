from pathlib import Path
from html import escape
p=Path('head-release')
s=['<!doctype html><meta charset="utf-8"><title>R07 release evidence</title><style>body{background:#182b35;color:#eee3cc;font:16px system-ui;margin:3vw}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(440px,95%),1fr));gap:1rem}img{width:100%}a{color:#afe7ee}figure{margin:0}figcaption{padding:10px 0}</style><h1>R07 · release and gameplay checks</h1><p>Open images for full resolution. Read READOUT.md for build scope. Head-relative views have different live world frames.</p>']
def group(label,names):
 s.append('<h2>'+label+'</h2><section>')
 for f in names:
  if (p/f).exists():s.append(f'<figure><figcaption>{escape(f)}</figcaption><a href="{f}"><img src="{f}" loading="lazy" alt="{f}"></a></figure>')
 s.append('</section>')
for a in (0,90,180):group(str(a)+'° · incoming and revised release',[f'{k}-{a}.png' for k in ['baseline','updated','reviewed']])
group('Captain picker and slot selection',['picker.jpg','invalid.jpg','slots.jpg'])
group('Crafted goggles with round glasses',['motion/made-goggles-20.jpg','corrected/made-goggles-20.jpg','corrected/made-goggles-90.jpg'])
group('Continuous clip checks',[str(i.relative_to(p)).replace(chr(92),'/') for i in (p/'motion').glob('*.jpg') if not i.name.startswith('made-goggles')])
for i in range(2):group(f'Duel client {i} · before and after context replacement',[f'duel-{k}{i}.jpg' for k in ['peer','restarted']])
(p/'index.html').write_text('\n'.join(s),encoding='utf8')
