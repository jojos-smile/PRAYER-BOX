import sys
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]
S = 1024
BEIGE=(245,238,223); GOLD=(201,162,39); WHITE=(255,255,255); EDGE=(232,220,194); SAGE=(156,175,136)

def star(d, cx, cy, r, fill):
    import math
    pts=[]
    for i in range(10):
        rr = r if i%2==0 else r*0.42
        a = -math.pi/2 + i*math.pi/5
        pts.append((cx+rr*math.cos(a), cy+rr*math.sin(a)))
    d.polygon(pts, fill=fill)

def motif(size, bg, mono=False, scale=1.0):
    im = Image.new('RGBA',(size,size), bg)
    d = ImageDraw.Draw(im)
    k = size/1024*scale; ox = size/2 - 512*k; oy = size/2 - 512*k
    P = lambda x,y:(ox+x*k, oy+y*k)
    col = (lambda c: (255,255,255,255)) if mono else (lambda c: c)
    # papiers roulés
    for (x,y,rot,c) in [(410,520,-58,(255,253,246)),(515,490,-8,(255,250,235)),(615,525,52,(255,253,246))]:
        w,h=int(90*k),int(230*k)
        pap = Image.new('RGBA',(w,h),(0,0,0,0))
        pd = ImageDraw.Draw(pap)
        pd.rectangle([int(10*k),int(14*k),w-int(10*k),h-int(14*k)], fill=col(c+(255,)), outline=col(GOLD+(255,)), width=max(2,int(5*k)))
        for yy in (0,h-int(28*k)):
            pd.rounded_rectangle([0,yy,w-1,yy+int(28*k)], radius=int(14*k), fill=col(GOLD+(255,)))
        pap = pap.rotate(rot, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(pap, (int(P(x,y)[0]-pap.width/2), int(P(x,y)[1]-pap.height/2)))
    # bol
    d.pieslice([*P(232,330),*P(792,830)], 0, 180, fill=col(WHITE+(255,)), outline=col(EDGE+(255,)), width=max(2,int(10*k)))
    d.ellipse([*P(232,545),*P(792,615)], outline=col(EDGE+(255,)), width=max(2,int(10*k)))
    d.rounded_rectangle([*P(430,820),*P(594,850)], radius=int(12*k), fill=col(EDGE+(255,)))
    # étoile
    star(d, *P(512,250), 95*k, col(GOLD+(255,)))
    return im

icon = motif(S, BEIGE+(255,)).convert('RGB'); icon.save(f'{out}/icon.png')
motif(S, (0,0,0,0), scale=0.72).save(f'{out}/android-icon-foreground.png')
Image.new('RGBA',(S,S),BEIGE+(255,)).save(f'{out}/android-icon-background.png')
m = motif(S,(0,0,0,0),mono=True,scale=0.72); m.save(f'{out}/android-icon-monochrome.png')
motif(S,(0,0,0,0)).save(f'{out}/splash-icon.png')
icon.resize((48,48), Image.LANCZOS).save(f'{out}/favicon.png')
print('ok')
