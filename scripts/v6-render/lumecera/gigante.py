# Candela gigante: dalla fotografia (Envato 1af9f0a7, licenza 8d9c32eb) al ritaglio con trasparenza; candeline appese rifinite con la stessa cera.
import cv2,numpy as np
from PIL import Image
B='/tmp/claude-0/s/628897985262/scratchpad/v6/lumecera/'; M='/home/user/website3d/sites/lumecera/media/'
def sv(a,n,q):
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)[...,[2,1,0,3]]).save(M+n,quality=q,method=6)
f=cv2.imread(B+'dl/gigante/a.jpg').astype(np.float32)
Y0,Y1,R=840,3440,1180   # finestra: 2360x2600, raggio della candela 1130 -> normalizzato
H=Y1-Y0
# contorno: riempimento della forma, senza fiamma
g=f[Y0:Y1].min(2); m=(g<249).astype(np.uint8); m[:1052-Y0]=0
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8))
c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=np.zeros_like(m); cv2.fillPoly(m,[max(c,key=cv2.contourArea)],255)
# dal colmo in giu' i bordi si raddrizzano e il centro resta a meta'
L=np.array([np.argmax(r>0) for r in m[460:]],float); D=np.array([m.shape[1]-np.argmax(r[::-1]>0) for r in m[460:]],float)
yy=np.arange(460,H); l=np.polyfit(yy,L,2); d=np.polyfit(yy,D,2)
Y=np.arange(H,dtype=float); Yc=np.maximum(Y,460); a=np.polyval(l,Yc); b=np.polyval(d,Yc); cx=(a+b)/2; r=(b-a)/2; print('raggio',r[0],r[-1],'centro',cx[0],cx[-1])
W=2360; X=(np.arange(W)-W/2)/1130
mx=(cx[:,None]+X[None]*r[:,None]).astype(np.float32); my=np.repeat(Y[:,None],W,1).astype(np.float32)
m=cv2.erode(m,np.ones((11,11),np.uint8)); m=cv2.GaussianBlur(m,(0,0),1.6)
p=cv2.remap(f[Y0:Y1],mx,my,cv2.INTER_CUBIC); A=cv2.remap(m,mx,my,cv2.INTER_LINEAR).astype(np.float32)
# lo stoppino vero sopra l'orlo
ox=1400-0; pol=np.array([[1606,884],[1616,868],[1632,862],[1646,870],[1653,888],[1650,912],[1643,930],[1637,990],[1631,1066],[1588,1066],[1594,990],[1597,930],[1600,904]],np.float32)
w=np.zeros(m.shape,np.uint8); cv2.fillPoly(w,[(pol-[0,Y0]).astype(np.int32)],255); w=cv2.GaussianBlur(w,(0,0),2.2)
scuro=np.clip((236-f[Y0:Y1].min(2))/60,0,1); scuro[:, :]=np.maximum(scuro,.0); wa=cv2.remap((w/255*scuro).astype(np.float32),mx,my,cv2.INTER_LINEAR)
nero=np.clip((985-(Y+Y0))/80,0,1)[:,None,None]          # la punta e' bruciata
wc=p*(1-.0*nero); wc=wc*(1-nero)+np.minimum(p,190)*np.array([.22,.24,.30])*nero
su=((Y+Y0)<1062)[:,None]
q=np.where(su[...,None],wc,p); A=np.where(su,np.maximum(A,wa*255),A)
# un poco di contrasto in piu' nelle macchie della cera, solo sul corpo
bl=cv2.GaussianBlur(p,(0,0),70); k=np.clip((Y+Y0-1330)/200,0,1)[:,None,None]*np.clip((.93-abs(X))/.12,0,1)[None,:,None]
q=q+(p-bl)*.7*k
# sotto la sagoma il colore continua, cosi' il bordo non prende il bianco del fondo
for i in range(H):
    v=np.where(A[i]>250)[0]
    if len(v)>400: q[i,:v[0]+5]=q[i,v[0]+5]; q[i,v[-1]-5:]=q[i,v[-1]-5]
o=np.dstack([q,A])
sv(cv2.resize(o,(1800,int(H*1800/W)),interpolation=cv2.INTER_AREA),'gigante.webp',86)
sv(cv2.resize(o,(1000,int(H*1000/W)),interpolation=cv2.INTER_AREA),'gigante-p.webp',84)
# candeline: forma presa dalla foto dei vasi, superficie della stessa cera vera (macchie, brina, immersioni)
s=p[700:2500,1250:2150].mean(2); s=s-cv2.GaussianBlur(s,(0,0),55); s=s/ s.std()
base=np.array(Image.open(M+'filo-avorio.webp').convert('RGBA')).astype(np.float32)
if (B and True):
    import os
    if not os.path.exists(B+'out/filo-base.npy'): np.save(B+'out/filo-base.npy',base)
    base=np.load(B+'out/filo-base.npy')
h,wd=base.shape[:2]; rng=np.random.default_rng(4)
cols={'burro':(240,205,140),'avorio':(240,228,206),'lilla':(188,166,196),'pistacchio':(176,184,128),'corallo':(214,120,96),'indaco':(74,88,132)}
y,x=np.mgrid[0:h,0:wd].astype(np.float32)
for i,(n,cc) in enumerate(cols.items()):
    t=y/h; stretta=.74+.26*np.clip((t-.06)/.8,0,1)**.8+.018*np.sin(t*9+i)+.010*np.sin(t*23+i*2)      # piu' sottile in cima, mai dritta
    xs=(x-wd/2+2.2*np.sin(t*5+i))/stretta+wd/2
    z=cv2.remap(base,xs.astype(np.float32),y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
    lum=z[...,:3].mean(2)/235; st=(lum<.45)&(y<h*.1)
    u=np.clip((xs-34)/(118),0,1); tondo=np.sqrt(np.clip(1-(2*u-1)**2,0,1))
    sr=np.vstack([s,s[::-1]])[i*170:i*170+1800]; mc=.5*cv2.resize(sr[:, i*90:i*90+330],(wd,h),interpolation=cv2.INTER_AREA)
    riga=cv2.GaussianBlur(rng.normal(size=(h,1)).astype(np.float32),(0,0),7); riga=riga/riga.std()
    C=np.array(cc,np.float32)/255
    luce=(.50+.54*np.clip(lum,0,1.05))*(.66+.34*tondo**.7)*(1+.10*np.exp(-((u-.27)/.10)**2))*(1+.026*mc+.012*riga)
    k=C*luce[...,None]
    k=k+(1-tondo[...,None])**2.2*.10*np.sqrt(C)                       # il bordo sottile lascia passare la luce
    br=np.clip(mc*.09+.07+.05*riga,0,.3)[...,None]; k=k*(1-br)+np.array([.93,.90,.86])*br   # brina
    k=k*(1-.25*np.clip((t-.965)/.035,0,1)[...,None])
    k=np.where(st[...,None],z[...,:3]/255*.7,k)
    Image.fromarray(np.clip(np.dstack([k*255,z[...,3]]),0,255).astype(np.uint8)).save(M+'filo-'+n+'.webp',quality=88,method=6)
