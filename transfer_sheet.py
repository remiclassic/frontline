from PIL import Image
from pathlib import Path
d=Path('head-motion')
def page(tag,ks,names,size,out):
 im=Image.new('RGB',(size*len(names),size*len(ks)))
 for i,k in enumerate(ks):
  for j,n in enumerate(names):
   im.paste(Image.open(d/tag/(k+'-'+n+'.jpg')).resize((size,size)),(j*size,i*size))
 im.save(d/(out+'.jpg'),quality=88)
for tag in ['gridClothA','gridClothLast1']:
 page(tag,['native','r07'],'inspect reverse11 reverse28 redirect12 redirect14 ammo'.split(),224,tag+'-review')
for k in ['native','r07']:
 for a,n in [('reverse',28),('redirect',36),('rise',43),('stow',33)]:
  im=Image.new('RGB',(8*128,128*((n+7)//8)))
  for i in range(n):
   im.paste(Image.open(d/'gridClothLast1'/(k+'-'+a+str(i+1)+'.jpg')).resize((128,128)),(128*(i%8),128*(i//8)))
  im.save(d/'gridClothLast1'/(k+'-'+a+'.jpg'),quality=88)
