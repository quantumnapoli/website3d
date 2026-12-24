# colonna di terreno (piante, humus, radici, sassi, argilla) senza cielo, in due tessere; bordo di humus per i passaggi
import cv2, numpy as np
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco/'
im=cv2.imread(W+'env-terra/a.jpg')[720:]; k=2048/im.shape[1]; im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); H,L=im.shape[:2]
f=im.astype(np.float32); b,g,r=f[...,0],f[...,1],f[...,2]; v=f.max(2)
fg=((g-b>14)|(v<112)|(r-b>10)).astype(np.uint8); Y=int((1640-720)*k); fg[Y:]=1
n,l,st,_=cv2.connectedComponentsWithStats(fg); fg=(l==1+st[1:,4].argmax()).astype(np.uint8); fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
al=np.clip((cv2.GaussianBlur(fg.astype(np.float32),(0,0),1.3)-.5)/.4,0,1)
nuc=cv2.erode(fg,np.ones((3,3),np.uint8),iterations=2).astype(np.float32); bl=cv2.GaussianBlur(f*nuc[...,None],(0,0),4)/np.maximum(cv2.GaussianBlur(nuc,(0,0),4),.02)[...,None]; w=cv2.GaussianBlur(nuc,(0,0),1.5)[...,None]; f=np.where(al[...,None]>0,f*w+bl*(1-w),0); f[Y:]=im[Y:]
o=np.dstack([np.clip(f,0,255),al*255]).astype(np.uint8); print(o.shape); cv2.imwrite(W+'out/terra.png',o)
