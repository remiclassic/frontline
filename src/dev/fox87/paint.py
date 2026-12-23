"""Rebuild the fox's layered pigment and relief sheets. Requires Pillow and numpy.
Coordinates in pixels, origin at upper left of each named island. 200 = neutral dye.
Use --layers to also emit an editable OpenRaster document for Krita/GIMP.
"""
from pathlib import Path
import sys,zipfile
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from io import BytesIO
root=Path(__file__).parent
N=2048
rng=np.random.default_rng(87)
layers={}
def layer(name):
 global canvas
 canvas=layers.setdefault(name,Image.new('RGBA',(N,N)))
def tile(k):
 global X,Y,W
 X=k%4*512;Y=k//4*512;W=1024 if k in [0,4,8] else 512
def brush(points,width,color,alpha=180,blur=1,bias=.5):
 # Tapered cubic stroke, with adjustable belly and a dry edge
 p=np.array(points).reshape(4,2)
 t=np.linspace(0,1,62)[:,None]
 c=(1-t)**3*p[0]+3*t*(1-t)**2*p[1]+3*t**2*(1-t)*p[2]+t**3*p[3]
 d=np.gradient(c,axis=0)
 r=np.sin(t*np.pi)**.68*width*.5*(1+(bias-.5)*(4*t-2))
 off=d[:,::-1]*[1,-1]*r/np.maximum(.01,np.linalg.norm(d,axis=1)[:,None])
 poly=np.vstack([c+off,(c-off)[::-1]])
 stamp(poly,color,alpha,blur)
def stamp(poly,color,a,blur):
 x,y=np.maximum(0,np.floor(poly.min(0)-blur*3)).astype(int)
 w,h=np.minimum([W,512],np.ceil(poly.max(0)+blur*3+1)).astype(int)-[x,y]
 if w<=0 or h<=0:return
 m=Image.new('RGBA',(w,h))
 ImageDraw.Draw(m).polygon(list(map(tuple,poly-[x,y])),(*color,a))
 canvas.alpha_composite(m.filter(ImageFilter.GaussianBlur(blur)),(X+x,Y+y))
def dab(x,y,w,h,color,a=180,blur=5):
 t=np.linspace(0,2*np.pi,48)
 stamp(np.array([x+np.cos(t)*w,y+np.sin(t)*h]).T,color,a,blur)
def lock(p,w,light=(251,226,193),shade=(110,75,88),a=130):
 path=np.array(p).reshape(4,2)
 n=path[3]-path[0]
 n=np.array([-n[1],n[0]])/np.linalg.norm(n)
 if n[1]<0:n=-n
 brush(path+n*w*.3,w*.86,shade,a,w*.14)
 brush(path,w,light,a,w*.085,.37)
 brush(path-n*w*.22,w*.22,(255,244,214),int(a*.71),w*.036)
 for _ in range(6):
  brush(path+n*rng.uniform(-.44,.45)*w+rng.normal(0,w*.062,(4,2)),w*rng.uniform(.04,.14),light if rng.random()>.32 else shade,int(a*.43),.65)
layer('Underpainting')
for k,c in {0:(210,185,165),2:(173,144,153),3:(198,166,140),4:(185,144,118),6:(190,169,166),7:(221,191,160),8:(212,164,173),10:(174,148,174),11:(176,148,143),12:(181,155,153),13:(192,176,163),14:(164,145,148),15:(176,142,164)}.items():
 tile(k);ImageDraw.Draw(canvas).rectangle((X,Y,X+W-1,Y+511),(*c,255))
tile(0)
layer('Fox - orbital planes and cheek volume')
dab(548,150,109,55,(110,64,58),165,23)
dab(508,176,114,28,(169,90,46),124,15)
dab(568,99,86,22,(255,218,147),243,9)
dab(752,199,143,21,(255,219,184),174,9)
dab(746,272,192,44,(255,247,235),216,18)
dab(377,247,188,36,(255,233,219),204,15)
dab(561,363,60,14,(88,47,53),177,7)
brush([980,376,687,444,563,340,335,400],68,(123,91,100),169,14)
layer('Fox - temples, bridge and brow')
for p,w in [
 ([718,83,632,3,537,76,408,19],51),([621,93,543,30,466,89,394,69],27),
 ([690,44,606,19,589,36,548,13],23),([550,71,479,55,389,134,274,67],48),
 ([512,100,450,84,368,164,222,108],37),([468,124,387,164,284,179,169,138],33),
 ([569,178,499,216,403,157,316,200],24),([675,100,633,79,580,97,542,93],14),
 ([776,141,711,124,654,139,632,112],22),([864,174,775,170,736,197,644,166],18),
 ([488,162,434,174,409,162,370,154],9),([386,45,282,24,257,70,168,52],33)]:
 lock(p,w,a=99)
