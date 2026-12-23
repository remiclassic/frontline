from pathlib import Path
import json,html,sys
d=Path('head-contact')
out=['<meta charset=utf-8><title>Engineer contact review</title><style>body{font:16px system-ui;background:#151922;color:#eee;margin:2em}section{display:flex;flex-wrap:wrap}figure{margin:5px}img{width:260px;display:block}a{color:#acd}</style><h1>Engineer · local gameplay samples</h1><p>Click a frame for its full crop. See <a href="README.md">scope and exclusions</a>.</p>']
def row(title,paths):
 out.append('<h2>'+html.escape(title)+'</h2><section>')
 for path in paths:
  if (d/path).is_file():out.append(f'<figure><a href="{path}"><img loading="lazy" src="{path}"></a>{path}</figure>')
 out.append('</section>')
for name in ['kneel-86','p3-86']:
 row('Before · lower only · revised', [f'{folder}/r07gear-{name}.jpg' for folder in ('sweepBefore','sweepFit','sweepSide','sweepFixed')])
for k in ['nativegear','r07gear']:
 for a in ['kneel--37','p3-146','p3-86']:
  row(k+' / steep aim and crouch / first offset, diagonal trial, revised',[f'{stage}/{k}-{a}.jpg' for stage in ['sweepChecked','sweepAngle','sweepFixed']])
for folder in sys.argv[1:]:
 for file in sorted((d/folder).glob('*.json')):
  q=json.loads(file.read_text())
  if folder.startswith('ai'):
   row(file.stem+' · allied casualty',[folder+'/'+file.stem+'-'+r[0]+'.jpg' for r in q['shots']])
  else:
   for deg in (86,-37,146):
    row(folder+' · '+file.stem+' · '+str(deg)+'°',[folder+'/'+file.stem+'-'+r[0]+'-'+str(deg)+'.jpg' for r in q['shots'] if r[1]==deg])
(d/'index.html').write_text('\n'.join(out),encoding='utf8')
