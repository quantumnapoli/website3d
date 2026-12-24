import cv2,numpy as np
B='/tmp/claude-0/s/628897985262/scratchpad/v6/lumecera/'; M='/home/user/website3d/sites/lumecera/media/'
im=cv2.imread(B+'dl/stanza/a.jpg'); H,W=2000,3000
im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA); k=2
# fiamme: (cx,ytop,ybase,rx, stoppino punti)
F=[(402,508,580,14,[(410,591),(404,576),(401,573)]),(674,62,148,17,[(668,160),(668,146),(675,139)]),(802,552,618,18,[(797,633),(803,620),(813,613)]),(884,570,622,14,[(889,627),(888,622)]),(1040,70,152,22,[(1044,165),(1041,143),(1033,136)]),(1312,320,376,14,[(1311,388),(1307,374)])]
import sys
out=im.copy()
for cx,y0,y1,rx,w in F:
    m=np.zeros((H,W),np.uint8)
    cv2.ellipse(m,(cx*k,(y0+y1)*k//2+4),(int(rx*k*1.45),int((y1-y0)*k*.66)),0,0,360,255,-1)
    keep=np.zeros((H,W),np.uint8)
    # zona stoppino scuro da tenere
    sub=im.astype(int).max(2)
    x0,x1=cx-30,cx+30
    box=np.zeros((H,W),bool); box[(y1-14)*k:(y1+18)*k,x0*k:x1*k]=True
    dark=(sub<118)&box
    keep[dark]=255; keep=cv2.dilate(keep,np.ones((3,3),np.uint8))
    m[keep>0]=0
    # sotto il bordo della cera non si tocca
    m[(w[0][1]-6)*k:]=0
    # clone del muro: finestra accanto a sinistra o destra, con raccordo di bassa frequenza
    a=(y0-30)*k; a=max(a,0); b=(w[0][1])*k
    ww=60*k
    best=None
    for dx in (-90,90,-120,120,-75,75):
        s0=(cx+dx)*k-ww//2
        if s0<0 or s0+ww>W: continue
        p=im[a:b,s0:s0+ww]; sc=p.std()
        if best is None or sc<best[0]: best=(sc,s0)
    src=im[a:b,best[1]:best[1]+ww].astype(np.float32)
    dst=out[a:b,cx*k-ww//2:cx*k+ww//2].astype(np.float32)
    mm=m[a:b,cx*k-ww//2:cx*k+ww//2]
    kd=cv2.dilate(keep[a:b,cx*k-ww//2:cx*k+ww//2],np.ones((17,17),np.uint8)); kd[(w[0][1]*k-a)-14:]=0
    mi=cv2.bitwise_or(mm,kd)
    base=cv2.inpaint(cv2.resize(dst.astype(np.uint8),None,fx=.25,fy=.25),(cv2.resize(cv2.dilate(mi,np.ones((9,9),np.uint8)),None,fx=.25,fy=.25,interpolation=cv2.INTER_NEAREST)>0).astype(np.uint8)*255,6,cv2.INPAINT_TELEA)
    base=cv2.GaussianBlur(cv2.resize(base,(dst.shape[1],dst.shape[0]),interpolation=cv2.INTER_CUBIC).astype(np.float32),(0,0),5)
    hi=src-cv2.GaussianBlur(src,(0,0),9)
    al=cv2.GaussianBlur(mm.astype(np.float32)/255,(0,0),2.5)[...,None]
    kk=keep[a:b,cx*k-ww//2:cx*k+ww//2]>0
    al[kk]=0
    r=dst*(1-al)+(base+hi)*al
    out[a:b,cx*k-ww//2:cx*k+ww//2]=np.clip(r,0,255).astype(np.uint8)
cv2.imwrite(B+'stanza_spenta.png',out)
cv2.imwrite(B+'t1.jpg',np.hstack([out[80*0:760,1150:2300]]))
cv2.imwrite(B+'t2.jpg',np.hstack([out[900:1400,640:1100],out[1000:1500,1400:1900],out[560:1060,2400:2800]]))