brush([612,120,558,53,493,118,436,124],15,(85,35,38),163,3)
brush([600,94,541,60,513,92,477,95],9,(255,246,195),212,1)
layer('Fox - cream ruff and whisker pads')
for p,w in [
 ([622,212,513,222,430,187,254,224],36),([516,228,448,195,299,243,178,207],26),
 ([682,248,561,283,426,193,323,243],33),([542,264,422,260,310,198,203,269],43),
 ([467,257,376,267,341,248,269,279],25),([626,272,512,265,392,309,284,287],35),
 ([503,284,420,315,336,296,178,343],46),([503,315,406,306,286,360,229,371],22),
 ([551,331,434,339,407,395,290,380],32),([872,272,760,230,690,289,629,271],17),
 ([752,300,693,320,630,276,564,299],16),([763,406,661,421,540,375,456,416],33)]:
 lock(p,w,(255,248,232),(133,104,102),121)
for x,y,r in [(712,284,3),(754,297,4),(788,277,3),(813,297,2),(737,311,2),(696,301,2)]:
 dab(x,y,r,r*.8,(106,70,62),169,1)
tile(2)
layer('Ears - shell and inner plumes')
dab(252,247,136,182,(253,184,152),199,31)
for p,w in [([196,423,147,322,221,211,160,112],52),([252,442,158,243,295,190,244,50],86),([245,445,213,315,352,279,343,121],54),([345,388,343,335,413,300,398,214],26),([63,298,48,202,52,145,31,64],18)]:lock(p,w)
tile(6)
layer('Throat and eyelids')
ImageDraw.Draw(canvas).rectangle((X,Y,X+511,Y+118),(200,199,197,255))
brush([20,64,184,19,338,35,490,65],29,(99,66,72),175,8)
for p,w in [([251,144,206,258,277,346,237,480],74),([234,160,153,248,202,286,157,434],52),([302,134,239,214,332,338,314,426],57),([359,147,339,286,390,286,425,402],54),([101,173,86,273,155,342,114,458],55)]:lock(p,w)
tile(3)
layer('Amber - limbal ring and coronal flare')
dab(256,256,249,249,(86,43,48),255,3)
dab(256,256,207,210,(246,194,122),255,9)
dab(250,147,219,103,(104,62,68),228,30)
for a in rng.uniform(0,2*np.pi,158):
 d=np.array([np.cos(a),np.sin(a)])
 brush(256+np.outer([109,145,160,rng.uniform(173,216)],d),rng.uniform(2,11),(255,241,154) if rng.random()<.55 else (101,48,32),166,1)
tile(4)
layer('Brush - swept guard locks')
for p,w in [
 ([30,279,308,4,434,160,686,64],76),([260,127,441,62,604,116,809,29],52),
 ([25,171,237,128,261,206,461,165],77),([261,185,424,175,605,76,719,146],62),
 ([430,210,606,84,683,223,898,108],91),([30,335,192,162,401,305,562,169],100),
 ([189,322,412,198,497,322,683,205],74),([396,322,625,215,708,306,907,187],88),
 ([607,290,767,190,875,263,985,201],47),([19,417,274,278,294,421,492,292],79),
 ([366,377,602,281,686,455,913,271],105),([531,429,728,372,829,412,980,326],49),
 ([90,457,255,407,376,458,585,398],65)]:
 lock(p,w,(255,229,187),(117,62,61),164)
tile(8)
layer('Crimson scarf - four swept rolls')
for i in range(4):
 y=16+120*i
 brush([-80,y+14,280,y-28,653,y+35,1128,y+3],41,(106,71,86),157,9)
 brush([-25,y+98,196,y+158,769,y+91,1155,y+103],54,(116,61,73),145,10)
for p,w in [([-97,74,217,38,374,144,572,56],38),([262,91,538,89,560,14,882,69],18),
 ([-96,199,248,221,408,119,665,178],38),([132,206,345,208,436,125,561,179],11),
 ([472,213,588,123,774,235,1041,168],33),([-84,315,183,270,314,365,531,281],41),
 ([337,323,546,237,581,350,829,302],25),([-83,430,198,468,297,390,483,411],39),
 ([134,459,367,416,579,468,725,419],16),([673,440,810,385,877,429,1044,420],32)]:
 lock(p,w,(255,200,189),(88,38,66),177)
tile(15)
layer('Cape - gathered pleats')
for x,w,d in [(61,58,84),(206,77,-39),(276,28,31),(332,91,78),(449,42,20)]:
 lock([x,0,x-42,189,x+d,256,x+d,552],w,(235,187,181),(92,39,66),145)
layer('Leather - compression and burnishing')
for k in (11,12,13,14):
 tile(k)
 for x,y,w in ([(8,8,246),(258,8,246),(8,258,246),(258,258,246)] if k==12 else [(6,6,498)]):
  dab(x+w*.41,y+w*.38,w*.31,w*.38,(237,202,165),190,w*.13)
  for ys in ([.23,.8] if k!=11 else [.16]):
   lock(np.array([[.03,ys],[.2,ys-.09],[.29,ys+.09],[.76,ys-.045]])*w+[x,y],w*.049,(242,183,147),(68,42,55),153)
  for i in range(30):
   q=[x+rng.uniform(.12,.89)*w,y+rng.uniform(.09,.92)*w]
   brush(np.array([[0,0],[3,-3],[4,-2],[rng.uniform(6,21),-6]])+q,2,(255,220,168),117,.45)
