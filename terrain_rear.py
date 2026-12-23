from pathlib import Path
from PIL import Image,ImageDraw
import sys
d=Path('head-motion')/sys.argv[1]
for k in sys.argv[2:]:
 im=Image.new('RGB',(944,1120))
 for j,n in enumerate(('out9','back10','back12','late9','late19')):
  p=k+'-flat0-'+n
  a=Image.open(d/(p+'.jpg')).crop((0,336,336,672))
  layers=[a]+[Image.open(next(d.glob(p+'-2-'+name+'.jpg')))for name in ['cape','paw1','held' if n=='back12' else 'Stowed*']]
  for i,v in enumerate(layers):
   im.paste(v.crop((50,45,286,247)),(i*236,j*224+20))
   ImageDraw.Draw(im).text((4+i*236,j*224+3),n+' '+['complete','no train','no right paw','no SMR'][i])
 im.save(d/(k+'-rear.jpg'),quality=91)
