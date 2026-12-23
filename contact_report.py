import json,math,sys
from pathlib import Path
from PIL import Image,ImageDraw
d=Path('head-contact')/sys.argv[1]
for path in sorted(d.glob('*.json')):
 q=json.loads(path.read_text());L=q['log'];s=path.stem
 print(s,len(L),'failed',q['fail'],'rig changes',sum(not r[22] for r in L),'lost',sum(not r[21] for r in L if s.startswith('r07')))
 continu=[(math.dist(a[11:14],b[11:14]),math.dist(a[18:21],b[18:21]),a[0],b[0],round(b[1]-a[1],4),i) for i,(a,b) in enumerate(zip(L,L[1:])) if a[9] and b[9] and a[22] and b[22]]
 print('peak',sorted(continu,reverse=True)[:3],'joint',max(continu,key=lambda r:r[1]))
 for name in dict.fromkeys(r[0] for r in L):
  t=[r for r in L if r[0]==name]
  print(name,len(t),t[-1][2:11],next((v[2:] for v in q['shots'] if v[0]==name),[]))
 for deg in (86,-37):
  names=[v[0] for v in q['shots'] if v[1]==deg]
  img=Image.new('RGB',(4*216,234*math.ceil(len(names)/4)))
  for j,k in enumerate(names):
   x=j%4*216;y=j//4*234
   img.paste(Image.open(d/f'{s}-{k}-{deg}.jpg').resize((216,216)),(x,y))
   ImageDraw.Draw(img).text((x,y+216),k)
  img.save(d/f'{s}-all-{deg}.jpg',quality=93)
