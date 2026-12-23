"""Plot the captured terrain, authored roads and design reservations. No game art."""
from PIL import Image,ImageDraw,ImageFont
import json,math,re
from pathlib import Path
out=Path('output/living-v3')
data=json.loads((out/'terrain.json').read_text())
sites=re.findall(r"^ \[([-\d.]+),([-\d.]+),'(\w+)'",Path('src/living/Trails.ts').read_text(encoding='utf-8-sig'),re.M)
def font(n,b=False):
 return ImageFont.truetype('C:/Windows/Fonts/'+('georgiab' if b else 'georgia')+'.ttf',n)
def plot(after):
 im=Image.new('RGB',(1220,980),'#10242a')
 d=ImageDraw.Draw(im)
 def pos(x,z):return (470+3*x,510+3*z)
 def label(x,z,s,sz=17):
  d.text(pos(x,z),s,font=font(sz,True),fill='#fff1cb',stroke_width=2,stroke_fill='#182a26',anchor='mm')
 for j,row in enumerate(data['heights']):
  for i,y in enumerate(row):
   x,z=pos(i-145,j-145)
   v=int(max(-4,min(y,54)))
   c=(59+v*2,98+v,72+v) if y>0 else '#407e95'
   if y>5 and int(y)%5==0:c=(48+v*2,82+v,62+v)
   d.rectangle((x,z,x+2,z+2),fill=c)
 for x,z,a,b,lo,hi in data['colliders']:
  if abs(x)<144 and abs(z)<144 and hi-lo>.6 and max(a,b)<15:
   d.rectangle((*pos(x-a,z-b),*pos(x+a,z+b)),fill='#233e35' if max(a,b)<1 else '#89684d')
 for road in data['roads']:
  d.line([pos(*q) for q in road],fill='#e4c484',width=4)
 for x,z,s in [(0,0,'Warcamp'),(-45,12,'Mill Grove'),(-47,-25,'Academy'),(108,-47,'East Bridge'),(57,-8,'Motor pool'),(1,34,'Crown Gate')]:label(x,z,s,14)
 if after:
  for x,z,k in sites:
   x,z=pos(float(x),float(z));d.ellipse((x-5,z-5,x+5,z+5),fill='#ffc55b' if k=='fire' else '#fff6d4',outline='#17242a',width=2)
  for x,z,s in [(-70,-93,'Academy Outskirts'),(-83,56,'Foxglove Ridge'),(72,21,'Riverlands'),(36,90,'Crownpine Approach')]:label(x,z,s)
  for x,z,n in [(-74,-112,1),(74,-124,2),(-118,80,3),(116,65,4),(-45,126,5)]:
   a,b=pos(x,z);d.ellipse((a-21,b-21,a+21,b+21),outline='#b6d3e3',width=2);label(x,z,str(n))
 d.text((34,16),'WARCAMP    /    '+('Regional field plan' if after else 'Existing valley'),font=font(32,True),fill='#ffdea1')
 d.text((928,76),'NORTH   ↑',font=font(19,True),fill='#ffdea1')
 for i,line in enumerate(['Walking bounds','290 × 290 m','','Surveyed roads in gold','Relief from terrain heights','Dark marks show colliders','']+(['20 field sites','Amber marks hearths','','Future reserves','1   Cliffs and caves','2   Glider launch','3   Cooperative hunts','4   Ford and swimming','5   Colossus approach'] if after else ['Town and Academy','East Bridge','Mill Grove','Crown Gate'])):
  d.text((928,150+i*37),line,font=font(17,i in [0,7,10]),fill='#f1e6ca')
 d.line((934,866,1084,866),fill='#fff1cb',width=4);d.text((934,874),'50 m',font=font(16),fill='#fff1cb')
 im.save(out/('region.png' if after else 'valley.png'))
plot(False);plot(True)