layer('Saddlery - inset seam and waxed thread')
def seam(x,y,h,horizontal=False):
 def xy(a,b):return (x+b,y+a) if horizontal else (x+a,y+b)
 brush([xy(0,b) for b in [-10,h*.24,h*.73,h+10]],16,(76,47,51),217,3)
 for j in range(6,h-8,18):
  brush([xy(a,j+b) for a,b in [(1,0),(-1,1),(1,10),(2,13)]],4,(255,203,126),248,.5)
  dab(*xy(1,j),2,2,(69,39,39),207,.6)
for k,cols in [(11,[42,470]),(13,[141,371]),(14,[88,425]),(10,[36,476])]:
 tile(k)
 for x in cols:seam(x,28,452)
 if k==11:seam(42,451,428,True)
tile(12)
for x in [51,296,468]:seam(x,28,200)
seam(42,292,182,True);seam(297,453,172,True)
layer('Glove and belt - reflected edges')
tile(12)
for p,w in [
 ([300,30,343,76,300,128,331,180],35),([413,39,468,62,428,151,453,205],22),
 ([272,171,328,138,358,197,400,143],12),([319,216,386,179,422,220,493,188],17),
 ([301,315,362,333,428,294,490,317],25),([76,31,113,108,71,190,53,220],37)]:
 lock(p,w,(251,191,137),(73,44,52),154)
tile(11)
brush([78,38,110,107,357,59,451,80],36,(255,202,144),185,9)
brush([224,0,255,199,257,246,251,505],105,(88,52,56),195,17)
for x in (87,421):
 dab(x,101,14,14,(75,40,33),227,2)
 dab(x,97,11,10,(255,210,126),244,2)
 dab(x-2,93,6,5,(255,245,206),255,1)
tile(10)
layer('Armor - reflected light and edge chips')
dab(183,179,132,109,(239,194,165),201,51)
brush([11,432,167,501,293,420,509,473],22,(255,212,144),198,4)
for x,y in [(84,366),(127,319),(133,316),(388,347),(401,116),(267,440)]:
 brush([x,y,x+6,y-6,x+6,y-3,x+10,y-8],4,(255,234,151),250,.6)
tile(7)
layer('Brass - rolled lips and patina')
for y in (25,220,280,473):
 brush([-60,y,155,y+3,250,y-5,580,y],22,(115,69,69),232,3)
 brush([-60,y+9,155,y+12,257,y+9,580,y+8],10,(255,251,202),255,1)
for x,w in [(92,57),(167,13),(291,100),(415,21)]:
 brush([x,0,x+60,210,x-30,388,x+28,511],w,(255,243,195),197,w*.19)

# Material IDs, roughness and cavity response in linear data space
result=Image.new('RGBA',(N,N))
for img in layers.values():result=Image.alpha_composite(result,img)
rgb=np.array(result.convert('RGB'),dtype='f')
noise=np.zeros((N,N),dtype='f')
for res,strength in [(128,2.9),(512,2.2),(1024,2.5),(2048,3.3)]:
 noise+=np.array(Image.fromarray(rng.normal(0,strength,(res,res)).astype('f')).resize((N,N),Image.Resampling.BICUBIC))
m=np.zeros((N,N,3),'B')
rough=np.full((N,N),195,'f')
for k,r,col in [(3,58,(0,0,0)),(7,73,(0,0,255)),(8,211,(0,255,0)),(10,99,(0,90,100)),(15,201,(0,255,0)),(11,117,(255,0,0)),(12,128,(255,0,0)),(13,150,(255,0,0)),(14,112,(255,0,0))]:
 tile(k);m[Y:Y+512,X:X+W]=col;rough[Y:Y+512,X:X+W]=r
def save(name,a):
 Image.fromarray(np.clip(a,0,255).astype('B')).save(root/(name+'.png'))
save('pigment',rgb+noise[:,:,None])
save('mask',m)
v=rgb.mean(2)
from scipy.ndimage import gaussian_filter
height=gaussian_filter(v,1.7)+noise*.12
dy,dx=np.gradient(height)
normal=np.stack([-dx,dy,np.full_like(dx,24)],axis=2)
save('normal',128+127*normal/np.linalg.norm(normal,axis=2,keepdims=True))
valley=height-gaussian_filter(height,7)
save('occlusion',255+np.minimum(0,valley)*1.65)
save('curvature',128+valley*2)
save('roughness',rough-(v-178)*.34+noise*.7)
if '--layers' in sys.argv:
 with zipfile.ZipFile(root/'Fox.ora','w') as z:
  z.writestr('mimetype','image/openraster')
  xml='<image w="2048" h="2048" version="0.0.3"><stack>'
  for i,(key,img) in enumerate(reversed(list(layers.items()))):
   buf=BytesIO();img.save(buf,'PNG')
   z.writestr(f'data/{i}.png',buf.getvalue())
   xml+=f'<layer name="{key}" src="data/{i}.png" opacity="1.0" x="0" y="0"/>'
  z.writestr('stack.xml',xml+'</stack></image>')
  buf=BytesIO();result.save(buf,'PNG');z.writestr('mergedimage.png',buf.getvalue())
