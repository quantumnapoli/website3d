# pezzi.py: dalle foto scontornate ai file del sito. Solo ritagli, bilanciamento del bianco e ricoloritura con maschere.
import sys, numpy as np, cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
W='/tmp/claude-0/s/628897985262/scratchpad/v6/montezucchero/'; O=W+'out/'
apri=lambda n:np.asarray(Image.open(W+f'foto/{n}.png').convert('RGBA'),np.float32)/255
def salva(a,n,h=None,w=None,q=86):
    im=Image.fromarray((a.clip(0,1)*255+.5).astype(np.uint8)); im=im.crop(im.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox())
    if h and im.height>h: im=im.resize((round(im.width*h/im.height),h),3)
    if w and im.width>w: im=im.resize((w,round(im.height*w/im.width)),3)
    im.save(O+n+'.webp',quality=q,alpha_quality=90,method=5); import os; print(n,im.size,os.path.getsize(O+n+'.webp')//1024,'KB'); return im.size
sfuma=lambda m,s:cv2.GaussianBlur(m.astype(np.float32),(0,0),s)
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(((x-a)/(b-a)).clip(0,1))
def bianco(a,k): a=a.copy(); a[...,:3]*=np.array(k,np.float32); return a
def ell(sh,cx,cy,rx,ry):
    y,x=np.mgrid[:sh[0],:sh[1]].astype(np.float32); r=np.hypot((x-cx)/rx,(y-cy)/ry); return ((1-r)*min(rx,ry)*1.0+.5).clip(0,1)
# decontamina: sul bordo il bianco del fondo schiarisce; si scurisce solo dove serve
def bordo(a):
    al=a[...,3:4]; solido=(al[...,0]>.985).astype(np.uint8); d=cv2.erode(solido,np.ones((5,5),np.uint8)); w=sfuma(d,4)[...,None]; c=cv2.GaussianBlur(a[...,:3]*d[...,None],(0,0),4)/np.maximum(w,1e-3); t=(1-d[...,None])*(w>.02); a=a.copy(); a[...,:3]=a[...,:3]*(1-t)+np.minimum(a[...,:3],c*1.04)*t; return a

# ── torte ──
def pist():
    a=apri('pist')[242:1959,143:1793]; h,w=a.shape[:2]; y,x=np.mgrid[:h,:w].astype(np.float32); b=ell((h,w),955,1040,690,152)
    sx=np.interp(y,[0,330,420,1040],[250,290,314,326]); dx=np.interp(y,[0,330,1000],[1660,1648,1592]); corpo=((x>sx)&(x<dx)&(y<1040)).astype(np.float32); al=np.maximum(np.minimum(sfuma(corpo,1.1),np.where(y>900,1,a[...,3])),np.where(y>900,b,0)); a[...,3]=al; return bordo(a)
def frutti():
    a=apri('frutti')[613:2200,29:1327]; h,w=a.shape[:2]; y,x=np.mgrid[:h,:w]; b=ell((h,w),720,832,572,184); cake=((x>240)&(x<1170)).astype(np.float32); al=np.where(y<650,1,np.maximum(b,cake*(y<832))); a[...,3]*=sfuma(al,.8); return bordo(bianco(a,[1.03,1.0,.955]))[:1060]
def due(): return bordo(bianco(apri('due'),[1.045,1.0,.945]))
def cara(): return bordo(bianco(apri('cara'),[1.015,1.0,.97]))
def nozze(): return bordo(bianco(apri('nozze3'),[1.02,1.01,.995]))

# ── maschere e colori ──
lum=lambda c:c@np.array([.3,.59,.11],np.float32)
def rampa(L,p): # p: lista (posizione, colore esadecimale)
    P=[q[0] for q in p]; C=np.array([[int(q[1][i:i+2],16)/255 for i in (1,3,5)] for q in p]); return np.stack([np.interp(L,P,C[:,k]) for k in range(3)],-1).astype(np.float32)
CREME={'panna':None,'pistacchio':([.80,.815,.50],1.0),'cacao':([.66,.47,.36],1.0),'limone':([1.0,.925,.65],1.0)}
def crema(a,m,c):
    if CREME[c] is None: return a
    k,g=CREME[c]; o=a.copy(); L=lum(a[...,:3])[...,None]; t=a[...,:3]*np.array(k,np.float32); t=t*(1+.10*(L-.5)); o[...,:3]=a[...,:3]*(1-m[...,None])+t*m[...,None]; return o
def cola(a,m,r,lo,hi):
    L=lum(a[...,:3]); t=((L-lo)/(hi-lo)).clip(0,1); o=a.copy(); o[...,:3]=a[...,:3]*(1-m[...,None])+rampa(t,r)*m[...,None]; return o
CARAMELLO=[(0,'#6d2c08'),(.25,'#a9560f'),(.5,'#cf7c22'),(.75,'#eaa850'),(1,'#ffe9c6')]
FONDENTE=[(0,'#1c0c07'),(.3,'#31180f'),(.6,'#4d2a1c'),(.85,'#8a5f4c'),(1,'#f0dccf')]
def maschere_scura(a,sopra):
    c=a[...,:3]; L=lum(c); R,G,B=c[...,0],c[...,1],c[...,2]; mx,mn=c.max(-1),c.min(-1); s=(mx-mn)/np.maximum(mx,.02)
    y=np.mgrid[:a.shape[0],:a.shape[1]][0]
    choc=(1-sm(L,.40,.66)); frutto=np.zeros_like(L)
    ros=((R-np.maximum(G,B))>.22)|((G-R)>.015)|((B-R)>.012)|((R>.42)&(s>.55)); ros=cv2.morphologyEx(ros.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    return choc,ros.astype(np.float32),L,s,y
def poli(sh,pts,s=1.2):
    m=np.zeros(sh,np.uint8); cv2.fillPoly(m,[np.array(p,np.int32) for p in pts],255); return sfuma(m/255.,s)
