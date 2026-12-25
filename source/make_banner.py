# Builds banner.svg from the three traditional portraits: cut out, given one print treatment, for the top bar.
import sys,math,base64,io
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
SRC,OUT=sys.argv[1:3]
P={
"dik":("Muthuswami_Diks.img",2.226,20,40,"325,36 355,44 372,65 376,90 379,110 372,130 364,140 358,160 365,172 395,176 420,174 445,185 465,205 480,232 500,226 520,212 545,215 565,212 580,222 610,232 632,232 642,222 638,208 620,212 600,216 588,205 592,192 606,186 625,182 640,186 660,190 655,200 662,225 655,248 635,262 605,265 580,258 562,262 545,272 538,290 548,320 546,345 532,375 520,395 545,412 553,440 545,465 520,488 500,510 470,528 430,535 405,540 370,560 320,574 270,568 225,560 205,540 205,525 213,515 185,503 150,535 110,542 70,530 40,505 30,475 35,445 60,420 90,400 112,395 122,375 145,370 180,365 204,345 208,300 214,250 222,215 245,195 280,180 298,165 297,145 285,132 275,115 275,95 278,70 295,45",[]),
"tya":("Tyagaraja_1961.img",2.4,90,110,"505,200 505,165 520,125 545,95 590,80 640,82 700,93 760,100 795,108 815,135 820,175 812,225 800,260 790,300 770,340 750,375 743,400 745,430 765,455 800,480 850,500 895,520 935,555 965,595 990,650 1005,700 1015,760 1028,840 1035,920 1055,980 1100,1035 1160,1080 1225,1110 1290,1110 1300,1140 1290,1180 1270,1240 1240,1290 1200,1320 1140,1330 1050,1335 960,1345 860,1350 790,1345 700,1345 620,1330 540,1330 440,1335 330,1325 240,1320 190,1300 140,1265 105,1225 92,1190 100,1150 130,1110 190,1090 250,1040 300,1000 345,965 325,930 305,880 310,820 330,775 365,735 385,680 405,610 430,570 480,530 540,505 600,485 605,465 570,455 545,430 530,390 518,330 512,270",[]),
"shy":("Shyama_Shastri_.img",2.41,60,30,"120,35 150,25 175,32 182,55 178,85 160,100 146,110 148,150 140,165 139,235 137,300 134,340 138,380 146,415 165,385 185,345 205,325 225,312 240,302 252,285 320,285 330,292 345,298 375,305 385,335 410,350 445,385 480,425 495,460 500,510 492,560 480,610 490,620 515,640 527,665 520,700 500,725 450,745 430,755 415,785 380,788 360,812 320,815 300,828 250,825 190,825 140,815 95,795 65,770 55,735 45,700 10,650 -15,600 -30,560 -25,530 -5,510 25,503 55,505 75,495 90,480 92,420 92,340 80,315 75,280 85,250 100,238 105,165 85,150 80,130 100,122 118,120 125,100 110,75 110,50",["405,440 440,490 443,560 437,578 422,520"]),
}
K=4
# Shyama Shastri's head, traced closely (tenths of a source pixel from 135,85) so that his profile survives.
HEAD=[(430,110),(340,140),(295,200),(262,265),(245,305),(200,345),(158,388),(178,425),(178,455),(165,505),(178,540),(180,585),(215,630),(265,690),(290,720),(330,780),(630,780),(622,700),(672,610),(728,535),(768,488),(790,545),(810,555),(805,510),(800,460),(790,440),(803,370),(800,300),(770,220),(700,150),(610,115),(520,105)]
STOPS=[(0,(42,24,18)),(.28,(104,34,20)),(.52,(168,84,48)),(.74,(226,170,112)),(.9,(252,234,206)),(1,(255,248,234))]
def pts(s,z,x0,y0,ox,oy): return [((x0+float(a)/z-ox)*K,(y0+float(b)/z-oy)*K) for a,b in (p.split(",") for p in s.split())]
def fig(k):
    global K; K=2 if k=="tya" else 4  # the 1961 stamp is a larger scan
    f,z,x0,y0,poly,holes=P[k]; im=Image.open(f"{SRC}/{f}").convert("RGB")
    raw=[(x0+float(a)/z,y0+float(b)/z) for a,b in (p.split(",") for p in poly.split())]
    ox,oy=int(min(p[0] for p in raw))-3,int(min(p[1] for p in raw))-3; ex,ey=int(max(p[0] for p in raw))+4,int(max(p[1] for p in raw))+4
    im=im.crop((ox,oy,ex,ey)); im=im.resize((im.width*K,im.height*K),Image.BICUBIC)
    m=Image.new("L",im.size,0); d=ImageDraw.Draw(m); d.polygon(pts(poly,z,x0,y0,ox,oy),fill=255)
    for h in holes: d.polygon(pts(h,z,x0,y0,ox,oy),fill=0)
    m=np.asarray(m.filter(ImageFilter.GaussianBlur(11 if K==4 else 5)),float)/255; m=np.clip((m-.5)*7+.5,0,1)
    if k=="shy":
        h=Image.new("L",im.size,0); ImageDraw.Draw(h).polygon([((135+x/10-ox)*K,(85+y/10-oy)*K) for x,y in HEAD],fill=255)
        m=np.maximum(m,np.clip((np.asarray(h.filter(ImageFilter.GaussianBlur(2.2)),float)/255-.5)*2.5+.5,0,1)); face=nd.gaussian_filter(np.asarray(h,float)/255,5)
    a=np.asarray(im,float)/255; g=a@np.array([.75,.25,0] if k=="tya" else [.3,.55,.15])
    g=nd.gaussian_filter(g,{"dik":3.4,"tya":2.3,"shy":3.6}[k])
    lo,hi=np.percentile(g[m>.9],[1.5,97]); g=np.clip((g-lo)/(hi-lo),0,1)
    big=nd.gaussian_filter(g,40); g=np.clip(g+.7*(g-nd.gaussian_filter(g,14))+.18*(.5-big),0,1)
    # gentle tone steps, like a lithograph
    if k=="tya":
        f=nd.median_filter(a@np.array([.75,.25,0]),7); f=nd.gaussian_filter(f,1.7)
        lo,hi=np.percentile(f[m>.9],[.6,98.5]); f=np.clip((f-lo)/(hi-lo),0,1)
        f=np.clip(f+.45*(f-nd.gaussian_filter(f,8)),0,1); g=f**1.12
    n=6; q=g*n; r=q-np.floor(q); g2=(np.floor(q)+np.clip((r-.5)*3+.5,0,1))/n; g=.15*g2+.85*g
    if k=="shy":  # softer on the face: no tone steps, light sharpening, red-weighted so the beard shadow stays a shadow
        f=nd.gaussian_filter(a@np.array([.5,.45,.05]),2.6); f=np.clip((f-.2)/.78,0,1)**1.75; f=np.clip(f+.9*(f-nd.gaussian_filter(f,9)),0,1); g=g*(1-face)+f*face
    c=np.stack([np.interp(g,[s[0] for s in STOPS],[s[1][i] for s in STOPS]) for i in range(3)],-1)
    return Image.fromarray(np.dstack([c,m*255]).round().astype("uint8"))
