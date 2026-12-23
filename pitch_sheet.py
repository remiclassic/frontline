from PIL import Image,ImageDraw
from pathlib import Path
d=Path('head-motion')
for code in ['plus','minus','zero']:
 names=['out7','out8','out9','back12','early8','late14','late21','back17']
 img=Image.new('RGB',(8*176,4*198))
 for i,(tag,k) in enumerate([(t,k) for k in ['native','r07'] for t in ['gridPitchViewA','gridPitchPawFinal']]):
  for j,n in enumerate(names):
   pic=Image.open(d/tag/(k+'-'+code+'-'+n+'.jpg'))
   img.paste(pic.resize((176,176)),(j*176,i*198))
   ImageDraw.Draw(img).text((j*176+3,i*198+176),k+' '+('after' if i%2 else 'before')+' '+n)
 img.save(d/('pitch-'+code+'.jpg'),quality=87)

