# Forno: 56 fotogrammi scelti a movimento costante; il tono si apre un poco. g = schermo largo, p = telefono
import cv2,numpy as np,os
from PIL import Image
W='/tmp/claude-0/s/628897985262/scratchpad/v6/crostanera/'; D='/home/user/website3d/sites/crostanera/media/'; NF=56
c=cv2.VideoCapture(W+'env-video/v.mov'); F=[]
while 1:
    ok,f=c.read()
    if not ok: break
    F.append(f)
pi=[cv2.GaussianBlur(cv2.resize(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(240,135),interpolation=cv2.INTER_AREA).astype(np.float32),(0,0),2) for f in F]
d=np.array([0]+[np.abs(pi[i]-pi[i-1]).mean() for i in range(1,len(pi))]); d=np.convolve(d,np.ones(9)/9,'same'); print(d[::20].round(2)); s=np.cumsum(d+.18*d.mean()); s=(s-s[0])/(s[-1]-s[0]); K=[int(np.argmin(np.abs(s-t))) for t in np.linspace(0,1,NF)]; print(K)
lut=(np.linspace(0,1,256)**.88*255).astype(np.uint8)
for q in 'gp': os.makedirs(D+q,exist_ok=True)
tot=[0,0]
for i,k in enumerate(K):
    f=F[k].astype(np.float32); n=1
    for j in (k-1,k+1):
        if 0<=j<len(F) and d[k]<np.median(d)*2: f+=F[j]; n+=1
    f=cv2.LUT((f/n).clip(0,255).astype(np.uint8),lut)[...,::-1]
    for j,(q,im) in enumerate((('g',cv2.resize(f,(1440,810),interpolation=cv2.INTER_AREA)),('p',cv2.resize(f[:,130:1080],(860,978),interpolation=cv2.INTER_AREA)))):
        n=f'{D}{q}/{i:03d}.webp'; Image.fromarray(np.ascontiguousarray(im)).save(n,quality=74 if q=='g' else 70,method=5); tot[j]+=os.path.getsize(n)
print(tot)
