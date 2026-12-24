# trova il bordo della bolla in ogni fotogramma (ellisse a minimi quadrati), poi lo porta in un quadrato e ricostruisce le calotte tagliate
import cv2,numpy as np,sys,glob
from scipy.ndimage import gaussian_filter1d
W=sys.argv[1]; fs=sorted(glob.glob(W+'/fr/*.jpg')); P=[]
for f in fs:
    im=cv2.imread(f); R=cv2.GaussianBlur(im[...,2].astype(np.float32),(0,0),1.5); pts=[]
    for y in range(20,1060,12):
        r=R[y]; xs=np.where(r>78)[0]; xs=xs[(xs>200)&(xs<1750)]
        if len(xs)<50: continue
        # prima/ultima corsa stabile a partire dal centro
        c=940; m=r>78; k=15; mm=np.convolve(m.astype(float),np.ones(k)/k,'same')>.5
        a=c
        while a>0 and (mm[a] or mm[max(0,a-25)]): a-=1
        b=c
        while b<1919 and (mm[b] or mm[min(1919,b+25)]): b+=1
        pts+=[(a,y),(b,y)]
    p=np.array(pts,float)
    for _ in range(6):
        x,y=p[:,0],p[:,1]; A=np.c_[x,y,np.ones(len(x))]; s=np.linalg.lstsq(A,x*x+y*y,rcond=None)[0]; cx,cy=s[0]/2,s[1]/2; r=np.sqrt(s[2]+cx*cx+cy*cy)
        e=np.abs(np.hypot(x-cx,y-cy)-r); p=p[e<max(6,np.percentile(e,88))]
    P.append((cx,cy,r,e.mean()))
P=np.array(P); print(P[::34].round(1)); np.save(W+'/cerchi.npy',P)
