from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path('docs/warcamp/foundry')
font=ImageFont.truetype('C:/Windows/Fonts/georgiab.ttf',23)
def sheet(name,items,w=768,cols=2):
 h=w*9//16
 canvas=Image.new('RGB',((w+12)*cols+12,(h+54)*((len(items)+cols-1)//cols)+12),'#161b28')
 d=ImageDraw.Draw(canvas)
 for i,(key,label) in enumerate(items):
  x=12+(i%cols)*(w+12)
  y=12+(i//cols)*(h+54)
  im=Image.open(root/(key+'.jpg')).resize((w,h),Image.Resampling.LANCZOS)
  canvas.paste(im,(x,y))
  d.text((x+9,y+h+8),label,font=font,fill='#f1d49a')
 canvas.save(root/(name+'.jpg'),quality=94)
sheet('comparison',[(v+'-'+k,label+'  /  '+title) for k,title in [('front','Day'),('silhouette','Silhouette'),('clay','Clay')] for v,label in [('beforeFinal','Original'),('final','Rebuild')]])
sheet('mechanisms',[('final-'+k,t) for k,t in [('deck','Slew bearing'),('drive','Reduction gears'),('dial','Treadle desk'),('vent','Furnace grille'),('piston','Piston and linkage'),('rail','Bell bracket')]],640)
sheet('detail',[('final-'+k,t) for k,t in [('table','Assembly'),('track','Stride trials'),('desk','Operator station'),('gear','Bearing wall'),('hoist','Hoists'),('wall','Rear drive'),('angle','Approach'),('overview','Plan')]],640)
sheet('light',[('final-'+k,t) for k,t in [('front','Day'),('sunset','Sunset'),('night','Night'),('street','Viewing apron')]])
sheet('distance',[('live-lod'+str(i),t) for i,t in enumerate(['Skyline','Far','Medium','Close'])])
sheet('gameplay',[(k,v) for k,v in [('live-visit','Interaction'),('live-lens0','Yard'),('live-lens1','Assembly'),('live-lens2','Stride trials')]])
