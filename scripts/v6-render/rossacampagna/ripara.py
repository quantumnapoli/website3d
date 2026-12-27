# corregge la sagoma dei pomodori interi: buccia = inviluppo convesso liscio, buchi nei riflessi riempiti con la buccia vicina
import numpy as np,cv2
from PIL import Image
B='/tmp/claude-0/s/628897985262/scratchpad/v6/rossacampagna/rit/'
for i in (1,2,3,4):
    try: im=Image.open(B+f'orig-pom{i}.png')
    except Exception: im=Image.open(B+f'pom{i}.png'); im.save(B+f'orig-pom{i}.png')
    a=np.asarray(im).astype('f4'); r,g,b,A=[a[...,k] for k in range(4)]; H,W=A.shape
    rosso=((A>235)&(r>g*1.35)&(r>90)).astype('u1'); rosso=cv2.morphologyEx(rosso,cv2.MORPH_OPEN,np.ones((9,9),'u1'))
    n,l,s,_=cv2.connectedComponentsWithStats(rosso); 
    for k in range(1,n):
        if s[k,4]<H*W*.002: rosso[l==k]=0
    p=cv2.findNonZero(rosso); h=cv2.convexHull(p); m=np.zeros((H,W),'u1'); cv2.fillPoly(m,[h],255)
    m=np.pad(m,60); m=cv2.GaussianBlur(m,(0,0),14); m=((m>140)*255).astype('u1'); m=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))); m=cv2.GaussianBlur(m,(0,0),1.6)[60:-60,60:-60].astype('f4')
    verde=((g>r*1.02)&(A>60))|((A>60)&(r<100)&(m<40)); V=cv2.dilate(verde.astype('u1'),np.ones((3,3),'u1')); V=cv2.GaussianBlur(V.astype('f4'),(0,0),.8)
    nota=(cv2.erode(((A>245)&(r>g*1.3)).astype('u1'),np.ones((7,7),'u1'))>0); manca=((m>2)&~nota&(V<.05)).astype('u1')
    manca=((m>2)&(A<250)).astype('u1'); manca=cv2.dilate(manca,np.ones((9,9),'u1'))*(m>2); manca[verde]=0
    k=3; pic=cv2.resize(a[...,:3],(W//k,H//k),interpolation=cv2.INTER_AREA).clip(0,255).astype('u1'); bl=cv2.dilate(cv2.resize(((manca>0)|(m<2)|verde|(A<250)).astype('u1'),(W//k,H//k),interpolation=cv2.INTER_NEAREST),np.ones((3,3),'u1'))
    out=cv2.GaussianBlur(cv2.inpaint(pic,bl,5,cv2.INPAINT_TELEA),(0,0),2); out=cv2.resize(out,(W,H),interpolation=cv2.INTER_CUBIC).astype('f4'); out+=np.random.default_rng(1).normal(0,2.2,(H,W,1))
    f=cv2.GaussianBlur(manca.astype('f4'),(0,0),4)[...,None].clip(0,1); f=np.maximum(f,manca[...,None]*1.0); f*=(1-V[...,None].clip(0,1)); C=a[...,:3]*(1-f)+out*f
    AA=np.maximum(m,np.where(verde,A,0)); q=np.dstack([C,AA]).clip(0,255).astype('u1'); Image.fromarray(q,'RGBA').save(B+f'pom{i}.png'); print(i,manca.mean())
