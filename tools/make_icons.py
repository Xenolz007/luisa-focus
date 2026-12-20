from PIL import Image, ImageDraw, ImageFilter
import math, sys
def draw(size, maskable=False):
    S = size*4
    im = Image.new("RGB", (S, S), "#FAF7F2")
    d = ImageDraw.Draw(im)
    # Verlauf Altrosa -> Lavendel
    top, bot = (216,167,177), (197,185,220)
    for y in range(S):
        t = y/S
        d.line([(0,y),(S,y)], fill=tuple(int(top[i]*(1-t)+bot[i]*t) for i in range(3)))
    s = S*(0.78 if maskable else 1.0); o = (S-s)/2
    def P(x,y): return (o+x*s, o+y*s)
    # Sterne
    for (x,y,r) in [(.2,.2,.018),(.8,.16,.014),(.84,.5,.012),(.14,.55,.012)]:
        cx,cy = P(x,y); rr = r*s
        d.polygon([(cx,cy-rr*2),(cx+rr*.6,cy-rr*.6),(cx+rr*2,cy),(cx+rr*.6,cy+rr*.6),(cx,cy+rr*2),(cx-rr*.6,cy+rr*.6),(cx-rr*2,cy),(cx-rr*.6,cy-rr*.6)], fill="#FAF7F2")
    # Fokus-Ring
    cx,cy = P(.5,.46); R = .27*s; w = .05*s
    d.ellipse([cx-R,cy-R,cx+R,cy+R], outline="#FAF7F2", width=int(w))
    d.arc([cx-R,cy-R,cx+R,cy+R], start=-90, end=170, fill="#5E7059", width=int(w))
    # Buch im Ring
    bw,bh = .14*s,.085*s
    d.rounded_rectangle([cx-bw,cy-bh*.6,cx-.012*s,cy+bh*.8], radius=int(.015*s), fill="#FAF7F2")
    d.rounded_rectangle([cx+.012*s,cy-bh*.6,cx+bw,cy+bh*.8], radius=int(.015*s), fill="#FFFFFF")
    # Sprössling
    d.line([cx,cy-bh*.6,cx,cy-bh*1.5], fill="#5E7059", width=int(.014*s))
    d.ellipse([cx-.07*s,cy-bh*1.9,cx,cy-bh*1.35], fill="#A8B5A2")
    d.ellipse([cx,cy-bh*1.75,cx+.065*s,cy-bh*1.3], fill="#7E8F79")
    # Herz
    hx,hy = P(.5,.84); hs=.04*s
    d.ellipse([hx-hs*1.7,hy-hs*1.2,hx,hy+hs*.5], fill="#FAF7F2"); d.ellipse([hx,hy-hs*1.2,hx+hs*1.7,hy+hs*.5], fill="#FAF7F2")
    d.polygon([(hx-hs*1.65,hy-hs*.2),(hx+hs*1.65,hy-hs*.2),(hx,hy+hs*1.9)], fill="#FAF7F2")
    return im.resize((size,size), Image.LANCZOS)
out="site/app/icons/"
draw(512).save(out+"icon-512.png"); draw(192).save(out+"icon-192.png")
draw(180).save(out+"apple-touch-icon.png"); draw(512, True).save(out+"icon-maskable-512.png")
draw(1024).save("site/icon-1024.png")
