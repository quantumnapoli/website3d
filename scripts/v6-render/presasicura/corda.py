# corda intrecciata: tessera verticale con volume, trefoli e punti di contrasto
import numpy as np, cv2
S='/home/user/website3d/sites/presasicura/media/'; L,H=60,240; K=4; l,h=L*K,H*K
x=(np.arange(l)+.5)/l*2-1; X=np.tile(x,(h,1)); Y=np.tile(np.arange(h)[:,None]/h,(1,l)); A=np.arcsin(np.clip(X,-1,1))/np.pi
n=20; u=(A*6+Y*n)%1; v=(-A*6+Y*n)%1; alto=((np.floor(A*6+Y*n)+np.floor(-A*6+Y*n))%2)==0
prof=np.where(alto,np.sin(u*np.pi),np.sin(v*np.pi))**.55; r=np.zeros((h,l,3)); r[:]=(52,36,214)
k=np.floor(A*6+Y*n)%10; bianco=(k<2)&alto; r[bianco]=(238,240,242); k2=np.floor(-A*6+Y*n)%10; r[(k2==5)&~alto]=(150,60,24)
luce=.34+.78*np.sqrt(np.clip(1-(X+.28)**2,0,1)); r=r*(prof*.42+.6)[:,:,None]*luce[:,:,None]; r+=np.random.RandomState(1).randn(h,l)[:,:,None]*7
a=(np.abs(X)<.96)*255.; o=cv2.resize(np.dstack([np.clip(r,0,255),a]).astype(np.float32),(L,H),interpolation=cv2.INTER_AREA)
cv2.imwrite(S+'corda.webp',o.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
