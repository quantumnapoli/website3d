import cv2, numpy as np, sys
from PIL import Image
S='/tmp/claude-0/s/628897985262/scratchpad/v6/teatrocorvino/'
def carica(n,h):
    im=cv2.imread(S+f'dl/{n}/f.jpg'); k=h/im.shape[0]; return cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA).astype(np.float32)/255
def sfondo(im,m):
    # fondo stimato: gli stessi pixel di fondo, sfocati e propagati sotto il soggetto
    H,W=m.shape; r=12; w=(~m).astype(np.float32); d=(W//r,H//r)
    n=cv2.resize(im*w[...,None],d,interpolation=cv2.INTER_AREA); e=cv2.resize(w,d,interpolation=cv2.INTER_AREA); s=min(d)/9
    n=cv2.GaussianBlur(n,(0,0),s); e=cv2.GaussianBlur(e,(0,0),s)[...,None]
    return cv2.resize(n/np.maximum(e,1e-3),(W,H),interpolation=cv2.INTER_CUBIC)
def salva(nome,rgb,a,pad=6,maxh=1400,q=86):
    ys,xs=np.where(a>.02); y0,y1,x0,x1=max(0,ys.min()-pad),ys.max()+pad,max(0,xs.min()-pad),xs.max()+pad
    o=np.dstack([rgb[...,::-1],a])[y0:y1,x0:x1]; o=(np.clip(o,0,1)*255).astype(np.uint8); i=Image.fromarray(o,'RGBA')
    if i.height>maxh: i=i.resize((round(i.width*maxh/i.height),maxh),Image.LANCZOS)
    i.save(S+nome+'.webp',quality=q,method=6,alpha_quality=92)
    for c,bg in(('a',(40,50,220)),('b',(255,90,140))):
        t=Image.new('RGBA',i.size,bg+(255,)); t.alpha_composite(i); t.convert('RGB').save(S+f'_{nome}_{c}.jpg')
    print(nome,i.size)
def scuro(nome,h,lo,hi,maxh,q=86):
    im=carica(nome,h); g=im.min(2); bg=sfondo(im,cv2.dilate((g<.86).astype(np.uint8),np.ones((25,25)))>0)
    d=np.clip((bg-im)/np.maximum(bg,.2),0,1).max(2); a=np.clip((d-lo)/(hi-lo),0,1)
    # solo la componente principale, buchi interni pieni dove il soggetto è chiaro
    n,l,st,_=cv2.connectedComponentsWithStats((a>.25).astype(np.uint8)); 
    ok=np.zeros_like(a)
    for i in range(1,n):
        if st[i,4]>h*h*.0006: ok[l==i]=1
    ok=cv2.dilate(ok,np.ones((9,9))); a=a*ok
    return im,bg,a
if 'corvo' in sys.argv:
    im,bg,a=scuro('corvo',2400,.12,.62,1100); 
    # ombre morbide a terra: fuori
    rgb=np.clip((im-bg*(1-a[...,None]))/np.maximum(a[...,None],.05),0,1); salva('corvo',rgb,a,maxh=1300)
if 'attore' in sys.argv:
    im,bg,a=scuro('attore',2600,.05,.22,1500)
    # camicia bianca: riempi i fori racchiusi dal soggetto nella zona del busto
    inv=(a<.5).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(inv); H=a.shape[0]
    for i in range(1,n):
        x,y,w,h,ar=st[i]
        if x>0 and y>0 and ar<H*H*.02: print(x/a.shape[1],y/H,w,h,ar)
    np.save(S+'att.npy',a); rgb=np.clip((im-bg*(1-a[...,None]))/np.maximum(a[...,None],.05),0,1); salva('attore',rgb,a,maxh=1500)
if 'danza' in sys.argv:
    im=carica('danza',2200); hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); 
    m=(hsv[...,1]>.09)|(im.min(2)<.72); m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5))); m=cv2.dilate(m,np.ones((31,31)))>0
    bg=sfondo(im,m); d=np.clip((bg-im)/np.maximum(bg,.2),0,1)
    giallo=(hsv[...,0]>40)&(hsv[...,0]<66)&(hsv[...,1]>.05)
    a=np.clip((d.max(2)-.045)/.55,0,1); np.save(S+'dan.npy',a)
    corpo=(~giallo)&(d.max(2)>.1); corpo=cv2.morphologyEx(corpo.astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7))); corpo=cv2.morphologyEx(corpo,cv2.MORPH_CLOSE,np.ones((25,25)))
    n,l,st,_=cv2.connectedComponentsWithStats(corpo); k=np.zeros_like(a)
    for i in range(1,n):
        if st[i,4]>4000: k[l==i]=1
    k=cv2.GaussianBlur(k,(0,0),1.6); pieno=np.clip((d.max(2)-.05)/.12,0,1)
    a=np.maximum(a,k*pieno); rgb=np.clip((im-bg*(1-a[...,None]))/np.maximum(a[...,None],.08),0,1); salva('danza',rgb,a,maxh=1600)
