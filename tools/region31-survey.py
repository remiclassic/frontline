"""Plot the captured terrain, authored roads and design reservations. No game art."""
from PIL import Image,ImageDraw,ImageFont
import json,math,re,sys
from pathlib import Path
v5='v5' in sys.argv
v4=v5 or 'v4' in sys.argv
out=Path('output/living-v5' if v5 else 'output/living-v4' if v4 else 'output/living-v31')
out.mkdir(exist_ok=True)
data=json.loads((Path('output/living-v3/terrain.json')).read_text())
sites=re.findall(r"^ \[([-\d.]+),([-\d.]+),'(\w+)'",Path('src/living/Trails.ts').read_text(encoding='utf-8-sig'),re.M)
def font(n,b=False):
 return ImageFont.truetype('C:/Windows/Fonts/'+('georgiab' if b else 'georgia')+'.ttf',n)
def plot(after):
 im=Image.new('RGB',(1810 if v5 else 1380,980),'#10242a')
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
 if v5:
  d.line((1365,76,1365,936),fill='#426162',width=2)
  d.text((1400,77),'FRONTIER   /   V4.1 + V5',font=font(21,True),fill='#ffdea1')
  for i,(tag,k,caption,col) in enumerate([('v5','hunt','Thornback expedition','#f99974'),('v41','ridge','Foxglove scramble','#efd999'),('v5','stag','Tinstride ride','#f4ba5f'),('v41','dive','Diving and the falls','#81e0fc'),('v5','kingfisher','River wildlife and angling','#7bf4ad')]):
   p=Path('output/living-'+tag+'/'+k+'-gpu-final.json')
   if not p.exists():continue
   track=json.loads(p.read_text())
   if not track.get('success'):continue
   xy=[pos(q[1],q[3]) for q in track['samples'][::12]]
   d.line(xy,fill=col,width=3)
   j=157+i*37
   d.line((1400,j,1438,j),fill=col,width=4);d.text((1453,j),caption,font=font(17),fill=col,anchor='lm')
  d.text((1400,365),'Routes recorded on foot or in motion',font=font(15),fill='#b6d3e3')
  d.text((1400,422),'FIELD SITES',font=font(20,True),fill='#ffdea1')
  for i,(x,z,title) in enumerate([(1.6,42,'Clockwork stag'),(108,-52,'Kingfisher bend'),(108,-94,'Drowned supply arch'),(120,-164,'The hidden bell'),(-90,78,'Split hoofprints'),(-103,79,'Ridge camp'),(-126,79,'Thornback den')]):
   key=chr(70+i);u,v=pos(x,z)
   dx,dy=[(-42,14),(-32,-29),(0,0),(-37,-3),(12,42),(22,53),(-28,41)][i]
   d.line([(u,v),(u+dx,v+dy)],fill='#ffd090',width=2)
   u+=dx;v+=dy
   d.ellipse((u-11,v-11,u+11,v+11),fill='#502b32',outline='#ffd090',width=2)
   d.text((u,v),key,anchor='mm',font=font(13,True),fill='#fff5db')
   d.text((1400,478+i*39),key+'     '+title,font=font(18),fill='#ffebc9')
  for x,z,r in [(-4,82,6),(-112,84,8),(24,104,7)]:
   u,v=pos(x,z);d.ellipse((u-r*3,v-r*3,u+r*3,v+r*3),outline='#ebbbfb',width=3)
  d.text((1400,790),'Violet rings    /    Rising air',font=font(18,True),fill='#ebbbfb')
  d.text((1400,845),'A–E remain reserved for future work.',font=font(16),fill='#b6d3e3')
 for x,z,s in [(0,0,'Warcamp'),(-45,12,'Mill Grove'),(-47,-25,'Academy'),(108,-47,'East Bridge'),(57,-8,'Motor pool'),(1,34,'Crown Gate')]:label(x,z,s,14)
 if after:
  for i,(x,z,k) in enumerate(sites):
   x,z=pos(float(x),float(z))
   fill='#fdd070' if k=='fire' else '#fa7c63' if 2<=i<=5 else '#f2ead7'
   d.ellipse((x-8,z-8,x+8,z+8),fill=fill,outline='#17242a',width=1)
   d.text((x,z),str(i+1),font=font(10,True),fill='#17242a',anchor='mm')
  for x,z,s in [(-70,-93,'Academy Outskirts'),(-83,56,'Foxglove Ridge'),(72,21,'Riverlands'),(36,90,'Crownpine Approach')]:label(x,z,s)
  for x,z,n in [(-74,-112,"A"),(74,-124,"B"),(-118,80,"C"),(116,65,"D"),(-45,126,"E")]:
   a,b=pos(x,z);d.ellipse((a-21,b-21,a+21,b+21),outline='#b6d3e3',width=2);label(x,z,str(n))
 if v4:
  if not v5:d.line([pos(121,-137),pos(121,-145),pos(117,-157),pos(117,-165)],fill='#407e95',width=16)
  for x,z,title,offset in [(-116,81,'Flower press',-26),(-27,-52,'Practice wall',-17),(-4,94,'Windward cairn',23),(116,-165,'Flood runners',25)]:
   u,v=pos(x,z)
   d.polygon([(u,v-9),(u+9,v),(u,v+9),(u-9,v)],fill='#68f6f3',outline='#14292b')
   d.text((u,v+offset),title,font=font(15,True),anchor='mm',fill='#8df9ef',stroke_width=2,stroke_fill='#14292b')
  d.polygon([(930,944),(938,936),(946,944),(938,952)],fill='#68f6f3');d.text((956,934),'Traversal sites',font=font(19,True),fill='#8df9ef')
 d.text((34,16),'WARCAMP    /    '+('V5    /    The Wild Frontier' if v5 else 'V4    /    Signal runners' if v4 else 'V3.1    /    Field survey' if after else 'Existing valley'),font=font(32,True),fill='#ffdea1')
 d.text((928,76),'NORTH' if v4 else 'NORTH   ↑',font=font(19,True),fill='#ffdea1')
 names=re.findall(r"^ \[[^,]+,[^,]+,'[^']+','([^']+)'",Path('src/living/Trails.ts').read_text(encoding='utf-8-sig'),re.M)
 assert len(names)==len(sites)==20
 for i,n in enumerate(names):
  c='#ffd17d' if sites[i][2]=='fire' else '#ff9b87' if 2<=i<=5 else '#f1e6ca'
  d.text((930,126+i*27),f'{i+1:02}     '+n,font=font(17),fill=c)
 for i,n in enumerate(['Amber   /   hearths      Coral   /   roll call','A    Climbing and caves','B    Ironwing launch','C    Cooperative hunting','D    Swimming and fishing','E    Colossus approach']):
  d.text((930,685+i*28),n,font=font(17,i==0),fill='#a7d9d4')
 d.line((934,866,1084,866),fill='#fff1cb',width=4);d.text((934,874),'50 m',font=font(16),fill='#fff1cb')
 im.save(out/('region.png' if after else 'valley.png'))
plot(True)