def wave(y,a,l,ph):
    return "M"+" L".join(f"{x} {y+a*math.sin(2*math.pi*x/l+ph)*(0.65+0.35*math.cos(2*math.pi*(x-800)/1600)):.1f}" for x in range(-1600,3201,20))
fill=lambda y,a,l,ph,c:f'<path d="{wave(y,a,l,ph)} L3200 440 L-1600 440Z" fill="{c}"/>'
def place(k,cx,base,s):
    i=fig(k); w,h=i.width/K*s,i.height/K*s; b=io.BytesIO()
    t=i.resize((round(w*2),round(h*2)),Image.LANCZOS); t.save(b,"WEBP",quality=86,method=6); i.save(f"{SRC}/../cut_{k}.png")
    print(k,round(w),round(h),"x",round(cx-w/2),round(cx+w/2),"top",round(base-h),len(b.getvalue()))
    return f'<image x="{cx-w/2:.1f}" y="{base-h:.1f}" width="{w:.1f}" height="{h:.1f}" href="data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}"/>'
back="".join(f'<path d="{wave(330-i*13,7+i*1.5,533,.5+i*.35)}" fill="none" stroke="{c}" stroke-width="{2.6-i*.3}"/>' for i,c in enumerate(["#dcae63","#e3bd80","#e9cb9b","#efd9b8","#f4e6d0"]))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="306 12 962 372" role="img">
<title>Muthuswami Dikshitar, Tyagaraja and Shyama Shastri, after traditional portraits</title>
{place("dik",498,386,1.24)}
{place("shy",1118,388,1.09)}
{place("tya",808,390,.60)}
</svg>'''
open(OUT,"w",encoding="utf8",newline="\n").write(svg)
