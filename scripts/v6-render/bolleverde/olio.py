import sys,cv2,numpy as np
W,S=sys.argv[1:3]; c=cv2.VideoCapture(W+'/v1/a.mp4'); N=36; i=0;j=0
import os; os.makedirs(S+'/media/olio',exist_ok=True)
while True:
    if not c.grab(): break
    if i%8==0 and j<N and i>=520:
        _,f=c.retrieve(); f=cv2.resize(f,(1280,720),interpolation=cv2.INTER_AREA).astype(np.float32)
        # fondo stimato: piano adattato sui lati liberi
        if j==0:
            yy,xx=np.mgrid[0:720,0:1280]; m=((xx<480)|((yy>480)&(xx>820))); A=np.c_[np.ones(m.sum()),xx[m]/1280,yy[m]/720,(xx[m]/1280)**2,xx[m]*yy[m]/1280/720]; F=np.c_[np.ones(xx.size),xx.ravel()/1280,yy.ravel()/720,(xx.ravel()/1280)**2,(xx*yy).ravel()/1280/720]
            B=np.stack([F@np.linalg.lstsq(A,f[...,k][m],rcond=None)[0] for k in range(3)],1).reshape(720,1280,3)
        g=f/B; g=np.clip((g-.0)/.985,0,1)*255
        cv2.imwrite(f'{S}/media/olio/{j:02d}.webp',g.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,74]); j+=1
    i+=1
print(i,j)
