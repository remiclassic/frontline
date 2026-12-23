"""Bake Ironwild's linear reflectance and roughness swatches. Run with Pillow."""
from pathlib import Path
from random import Random
from math import sin, cos, exp, pi
from PIL import Image, ImageDraw

atlas = Image.new('RGB', (1024, 1024), (170, 210, 0))
for cell in [ *range(12), 13, 14, 15 ]:
    slot = cell
    cell = {14:0,15:6}.get(slot,cell)
    rng = Random(2435 + slot)
    R, U = rng.randint, rng.uniform
    rough = [203, 215, 208, 139, 103, 91, 223, 178, 220, 182, 238, 199,210,236][cell]
    tile = Image.new('L', (256, 256), 164)
    draw = ImageDraw.Draw(tile)
    # Flat gouache daubs with larger planes below the sharp nib strokes.
    for i in range(125):
        x, y, r = R(0, 255), R(0, 255), R(3, 42)
        draw.polygon([(x-r,y), (x-r//3,y-r//3), (x+r,y-r//5),
                      (x+r//2,y+r//4)], R(145,184))
    if cell in (0, 2):
        # Tapered brush ribbons bend around the knot, then split into filaments.
        for j in range(14):
            a,y=R(-132,100),R(12,241)
            path=[]
            for x in range(a,a+213,5):
                bow=exp(-((x-97)/38)**2-((y-93)/46)**2)
                path.append((x,y+sin(x*.026+j)*4+bow*(23 if y>93 else -23)))
            width=U(4,14)
            back=[(x,y+width*sin(i*pi/(len(path)-1))) for i,(x,y) in enumerate(path)]
            draw.polygon(path+back[::-1],R(94,126) if j%3==0 else R(186,216))
            draw.line(path[5:-4],R(77,100),2)
            draw.line(back[11:31],237,2)
        for j in range(53):
            start, y, phase = R(-60,205), R(8,248), U(0,7)
            end = start + R(32,220)
            path = []
            for x in range(start, end, 3):
                knot = exp(-((x-97)/31)**2 - ((y-93)/39)**2)
                path.append((x, y+sin(x*.041+phase)*2.3+knot*(22 if y>93 else -22)))
            draw.line(path, R(95,154), R(1,3))
            if j%3==0:
                draw.line([(x,y+3) for x,y in path], 218, 1)
        for r in (22,15,10,5):
            draw.ellipse((97-r,93-r*.51,97+r,93+r*.51), outline=89, width=2)
        for y in [42,163,202]:
            x=R(10,108)
            draw.polygon([(x,y),(x+39,y-3),(x+81,y),(x+36,y+1)],75)
        if cell==2:
            for y in (86,170):
                draw.line((0,y,255,y+1),48,4)
                draw.line((0,y+3,255,y+4),221,2)
    elif cell==1:
        for r in range(5,255,8):
            draw.line([(83+cos(i*.1)*(r+3*sin(.7*i)),105+sin(i*.1)*r*.88)
                       for i in range(65)],R(84,134),2)
        draw.line([(30,0),(72,68),(80,67),(88,93)],62,3)
    elif cell in (3,4,5,9):
        for i in range(154):
            x,y,r=R(0,255),R(0,255),R(2,13)
            draw.polygon([(x-r,y),(x,y-r),(x+r,y-2),(x+4,y+r)], R(129,194))
            if i%5==0:
                draw.line((x-r,y,x,y+r),208,1)
        for i in range(33):
            x,y=R(0,255),R(0,255)
            draw.line((x,y,x+R(5,41),y-R(2,12)),R(184,237),R(1,2))
        if cell==5:
            for y in range(0,256,5):
                draw.line((0,y,255,y-13),186,1)
    elif cell in (6,7,8):
        for j in range(12):


            x,y=R(-50,225),R(20,240)
            shape=[(x,y),(x+16,y-21),(x+67,y-29),(x+102,y-11),(x+70,y+6)]
            draw.polygon(shape, R(103,141) if j%2 else R(178,208))
            draw.line(shape[:3], 225, 2)
        if cell==6:
            draw.line([(13,69),(43,76),(52,97),(97,112),(105,125)],68,4)
            draw.line([(52,97),(49,136),(36,156)],92,2)
            draw.line([(16,72),(41,79),(49,101),(87,112)],217,2)
        for j in range(26):
            x, y = R(0,255),R(0,255)
            draw.polygon([(x,y),(x+R(6,44),y-6),(x+9,y+R(3,16))],R(98,168))
        for x,y,d in [(76,9,1),(183,247,-1),(42,247,-1)]:
            path=[(x,y),(x+8,y+11*d),(x+3,y+23*d),(x+14,y+R(27,50)*d)]
            draw.line([(a+2,b) for a,b in path],205,2)
            draw.line(path,83,2)
    elif cell==10:
        for x in range(256):
            m=sin(x*.093)+.44*sin(x*.19)
            draw.line((x,0,x,255),int(158+m*22+(x%3)*8))
        for y in range(10,246,4):
            draw.line((0,y,255,y),144)
        for j in range(14,244,9):
            draw.line((j,17,j+5,16),235,2)
    elif cell==13:
        # Long pleats with a shadow under the rail and light catching the hem.
        for y in range(256):
            for x in range(256):
                u=x+sin(y*.019+x*.026)*5+y*.024
                fold=sin(u*.105)+.49*sin(u*.203+.8)+.48*sin(u*.053)
                tile.putpixel((x,y),int(155+43*fold+24*y/256-74*exp(-y/27)+R(-6,6)))
        for j in range(122):
            x,y=R(8,247),R(15,240)
            draw.polygon([(x,y),(x+R(1,5),y-9),(x+1,y+R(6,46))],R(85,123) if j%3 else R(185,220))
        for x in (24,231):
            for y in range(14,212,7):
                draw.line((x,y,x+1,y+3),226,2)
    else:
        for y in range(8,258,30):
            for x in range(-30+(y//30%2)*16,256,33):
                draw.polygon([(x,y),(x+31,y),(x+31,y+24),(x+28,y+28),(x+1,y+28)],R(124,192))
                draw.line((x,y,x,y+29,x+31,y+29),76,2)
                draw.line((x+2,y+26,x+28,y+26),219,1)
    # Broad drybrush along the rubbed edge, interrupted by dark chips.
    for j in range(19):
        x,y=R(9,211),rng.choice([18,235])
        draw.polygon([(x,y),(x+17,y-4),(x+R(24,58),y-1),(x+15,y+3)],R(191,245))
    for offset,ink,width in ((7,37,6),(13,77,2),(15,227,2)):
        draw.rectangle((offset,offset,255-offset,255-offset),outline=ink,width=width)
    for j in range(17):
        x=R(12,238)
        draw.polygon([(x,11),(x+R(2,11),11),(x+4,R(13,22))],R(72,134))
    if cell in (0,2):
        for i in range(15):
            x,y=R(-20,232),R(18,232)
            length=R(25,100)
            draw.polygon([(x,y),(x+10,y-5),(x+length,y+2),(x+17,y+4)],rng.choice([62,104,226,251]))
        for x,y in ([(61,154),(189,55)] if slot==14 else [(97,93)]):
            for r,value in [(21,222),(18,71),(14,153),(9,42)]:
                draw.polygon([(x-r*2,y+3),(x-4,y-r),(x+r,y-6),(x+2*r,y),(x+4,y+r),(x-r,y+5)],value)
            draw.polygon([(x,y-5),(x+48,y+6),(x+82,y+1),(x+46,y+11),(x,y+4)],47)
    if cell in (3,4,5,6):
        # Broken lips and paired shadow/light marks at impact points.
        for i in range(32):
            x,y=R(12,235),R(12,235)
            r=R(3,14)
            if i<14: y=rng.choice([17,234])
            draw.polygon([(x-r,y),(x,y-r),(x+r,y-3),(x+4,y+r)],R(60,119))
            draw.line([(x-r,y),(x+3,y+r),(x+r,y-3)],246,3)
        if slot==15:
            for path in [[(168,9),(179,51),(145,93),(160,125),(123,157)],[(145,93),(96,84),(69,101)]]:
                draw.line([(x+4,y) for x,y in path],233,5)
                draw.line(path,49,5)
        elif cell!=6:
            for j in range(6):
                x,y=R(0,200),R(45,255)
                draw.polygon([(x,y),(x+44,y-56),(x+53,y-59)],239)
    metal = 66 if cell in (3,4,5) else 0
    atlas.paste(Image.merge('RGB',(tile, Image.new('L',tile.size,rough), Image.new('L',tile.size,metal))),
                (slot%4*256,slot//4*256))
atlas.save(Path(__file__).resolve().parents[1]/'src/warcamp/ironwild.webp',lossless=True,method=6)
