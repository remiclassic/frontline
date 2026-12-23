"""Bake Crownpine washes. UV origin at lower left. Top half is bark."""
from PIL import Image, ImageDraw
from random import Random

r = Random(142)
im = Image.new('RGB',(1024,1024),(174,177,172))
d = ImageDraw.Draw(im)
for i in range(28):
    x = i*38
    for y in range(-60,512,115):
        k = r.randrange(127,205)
        a = x+r.randint(-16,16)
        d.polygon([(x,y),(a+34,y+45),(x+28,y+157),(a,y+72)],(k+12,k,k-9))
        d.polygon([(x,y),(a,y+32),(x-9,y+141),(a-6,y+32)],(103,96,116))
        d.line([(x+2,y),(a+3,y+31),(x,y+65)],(225,189,151),3)
for x,y in [(225,223),(740,340),(516,106),(929,183)]:
    for s,k in [(42,'#786675'),(32,'#dcba90'),(26,'#987a74'),(17,'#564957')]:
        d.polygon([(x,y-2*s),(x+s,y-s//3),(x+s//2,y+s),(x-5,y+s*2),
                   (x-s,y+s//4),(x-s//2,y-s)],k)
d.rectangle((0,512,1024,1024),(178,180,173))
for i in range(175):
    x,y = r.randrange(1024),r.randrange(512,1100)
    w,h = r.randrange(7,43),r.randrange(25,135)
    a = int((x-512)*.001*h)
    k = r.choice([132,149,163,184,201,216])
    d.polygon([(x-w,y),(x,y-h//2),(x+a,y-h),(x+w,y-h//3),(x+3,y-8)],(k,k+2,int(k*.91)))
for i in range(80):
    x = r.randrange(1024)
    d.polygon([(x-22,514),(x,518+r.randrange(38)),(x+18,514)],'#ffe590')
d.line((0,515,1024,515),'#ffec9b',6)
for x in (14,1010):
    d.line((x,514,x,1024),'#425962',18)
im.resize((512,512),Image.Resampling.LANCZOS).save('src/world/crownpine.png')
