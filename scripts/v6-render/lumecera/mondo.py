import cv2,numpy as np
from PIL import Image
B='/tmp/claude-0/s/628897985262/scratchpad/v6/lumecera/'; M='/home/user/website3d/sites/lumecera/media/'
k=1.4
s=cv2.resize(cv2.imread(B+'stanza_spenta.png'),(int(1500*k),int(1000*k)),interpolation=cv2.INTER_AREA).astype(np.float32)
L,T=int(700*k),int(750*k); H,W=s.shape[:2]
out=np.zeros((T+H,L+W,3),np.float32); out[T:,L:]=s
def bl(a,g): return cv2.GaussianBlur(a,(0,0),g)
# sinistra: specchio della fascia libera (0..285) con bassa frequenza che si distende
n=int(285*k); fascia=s[:,:n]; lo=bl(s,28)[:,:n]; hi=fascia-lo
col=lo[:,:int(25*k)].mean(1,keepdims=True)
r=np.zeros((H,L,3),np.float32)
for x in range(L):
    d=L-1-x; q=d%(2*n); q=q if q<n else 2*n-1-q
    a=min(1,d/(170.*k)); r[:,x]=hi[:,q]+(lo[:,min(q,n-1)]*(1-a)+col[:,0]*a)
out[T:,:L]=r
# sopra: muro libero (0..600, 0..470) specchiato, con la bassa frequenza della prima riga
riga=bl(out[T:T+int(60*k)],24)[:int(10*k)].mean(0,keepdims=True); riga=cv2.GaussianBlur(riga,(0,0),60,borderType=cv2.BORDER_REPLICATE) if False else np.repeat(riga,1,0)
kk=np.ones(301)/301; riga=np.stack([np.convolve(np.pad(riga[0,:,c],150,'edge'),kk,'valid') for c in range(3)],1)[None]
P=s[:int(460*k),:int(590*k)]; hp=P-bl(P,30); ph,pw=hp.shape[:2]
yy=np.arange(T); xx=np.arange(L+W)
def spec(v,n): v=v%(2*n); return np.where(v<n,v,2*n-1-v)
up=riga+hp[np.ix_(spec(yy,ph),spec(xx+int(170*k),pw))]
f=int(70*k)
out[:T]=up
# raccordo morbido tra muro aggiunto e fotografia (sopra le fiamme non c'e' nulla)
for i in range(f):
    a=i/f; y=T+i; orig=out[y].copy(); agg=(riga[0]+hp[i%ph][spec(xx+int(170*k),pw)])
    m=np.ones(L+W,np.float32)*a
    for cx in (668,1040):
        dx=np.abs(np.arange(L+W)-L-cx*k)/k; m=np.maximum(m,np.clip(1-(dx-45)/30,0,1)*0)
    out[y]=orig*m[:,None]+agg*(1-m[:,None])
o=np.clip(out,0,255).astype(np.uint8)
def sv(a,n,q): Image.fromarray(a[...,::-1]).save(M+n,quality=q,method=6)
a=o[T-int(130*k):]; print('g',a.shape); sv(a,'stanza.webp',84)
b=o[:,L+int(540*k):]; b=cv2.resize(b,None,fx=1.15/k,fy=1.15/k,interpolation=cv2.INTER_AREA); print('p',b.shape); sv(b,'stanza-p.webp',82)
cv2.imwrite(B+'mondo.jpg',cv2.resize(o,None,fx=.42,fy=.42))
