import cv2, numpy as np
from scipy import ndimage as nd
W='/tmp/claude-0/s/628897985262/scratchpad/v6/solelargo/'
rng=np.random.default_rng(7)
im=cv2.imread(W+'dl/casa/casa.jpg').astype(np.float32); K=3200/1500
# --- prato: tessera senza giunte da pezzi veri del prato della foto
def reg(x0,y0,x1,y1): return im[int(y0*K):int(y1*K),int(x0*K):int(x1*K)]
S=1024; P=250
srcs=[reg(625,700,905,985),reg(170,690,560,800),reg(480,820,900,985)]
lo=[cv2.GaussianBlur(s,(0,0),50) for s in srcs]
mean=np.mean([s.reshape(-1,3).mean(0) for s in srcs],0)
hp=[s-l for s,l in zip(srcs,lo)]
acc=np.zeros((S,S,3),np.float32); ws=np.zeros((S,S,1),np.float32)
r=np.hypot(*np.meshgrid(np.linspace(-1,1,P),np.linspace(-1,1,P)))
for y in range(0,S,64):
  for x in range(0,S,64):
    k=rng.choice(3,p=[.5,.15,.35]); s=hp[k]
    if min(s.shape[:2])<=P: p=min(s.shape[:2])-1
    else: p=P
    a=rng.integers(0,s.shape[0]-p); b=rng.integers(0,s.shape[1]-p); q=s[a:a+p,b:b+p]
    if rng.random()<.5:q=q[:,::-1]
    m=np.hypot(*np.meshgrid(np.linspace(-1,1,p),np.linspace(-1,1,p)))
    n=cv2.resize(rng.random((9,9)).astype(np.float32),(p,p),interpolation=cv2.INTER_CUBIC)
    w=(np.clip((.95-m)*3+(n-.5)*1.6,0,1)**6)[...,None]*(rng.random()+.2)
    yy=(np.arange(p)+y+rng.integers(-20,20))%S; xx=(np.arange(p)+x+rng.integers(-20,20))%S
    acc[np.ix_(yy,xx)]+=q*w; ws[np.ix_(yy,xx)]+=w
t=acc/np.maximum(ws,1e-3); std=np.std(hp[0]); t*=std/max(np.std(t),1)*.95
tile=np.clip(t+mean,0,255); print('prato',mean,std)
cv2.imwrite(W+'prato.png',tile)
# --- tetto: via i due lucernari della falda a sud
work=np.clip(im,0,255).astype(np.uint8)
def clona(x0,y0,x1,y1,cerca):
  global work
  a=[int(v*K) for v in(x0,y0,x1,y1)];h=a[3]-a[1];w=a[2]-a[0];pad=14
  best=None;d=work.astype(np.float32)
  T=d[a[1]-pad:a[3]+pad,a[0]-pad:a[2]+pad];M=np.ones(T.shape[:2],bool);M[pad:-pad,pad:-pad]=0
  for dx in cerca:
    for dy in range(-16,17,2):
      Q=d[a[1]-pad+dy:a[3]+pad+dy,a[0]-pad+dx:a[2]+pad+dx]
      e=np.abs(Q-T)[M].mean()
      if best is None or e<best[0]:best=(e,dx,dy)
  e,dx,dy=best;print('clona',best)
  f=16;Q=work[a[1]+dy-f:a[3]+dy+f,a[0]+dx-f:a[2]+dx+f].astype(np.float32);R=work[a[1]-f:a[3]+f,a[0]-f:a[2]+f].astype(np.float32)
  m=np.zeros(Q.shape[:2],np.float32);m[f:-f,f:-f]=1;m=cv2.GaussianBlur(m,(0,0),5);m[f:-f,f:-f]=np.maximum(m[f:-f,f:-f],1);m=m[...,None]
  ring=np.ones(Q.shape[:2],bool);ring[f:-f,f:-f]=0;Q=Q+(R[ring].mean(0)-Q[ring].mean(0))
  work[a[1]-f:a[3]+f,a[0]-f:a[2]+f]=np.clip(Q*m+R*(1-m),0,255).astype(np.uint8)
clona(356,200,422,264,range(140,330,1)); clona(552,204,626,276,range(-170,-130,1)) if 0 else clona(552,204,626,276,range(-180,-140,1))
cv2.imwrite(W+'tetto.png',work)
