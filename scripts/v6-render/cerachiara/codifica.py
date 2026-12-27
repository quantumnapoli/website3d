# codifica.py : porta nel sito i render (finali se ci sono, altrimenti le prove) e misura il telaio dell'ultimo fotogramma
from PIL import Image
import numpy as np, os, json, sys, cv2
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cerachiara/'; M='/home/user/website3d/sites/cerachiara/media/'
def scala(im,size): # ridimensiona con l'alfa premoltiplicata: niente frange sui bordi
    a=np.asarray(im.convert('RGBA')).astype(np.float32)/255; a[...,:3]*=a[...,3:]; f=cv2.INTER_CUBIC if size[0]>im.width else cv2.INTER_AREA; a=cv2.GaussianBlur(a,(0,0),.75) if size[0]>im.width else a
    b=np.clip(cv2.resize(a,size,interpolation=f),0,1); k=np.maximum(b[...,3:],1/255); b[...,:3]=np.clip(b[...,:3]/k,0,1); return Image.fromarray((b*255+.5).astype(np.uint8),'RGBA')
os.makedirs(M+'arnia',exist_ok=True); st={}; R={}
def apri(*c):
    for p in c:
        if os.path.exists(B+p):
            try: im=Image.open(B+p); im.load(); return im,p
            except Exception: pass
    return None,None
for s,(fin,an,size) in {'g':('fin/g','ante',(1400,875)),'p':('fin/p','antep',(720,1120))}.items():
    os.makedirs(M+'arnia/'+s,exist_ok=True); L={}
    for i in range(40):
        im,p=apri(f'{fin}/{i:03d}.png',f'{an}/{i:03d}.png')
        if im: L[i]=(im.convert('RGBA'),p)
    if not L: continue
    for i in range(40):
        k=i if i in L else min(L,key=lambda j:abs(j-i)); im,p=L[k]; st[p.split('/')[0]+'/'+s]=st.get(p.split('/')[0]+'/'+s,0)+(i in L)
        scala(im,size).save(f'{M}arnia/{s}/{i:02d}.webp',quality=74,method=4)
    a=np.array(L[max(L)][0])[...,3]>150; ys=np.where(a.sum(1)>a.shape[1]*.85)[0]; xs=np.where(a.sum(0)>3)[0]; h,w=a.shape; R[s]=[max(L),float(xs[0]/w),float(ys[0]/h),float((xs[-1]+1-xs[0])/w)]
def livelli(im):
    a=np.asarray(im.convert('RGB')).astype(np.float32); h,w=a.shape[:2]; X,Y=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h)); k=np.clip(np.minimum(np.minimum(X,1-X)/.07,(1-Y)/.05),0,1)[...,None]
    return Image.fromarray(np.clip(255+(a*255/247-255)*k,0,255).astype(np.uint8)) # l'ombra sfuma prima del bordo
import cv2
XX,YY=np.meshgrid(np.linspace(0,1,900),np.linspace(0,1,1146))
def miele(im): # dove si vede il miele: la zona colorata, senza i bordi grigi del vetro
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255; s=(a.max(2)-a.min(2))/(a.max(2)+.05); k=((s>.13)&(YY>.28)&(YY<.95)).astype(np.uint8); k=cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((41,41),np.uint8)); cv2.drawContours(k,cv2.findContours(k,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],-1,1,-1); return cv2.GaussianBlur(k.astype(np.float32),(0,0),2.2)*.96
TINTA={'trifoglio':(1.02,.98,.8),'lavanda':(1.0,.96,.62),'millefiori':(.98,.9,.42),'bosco':(.78,.58,.36)}
def tinta(im,h,n): # porta il miele al colore della sua scheda, lasciando vetro ed etichetta come sono
    a=np.asarray(im.convert('RGB')).astype(np.float32); et=(np.asarray(m)/255*(('nudo' not in n)))[...,None] if NUDO[0] is False else 0
    k=(h[...,None])*(1-et); return Image.fromarray(np.clip(a*(1-k+k*np.array(TINTA[n],np.float32)),0,255).astype(np.uint8))
NUDO=[False]
W=(900,1146); m,_=apri('fin/vasi/maschera.png','prove/maschera.png'); m=Image.fromarray(cv2.erode(np.array(m.convert('RGBA').split()[3].resize(W,Image.LANCZOS)),np.ones((3,3),np.uint8)))
for n in ['vuoto','trifoglio','lavanda','millefiori','bosco','nudo-trifoglio','nudo-lavanda','nudo-millefiori','nudo-bosco']:
    im,p=apri(f'fin/vasi/{n}.png',f'prove/{n}.png'); st[p.split('/')[0]]=st.get(p.split('/')[0],0)+1; im=livelli(im.resize(W,Image.LANCZOS))
    if n=='vuoto': im.save(M+'vaso-vuoto.webp',quality=84,method=6); continue
    h=miele(im); nudo='-' in n; NUDO[0]=nudo; im=tinta(im,h,n.split('-')[-1])
    if not nudo: im.save(f'{M}vaso-{n}.webp',quality=84,method=6); h=np.maximum(h*(YY<.46)+h*(YY>.8),np.asarray(m)/255)
    o=im.convert('RGBA'); o.putalpha(Image.fromarray((h*255).astype(np.uint8))); o.save(f'{M}vaso-{n}'+('' if nudo else '-sopra')+'.webp',quality=84,method=6,exact=True)
for c in ['7fa765','d9573c','5b7fc7','f0b23a']:
    im,p=apri(f'fin/adoz{c}/000.png',f'ante-adoz{c}/000.png')
    if im: scala(im,(960,960)).save(f'{M}arnia-{c}.webp',quality=82,method=6)
print(st,R)
