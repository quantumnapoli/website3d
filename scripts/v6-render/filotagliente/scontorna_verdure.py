# Scontorna verdure intere e sezioni dalle due foto Envato e scrive i webp finali.
# Uso: python3 -I scontorna_verdure.py <verdure.jpg> <sezioni.jpg> <cartella coltelli png> <cartella media>
import cv2, numpy as np, sys, json
from PIL import Image
v,s,col,med=sys.argv[1:5]
def salva(rgba,nome,w,q=86):
    h=round(rgba.shape[0]*w/rgba.shape[1])
    a=rgba[...,3:].astype(np.float32)/255; p=np.dstack([rgba[...,:3]*a,rgba[...,3]]).astype(np.float32)
    p=cv2.resize(p,(w,h),interpolation=cv2.INTER_AREA); al=np.clip(p[...,3:]/255,1e-3,1)
    o=np.dstack([np.clip(p[...,:3]/al,0,255),p[...,3]]).astype(np.uint8)
    Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save(f'{med}/{nome}.webp',quality=q,method=6)
    print(nome,w,h)
def taglia(im,box,sat,scuro,sfuma=1.6,erodi=2,chiudi=9):
    x0,y0,x1,y1=box; c=im[y0:y1,x0:x1]; hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV)
    m=((hsv[...,1]>sat)|(hsv[...,2]<scuro)).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(chiudi,chiudi)))
    cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    k=max(range(len(cs)),key=lambda i:cv2.contourArea(cs[i]) if h[0][i][3]<0 else 0)
    o=np.zeros_like(m); cv2.drawContours(o,cs,k,1,-1)
    if nome=='rosmarino':
        for i in range(len(cs)):
            if h[0][i][3]==k and cv2.contourArea(cs[i])>60: cv2.drawContours(o,cs,i,0,-1)
    a=cv2.GaussianBlur(cv2.erode(o,None,iterations=erodi).astype(np.float32),(0,0),sfuma)
    ys,xs=np.where(o>0); r=np.dstack([c,(np.clip(a*1.15-.05,0,1)*255).astype(np.uint8)])
    return r[max(0,ys.min()-3):ys.max()+4,max(0,xs.min()-3):xs.max()+4]
im=cv2.imread(v); f=5940/1400
for nome,b,w in [('cetriolo',(195,20,1175,212),1800),('carota',(235,1012,1250,1245),1800),('peperone',(728,200,1300,600),1100),('giallo',(805,598,1300,1012),900),('cipolla',(385,298,740,640),820),('aglio',(385,700,625,952),420),('rosmarino',(5,212,385,1025),560)]:
    salva(taglia(im,[int(q*f) for q in b],14,232),nome,w,84)
im=cv2.imread(s); f=9955/1400
for nome,b,w,sa,sc in [('f-cetriolo',(20,25,222,218),460,26,120),('f-bietola',(240,20,465,235),420,60,120),('f-carota',(490,30,665,205),460,60,120),('f-peperone',(1148,18,1376,235),560,95,110),('f-cipolla',(28,232,248,440),460,15,120),('f-pomodoro',(698,232,908,440),460,45,120),('rucola',(275,248,435,440),320,60,120),('broccolo',(918,22,1125,220),420,50,120),('spinacio',(1215,262,1366,430),340,60,120)]:
    salva(taglia(im,[int(q*f) for q in b],sa,sc,2,3,25),nome,w,86)
for n,w in [('cuoco',2200),('filetto',1700),('pane',1700),('multiuso',1200),('spelucchino',1100)]:
    salva(cv2.imread(f'{col}/{n}.png',-1),n,w,86)
