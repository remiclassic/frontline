"""Bake original Crownpine grouped-needle brushwork. 4 by 2 UV tiles, 256 px each."""
import sys
rich = "--v4" in sys.argv
from PIL import Image, ImageDraw
from random import Random
from math import sin, pi

sheet=Image.new('RGBA',(1024,512),(166,184,150,0))
for cell in range(8):
    rng=Random(342+cell)
    tile=Image.new('RGBA',(512,512),(166,184,150,0))
    draw=ImageDraw.Draw(tile)
    def stroke(a,b,width,value,bow=0):
        delta=b-a
        n=delta*1j/max(.001,abs(delta))
        outline=[]
        for side in (1,-1):
            for j in range(6):
                t=(j if side==1 else 5-j)/5
                p=a+t*delta+n*(bow*sin(pi*t)+side*width*(.48+.59*sin(pi*t))*(1-t**3))
                outline.append((p.real,p.imag))
        v=min(248,int(value))
        draw.polygon(outline,fill=(v,min(255,v+6),int(v*.94),255))
    def axis(t):
        return complex(10+484*t,256+13*sin(t*5+cell)*t)
    count=([9,8,7,10,8,11,9,9] if rich else [7,6,5,8,5,9,6,7])[cell]
    if rich:
        # Deep needle beds beneath the staggered outer fans.
        for j in range(20):
            t=.02+.041*j
            for side in [-1,1]:
                reach=(.62+.38*sin(t*3.4))*(145-74*t)
                stroke(axis(t),axis(t+.115)+complex(0,side*reach),24,98+int(t*48),side*7)
    for j in range(10):
        stroke(axis(j/10),axis((j+1.6)/10),10-j*.6,119+j*6)
    for j in range(count):
        for side in [-1,1]:
            t=.045+.81*(j+rng.random()*.5)/count
            a=axis(t)
            span=(192-137*t**1.6)*rng.uniform(.77,1.04)
            if cell in (1,2,6):span*=.83
            d=complex(min(110,380*(1-t)),span*side)
            b=a+d
            v=108+52*t+rng.randrange(-14,16)
            stroke(a,b,22 if rich else 13,v,side*5)
            for k in range(6):
                u=k/6
                start=a+d*u
                for sign in (-1,1):
                    length=(.29-.12*u)*rng.uniform(.87,1.17)
                    end=start+d*length+complex(-d.imag,d.real)*sign*(.18-.08*u)
                    end=complex(min(496,end.real),min(494,max(18,end.imag)))
                    light=v+u*45+rng.randint(-12,14)+(23 if cell==7 else 0)
                    stroke(start,end,(13-u*6 if rich else 8-u*2),light,sign*4)
                    stroke(start+(end-start)*.23,end+(end-start)*.12,3,light+21,sign*3)
            stroke(a+d*.34,b+complex(17,side*9),8,v+69,3)
            if rich:
                stroke(a+d*.60,b,4,v+95,side*3)
    for k in range(14):
        t=.25+k*.053
        a=axis(t)
        stroke(a,complex(min(503,a.real+99),a.imag+(-1)**k*(61-53*t)),9,147+57*t)
    sheet.paste(tile.resize((256,256),Image.Resampling.LANCZOS),((cell%4)*256,256-(cell//4)*256))
if rich:
    sheet.save('src/world/crown-sprays-v4.webp',lossless=True,method=6)
else:
    sheet.save('src/world/crown-sprays.png')
