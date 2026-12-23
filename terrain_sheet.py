from PIL import Image,ImageDraw
from pathlib import Path
d=Path('head-motion')
out=Image.new('RGB',(4*300,4*268))
draw=ImageDraw.Draw(out)
for y,(group,name,i) in enumerate([('Flat','flat0-back12',2),('Flat','flat0-floor-back3',3),('Hills','rough-floor-back3',3),('Hills','slope-back12',1)]):
 for x,(k,t) in enumerate([('native','A'),('native','B'),('r07','A'),('r07','B')]):
  im=Image.open(d/('grid'+group+t)/(k+'-'+name+'.jpg'))
  a,b=i%2*336,i//2*336
  out.paste(im.crop((a+18,b+44,a+318,b+288)),(300*x,268*y+24))
  draw.text((300*x+4,268*y+5),k+' '+('incoming' if t=='A' else 'revised')+'  '+name)
out.save(d/'terrain-comparison.jpg',quality=92)
for group,codes in [('Flat',['flatP','flat0','flatM']),('Hills',['slope','rough'])]:
 for code in codes:
  sheet=Image.new('RGB',(4*256,5*272))
  draw=ImageDraw.Draw(sheet)
  for y,pose in enumerate(['out9','back10','back12','late9','late19']):
   for x,(k,t) in enumerate([('native','A'),('native','B'),('r07','A'),('r07','B')]):
    name=code+'-'+pose
    im=Image.open(d/('grid'+group+t)/(k+'-'+name+'.jpg'))
    sheet.paste(im.resize((256,256)),(256*x,272*y+16))
    draw.text((256*x+3,272*y+1),k+' '+t+' '+name)
  sheet.save(d/('terrain-'+code+'.jpg'),quality=87)
